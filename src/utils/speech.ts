// Primary: Gemini AI TTS (/api/gemini/tts) with automatic fallback to Web Speech Synthesis (TTS).
// Optimized for senior citizens: High naturalness, correct pronunciation ("AI" -> "Ây-ai", "Đ/c" -> "đồng chí"), 
// robust sentence queueing that never cuts off mid-speech, and regional dialect prosody/localization.

import { DialectProfile } from '../types';
import { getDialectConfig, localizeSpokenTextForDialect } from '../data/regionalDialects';

export type SpeechEngineType = 'gemini-tts' | 'browser-tts';

let activeUtterances: SpeechSynthesisUtterance[] = [];
let speechQueue: string[] = [];
let isQueuePlaying = false;
let heartbeatInterval: any = null;
let currentOnEndCallback: (() => void) | null = null;
let currentOnErrorCallback: ((err: any) => void) | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];

let speechSessionId = 0;
let sharedAudioCtx: AudioContext | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let sharedAudioElement: HTMLAudioElement | null = null;
let isAudioElementUnlocked = false;
let isUnlockingSilentElement = false;
let activeObjectUrl: string | null = null;
let activeFetchController: AbortController | null = null;
let activePlaybackCancel: (() => void) | null = null;
let geminiTtsCooldownUntil = 0;
let lastSpeechEngine: SpeechEngineType | null = null;
let lastMicActiveAt = 0;

// Tiny valid 1-sample 44.1kHz mono PCM16 WAV used once to unlock HTMLAudioElement synchronously on iOS/Android
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

const MAX_GEMINI_CACHE_ITEMS = 24;
const geminiAudioCache = new Map<string, ArrayBuffer>();

export const getLastSpeechEngine = (): SpeechEngineType | null => lastSpeechEngine;

const isMobileDevice = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
};

const isSpeechCurrentlyPlaying = (): boolean =>
  isQueuePlaying ||
  Boolean(activeBufferSource) ||
  Boolean(activeFetchController) ||
  Boolean(activeObjectUrl) ||
  Boolean(sharedAudioElement && !sharedAudioElement.paused && !isUnlockingSilentElement);

const getAudioContextCtor = (): (typeof AudioContext) | null => {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || (window as any).webkitAudioContext || null;
};

const setPlaybackAudioSession = () => {
  try {
    const nav = navigator as any;
    if (nav?.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch {
    // Ignore on browsers without Audio Session API
  }
};

const ensureSharedAudioElement = (): HTMLAudioElement | null => {
  if (typeof Audio === 'undefined') return null;
  if (!sharedAudioElement) {
    sharedAudioElement = new Audio();
    sharedAudioElement.preload = 'auto';
    sharedAudioElement.muted = false;
    sharedAudioElement.volume = 1;
    sharedAudioElement.setAttribute('playsinline', 'true');
    sharedAudioElement.setAttribute('webkit-playsinline', 'true');
  }
  return sharedAudioElement;
};

const raceWithTimeout = <T,>(promise: Promise<T>, ms: number, errMsg: string): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(errMsg)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });

/**
 * Unlocks Web Audio (AudioContext), HTMLAudioElement (<audio playsinline>), and Web Speech
 * synchronously during a user gesture. Safe to call repeatedly — never interrupts active TTS.
 */
const unlockAudioPlayback = () => {
  if (typeof window === 'undefined') return;

  setPlaybackAudioSession();

  try {
    const AudioCtx = getAudioContextCtor();
    if (AudioCtx) {
      if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
        sharedAudioCtx = new AudioCtx();
      }
      if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => {});
      }
      // Play a 1-sample silent buffer synchronously to unlock output on Safari/Chrome/iOS
      if (sharedAudioCtx.state !== 'closed') {
        const silentBuffer = sharedAudioCtx.createBuffer(1, 1, 22050);
        const silentSource = sharedAudioCtx.createBufferSource();
        silentSource.buffer = silentBuffer;
        silentSource.connect(sharedAudioCtx.destination);
        silentSource.start(0);
      }
    }
  } catch {
    // Ignore unlock failures
  }

  try {
    // Only run the silent WAV unlock when not already unlocked and nothing real is playing
    if (!isAudioElementUnlocked && !isSpeechCurrentlyPlaying() && !isUnlockingSilentElement) {
      const audio = ensureSharedAudioElement();
      if (audio && audio.paused) {
        isUnlockingSilentElement = true;
        audio.muted = false;
        audio.volume = 1;
        audio.src = SILENT_WAV_DATA_URI;
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              isAudioElementUnlocked = true;
              isUnlockingSilentElement = false;
            })
            .catch(() => {
              isUnlockingSilentElement = false;
            });
        } else {
          isAudioElementUnlocked = true;
          isUnlockingSilentElement = false;
        }
      }
    }
  } catch {
    isUnlockingSilentElement = false;
  }

  try {
    if ('speechSynthesis' in window) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      if (cachedVoices.length === 0) {
        cachedVoices = window.speechSynthesis.getVoices();
      }
    }
  } catch {
    // Ignore
  }
};

/**
 * Call synchronously from user-click handlers (e.g. "Hỏi bằng giọng nói", "Gửi câu hỏi")
 * so audio output remains unlocked after async network calls or SpeechRecognition callbacks.
 */
export const primeAudioPlayback = () => {
  unlockAudioPlayback();
};

const waitForVoices = (timeoutMs = 600): Promise<void> => {
  if (!isSpeechSynthesisSupported()) return Promise.resolve();
  try {
    const existing = window.speechSynthesis.getVoices();
    if (existing.length > 0) {
      cachedVoices = existing;
      return Promise.resolve();
    }
  } catch {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        cachedVoices = window.speechSynthesis.getVoices();
      } catch {
        // Ignore
      }
      resolve();
    };
    const timer = setTimeout(done, timeoutMs);
    try {
      window.speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    } catch {
      done();
    }
  });
};

// Ensure voices are cached & unlock audio on user interaction (single click/touchend/keydown avoids pointerup+click race)
if (typeof window !== 'undefined') {
  if ('speechSynthesis' in window) {
    const updateVoices = () => {
      try {
        cachedVoices = window.speechSynthesis.getVoices();
      } catch {
        // Ignore
      }
    };
    updateVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }

  const onUserGesture = () => {
    if (isSpeechCurrentlyPlaying()) return;
    if (isAudioElementUnlocked && sharedAudioCtx?.state === 'running') return;
    unlockAudioPlayback();
  };
  window.addEventListener('touchend', onUserGesture, { capture: true, passive: true });
  window.addEventListener('click', onUserGesture, { capture: true, passive: true });
  window.addEventListener('keydown', onUserGesture, { capture: true, passive: true });
}

export const isSpeechSynthesisSupported = (): boolean => {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
};

export const isSpeechRecognitionSupported = (): boolean => {
  return typeof window !== 'undefined' && 
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
};

/**
 * Phonetically and prosodically prepares Vietnamese text for natural, human-like TTS:
 * - Pronounces "AI" as "Ây-ai" (while preserving Vietnamese word "ai" like "gặp ai", "ai đó")
 * - Expands "Đ/c" or "đ/c" to "đồng chí"
 * - Expands administrative acronyms: UBND -> Ủy ban nhân dân, TTHC -> thủ tục hành chính, CCCD -> Căn cước công dân...
 * - Expands numbers and currency: 02 ngày -> hai ngày, 10.000 VNĐ -> mười nghìn đồng
 * - Removes markdown, URLs, brackets, and awkward symbols
 */
export const prepareVietnameseSpokenText = (
  rawText: string,
  dialectProfile?: DialectProfile
): string => {
  if (!rawText) return '';

  const UPPER_VIET = 'A-ZÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴĐ';
  const LOWER_VIET = 'a-zàáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ';
  const VIET_CHARS = `${LOWER_VIET}${UPPER_VIET}0-9`;
  const wordRe = (pattern: string, flags = 'g') =>
    new RegExp(`(?<![${VIET_CHARS}])(?:${pattern})(?![${VIET_CHARS}])`, flags);

  const DOC_MAP: Record<string, string> = {
    NQLT: 'Nghị quyết liên tịch',
    TTLT: 'Thông tư liên tịch',
    NQ: 'Nghị quyết',
    QĐ: 'Quyết định',
    NĐ: 'Nghị định',
    TT: 'Thông tư',
    CT: 'Chỉ thị',
    QC: 'Quy chế',
    QyĐ: 'Quy định',
    TC: 'Thông cáo',
    TB: 'Thông báo',
    HD: 'Hướng dẫn',
    CTr: 'Chương trình',
    KH: 'Kế hoạch',
    PA: 'Phương án',
    ĐA: 'Đề án',
    DA: 'Dự án',
    BC: 'Báo cáo',
    BB: 'Biên bản',
    TTr: 'Tờ trình',
    HĐ: 'Hợp đồng',
    CĐ: 'Công điện',
    VB: 'Văn bản',
    PL: 'Pháp lệnh',
  };

  const AGENCY_MAP: Record<string, string> = {
    CP: 'Chính phủ',
    TTg: 'Thủ tướng Chính phủ',
    PTTg: 'Phó Thủ tướng Chính phủ',
    QH: 'Quốc hội',
    UBTVQH: 'Ủy ban Thường vụ Quốc hội',
    VPCP: 'Văn phòng Chính phủ',
    VPQH: 'Văn phòng Quốc hội',
    VPCTN: 'Văn phòng Chủ tịch nước',
    UBND: 'Ủy ban nhân dân',
    HĐND: 'Hội đồng nhân dân',
    BTC: 'Bộ Tài chính',
    BCT: 'Bộ Công Thương',
    BXD: 'Bộ Xây dựng',
    BTP: 'Bộ Tư pháp',
    BNG: 'Bộ Ngoại giao',
    BCA: 'Bộ Công an',
    BQP: 'Bộ Quốc phòng',
    BNV: 'Bộ Nội vụ',
    BGDĐT: 'Bộ Giáo dục và Đào tạo',
    BYT: 'Bộ i tế',
    BVHTTDL: 'Bộ Văn hóa, Thể thao và Du lịch',
    BKHCN: 'Bộ Khoa học và Công nghệ',
    BNNMT: 'Bộ Nông nghiệp và Môi trường',
    BDTTG: 'Bộ Dân tộc và Tôn giáo',
    BKHĐT: 'Bộ Kế hoạch và Đầu tư',
    BLĐTBXH: 'Bộ Lao động, Thương binh và Xã hội',
    TTCP: 'Thanh tra Chính phủ',
    UBDT: 'Ủy ban Dân tộc',
    NHNN: 'Ngân hàng Nhà nước',
    KTNN: 'Kiểm toán Nhà nước',
    TANDTC: 'Tòa án nhân dân tối cao',
    TAND: 'Tòa án nhân dân',
    VKSNDTC: 'Viện kiểm sát nhân dân tối cao',
    VKSND: 'Viện kiểm sát nhân dân',
    TW: 'Trung ương',
    MTTQ: 'Mặt trận Tổ quốc',
  };

  const resolveAgency = (code?: string): string => {
    if (!code) return '';
    if (AGENCY_MAP[code]) return AGENCY_MAP[code];
    const qhMatch = code.match(/^(UBTVQH|QH)(\d+)$/);
    if (qhMatch && AGENCY_MAP[qhMatch[1]]) {
      return `${AGENCY_MAP[qhMatch[1]]} khóa ${qhMatch[2]}`;
    }
    return '';
  };

  let text = rawText
    // Remove URLs
    .replace(/https?:\/\/\S+/g, '')
    // Remove markdown symbols: asterisks, hashtags, backticks, underscores, brackets
    .replace(/[*_#`~[\]]/g, ' ')
    .replace(/\s+/g, ' ');

  // 0a. Signing authority prefixes with periods (must run BEFORE period/dash normalization)
  text = text
    .replace(new RegExp(`(?<![${VIET_CHARS}])TM\\.(?:\\s+|(?=[${UPPER_VIET}]))`, 'g'), 'Thay mặt ')
    .replace(new RegExp(`(?<![${VIET_CHARS}])KT\\.(?:\\s+|(?=[${UPPER_VIET}]))`, 'g'), 'Ký thay ')
    .replace(new RegExp(`(?<![${VIET_CHARS}])TL\\.(?:\\s+|(?=[${UPPER_VIET}]))`, 'g'), 'Thừa lệnh ')
    .replace(new RegExp(`(?<![${VIET_CHARS}])TUQ\\.(?:\\s+|(?=[${UPPER_VIET}]))`, 'g'), 'Thừa ủy quyền ')
    .replace(
      new RegExp(
        `(?<![${VIET_CHARS}])Q\\.\\s*(?=(?:Bộ\\s+trưởng|Thứ\\s+trưởng|Thủ\\s+tướng|Phó\\s+Thủ\\s+tướng|Chủ\\s+tịch|Phó\\s+Chủ\\s+tịch|Giám\\s+đốc|Phó\\s+Giám\\s+đốc|Tổng\\s+Giám\\s+đốc|Phó\\s+Tổng\\s+Giám\\s+đốc|Chánh|Trưởng|Bí\\s+thư|Viện\\s+trưởng|Chánh\\s+án|Tổng\\s+Kiểm\\s+toán|Thống\\s+đốc|BT|TTg|PTTg|CT|PCT|GĐ|PGĐ|TGĐ|PTGĐ)(?![${VIET_CHARS}]))`,
        'gi'
      ),
      'Quyền '
    );

  // 0b. Expand time, dates, and numeric ranges BEFORE removing dashes and slashes
  text = text
    .replace(/\b0?(\d{1,2})h00\b/gi, '$1 giờ')
    .replace(/\b0?(\d{1,2})h(\d{2})\b/gi, '$1 giờ $2')
    .replace(/(Thứ\s+\d)\s*[-–—]\s*(Thứ\s+\d)/gi, '$1 đến $2')
    .replace(/(từ\s+(?:đủ\s+)?)(\d+(?:\s*giờ(?:\s*\d+)?)?)\s*[-–—]\s*(\d+(?:\s*giờ(?:\s*\d+)?)?)/gi, '$1$2 đến $3')
    .replace(/(\d+(?:\s*giờ(?:\s*\d+)?)?)\s*[-–—]\s*(\d+(?:\s*giờ(?:\s*\d+)?)?)/gi, 'từ $1 đến $2')
    .replace(/(?<![\d/])(\d{1,2})\/(\d{1,2})\/(\d{4})(?![\d/])/g, 'ngày $1 tháng $2 năm $3');

  // 0c. Expand legal document citations & hyphenated agency codes BEFORE stripping dashes and slashes
  const docCodePattern = 'NQLT|TTLT|NQ|QĐ|NĐ|TT|CT|QC|QyĐ|TC|TB|HD|CTr|KH|PA|ĐA|DA|BC|BB|TTr|HĐ|CĐ|VB|PL';
  text = text
    .replace(
      new RegExp(
        `(?<![${VIET_CHARS}])(\\d+)(?:\\/(\\d{4}))?[\\/-](${docCodePattern})(?:\\s*[-\\/]\\s*([A-ZĐa-z]+(?:\\d+)?))?(?:\\s*[-\\/]\\s*([A-ZĐa-z]+(?:\\d+)?))?(?![${VIET_CHARS}])`,
        'g'
      ),
      (match, num, year, docCode, rawA1, rawA2, offset, fullStr) => {
        const docName = DOC_MAP[docCode];
        if (!docName) return match;
        const a1 = resolveAgency(rawA1);
        const a2 = resolveAgency(rawA2);
        const prefixText = fullStr.slice(Math.max(0, offset - 45), offset).toLowerCase();
        const alreadyHasDocName = new RegExp(`(?:${docName.toLowerCase()})\\s*(?:số\\s*)?$`).test(prefixText.trim());
        const parts: string[] = [num];
        if (year) parts.push(`năm ${year}`);
        if (!alreadyHasDocName) {
          parts.push(docName);
        } else if (a1) {
          parts.push('của');
        }
        if (a1) {
          parts.push(a1);
        } else if (rawA1) {
          parts.push(rawA1);
        }
        if (a2) {
          parts.push(`và ${a2}`);
        } else if (rawA2) {
          parts.push(rawA2);
        }
        return parts.join(' ');
      }
    )
    .replace(
      new RegExp(
        `(?<![${VIET_CHARS}])(\\d+)(?:\\/(\\d{4}))?\\/(UBTVQH\\d*|QH\\d+|QH|CP|UBND|HĐND)(?![${VIET_CHARS}])`,
        'g'
      ),
      (_m, num, year, rawAgency) => {
        const agency = resolveAgency(rawAgency);
        return year ? `${num} năm ${year} ${agency}` : `${num} ${agency}`;
      }
    )
    .replace(
      new RegExp(
        `(?<![${VIET_CHARS}])(${docCodePattern})\\s*[-–—]\\s*([A-ZĐa-z]+(?:\\d+)?)(?:\\s*[-–—]\\s*([A-ZĐa-z]+(?:\\d+)?))?(?![${VIET_CHARS}])`,
        'g'
      ),
      (match, docCode, rawA1, rawA2) => {
        const docName = DOC_MAP[docCode];
        const a1 = resolveAgency(rawA1);
        if (!docName || !a1) return match;
        const a2 = resolveAgency(rawA2);
        return a2 ? `${docName} ${a1} và ${a2}` : `${docName} ${a1}`;
      }
    );

  // Now normalize remaining standalone dashes
  text = text
    .replace(/[-–—]/g, ' ')
    .replace(/\s+/g, ' ');

  // 1. Expand "Đ/c" / "đ/c" to "đồng chí" (handle Đ without ASCII \b boundary)
  text = text
    .replace(/[Đđ]\/c\.?\s*/gi, 'đồng chí ')
    .replace(/(?:\b|^)[Đđ]c\.?\s+(?=[A-ZÀ-Ỹ])/g, 'đồng chí ');

  // 2. Explicit slash-delimited business/finance pairs BEFORE generic slash replacement
  text = text
    .replace(wordRe('TM\\s*\\/\\s*CK'), 'tiền mặt hoặc chuyển khoản')
    .replace(wordRe('SX\\s*\\/\\s*SXKD'), 'sản xuất hoặc sản xuất kinh doanh');

  // Slashes between alternatives: "Bệnh viện / Trạm y tế" -> "Bệnh viện hoặc Trạm y tế"
  text = text.replace(new RegExp('([' + VIET_CHARS + ']+)\\s*\\/\\s*([' + VIET_CHARS + ']+)', 'g'), '$1 hoặc $2');
  text = text.replace(/\//g, ' ');
  text = text.replace(/\s+/g, ' ');

  // 3. Expand "AI" to "Ây ai" (ensuring exactly "Ây ai", never duplicate "Ây Ây ai", while preserving Vietnamese pronoun "ai")
  text = text
    .replace(/Ây\s+Ây\s+ai/gi, 'Ây ai')
    .replace(/Ây-Ây-ai/gi, 'Ây ai')
    .replace(/Ây-ai/gi, 'Ây ai');

  text = text.replace(/(?<!(?:Ây|ây|Vi\s+En|vi\s+en)\s*)\bA\.?I\.?\b/g, 'Ây ai');
  text = text.replace(/\b(trợ lý|người máy|công nghệ|hệ thống)\s+ai\b/gi, '$1 Ây ai');

  text = text
    .replace(/Ây\s+Ây\s+ai/gi, 'Ây ai')
    .replace(/ây\s+ây\s+ai/gi, 'ây ai')
    .replace(/Ây\s+Ây/gi, 'Ây');

  // 4. Context-aware & Complete Administrative/Legal Acronym Expansion
  // 4a. Multi-word & context-disambiguated acronyms (BCT, TT, CT, CN, TM)
  text = text
    .replace(wordRe('BCH\\s*TW'), 'Ban Chấp hành Trung ương')
    .replace(wordRe('BCT'), (_m, offset, fullStr) => {
      const ctx = fullStr.slice(Math.max(0, offset - 80), Math.min(fullStr.length, offset + 80));
      if (/(?:Bộ\s+trưởng|Thứ\s+trưởng|Bộ\s+Công\s+Thương|công\s+thương|thương\s+mại|thị\s+trường|xuất\s+nhập\s+khẩu|BTC|BXD|BTP|BNG|BCA|BQP|BNV|BGDĐT|BYT|BVHTTDL|BKHCN|BNNMT|BDTTG|BKHĐT|BLĐTBXH|TTCP|UBDT|Bộ\s+Tài\s+chính|Bộ\s+Xây\s+dựng|Bộ\s+Tư\s+pháp)/i.test(ctx)) {
        return 'Bộ Công Thương';
      }
      return 'Bộ Chính trị';
    })
    .replace(wordRe('TT\\.?'), (match, offset, fullStr) => {
      const before = fullStr.slice(Math.max(0, offset - 45), offset);
      const after = fullStr.slice(offset + match.length, Math.min(fullStr.length, offset + match.length + 55));
      const ctx = `${before} ${after}`;
      const isTitle =
        (/\.$/.test(match) && new RegExp(`^\\s*[${UPPER_VIET}]`).test(after)) ||
        /(?:Ký\s+thay|Thay\s+mặt|Thừa\s+lệnh|Thừa\s+ủy\s+quyền|Quyền|BT|Bộ\s+trưởng|Thứ\s+trưởng|đồng\s+chí|Ông|Bà|Phó)\s*,?\s*$/i.test(before) ||
        new RegExp(`^\\s*(?:Bộ\\s+|BTC|BCT|BXD|BTP|BNG|BCA|BQP|BNV|BGDĐT|BYT|BVHTTDL|BKHCN|BNNMT|BDTTG|BKHĐT|BLĐTBXH|[${UPPER_VIET}][${LOWER_VIET}]+\\s+[${UPPER_VIET}][${LOWER_VIET}]+)`).test(after) ||
        /Thứ\s+trưởng/i.test(ctx);
      return isTitle ? 'Thứ trưởng' : 'Thông tư';
    })
    .replace(wordRe('CT\\.?'), (match, offset, fullStr) => {
      const before = fullStr.slice(Math.max(0, offset - 45), offset);
      const after = fullStr.slice(offset + match.length, Math.min(fullStr.length, offset + match.length + 55));
      const ctx = `${before} ${after}`;
      const isTitle =
        /(?:Phó|Ký\s+thay|Thay\s+mặt|Thừa\s+lệnh|Thừa\s+ủy\s+quyền|Quyền|đồng\s+chí|Ông|Bà)\s*,?\s*$/i.test(before) ||
        new RegExp(`^\\s*(?:UBND|Ủy\\s+ban|HĐND|Hội\\s+đồng|MTTQ|Mặt\\s+trận|Quốc\\s+hội|QH|nước|tỉnh|thành\\s+phố|Thành\\s+phố|TP|huyện|quận|thị\\s+xã|xã|phường|công\\s+đoàn|PCT|Phó\\s+Chủ\\s+tịch|[${UPPER_VIET}][${LOWER_VIET}]+\\s+[${UPPER_VIET}][${LOWER_VIET}]+)(?![${VIET_CHARS}])`).test(after) ||
        new RegExp(`^\\s*(?:,|hoặc|và)\\s*PCT(?![${VIET_CHARS}])`).test(after) ||
        /Chủ\s+tịch/i.test(ctx);
      return isTitle ? 'Chủ tịch' : 'Chỉ thị';
    })
    .replace(wordRe('CN'), (_m, offset, fullStr) => {
      const ctx = fullStr.slice(Math.max(0, offset - 60), Math.min(fullStr.length, offset + 60));
      if (/(?:Thứ\s*[2-7]|T[2-7]|cuối\s*tuần|ngày\s*nghỉ|Chủ\s*nhật|nghỉ\s*lễ|làm\s*việc)/i.test(ctx)) {
        return 'Chủ nhật';
      }
      return 'Chi nhánh';
    })
    .replace(wordRe('TM'), (_m, offset, fullStr) => {
      const after = fullStr.slice(offset + 2, Math.min(fullStr.length, offset + 40));
      if (/^\s*(?:Chính\s+phủ|UBND|Ủy\s+ban|HĐND|Hội\s+đồng|Ban|Bộ)\b/i.test(after)) {
        return 'Thay mặt';
      }
      return 'tiền mặt';
    });

  // 4b. Unambiguous acronyms ordered longest-to-shortest (Unicode-safe Vietnamese word boundaries)
  text = text
    .replace(wordRe('VBCĐĐH'), 'Văn bản chỉ đạo điều hành')
    .replace(wordRe('BVHTTDL'), 'Bộ Văn hóa, Thể thao và Du lịch')
    .replace(wordRe('VKSNDTC'), 'Viện kiểm sát nhân dân tối cao')
    .replace(wordRe('BLĐTBXH'), 'Bộ Lao động, Thương binh và Xã hội')
    .replace(wordRe('UBTVQH'), 'Ủy ban Thường vụ Quốc hội')
    .replace(wordRe('VBQPPL'), 'Văn bản quy phạm pháp luật')
    .replace(wordRe('TANDTC'), 'Tòa án nhân dân tối cao')
    .replace(wordRe('BGDĐT'), 'Bộ Giáo dục và Đào tạo')
    .replace(wordRe('BKHCN'), 'Bộ Khoa học và Công nghệ')
    .replace(wordRe('BNNMT'), 'Bộ Nông nghiệp và Môi trường')
    .replace(wordRe('BDTTG'), 'Bộ Dân tộc và Tôn giáo')
    .replace(wordRe('BKHĐT'), 'Bộ Kế hoạch và Đầu tư')
    .replace(wordRe('VKSND'), 'Viện kiểm sát nhân dân')
    .replace(wordRe('VPCTN'), 'Văn phòng Chủ tịch nước')
    .replace(wordRe('BCHTW'), 'Ban Chấp hành Trung ương')
    .replace(wordRe('NQLT'), 'Nghị quyết liên tịch')
    .replace(wordRe('TTLT'), 'Thông tư liên tịch')
    .replace(wordRe('VBPL'), 'Văn bản pháp luật')
    .replace(wordRe('BLDS'), 'Bộ luật Dân sự')
    .replace(wordRe('BLHS'), 'Bộ luật Hình sự')
    .replace(wordRe('TAND'), 'Tòa án nhân dân')
    .replace(wordRe('VPCP'), 'Văn phòng Chính phủ')
    .replace(wordRe('VPQH'), 'Văn phòng Quốc hội')
    .replace(wordRe('KTNN'), 'Kiểm toán Nhà nước')
    .replace(wordRe('NHNN'), 'Ngân hàng Nhà nước')
    .replace(wordRe('MTTQ'), 'Mặt trận Tổ quốc')
    .replace(wordRe('TTCP'), 'Thanh tra Chính phủ')
    .replace(wordRe('UBDT'), 'Ủy ban Dân tộc')
    .replace(wordRe('UBND'), 'Ủy ban nhân dân')
    .replace(wordRe('HĐND'), 'Hội đồng nhân dân')
    .replace(wordRe('TTHC', 'gi'), 'thủ tục hành chính')
    .replace(wordRe('ĐVHC', 'gi'), 'đơn vị hành chính')
    .replace(wordRe('CCCD'), 'Căn cước công dân')
    .replace(wordRe('HĐLĐ'), 'hợp đồng lao động')
    .replace(wordRe('BHXH'), 'bảo hiểm xã hội')
    .replace(wordRe('BHYT'), 'bảo hiểm i tế')
    .replace(wordRe('BHTN'), 'bảo hiểm thất nghiệp')
    .replace(wordRe('TNHH'), 'Trách nhiệm hữu hạn')
    .replace(wordRe('SXKD'), 'sản xuất kinh doanh')
    .replace(wordRe('GTGT'), 'giá trị gia tăng')
    .replace(wordRe('TNCN'), 'thu nhập cá nhân')
    .replace(wordRe('TNDN'), 'thu nhập doanh nghiệp')
    .replace(wordRe('PTTg'), 'Phó Thủ tướng Chính phủ')
    .replace(wordRe('CTQH'), 'Chủ tịch Quốc hội')
    .replace(wordRe('PTGĐ'), 'Phó Tổng Giám đốc')
    .replace(wordRe('BTC'), 'Bộ Tài chính')
    .replace(wordRe('BXD'), 'Bộ Xây dựng')
    .replace(wordRe('BTP'), 'Bộ Tư pháp')
    .replace(wordRe('BNG'), 'Bộ Ngoại giao')
    .replace(wordRe('BCA'), 'Bộ Công an')
    .replace(wordRe('BQP'), 'Bộ Quốc phòng')
    .replace(wordRe('BNV'), 'Bộ Nội vụ')
    .replace(wordRe('BYT'), 'Bộ i tế')
    .replace(wordRe('ĐCS'), 'Đảng Cộng sản')
    .replace(wordRe('TTg'), 'Thủ tướng Chính phủ')
    .replace(wordRe('CTN'), 'Chủ tịch nước')
    .replace(wordRe('TBT'), 'Tổng Bí thư')
    .replace(wordRe('PCT'), 'Phó Chủ tịch')
    .replace(wordRe('PGĐ'), 'Phó Giám đốc')
    .replace(wordRe('TGĐ'), 'Tổng Giám đốc')
    .replace(wordRe('QyĐ|QYĐ'), 'Quy định')
    .replace(wordRe('CTr|CTR'), 'Chương trình')
    .replace(wordRe('TTr|TTR'), 'Tờ trình')
    .replace(wordRe('TrS|TRS'), 'Trích sao')
    .replace(wordRe('BGN'), 'Bản ghi nhớ')
    .replace(wordRe('BTT'), 'Bản thỏa thuận')
    .replace(wordRe('GUQ'), 'Giấy ủy quyền')
    .replace(wordRe('GGT'), 'Giấy giới thiệu')
    .replace(wordRe('GNP'), 'Giấy nghỉ phép')
    .replace(wordRe('KCN'), 'khu công nghiệp')
    .replace(wordRe('MST'), 'mã số thuế')
    .replace(wordRe('NLĐ'), 'người lao động')
    .replace(wordRe('NNT'), 'người nộp thuế')
    .replace(wordRe('ATTP'), 'an toàn thực phẩm')
    .replace(new RegExp(`(?<![${VIET_CHARS}])QH(\\d+)(?![${VIET_CHARS}])`, 'g'), 'Quốc hội khóa $1')
    .replace(wordRe('QH'), 'Quốc hội')
    .replace(wordRe('CP'), 'Chính phủ')
    .replace(wordRe('TW'), 'Trung ương')
    .replace(wordRe('BT'), 'Bộ trưởng')
    .replace(wordRe('GĐ'), 'Giám đốc')
    .replace(wordRe('DN'), 'doanh nghiệp')
    .replace(wordRe('SX'), 'sản xuất')
    .replace(wordRe('CK'), 'chuyển khoản')
    .replace(wordRe('VB'), 'văn bản')
    .replace(wordRe('PL'), 'Pháp lệnh')
    .replace(wordRe('HP'), 'Hiến pháp')
    .replace(wordRe('BL'), 'Bộ luật')
    .replace(wordRe('NQ'), 'Nghị quyết')
    .replace(wordRe('QĐ'), 'Quyết định')
    .replace(wordRe('NĐ'), 'Nghị định')
    .replace(wordRe('QC'), 'Quy chế')
    .replace(wordRe('TC'), 'Thông cáo')
    .replace(wordRe('TB'), 'Thông báo')
    .replace(wordRe('HD'), 'Hướng dẫn')
    .replace(wordRe('KH'), 'Kế hoạch')
    .replace(wordRe('PA'), 'Phương án')
    .replace(new RegExp(`(?<![${VIET_CHARS}])(?<![${UPPER_VIET}]{2,}\\s+)ĐA(?!\\s+[${UPPER_VIET}]{2,})(?![${VIET_CHARS}])`, 'g'), 'Đề án')
    .replace(new RegExp(`(?<![${VIET_CHARS}])(?<![${UPPER_VIET}]{2,}\\s+)DA(?!\\s+[${UPPER_VIET}]{2,})(?![${VIET_CHARS}])`, 'g'), 'Dự án')
    .replace(wordRe('BC'), 'Báo cáo')
    .replace(wordRe('BB'), 'Biên bản')
    .replace(wordRe('HĐ'), 'Hợp đồng')
    .replace(wordRe('CĐ'), 'Công điện')
    .replace(wordRe('GM'), 'Giấy mời')
    .replace(wordRe('PG'), 'Phiếu gửi')
    .replace(wordRe('PC'), 'Phiếu chuyển')
    .replace(wordRe('PB'), 'Phiếu báo')
    .replace(wordRe('SY'), 'Sao y')
    .replace(wordRe('SL'), 'Sao lục')
    .replace(/\bVNe-?ID\b/gi, 'Vi En Ai đi')
    .replace(/\bvneid\b/gi, 'Vi En Ai đi')
    .replace(/\bTP\.?\s*Đà Nẵng\b/gi, 'Thành phố Đà Nẵng')
    .replace(/\bTP\.?\s*Huế\b/gi, 'Thành phố Huế')
    .replace(/\bTP\.?\s*Tam Kỳ\b/gi, 'Thành phố Tam Kỳ')
    .replace(/\bP\.?\s*Sơn Trà\b/gi, 'Phường Sơn Trà')
    .replace(/\bP\.?\s*Tam Kỳ\b/gi, 'Phường Tam Kỳ')
    .replace(/\bP\.?\s*Thuận Hóa\b/gi, 'Phường Thuận Hóa');

  // 5. Ensure letter "y" is read as vowel sound "i", never spelled out as "y dài"
  text = text.replace(new RegExp('(?<![' + VIET_CHARS + '])[Yy]\\s+tế(?![' + VIET_CHARS + '])', 'g'), 'i tế');
  text = text.replace(new RegExp('(?<![' + VIET_CHARS + '])[Yy](?![' + VIET_CHARS + '])', 'g'), 'i');

  // 6. Numbers and Currency normalization
  text = text
    // 01, 02, 03... ngày / tháng / phút / giờ (tránh nhầm số hiệu văn bản "04 năm 2020")
    .replace(/\b01\s+(ngày|tháng|năm(?!\s+\d{4})|phút|giờ|bản|lần)\b/gi, 'một $1')
    .replace(/\b02\s+(ngày|tháng|năm(?!\s+\d{4})|phút|giờ|bản|lần)\b/gi, 'hai $1')
    .replace(/\b03\s+(ngày|tháng|năm(?!\s+\d{4})|phút|giờ|bản|lần)\b/gi, 'ba $1')
    .replace(/\b04\s+(ngày|tháng|năm(?!\s+\d{4})|phút|giờ|bản|lần)\b/gi, 'bốn $1')
    .replace(/\b05\s+(ngày|tháng|năm(?!\s+\d{4})|phút|giờ|bản|lần)\b/gi, 'năm $1')
    .replace(/\b0([6-9])\s+(ngày|tháng|năm(?!\s+\d{4})|phút|giờ|bản|lần)\b/gi, '$1 $2')
    .replace(/\b0(\d)\s+đến\b/gi, '$1 đến')
    .replace(/\bđến\s+0(\d)\b/gi, 'đến $1')
    // Currency: 10.000 VNĐ, 20.000 VNĐ...
    .replace(/(\d+)\.000\s*(?:VNĐ|vnd|đ|đồng)?/gi, '$1 nghìn đồng')
    .replace(/\bVNĐ\b|\bVND\b/gi, 'đồng');

  // 7. Deduplicate repeated consecutive administrative phrases & words (e.g. "thủ tục Thủ tục", "từ từ 15", "UBND (Ủy ban nhân dân)")
  const DUP_PHRASES = '(?:thủ tục hành chính|văn bản quy phạm pháp luật|văn bản chỉ đạo điều hành|ủy ban thường vụ quốc hội|bộ văn hóa, thể thao và du lịch|bộ giáo dục và đào tạo|bộ khoa học và công nghệ|bộ nông nghiệp và môi trường|bộ dân tộc và tôn giáo|bộ kế hoạch và đầu tư|bộ lao động, thương binh và xã hội|viện kiểm sát nhân dân tối cao|viện kiểm sát nhân dân|tòa án nhân dân tối cao|tòa án nhân dân|ban chấp hành trung ương|thủ tướng chính phủ|phó thủ tướng chính phủ|ủy ban nhân dân|hội đồng nhân dân|căn cước công dân|bảo hiểm xã hội|bảo hiểm i tế|bảo hiểm thất nghiệp|trách nhiệm hữu hạn|hợp đồng lao động|bộ công thương|bộ chính trị|bộ tài chính|bộ xây dựng|bộ tư pháp|bộ ngoại giao|bộ công an|bộ quốc phòng|bộ nội vụ|bộ i tế|chính phủ|quốc hội|trung ương|chủ tịch|bộ trưởng|thứ trưởng|giám đốc|nghị định|thông tư|quyết định|nghị quyết|chỉ thị|thủ tục|hồ sơ|giấy tờ|lệ phí|chi phí|đăng ký|chứng thực|xác nhận|đồng chí|bảo hiểm|căn cước|trợ lý|tờ khai|bản chính|bản sao|thời hạn|thời gian|kết quả|bệnh viện|trạm i tế|ủy ban|miễn phí|bắt buộc|bước|bàn|ô|số|mã|trang|lần|ngày)';
  text = text
    // Collapse parenthetical glosses before turning parentheses into commas (e.g. "UBND (Ủy ban nhân dân)")
    .replace(new RegExp('(?<![' + VIET_CHARS + '])(' + DUP_PHRASES + ')\\s*\\(\\s*\\1\\s*\\)', 'gi'), '$1')
    // Clean up residual parentheses
    .replace(/[()]/g, ', ')
    .replace(new RegExp('(?<![' + VIET_CHARS + '])miễn\\s+phí\\s+lệ\\s+phí(?![' + VIET_CHARS + '])', 'gi'), 'miễn phí')
    .replace(new RegExp('(?<![' + VIET_CHARS + '])từ\\s+từ(?=\\s+(?:đủ\\s+)?\\d)', 'gi'), 'từ')
    .replace(new RegExp('(?<![' + VIET_CHARS + '])(' + DUP_PHRASES + ')\\s+\\1(?![' + VIET_CHARS + '])', 'gi'), '$1')
    // Run a second pass in case triple repetition occurred
    .replace(new RegExp('(?<![' + VIET_CHARS + '])(' + DUP_PHRASES + ')\\s+\\1(?![' + VIET_CHARS + '])', 'gi'), '$1')
    // Remove duplicate/stray punctuation and spaces
    .replace(/,\s*([.!?])/g, '$1')
    .replace(/,\s*,+/g, ',')
    .replace(/\s+,/g, ',')
    .replace(/,\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (dialectProfile) {
    text = localizeSpokenTextForDialect(text, dialectProfile);
  }

  return text;
};

/**
 * Finds the highest quality, most natural sounding Vietnamese voice available in the browser.
 * Prioritizes Microsoft Online (Natural) voices, Google Tiếng Việt, and Apple Enhanced voices.
 */
export const getVietnameseVoice = (): SpeechSynthesisVoice | null => {
  if (!isSpeechSynthesisSupported()) return null;
  
  let voices = cachedVoices;
  if (!voices || voices.length === 0) {
    try {
      voices = window.speechSynthesis.getVoices();
      cachedVoices = voices;
    } catch {
      voices = [];
    }
  }

  if (voices.length === 0) return null;

  // Filter Vietnamese voices
  const viVoices = voices.filter(v => 
    v.lang.toLowerCase().startsWith('vi') || 
    v.lang.toLowerCase().includes('vn') ||
    v.name.toLowerCase().includes('vietnam') ||
    v.name.toLowerCase().includes('vietnamese')
  );

  if (viVoices.length === 0) {
    // Do NOT force an English voice when no Vietnamese voice is installed — let browser pick best default for vi-VN
    return null;
  }

  // Rank 1: Microsoft Natural / Online voices (e.g. Microsoft HoaiMy Online (Natural) - Vietnamese)
  const naturalVoice = viVoices.find(v => 
    v.name.toLowerCase().includes('natural') || 
    v.name.toLowerCase().includes('online') ||
    v.name.toLowerCase().includes('neural')
  );
  if (naturalVoice) return naturalVoice;

  // Rank 2: Google Vietnamese (Google Tiếng Việt)
  const googleVoice = viVoices.find(v => v.name.toLowerCase().includes('google'));
  if (googleVoice) return googleVoice;

  // Rank 3: Apple Enhanced / Premium Vietnamese voice
  const appleEnhanced = viVoices.find(v => 
    v.name.toLowerCase().includes('enhanced') || 
    v.name.toLowerCase().includes('premium')
  );
  if (appleEnhanced) return appleEnhanced;

  // Rank 4: Any vi-VN voice
  const standardViVN = viVoices.find(v => v.lang.toLowerCase() === 'vi-vn');
  if (standardViVN) return standardViVN;

  return viVoices[0];
};

const cleanupGeminiAudio = () => {
  if (activePlaybackCancel) {
    const cancel = activePlaybackCancel;
    activePlaybackCancel = null;
    try {
      cancel();
    } catch {
      // Ignore cancel errors
    }
  }
  if (activeFetchController) {
    try {
      activeFetchController.abort();
    } catch {
      // Ignore abort errors
    }
    activeFetchController = null;
  }
  if (activeBufferSource) {
    try {
      activeBufferSource.onended = null;
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {
      // Ignore already-stopped source errors
    }
    activeBufferSource = null;
  }
  if (sharedAudioElement && !isUnlockingSilentElement) {
    try {
      sharedAudioElement.onended = null;
      sharedAudioElement.onerror = null;
      sharedAudioElement.pause();
    } catch {
      // Ignore cleanup errors
    }
  }
  if (activeObjectUrl) {
    try {
      URL.revokeObjectURL(activeObjectUrl);
    } catch {
      // Ignore revoke errors
    }
    activeObjectUrl = null;
  }
};

/**
 * Clears speech queue and halts all ongoing Gemini audio and browser speech synthesis immediately.
 */
export const stopSpeaking = () => {
  speechSessionId += 1;
  cleanupGeminiAudio();

  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
  }
  isQueuePlaying = false;
  speechQueue = [];
  activeUtterances = [];

  if (isSpeechSynthesisSupported()) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch (e) {
      console.warn('Error cancelling speech synthesis:', e);
    }
  }

  if (currentOnEndCallback) {
    const cb = currentOnEndCallback;
    currentOnEndCallback = null;
    currentOnErrorCallback = null;
    cb();
  }
};

/**
 * Splits long text into natural sentence-level chunks at punctuation boundaries (. ! ? ; \n).
 * This prevents the browser 15-second speech synthesis cutoff bug and produces
 * human-like pacing with natural breathing pauses between sentences.
 */
const splitIntoSentences = (text: string): string[] => {
  const normalized = text.replace(/([.!?;\n])\s+/g, '$1|');
  const rawParts = normalized.split('|');
  const sentences: string[] = [];

  for (let part of rawParts) {
    part = part.trim();
    if (!part) continue;

    // If a sentence is still unusually long (> 160 chars), break it at commas
    if (part.length > 160) {
      const subParts = part.split(/,\s+/);
      let buffer = '';
      for (const sub of subParts) {
        if ((buffer + ', ' + sub).length > 140) {
          if (buffer) sentences.push(buffer.trim());
          buffer = sub;
        } else {
          buffer = buffer ? `${buffer}, ${sub}` : sub;
        }
      }
      if (buffer.trim()) sentences.push(buffer.trim());
    } else {
      sentences.push(part);
    }
  }

  return sentences.length > 0 ? sentences : [text];
};

const splitIntoGeminiChunks = (text: string, firstMaxChars = 200, restMaxChars = 480): string[] => {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= firstMaxChars) return [trimmed];

  const sentences = splitIntoSentences(trimmed);
  const chunks: string[] = [];
  let buffer = '';

  for (const s of sentences) {
    const maxLen = chunks.length === 0 ? firstMaxChars : restMaxChars;
    if (!buffer) {
      buffer = s;
    } else if ((buffer + ' ' + s).length <= maxLen) {
      buffer = `${buffer} ${s}`;
    } else {
      chunks.push(buffer.trim());
      buffer = s;
    }
  }
  if (buffer.trim()) chunks.push(buffer.trim());
  return chunks.length > 0 ? chunks : [trimmed.slice(0, restMaxChars)];
};

const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

/**
 * Fallback manual RIFF/WAVE PCM16 decoder in case a strict WebView fails native decodeAudioData.
 */
const decodeWavPcm16Manually = (ctx: AudioContext, rawBuffer: ArrayBuffer): AudioBuffer | null => {
  try {
    const view = new DataView(rawBuffer);
    if (rawBuffer.byteLength < 44) return null;
    const tag = (offset: number) =>
      String.fromCharCode(
        view.getUint8(offset),
        view.getUint8(offset + 1),
        view.getUint8(offset + 2),
        view.getUint8(offset + 3)
      );
    if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return null;

    let offset = 12;
    let sampleRate = 24000;
    let channels = 1;
    let bitsPerSample = 16;
    let dataOffset = 0;
    let dataSize = 0;

    while (offset + 8 <= rawBuffer.byteLength) {
      const id = tag(offset);
      const size = view.getUint32(offset + 4, true);
      if (id === 'fmt ' && size >= 16) {
        channels = view.getUint16(offset + 10, true) || 1;
        sampleRate = view.getUint32(offset + 12, true) || 24000;
        bitsPerSample = view.getUint16(offset + 22, true) || 16;
      } else if (id === 'data') {
        dataOffset = offset + 8;
        dataSize = Math.min(size, rawBuffer.byteLength - dataOffset);
        break;
      }
      offset += 8 + size + (size % 2);
    }

    if (!dataOffset || dataSize <= 0 || bitsPerSample !== 16) return null;
    const frameCount = Math.floor(dataSize / (2 * channels));
    if (frameCount <= 0) return null;

    const audioBuffer = ctx.createBuffer(channels, frameCount, sampleRate);
    for (let ch = 0; ch < channels; ch++) {
      const out = audioBuffer.getChannelData(ch);
      for (let i = 0; i < frameCount; i++) {
        const sampleOffset = dataOffset + (i * channels + ch) * 2;
        out[i] = view.getInt16(sampleOffset, true) / 32768;
      }
    }
    return audioBuffer;
  } catch {
    return null;
  }
};

const fetchGeminiTtsAudioBuffer = async (
  chunkText: string,
  dialectProfile: DialectProfile | undefined,
  parentSignal: AbortSignal,
  timeoutMs: number
): Promise<ArrayBuffer> => {
  const cacheKey = `${dialectProfile || 'default'}::${chunkText}`;
  const cached = geminiAudioCache.get(cacheKey);
  if (cached) {
    // Refresh LRU order
    geminiAudioCache.delete(cacheKey);
    geminiAudioCache.set(cacheKey, cached);
    return cached;
  }

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);
  const onParentAbort = () => timeoutController.abort();
  parentSignal.addEventListener('abort', onParentAbort, { once: true });

  try {
    const res = await fetch('/api/gemini/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: chunkText,
        voice: 'Kore',
        dialectProfile: dialectProfile || 'danang'
      }),
      signal: timeoutController.signal
    });

    if (!res.ok) {
      let errCode = '';
      try {
        const errBody = await res.json();
        errCode = String(errBody?.code || '');
      } catch {
        // Ignore JSON parse errors
      }
      if (res.status === 429 || errCode === 'QUOTA_EXHAUSTED' || errCode === 'RATE_LIMITED') {
        geminiTtsCooldownUntil = Date.now() + 30 * 1000;
      } else if (
        res.status === 401 ||
        res.status === 403 ||
        res.status === 503 ||
        errCode === 'MISSING_API_KEY' ||
        errCode === 'API_KEY_INVALID'
      ) {
        geminiTtsCooldownUntil = Date.now() + 60 * 1000;
      }
      throw new Error(errCode || `HTTP_${res.status}`);
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('NON_JSON_RESPONSE');
    }

    const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
    if (!data?.audioBase64) {
      throw new Error('EMPTY_AUDIO');
    }

    const wavBuffer = base64ToArrayBuffer(data.audioBase64);
    if (geminiAudioCache.size >= MAX_GEMINI_CACHE_ITEMS) {
      const oldestKey = geminiAudioCache.keys().next().value;
      if (oldestKey) geminiAudioCache.delete(oldestKey);
    }
    geminiAudioCache.set(cacheKey, wavBuffer);
    return wavBuffer;
  } finally {
    clearTimeout(timeoutId);
    parentSignal.removeEventListener('abort', onParentAbort);
  }
};

const playViaAudioContext = async (
  rawWavBuffer: ArrayBuffer,
  playbackRate: number,
  mySession: number
): Promise<void> => {
  const AudioCtx = getAudioContextCtor();
  if (!AudioCtx) {
    throw new Error('NO_AUDIO_CONTEXT');
  }
  setPlaybackAudioSession();
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    await raceWithTimeout(sharedAudioCtx.resume(), 1500, 'AUDIO_CTX_RESUME_TIMEOUT');
  }
  if (mySession !== speechSessionId) return;
  if (sharedAudioCtx.state !== 'running') {
    throw new Error('AUDIO_CTX_NOT_RUNNING');
  }

  let audioBuffer: AudioBuffer | null = null;
  try {
    // Always pass a copy because decodeAudioData detaches the input ArrayBuffer
    audioBuffer = await sharedAudioCtx.decodeAudioData(rawWavBuffer.slice(0));
  } catch {
    audioBuffer = decodeWavPcm16Manually(sharedAudioCtx, rawWavBuffer);
  }

  if (!audioBuffer) {
    throw new Error('DECODE_FAILED');
  }
  if (mySession !== speechSessionId) return;

  const rate = Math.max(0.85, Math.min(1.2, playbackRate));
  const maxDurationMs = Math.max(3000, Math.ceil((audioBuffer.duration / rate + 3) * 1000));

  return new Promise<void>((resolve, reject) => {
    if (!sharedAudioCtx || mySession !== speechSessionId) {
      resolve();
      return;
    }

    const source = sharedAudioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.playbackRate.value = rate;
    source.connect(sharedAudioCtx.destination);
    activeBufferSource = source;

    let settled = false;
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;

    const finish = (err?: unknown) => {
      if (settled) return;
      settled = true;
      if (safetyTimer) {
        clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      source.onended = null;
      if (activeBufferSource === source) {
        activeBufferSource = null;
      }
      if (activePlaybackCancel === cancel) {
        activePlaybackCancel = null;
      }
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    };

    const cancel = () => {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // Ignore
      }
      finish();
    };
    activePlaybackCancel = cancel;

    safetyTimer = setTimeout(() => finish(), maxDurationMs);
    source.onended = () => finish();

    try {
      source.start(0);
    } catch (err) {
      finish(err);
    }
  });
};

const estimateWavDurationMs = (rawWavBuffer: ArrayBuffer, playbackRate: number): number => {
  try {
    if (rawWavBuffer.byteLength >= 44) {
      const view = new DataView(rawWavBuffer);
      const byteRate = view.getUint32(28, true);
      if (byteRate > 0) {
        const sec = (rawWavBuffer.byteLength - 44) / byteRate;
        return Math.max(4000, Math.ceil((sec / playbackRate + 4) * 1000));
      }
    }
  } catch {
    // Ignore
  }
  return 25000;
};

const playViaSharedAudioElement = (
  rawWavBuffer: ArrayBuffer,
  playbackRate: number,
  mySession: number
): Promise<void> => {
  return new Promise<void>((resolve, reject) => {
    if (mySession !== speechSessionId) {
      resolve();
      return;
    }

    const audio = ensureSharedAudioElement();
    if (!audio) {
      reject(new Error('NO_AUDIO_ELEMENT'));
      return;
    }

    setPlaybackAudioSession();
    isUnlockingSilentElement = false;

    if (activeObjectUrl) {
      try {
        URL.revokeObjectURL(activeObjectUrl);
      } catch {
        // Ignore
      }
      activeObjectUrl = null;
    }

    const rate = Math.max(0.85, Math.min(1.2, playbackRate));
    const blob = new Blob([rawWavBuffer], { type: 'audio/wav' });
    const objectUrl = URL.createObjectURL(blob);
    activeObjectUrl = objectUrl;
    audio.muted = false;
    audio.volume = 1;
    audio.src = objectUrl;
    audio.playbackRate = rate;
    if ('preservesPitch' in audio) {
      audio.preservesPitch = true;
    }

    let settled = false;
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;
    const maxDurationMs = estimateWavDurationMs(rawWavBuffer, rate);

    const finish = (err?: unknown) => {
      if (settled) return;
      settled = true;
      if (safetyTimer) {
        clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      audio.onended = null;
      audio.onerror = null;
      if (activePlaybackCancel === cancel) {
        activePlaybackCancel = null;
      }
      if (activeObjectUrl === objectUrl) {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // Ignore
        }
        activeObjectUrl = null;
      }
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    };

    const cancel = () => {
      try {
        audio.pause();
      } catch {
        // Ignore
      }
      finish();
    };
    activePlaybackCancel = cancel;

    safetyTimer = setTimeout(() => finish(), maxDurationMs);
    audio.onended = () => finish();
    audio.onerror = (e) => finish(e);

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          isAudioElementUnlocked = true;
        })
        .catch((err) => finish(err));
    }
  });
};

const playWavBuffer = async (
  rawWavBuffer: ArrayBuffer,
  playbackRate: number,
  mySession: number
): Promise<void> => {
  // On mobile (especially iOS Safari), prefer <audio playsinline> with audioSession="playback"
  // so spoken guidance plays out loud even when the hardware silent/mute switch is on.
  if (isMobileDevice()) {
    try {
      await playViaSharedAudioElement(rawWavBuffer, playbackRate, mySession);
      return;
    } catch (err) {
      if (mySession !== speechSessionId) return;
      console.warn('[TTS] Mobile HTMLAudioElement fallback to AudioContext:', err);
    }
    await playViaAudioContext(rawWavBuffer, playbackRate, mySession);
    return;
  }

  try {
    await playViaAudioContext(rawWavBuffer, playbackRate, mySession);
    return;
  } catch (err) {
    if (mySession !== speechSessionId) return;
    console.warn('[TTS] AudioContext playback fallback to HTMLAudioElement:', err);
  }
  await playViaSharedAudioElement(rawWavBuffer, playbackRate, mySession);
};

const playWithBrowserTts = (
  preparedText: string,
  speed: number,
  dialectProfile: DialectProfile | undefined,
  mySession: number,
  needsCancelDelay: boolean = false
) => {
  if (mySession !== speechSessionId) return;

  if (!isSpeechSynthesisSupported()) {
    console.warn('[TTS] Speech synthesis not supported in this browser.');
    const errCb = currentOnErrorCallback;
    currentOnEndCallback = null;
    currentOnErrorCallback = null;
    errCb?.('Trình duyệt không hỗ trợ đọc giọng nói');
    return;
  }

  lastSpeechEngine = 'browser-tts';
  const dialectConfig = getDialectConfig(dialectProfile);
  const sentences = splitIntoSentences(preparedText);
  if (sentences.length === 0) {
    const endCb = currentOnEndCallback;
    currentOnEndCallback = null;
    endCb?.();
    return;
  }

  speechQueue = [...sentences];
  isQueuePlaying = true;

  // Desktop Chromium keep-alive heartbeat ONLY (pause/resume breaks playback on iOS Safari & Android Chrome)
  if (heartbeatInterval) clearInterval(heartbeatInterval);
  if (!isMobileDevice()) {
    heartbeatInterval = setInterval(() => {
      if (isQueuePlaying && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        try {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        } catch {
          // Ignore
        }
      }
    }, 7000);
  }

  const finishQueue = () => {
    isQueuePlaying = false;
    if (heartbeatInterval) {
      clearInterval(heartbeatInterval);
      heartbeatInterval = null;
    }
    activeUtterances = [];
    const cb = currentOnEndCallback;
    currentOnEndCallback = null;
    currentOnErrorCallback = null;
    cb?.();
  };

  const playNext = () => {
    if (!isQueuePlaying || mySession !== speechSessionId) return;

    if (speechQueue.length === 0) {
      finishQueue();
      return;
    }

    const currentSentence = speechQueue.shift()!;
    const utterance = new SpeechSynthesisUtterance(currentSentence);
    utterance.lang = 'vi-VN';
    utterance.volume = 1;
    const effectiveRate = (speed || 0.9) * dialectConfig.ttsProsody.rateMultiplier;
    utterance.rate = Math.max(0.75, Math.min(1.2, effectiveRate));
    utterance.pitch = dialectConfig.ttsProsody.pitch;

    const voice = getVietnameseVoice();
    if (voice) {
      utterance.voice = voice;
    }

    activeUtterances.push(utterance);
    (window as any).__activeSpeechUtterance = utterance;

    let started = false;
    let done = false;
    let watchTimer: ReturnType<typeof setTimeout> | null = null;
    let maxTimer: ReturnType<typeof setTimeout> | null = null;

    const clearTimers = () => {
      if (watchTimer) {
        clearTimeout(watchTimer);
        watchTimer = null;
      }
      if (maxTimer) {
        clearTimeout(maxTimer);
        maxTimer = null;
      }
    };

    const advance = (delayMs: number) => {
      if (done) return;
      done = true;
      clearTimers();
      setTimeout(() => {
        if (isQueuePlaying && mySession === speechSessionId) {
          playNext();
        }
      }, delayMs);
    };

    utterance.onstart = () => {
      started = true;
      if (watchTimer) {
        clearTimeout(watchTimer);
        watchTimer = null;
      }
    };

    utterance.onend = () => advance(120);

    utterance.onerror = (e: any) => {
      console.warn('[TTS] Utterance error or interrupted:', e);
      if (e.error === 'interrupted' || e.error === 'canceled') {
        clearTimers();
        return;
      }
      advance(100);
    };

    // Guard against browsers silently blocking async speechSynthesis.speak() without firing onend/onerror
    watchTimer = setTimeout(() => {
      if (
        !started &&
        !done &&
        mySession === speechSessionId &&
        !window.speechSynthesis.speaking &&
        !window.speechSynthesis.pending
      ) {
        done = true;
        clearTimers();
        isQueuePlaying = false;
        if (heartbeatInterval) {
          clearInterval(heartbeatInterval);
          heartbeatInterval = null;
        }
        activeUtterances = [];
        const errCb = currentOnErrorCallback;
        currentOnEndCallback = null;
        currentOnErrorCallback = null;
        errCb?.('Trình duyệt đang chặn phát âm thanh tự động. Bác hãy bấm nút Nghe để phát.');
      }
    }, 2500);

    maxTimer = setTimeout(() => {
      if (!done && mySession === speechSessionId) {
        advance(60);
      }
    }, Math.max(8000, currentSentence.length * 160));

    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      clearTimers();
      console.error('[TTS] Error invoking speak:', err);
      const errCb = currentOnErrorCallback;
      currentOnEndCallback = null;
      currentOnErrorCallback = null;
      isQueuePlaying = false;
      errCb?.(err);
    }
  };

  const startQueue = async () => {
    if (cachedVoices.length === 0) {
      await waitForVoices(600);
    }
    if (!isQueuePlaying || mySession !== speechSessionId) return;
    playNext();
  };

  if (needsCancelDelay) {
    setTimeout(() => {
      if (isQueuePlaying && mySession === speechSessionId) {
        void startQueue();
      }
    }, 60);
  } else {
    void startQueue();
  }
};

/**
 * High-quality, robust Vietnamese speech synthesis.
 * Unlocks Web Audio & HTMLAudioElement (<audio playsinline>) synchronously on click,
 * plays Gemini AI TTS (/api/gemini/tts) reliably on both mobile (iOS Safari / Android)
 * and desktop, and seamlessly falls back to browser Web Speech Synthesis (TTS).
 */
export const speakText = (
  text: string, 
  speed: number = 0.9, 
  onStart?: () => void, 
  onEnd?: () => void,
  onError?: (err: any) => void,
  dialectProfile?: DialectProfile
) => {
  const wasBrowserActive =
    isSpeechSynthesisSupported() && (window.speechSynthesis.speaking || window.speechSynthesis.pending);

  // Stop any previous speech & reset queue
  stopSpeaking();

  // Synchronously unlock AudioContext and HTMLAudioElement while inside the user click gesture
  unlockAudioPlayback();

  const preparedText = prepareVietnameseSpokenText(text, dialectProfile);
  if (!preparedText) {
    onEnd?.();
    return;
  }

  const mySession = speechSessionId;
  currentOnEndCallback = onEnd || null;
  currentOnErrorCallback = onError || null;

  // Signal speech start immediately so UI controls switch to "Dừng đọc"
  onStart?.();

  const micElapsed = Date.now() - lastMicActiveAt;
  const micReleaseDelayMs = micElapsed >= 0 && micElapsed < 220 ? 220 - micElapsed : 0;

  const canTryGemini =
    typeof window !== 'undefined' &&
    typeof fetch === 'function' &&
    Date.now() >= geminiTtsCooldownUntil;

  if (!canTryGemini) {
    if (micReleaseDelayMs > 0) {
      setTimeout(() => {
        if (mySession === speechSessionId) {
          setPlaybackAudioSession();
          playWithBrowserTts(preparedText, speed, dialectProfile, mySession, wasBrowserActive);
        }
      }, micReleaseDelayMs);
    } else {
      playWithBrowserTts(preparedText, speed, dialectProfile, mySession, wasBrowserActive);
    }
    return;
  }

  const controller = new AbortController();
  activeFetchController = controller;
  // Compact chunks for fast voice start (~1.8-2.5s) and reliable mobile delivery
  const chunks = splitIntoGeminiChunks(preparedText, 150, 280);
  // Gemini TTS style already speaks calmly for seniors; map default 0.9 -> natural 1.0x pitch-perfect speed
  const geminiPlaybackRate = Math.max(0.85, Math.min(1.2, (speed || 0.9) / 0.9));

  (async () => {
    try {
      let nextPromise: Promise<ArrayBuffer> | null = fetchGeminiTtsAudioBuffer(
        chunks[0],
        dialectProfile,
        controller.signal,
        10000
      );

      for (let i = 0; i < chunks.length; i++) {
        if (mySession !== speechSessionId) return;

        const currentPromise =
          nextPromise ||
          fetchGeminiTtsAudioBuffer(chunks[i], dialectProfile, controller.signal, 15000);
        nextPromise = null;

        let wavBuffer: ArrayBuffer;
        try {
          wavBuffer = await currentPromise;
        } catch (err) {
          if (mySession !== speechSessionId) return;
          console.warn('[TTS] Gemini TTS unavailable, falling back to browser TTS:', err);
          cleanupGeminiAudio();
          const remaining = chunks.slice(i).join(' ');
          playWithBrowserTts(remaining, speed, dialectProfile, mySession, false);
          return;
        }

        if (mySession !== speechSessionId) return;

        // Wait for mic audio session to finish releasing before starting speaker playback
        const elapsedSinceMic = Date.now() - lastMicActiveAt;
        if (elapsedSinceMic >= 0 && elapsedSinceMic < 220) {
          await new Promise<void>((r) => setTimeout(r, 220 - elapsedSinceMic));
          if (mySession !== speechSessionId) return;
        }
        setPlaybackAudioSession();

        // Prefetch next chunk in parallel while playing the current chunk
        if (i + 1 < chunks.length && Date.now() >= geminiTtsCooldownUntil) {
          nextPromise = fetchGeminiTtsAudioBuffer(
            chunks[i + 1],
            dialectProfile,
            controller.signal,
            15000
          );
          nextPromise.catch(() => {
            // Handled when awaited in next iteration
          });
        }

        lastSpeechEngine = 'gemini-tts';
        try {
          await playWavBuffer(wavBuffer, geminiPlaybackRate, mySession);
        } catch (err) {
          if (mySession !== speechSessionId) return;
          console.warn('[TTS] Gemini audio playback failed, falling back to browser TTS:', err);
          cleanupGeminiAudio();
          const remaining = chunks.slice(i).join(' ');
          playWithBrowserTts(remaining, speed, dialectProfile, mySession, false);
          return;
        }
      }

      if (mySession !== speechSessionId) return;
      cleanupGeminiAudio();
      const cb = currentOnEndCallback;
      currentOnEndCallback = null;
      currentOnErrorCallback = null;
      cb?.();
    } catch (unexpectedErr) {
      if (mySession !== speechSessionId) return;
      console.error('[TTS] Unexpected playback error:', unexpectedErr);
      cleanupGeminiAudio();
      const errCb = currentOnErrorCallback;
      currentOnEndCallback = null;
      currentOnErrorCallback = null;
      errCb?.('Không thể phát âm thanh hướng dẫn. Bác hãy bấm nút Nghe để thử lại.');
    }
  })();
};

// Normalize Vietnamese string for robust fuzzy matching
export const removeVietnameseTones = (str: string): string => {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
};

export interface VoiceRecognitionHandlers {
  onResult: (transcript: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
}

export class VoiceRecognizer {
  private recognition: any = null;
  private isListening: boolean = false;

  constructor(private handlers: VoiceRecognitionHandlers) {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.lang = 'vi-VN';
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.maxAlternatives = 3;

        this.recognition.onstart = () => {
          this.isListening = true;
          lastMicActiveAt = Date.now();
          this.handlers.onStart?.();
        };

        this.recognition.onresult = (event: any) => {
          let interimTranscript = '';
          let finalTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }

          if (finalTranscript) {
            lastMicActiveAt = Date.now();
            this.handlers.onResult(finalTranscript.trim(), true);
          } else if (interimTranscript) {
            this.handlers.onResult(interimTranscript.trim(), false);
          }
        };

        this.recognition.onerror = (event: any) => {
          this.isListening = false;
          lastMicActiveAt = Date.now();
          setPlaybackAudioSession();
          let errorMessage = 'Không nhận diện được giọng nói';
          if (event.error === 'not-allowed') {
            errorMessage = 'Vui lòng cho phép truy cập micro để thu âm';
          } else if (event.error === 'no-speech') {
            errorMessage = 'Chưa nghe thấy giọng nói, xin thử lại';
          }
          this.handlers.onError?.(errorMessage);
        };

        this.recognition.onend = () => {
          this.isListening = false;
          lastMicActiveAt = Date.now();
          setPlaybackAudioSession();
          this.handlers.onEnd?.();
        };
      }
    }
  }

  public start() {
    if (!this.recognition) {
      this.handlers.onError?.('Trình duyệt chưa hỗ trợ nhận diện giọng nói trực tiếp');
      return;
    }
    if (this.isListening) return;

    try {
      this.recognition.start();
    } catch (e) {
      console.warn('Error starting recognition:', e);
    }
  }

  public stop() {
    if (this.recognition && this.isListening) {
      try {
        lastMicActiveAt = Date.now();
        this.recognition.stop();
        setPlaybackAudioSession();
      } catch (e) {
        console.warn('Error stopping recognition:', e);
      }
    }
  }
}
