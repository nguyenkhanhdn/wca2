import { PublicService, Counter, Officer, Ward } from '../types';
import { SAMPLE_FORMS_BY_SERVICE } from '../data/sampleForms';
import { removeVietnameseTones } from './speech';
import {
  normalizeRegionalDialectForSearch,
  localizeSpokenTextForDialect,
  getDialectConfig
} from '../data/regionalDialects';

export type QuestionFocus = 'general' | 'forms' | 'fee_duration' | 'steps' | 'legal' | 'counter' | 'faq';

export interface StructuredCitizenAnswer {
  answer: string;
  spokenSummary: string;
  matchedServiceId: string;
  counterInfo: string;
  requiredFormsAndDocs: string[];
  stepByStepGuide: string[];
  feeAndDuration: string;
  legalRegulations: string[];
  followUpSuggestions: string[];
}

export interface AIAnalysisResult {
  service: PublicService | null;
  counter: Counter | null;
  officer: Officer | null;
  spokenResponse: string;
  isConfirmation: boolean;
  handledLocally: boolean;
  shouldUseGemini: boolean;
  focus: QuestionFocus;
  structuredAnswer: StructuredCitizenAnswer;
  suggestedQuestions: string[];
}

const GENERIC_STOPWORDS = new Set([
  'le', 'phi', 'bieu', 'bao', 'nhieu', 'tien', 'mat', 'lau', 'ngay', 'thoi', 'han',
  'hoan', 'thanh', 'giay', 'to', 'ho', 'so', 'mau', 'don', 'khai', 'lam', 'sao',
  'nhu', 'the', 'nao', 'can', 'gi', 'cho', 'cua', 'nay', 'thu', 'tuc', 'nop',
  'dau', 'ban', 'xin', 'hoi', 've', 'va', 'hoac', 'hay', 'duoc', 'khong', 'co',
  'phai', 'cach', 'thuc', 'cac', 'buoc', 'quy', 'trinh', 'dinh', 'cu', 'phap',
  'ly', 'nguoi', 'muon', 'biet', 'chi', 'gium', 'chau', 'bac', 'em', 'anh', 'voi',
  'trong', 'tai', 'phuong', 'ubnd', 'tra', 'ket', 'qua', 'la', 'het', 'nhung'
]);

const CONFIRMATION_KEYWORDS = [
  'da ro', 'da hieu', 'hieu roi', 'cam on', 'cam on chau', 'cam on con', 'cam on em',
  'biet roi', 'duoc roi', 'xong roi', 'khong can nua', 'thoi duoc roi', 'dang roi'
];

// Các thủ tục thuần túy thuộc thẩm quyền cơ quan khác / ngoài danh mục 15 thủ tục tại phường
const EXTERNAL_PROCEDURE_PATTERNS = [
  'cap so do', 'lam so do', 'so hong', 'sang ten dat', 'tach thua',
  'bien dong dat dai', 'chuyen muc dich su dung dat', 'giay chung nhan quyen su dung dat',
  'lam can cuoc', 'cap can cuoc', 'doi can cuoc', 'cap lai cccd', 'lam the cccd', 'lam cccd',
  'lam the can cuoc', 'cap the can cuoc', 'doi the can cuoc', 'cap lai the can cuoc',
  'ho chieu', 'passport', 'visa', 'xuat nhap canh',
  'bang lai xe', 'giay phep lai xe', 'dang ky xe', 'bien so xe', 'sang ten xe',
  'dang ky tam tru', 'lam tam tru', 'xin tam tru', 'dang ky thuong tru', 'tach ho khau', 'nhap khau',
  'xac nhan cu tru', 'xac nhan thong tin cu tru',
  'ly lich tu phap', 'bao hiem that nghiep', 'tro cap that nghiep', 'thai san', 'che do om dau',
  'thue thu nhap', 'quyet toan thue', 'thanh lap cong ty', 'khoi kien', 'toa an'
];

// Từ khóa biểu thị người dân CHỦ ĐÍCH hỏi thêm tình huống ngoại lệ/ngoài quy định chuẩn đã lưu
const EXPLICIT_OUTSIDE_SYSTEM_PATTERNS = [
  'ngoai quy dinh', 'ngoai danh muc', 'ngoai he thong', 'ngoai thu tuc'
];

const EXTRA_OUT_OF_SYSTEM_PATTERNS = [
  ...EXPLICIT_OUTSIDE_SYSTEM_PATTERNS,
  'truong hop dac biet', 'ngoai le', 'chua ket hon', 'chua dang ky ket hon',
  'khong co giay chung sinh', 'mat giay chung sinh', 'mat ban chinh',
  'nguoi nuoc ngoai', 'yeu to nuoc ngoai', 'uy quyen tu xa',
  'ly than', 'tai san chung', 'tai san rieng', 'tranh chap'
];

function cleanOfficerTitle(officerName?: string): string {
  return (officerName || 'Cán bộ tiếp nhận').replace(/\bĐ\/c\.?\s*/i, 'đồng chí ');
}

function cleanServiceName(name: string): string {
  return name.replace(/^thủ\s+tục\s+/i, '').trim();
}

function formatNumberRangesForSpeech(text: string): string {
  return text.replace(/(\d+)\s*[-–]\s*(\d+)/g, 'từ $1 đến $2');
}

function detectQuestionFocus(normQuery: string): QuestionFocus {
  if (/(mau don|form|to khai|bieu mau|mau gi|giay to|ho so|mang gi|chuan bi gi)/.test(normQuery)) {
    return 'forms';
  }
  if (/(bieu phi|le phi|muc thu|bao nhieu tien|mat phi|mien phi|bao lau|may ngay|thoi han|hoan thanh)/.test(normQuery)) {
    return 'fee_duration';
  }
  if (/(o dau|o nao|ban nao|ban so|ai tiep nhan|can bo nao|gap ai|noi nao|quay nao)/.test(normQuery)) {
    return 'counter';
  }
  if (/(tra ket qua|nhan ket qua)/.test(normQuery)) {
    return 'fee_duration';
  }
  if (/(cach thuc|cac buoc|quy trinh|lam sao|nhu the nao|truc tuyen|online)/.test(normQuery)) {
    return 'steps';
  }
  if (/(quy dinh|can cu|phap ly|luat|nghi dinh|thong tu|quyet dinh)/.test(normQuery)) {
    return 'legal';
  }
  return 'general';
}

function hasBuiltInWardAnchor(normQuery: string, services: PublicService[]): boolean {
  if (
    /(khai sinh|sinh con|chau moi sinh|ket hon|lay vo|lay chong|khai tu|nguoi mat|qua doi|mai tang|bao tu|chung thuc|sao y|cong chung|chu ky|so yeu ly lich|uy quyen|xac nhan hon nhan|tinh trang hon nhan|doc than|ton giao|tin nguong|le hoi|ho kinh doanh|mo quan|tap hoa|an toan thuc pham|attp|ve sinh thuc pham|70 tuoi|75 tuoi|80 tuoi|nguoi gia|nguoi cao tuoi|tro cap xa hoi|huu tri|luong huu|nghi huu|so huu|tien huu|bao hiem xa hoi|bhxh|vssid|khuyet tat|tan tat|da cam|hoc phi|mien giam|thuoc la|ban le ruou|ban ruou|ruou bia|vneid|vi en ai di|dinh danh muc 2|dinh danh dien tu|nop ho so truc tuyen|dich vu cong truc tuyen)/.test(
      normQuery
    )
  ) {
    return true;
  }
  return services.some((s) => s.code && normQuery.includes(s.code.toLowerCase()));
}

function isExplicitExternalProcedure(normQuery: string, services: PublicService[]): boolean {
  // Nếu có từ khóa thủ tục có sẵn trong 15 thủ tục tại phường thì ưu tiên tra cứu trong hệ thống
  if (hasBuiltInWardAnchor(normQuery, services)) {
    // Chỉ coi là ngoài phường nếu hỏi thuần túy thủ tục của Công an / Văn phòng Đăng ký đất đai
    // mà không gắn với cài VNeID / chứng thực / khai sinh / kết hôn / hưu trí / hộ kinh doanh...
    const hasStrictExternalOnly =
      /(cap so do|lam so do|sang ten dat|tach thua|bien dong dat dai|lam can cuoc|cap can cuoc|doi can cuoc|cap lai cccd|lam the cccd|lam the can cuoc|cap the can cuoc|doi the can cuoc|ho chieu|passport|bang lai xe|giay phep lai xe)/.test(
        normQuery
      ) &&
      !/(khai sinh|ket hon|khai tu|chung thuc|sao y|cong chung|chu ky|xac nhan hon nhan|doc than|ton giao|ho kinh doanh|an toan thuc pham|nguoi cao tuoi|huu tri|luong huu|khuyet tat|hoc phi|thuoc la|ban le ruou)/.test(
        normQuery
      );
    return hasStrictExternalOnly;
  }

  return (
    EXTERNAL_PROCEDURE_PATTERNS.some((p) => normQuery.includes(p)) ||
    /\b(so do|the can cuoc|thuong tru|tam tru|ly hon|thua ke|di chuc)\b/.test(normQuery)
  );
}

function scoreServiceMatch(normQuery: string, tokens: string[], srv: PublicService): number {
  let score = 0;
  const baseId = srv.templateServiceId || srv.id;
  const normName = removeVietnameseTones(srv.name);
  const normSummary = removeVietnameseTones(srv.summary);
  const normKeywords = srv.searchKeywords.map((k) => removeVietnameseTones(k)).join(' ');
  const normDocs = srv.requiredDocuments.map((d) => removeVietnameseTones(d.name)).join(' ');
  const code = srv.code.toLowerCase();

  if (normQuery.length >= 4 && normName.includes(normQuery)) score += 45;
  if (normQuery.length >= 4 && normKeywords.includes(normQuery)) score += 35;
  if (normQuery.length >= 6 && normSummary.includes(normQuery)) score += 20;
  if (code && normQuery.includes(code)) score += 60;

  tokens.forEach((tok) => {
    if (normName.includes(tok)) score += 6;
    if (normKeywords.includes(tok)) score += 5;
    if (normSummary.includes(tok)) score += 2;
    if (normDocs.includes(tok)) score += 1;
  });

  // Semantic mappings đầy đủ cho toàn bộ thủ tục chuẩn và 18 DVC Quốc gia trực tuyến (hỗ trợ cả ID địa phương thông qua templateServiceId)
  if (/(khai sinh|khai sanh|sinh con|chau moi sinh|giay khai sinh|lam khai sinh|giay chung sinh)/.test(normQuery) && baseId === 'srv-khai-sinh') score += 65;
  if (/(dang ky khai sinh|khai sinh don le|chi lam giay khai sinh)/.test(normQuery) && baseId === 'srv-dang-ky-khai-sinh-don-le') score += 68;
  if (/(ket hon|lay vo|lay chong|dang ky ket hon|hon thu)/.test(normQuery) && baseId === 'srv-ket-hon') score += 65;
  if (/(khai tu|nguoi mat|nguoi chet|qua doi|mai tang|chung tu|bao tu|xoa thuong tru)/.test(normQuery) && baseId === 'srv-khai-tu') score += 65;
  if (/(khai tu don le|dang ky khai tu)/.test(normQuery) && baseId === 'srv-dang-ky-khai-tu-don-le') score += 68;
  if (/(cong chung|sao y|sao i|photo cong chung|chung thuc ban sao|ban sao tu ban chinh|chung tho)/.test(normQuery) && baseId === 'srv-chung-thuc-ban-sao') score += 65;
  if (/(chu ky|so yeu ly lich|uy quyen|chung thuc chu ky|giay cam ket)/.test(normQuery) && baseId === 'srv-chung-thuc-chu-ky') score += 70;
  if (/(doc than|tinh trang hon nhan|xac nhan hon nhan)/.test(normQuery) && baseId === 'srv-xac-nhan-hon-nhan') score += 65;
  if (/(trich luc|ban sao giay khai sinh|cap lai giay khai sinh|ban sao ho tich)/.test(normQuery) && baseId === 'srv-cap-ban-sao-trich-luc') score += 70;
  if (/(thuong tru|nhap khau|chuyen ho khau|dang ky thuong tru)/.test(normQuery) && baseId === 'srv-dang-ky-thuong-tru') score += 70;
  if (/(tam tru|o tro|thue tro|dang ky tam tru)/.test(normQuery) && baseId === 'srv-dang-ky-tam-tru') score += 70;
  if (/(luu tru|thong bao luu tru|khach ngu lai)/.test(normQuery) && baseId === 'srv-thong-bao-luu-tru') score += 70;
  if (/(xac nhan cu tru|ct07|thong tin ve cu tru|giay xac nhan cu tru)/.test(normQuery) && baseId === 'srv-xac-nhan-cu-tru') score += 72;
  if (/(the can cuoc|can cuoc 14 tuoi|lam can cuoc|cap can cuoc)/.test(normQuery) && baseId === 'srv-cap-the-can-cuoc-14') score += 68;
  if (/(cap doi the can cuoc|doi can cuoc|doi cccd|gia han can cuoc)/.test(normQuery) && baseId === 'srv-cap-doi-the-can-cuoc') score += 72;
  if (/(ho chieu|passport|xuat nhap canh)/.test(normQuery) && baseId === 'srv-cap-ho-chieu') score += 72;
  if (/(bien so xe|dang ky xe|bam bien so|giao thong)/.test(normQuery) && baseId === 'srv-dang-ky-bien-so-xe') score += 70;
  if (/(ly lich tu phap|phieu so 1|phieu so 2)/.test(normQuery) && baseId === 'srv-ly-lich-tu-phap') score += 72;
  if (/(that nghiep|bao hiem that nghiep|tro cap that nghiep|nghi viec)/.test(normQuery) && baseId === 'srv-tro-cap-that-nghiep') score += 72;
  if (/(ton giao|tin nguong|le hoi|sinh hoat tap trung|chua|nha tho)/.test(normQuery) && baseId === 'srv-ton-giao-sinh-hoat') score += 65;
  if (/(ho kinh doanh|mo quan|tap hoa|buon ban|cua hang|kinh doanh ca the|giay phep kinh doanh|dang ky kinh doanh)/.test(normQuery) && baseId === 'srv-ho-kinh-doanh-moi') score += 65;
  if (/(an toan thuc pham|attp|ve sinh quan an|ve sinh thuc pham|bep an|du dieu kien an toan)/.test(normQuery) && baseId === 'srv-an-toan-thuc-pham') score += 65;
  if (/(70 tuoi|75 tuoi|80 tuoi|nguoi gia|nguoi cao tuoi|tro cap xa hoi|tien gia)/.test(normQuery) && baseId === 'srv-tro-cap-nguoi-cao-tuoi') score += 70;
  if (/(huu tri|luong huu|che do huu tri|tro cap huu tri|nghi huu|so huu|tien huu|bao hiem xa hoi|bhxh|vssid|tuat)/.test(normQuery) && baseId === 'srv-huu-tri') {
    score += /(chu ky|uy quyen)/.test(normQuery) ? 20 : 75;
  }
  if (/(khuyet tat|tan tat|da cam|muc do khuyet tat|giam dinh y khoa)/.test(normQuery) && baseId === 'srv-tro-cap-khuyet-tat') score += 65;
  if (/(hoc phi|mien giam|sinh vien|chi phi hoc tap|ho ngheo di hoc)/.test(normQuery) && baseId === 'srv-mien-giam-hoc-phi') score += 65;
  if (/(thuoc la|ban le ruou|ban ruou|ruou bia|do uong co con)/.test(normQuery) && baseId === 'srv-ban-le-thuoc-la-ruou') score += 65;
  if (/(vneid|vi en ai di|dinh danh muc 2|dinh danh dien tu|cai dat vneid|kich hoat vneid|nop ho so online|nop truc tuyen|dich vu cong truc tuyen|tro giup so)/.test(normQuery) && baseId === 'srv-ho-tro-vneid-dvc') score += 55;

  return score;
}

function findMatchingFaq(
  normQuery: string,
  services: PublicService[]
): { service: PublicService; question: string; answer: string } | null {
  const queryTokens = normQuery.split(/\s+/).filter((t) => t.length > 1 && !GENERIC_STOPWORDS.has(t));
  if (queryTokens.length < 2) return null;

  let best: { service: PublicService; question: string; answer: string; ratio: number } | null = null;

  for (const srv of services) {
    if (!srv.faq || srv.faq.length === 0) continue;
    for (const item of srv.faq) {
      const normFaqQ = removeVietnameseTones(item.question);
      if (normFaqQ === normQuery || (normQuery.length > 10 && normFaqQ.includes(normQuery))) {
        return { service: srv, question: item.question, answer: item.answer };
      }
      const faqTokens = normFaqQ.split(/\s+/).filter((t) => t.length > 1 && !GENERIC_STOPWORDS.has(t));
      if (faqTokens.length === 0) continue;
      const overlap = queryTokens.filter((t) => faqTokens.includes(t)).length;
      const ratio = overlap / Math.max(faqTokens.length, queryTokens.length);
      if (overlap >= 3 && ratio >= 0.55 && (!best || ratio > best.ratio)) {
        best = { service: srv, question: item.question, answer: item.answer, ratio };
      }
    }
  }

  return best ? { service: best.service, question: best.question, answer: best.answer } : null;
}

function buildStructuredFromService(
  srv: PublicService,
  counters: Counter[],
  officers: Officer[],
  ward: Ward,
  focus: QuestionFocus,
  faqOverride?: { question: string; answer: string }
): {
  counter: Counter | null;
  officer: Officer | null;
  structured: StructuredCitizenAnswer;
} {
  const matchedCounter = counters.find((c) => c.id === srv.counterId) || counters[0] || null;
  const matchedOfficer = matchedCounter
    ? officers.find((o) => o.counterId === matchedCounter.id) ||
      officers.find((o) => o.name === matchedCounter.officerName) ||
      null
    : null;
  const guideCounter = counters.find((c) => c.id.endsWith('guide')) || null;
  const guideOfficerLabel = guideCounter?.officerName
    ? cleanOfficerTitle(guideCounter.officerName)
    : ward.supportOfficer;

  const cleanName = cleanServiceName(srv.name);
  const spokenOfficer = cleanOfficerTitle(matchedCounter?.officerName);
  const counterLabel = matchedCounter
    ? `${matchedCounter.code}, Bàn số ${matchedCounter.positionNumber}`
    : 'Bộ phận Một cửa';

  const formKey = srv.templateServiceId || srv.id;
  const sampleTemplate = SAMPLE_FORMS_BY_SERVICE[formKey];
  const docs = srv.requiredDocuments.map((d) => {
    const formTag = d.sampleFormName ? ` (Mẫu: ${d.sampleFormName})` : '';
    const reqTag = d.isRequired ? 'Bắt buộc' : 'Tùy trường hợp';
    const origTag = d.isOriginal ? 'Mang bản chính' : 'Bản sao/photo';
    return `${d.name}${formTag} [${reqTag}, ${origTag}]${d.note ? ` — ${d.note}` : ''}`;
  });

  if (sampleTemplate) {
    docs.push(
      `Biểu mẫu quy định trong hệ thống: ${sampleTemplate.title} (${sampleTemplate.officialFormRef || sampleTemplate.formCode}) — Bác có thể bấm "In mẫu tờ khai chuẩn" ngay bên dưới hoặc nhận mẫu miễn phí tại Quầy Hướng dẫn (${guideOfficerLabel}).`
    );
  }

  const steps = srv.steps.map(
    (st) => `Bước ${st.stepNumber}: ${st.title} — ${st.description}`
  );
  const legalRegs = srv.legalBasis && srv.legalBasis.length > 0
    ? srv.legalBasis
    : [`Theo quy định hiện hành tại Bộ phận Một cửa UBND ${ward.name}`];

  const feeSpoken = formatNumberRangesForSpeech(srv.fee);
  const durationSpoken = formatNumberRangesForSpeech(srv.processingDuration);
  const topDocs = srv.requiredDocuments.slice(0, 3).map((d) => d.name).join(', ');
  const formsList = srv.requiredDocuments
    .map((d) => d.sampleFormName)
    .filter((x): x is string => Boolean(x));

  let answer = '';
  let spokenSummary = '';

  if (faqOverride) {
    answer = `Dạ thưa Bác, theo thông tin giải đáp trong hệ thống cho thủ tục ${cleanName}: ${faqOverride.answer} Thủ tục này tiếp nhận tại ${counterLabel} gặp ${spokenOfficer}, thời hạn giải quyết ${durationSpoken}, mức phí là ${feeSpoken}.`;
    spokenSummary = `${faqOverride.answer} Bác nộp hồ sơ tại ${counterLabel} gặp ${spokenOfficer}.`;
  } else if (focus === 'forms') {
    const formDesc = formsList.length > 0
      ? formsList.join('; ')
      : sampleTemplate
        ? `${sampleTemplate.title} (${sampleTemplate.officialFormRef || sampleTemplate.formCode})`
        : 'cán bộ lập phiếu điện tử trực tiếp trên hệ thống';
    answer = `Dạ thưa Bác, hồ sơ giấy tờ cho thủ tục ${cleanName} gồm: ${topDocs || 'CCCD gắn chip'}. Biểu mẫu sử dụng: ${formDesc}. Bác không cần lo tìm mẫu bên ngoài: có thể bấm nút In mẫu tờ khai chuẩn ngay trên màn hình hoặc đến Quầy Hướng dẫn (${guideOfficerLabel}) để được phát mẫu và viết hộ miễn phí, sau đó nộp tại ${counterLabel} gặp ${spokenOfficer} ạ.`;
    spokenSummary = `Thủ tục ${cleanName} dùng biểu mẫu ${formDesc} và cần chuẩn bị ${topDocs}. Nộp tại ${counterLabel} gặp ${spokenOfficer}.`;
  } else if (focus === 'fee_duration') {
    const feePhrase = /^miễn\s+phí/i.test(feeSpoken.trim())
      ? `${feeSpoken.charAt(0).toLowerCase() + feeSpoken.slice(1)}`
      : `mức phí là ${feeSpoken}`;
    answer = `Dạ thưa Bác, theo biểu phí và thời hạn niêm yết trong hệ thống cho thủ tục ${cleanName}: thời gian hoàn thành là ${durationSpoken}, ${feePhrase}. Bác nộp hồ sơ tại ${counterLabel} gặp ${spokenOfficer} ạ.`;
    spokenSummary = `Thủ tục ${cleanName} có thời gian hoàn thành ${durationSpoken}, ${feePhrase}, tiếp nhận tại ${counterLabel}.`;
  } else if (focus === 'steps') {
    const stepBrief = srv.steps.slice(0, 3).map((s) => `Bước ${s.stepNumber}: ${s.title}`).join('; ');
    answer = `Dạ thưa Bác, quy trình thực hiện thủ tục ${cleanName} gồm các bước: ${formatNumberRangesForSpeech(stepBrief)}. Thời gian giải quyết ${durationSpoken}, mức phí ${feeSpoken}. Bác đến ${counterLabel} gặp ${spokenOfficer} để được tiếp nhận ạ.`;
    spokenSummary = `Quy trình ${cleanName}: ${formatNumberRangesForSpeech(stepBrief)}. Nộp tại ${counterLabel}.`;
  } else if (focus === 'legal') {
    const legalBrief = legalRegs.join('; ');
    answer = `Dạ thưa Bác, thủ tục ${cleanName} trong hệ thống được thực hiện căn cứ theo các quy định: ${legalBrief}. Nơi tiếp nhận là ${counterLabel} gặp ${spokenOfficer}, thời hạn ${durationSpoken}, lệ phí ${feeSpoken}.`;
    spokenSummary = `Thủ tục ${cleanName} thực hiện theo ${legalRegs[0]}.`;
  } else if (focus === 'counter') {
    answer = `Dạ thưa Bác, thủ tục ${cleanName} được tiếp nhận trực tiếp tại ${counterLabel}, do ${spokenOfficer} phụ trách${matchedOfficer?.phone ? ` (số điện thoại bàn ${matchedOfficer.phone})` : ''}. Thời hạn giải quyết ${durationSpoken}, lệ phí ${feeSpoken}.`;
    spokenSummary = `Bác đến ${counterLabel} gặp ${spokenOfficer} để làm thủ tục ${cleanName} ạ.`;
  } else {
    const feePhrase = /^miễn\s+phí/i.test(feeSpoken.trim())
      ? `và được ${feeSpoken.charAt(0).toLowerCase() + feeSpoken.slice(1)}`
      : `, lệ phí là ${feeSpoken}`;
    answer = `Dạ thưa Bác! Thủ tục ${cleanName} tiếp nhận tại ${counterLabel} gặp ${spokenOfficer}. Thời gian hoàn thành là ${durationSpoken} ${feePhrase}. Giấy tờ chính cần mang theo gồm: ${topDocs}. Bác có thể bấm nút In mẫu tờ khai chuẩn hoặc Xem chi tiết ngay bên dưới ạ.`;
    spokenSummary = `Thủ tục ${cleanName} nộp tại ${counterLabel} gặp ${spokenOfficer}. Thời gian ${durationSpoken}, ${feeSpoken}.`;
  }

  answer = localizeSpokenTextForDialect(answer, ward.dialectProfile);
  spokenSummary = localizeSpokenTextForDialect(spokenSummary, ward.dialectProfile);

  return {
    counter: matchedCounter,
    officer: matchedOfficer,
    structured: {
      answer,
      spokenSummary,
      matchedServiceId: srv.id,
      counterInfo: matchedCounter
        ? `${matchedCounter.code} · Bàn số ${matchedCounter.positionNumber} — ${cleanOfficerTitle(matchedCounter.officerName)}`
        : `Bộ phận Một cửa UBND ${ward.name}`,
      requiredFormsAndDocs: docs,
      stepByStepGuide: steps,
      feeAndDuration: `Biểu phí: ${srv.fee} · Thời gian hoàn thành: ${srv.processingDuration}`,
      legalRegulations: legalRegs,
      followUpSuggestions: [
        `Hồ sơ giấy tờ & mẫu đơn của ${cleanName}?`,
        `Thời gian hoàn thành & biểu phí ${cleanName}?`,
        `Quy trình các bước thực hiện ${cleanName}?`
      ]
    }
  };
}

export const analyzeCitizenSpeech = (
  queryText: string,
  services: PublicService[],
  counters: Counter[],
  officers: Officer[],
  ward: Ward,
  activeServiceId?: string
): AIAnalysisResult => {
  const normQuery = normalizeRegionalDialectForSearch(queryText, ward.dialectProfile);
  const dialectCfg = getDialectConfig(ward.dialectProfile);
  const guideCounter = counters.find((c) => c.id.endsWith('guide')) || counters[0] || null;
  const facilityCounter = counters.find((c) => c.id.endsWith('facility')) || counters[0] || null;
  const guideOfficer = guideCounter
    ? officers.find((o) => o.counterId === guideCounter.id) || null
    : null;
  const facilityOfficer = facilityCounter
    ? officers.find((o) => o.counterId === facilityCounter.id) || null
    : null;
  const guideLabel = guideCounter ? cleanOfficerTitle(guideCounter.officerName) : ward.supportOfficer;
  const facilityLabel = facilityCounter ? cleanOfficerTitle(facilityCounter.officerName) : 'cán bộ Khu Tiện ích';

  const makeSimpleResult = (
    spokenResponse: string,
    opts: {
      isConfirmation?: boolean;
      handledLocally: boolean;
      shouldUseGemini: boolean;
      counter?: Counter | null;
      officer?: Officer | null;
      counterInfo?: string;
      docs?: string[];
      steps?: string[];
      feeAndDuration?: string;
      legal?: string[];
      suggestedQuestions?: string[];
      focus?: QuestionFocus;
    }
  ): AIAnalysisResult => ({
    service: null,
    counter: opts.counter || null,
    officer: opts.officer || null,
    spokenResponse,
    isConfirmation: Boolean(opts.isConfirmation),
    handledLocally: opts.handledLocally,
    shouldUseGemini: opts.shouldUseGemini,
    focus: opts.focus || 'general',
    structuredAnswer: {
      answer: spokenResponse,
      spokenSummary: spokenResponse,
      matchedServiceId: '',
      counterInfo: opts.counterInfo || '',
      requiredFormsAndDocs: opts.docs || [],
      stepByStepGuide: opts.steps || [],
      feeAndDuration: opts.feeAndDuration || '',
      legalRegulations: opts.legal || [],
      followUpSuggestions: (opts.suggestedQuestions || []).slice(0, 3)
    },
    suggestedQuestions: opts.suggestedQuestions || []
  });

  // 1. Kiểm tra xác nhận đã hiểu / cảm ơn
  if (CONFIRMATION_KEYWORDS.some((keyword) => normQuery.includes(keyword)) && normQuery.split(/\s+/).length <= 10) {
    return makeSimpleResult(
      dialectCfg.aiGoodbyeMessage(ward.name),
      {
        isConfirmation: true,
        handledLocally: true,
        shouldUseGemini: false
      }
    );
  }

  // 2. Kiểm tra khớp trực tiếp với Câu hỏi thường gặp (FAQ) đã lưu trong hệ thống
  const faqMatch = findMatchingFaq(normQuery, services);
  if (faqMatch) {
    const built = buildStructuredFromService(
      faqMatch.service,
      counters,
      officers,
      ward,
      'faq',
      { question: faqMatch.question, answer: faqMatch.answer }
    );
    return {
      service: faqMatch.service,
      counter: built.counter,
      officer: built.officer,
      spokenResponse: built.structured.answer,
      isConfirmation: false,
      handledLocally: true,
      shouldUseGemini: false,
      focus: 'faq',
      structuredAnswer: built.structured,
      suggestedQuestions: built.structured.followUpSuggestions
    };
  }

  // 3. Nếu câu hỏi thuộc thủ tục NGOÀI danh mục hệ thống (Sổ đỏ, Căn cước mới, Hộ chiếu, Bằng lái xe, Tạm trú...)
  // -> Chỉ chuyển cho Gemini AI nếu KHÔNG gắn với thủ tục sẵn có tại phường
  if (isExplicitExternalProcedure(normQuery, services)) {
    return makeSimpleResult(
      localizeSpokenTextForDialect(
        `Thủ tục này nằm ngoài danh mục tiếp nhận trực tiếp tại UBND ${ward.name}. Bác có thể dùng Trợ lý Gemini AI để tra cứu thông tin mở rộng hoặc ghé Quầy Hướng dẫn (${guideLabel}) để được chỉ dẫn đúng cơ quan có thẩm quyền ạ.`,
        ward.dialectProfile
      ),
      {
        handledLocally: false,
        shouldUseGemini: true,
        counterInfo: `Ngoài danh mục thủ tục trực tiếp tại UBND ${ward.name} — Chuyển Trợ lý Gemini AI hỗ trợ mở rộng`,
        suggestedQuestions: dialectCfg.quickTapQuestions.slice(0, 3)
      }
    );
  }

  // 4. Nhận diện câu hỏi hỏi về Quầy Hướng dẫn, Khu Tiện ích, hoặc Giờ làm việc / Địa chỉ phường
  const hasGuideIntent = /(so thu tu|viet don|viet ho|gap ai dau tien|huong dan)/.test(normQuery);
  const hasFacilityIntent = /(photo|sao chup|nuoc uong|kinh lup)/.test(normQuery);
  const hasWardOfficeIntent =
    /(gio lam viec|may gio|mo cua|dong cua|dia chi|so dien thoai|hotline|thu bay|chu nhat)/.test(normQuery) &&
    !hasBuiltInWardAnchor(normQuery, services);

  // 5. Đối chiếu toàn bộ danh mục 15 thủ tục trong hệ thống
  const tokens = normQuery.split(/\s+/).filter((t) => t.length > 1 && !GENERIC_STOPWORDS.has(t));
  let bestMatch: PublicService | null = null;
  let highestScore = 0;

  for (const srv of services) {
    const score = scoreServiceMatch(normQuery, tokens, srv);
    if (score > highestScore) {
      highestScore = score;
      bestMatch = srv;
    }
  }

  const focus = detectQuestionFocus(normQuery);

  // Hỗ trợ câu hỏi nối tiếp về cùng một thủ tục đang xem (VD: "Biểu phí hết bao nhiêu?", "Thời gian hoàn thành?")
  if (activeServiceId && focus !== 'general' && (!bestMatch || highestScore < 20)) {
    const activeSrv = services.find((s) => s.id === activeServiceId) || null;
    if (activeSrv) {
      bestMatch = activeSrv;
      highestScore = Math.max(highestScore, 30);
    }
  }

  // Nếu khớp thủ tục trong hệ thống: trả lời trực tiếp từ dữ liệu hệ thống,
  // chỉ gọi Gemini nếu người dân chủ đích hỏi tình huống NGOÀI quy định/ngoại lệ
  if (bestMatch && highestScore >= 12) {
    const explicitOutsideRequest = EXPLICIT_OUTSIDE_SYSTEM_PATTERNS.some((p) => normQuery.includes(p));
    const asksExtraBeyondSystem =
      explicitOutsideRequest ||
      (EXTRA_OUT_OF_SYSTEM_PATTERNS.some((p) => normQuery.includes(p)) &&
        focus !== 'fee_duration' &&
        focus !== 'forms' &&
        focus !== 'legal' &&
        focus !== 'counter');

    const built = buildStructuredFromService(bestMatch, counters, officers, ward, focus);

    if (asksExtraBeyondSystem) {
      return {
        service: bestMatch,
        counter: built.counter,
        officer: built.officer,
        spokenResponse: built.structured.answer,
        isConfirmation: false,
        handledLocally: false,
        shouldUseGemini: true,
        focus,
        structuredAnswer: built.structured,
        suggestedQuestions: built.structured.followUpSuggestions
      };
    }

    // Truy vấn hoàn toàn từ dữ liệu hệ thống, KHÔNG gọi Gemini
    return {
      service: bestMatch,
      counter: built.counter,
      officer: built.officer,
      spokenResponse: built.structured.answer,
      isConfirmation: false,
      handledLocally: true,
      shouldUseGemini: false,
      focus,
      structuredAnswer: built.structured,
      suggestedQuestions: built.structured.followUpSuggestions
    };
  }

  if (hasGuideIntent || hasFacilityIntent) {
    if (hasGuideIntent && hasFacilityIntent) {
      return makeSimpleResult(
        localizeSpokenTextForDialect(
          `Dạ thưa Bác! Nếu mắt kém chưa viết được tờ khai, Bác ghé Quầy Hướng dẫn ngay cửa vào gặp ${guideLabel} để được phát mẫu và viết hộ miễn phí; còn cần photocopy giấy tờ thì ghé Khu Tiện ích gặp ${facilityLabel} để được photo hoàn toàn miễn phí ạ!`,
          ward.dialectProfile
        ),
        {
          handledLocally: true,
          shouldUseGemini: false,
          counter: guideCounter,
          counterInfo: `Quầy Hướng dẫn (${guideCounter?.officerName || ward.supportOfficer}) & Khu Tiện ích (${facilityCounter?.officerName || 'Cán bộ Khu Tiện ích'})`,
          docs: [
            'Mang theo CCCD gắn chip hoặc giấy tờ bản chính để cán bộ hỗ trợ ghi và photocopy miễn phí.'
          ],
          steps: [
            `Bước 1: Ghé Quầy Hướng dẫn (${guideCounter?.officerName || ward.supportOfficer}) để nhận mẫu đơn, viết hộ và lấy số thứ tự.`,
            `Bước 2: Ghé Khu Tiện ích (${facilityCounter?.officerName || 'Cán bộ Khu Tiện ích'}) để photocopy giấy tờ miễn phí nếu cần.`,
            'Bước 3: Chờ gọi số và nộp hồ sơ tại ô chuyên môn.'
          ],
          feeAndDuration: 'Hỗ trợ viết hộ đơn, phát mẫu, lấy số và photocopy hoàn toàn miễn phí.',
          legal: [`Mô hình Bộ phận Một cửa thân thiện UBND ${ward.name}`],
          suggestedQuestions: dialectCfg.quickTapQuestions.slice(0, 3)
        }
      );
    }

    if (hasGuideIntent) {
      return makeSimpleResult(
        localizeSpokenTextForDialect(
          `Dạ thưa Bác! Để lấy số thứ tự, nhận mẫu đơn hoặc nhờ viết hộ tờ khai, Bác đến ngay Quầy Hướng dẫn ở cửa ra vào gặp ${guideLabel} nhé ạ. Cán bộ sẽ phát số, viết hộ miễn phí và chỉ Bác đến đúng ô chuyên môn ạ!`,
          ward.dialectProfile
        ),
        {
          handledLocally: true,
          shouldUseGemini: false,
          counter: guideCounter,
          officer: guideOfficer,
          counterInfo: `${guideCounter?.code || 'Quầy Hướng dẫn'} · ${guideCounter?.officerName || ward.supportOfficer}`,
          docs: ['Mang theo CCCD gắn chip để cán bộ điền đúng thông tin, không cần mua mẫu ở ngoài.'],
          steps: [
            `Bước 1: Ghé Quầy Hướng dẫn ngay cửa vào gặp ${guideCounter?.officerName || ward.supportOfficer}.`,
            'Bước 2: Nêu nhu cầu để được phát mẫu tờ khai, viết hộ và lấy số thứ tự miễn phí.'
          ],
          feeAndDuration: 'Hoàn toàn miễn phí tại Quầy Hướng dẫn.',
          legal: [`Quy chế thực hiện cơ chế một cửa tại UBND ${ward.name}`],
          suggestedQuestions: dialectCfg.quickTapQuestions.slice(0, 3)
        }
      );
    }

    return makeSimpleResult(
      localizeSpokenTextForDialect(
        `Dạ thưa Bác! Phường có bố trí máy photocopy miễn phí, kính lúp đọc chữ và nước uống nóng lạnh phục vụ bà con tại Khu Tiện ích, do ${facilityLabel} phụ trách. Bác cứ ghé qua photo giấy tờ mà không tốn tiền đâu ạ!`,
        ward.dialectProfile
      ),
      {
        handledLocally: true,
        shouldUseGemini: false,
        counter: facilityCounter,
        officer: facilityOfficer,
        counterInfo: `${facilityCounter?.code || 'Khu Tiện ích'} · ${facilityCounter?.officerName || 'Cán bộ Khu Tiện ích'}`,
        docs: ['Mang theo giấy tờ bản chính cần sao chụp.'],
        steps: [`Ghé Khu Tiện ích (Bàn 8) gặp ${facilityCounter?.officerName || 'Cán bộ Khu Tiện ích'} để được photocopy miễn phí.`],
        feeAndDuration: 'Hoàn toàn miễn phí phục vụ công dân.',
        legal: [`Mô hình Bộ phận Một cửa thân thiện phục vụ nhân dân UBND ${ward.name}`],
        suggestedQuestions: dialectCfg.quickTapQuestions.slice(0, 2)
      }
    );
  }

  if (hasWardOfficeIntent) {
    return makeSimpleResult(
      localizeSpokenTextForDialect(
        `Dạ thưa Bác! Bộ phận Một cửa UBND ${ward.name} đặt tại ${ward.address}. Giờ tiếp nhận hồ sơ: ${ward.workingHours} (Thứ Bảy và Chủ Nhật nghỉ). Đường dây nóng hỗ trợ: ${ward.hotline} ạ.`,
        ward.dialectProfile
      ),
      {
        handledLocally: true,
        shouldUseGemini: false,
        counterInfo: `${ward.address} · Hotline: ${ward.hotline}`,
        feeAndDuration: `Giờ làm việc: ${ward.workingHours}`,
        suggestedQuestions: dialectCfg.quickTapQuestions.slice(0, 3)
      }
    );
  }

  // 6. Không khớp với các thủ tục và quy định sẵn có trong hệ thống -> Gọi Gemini AI hỗ trợ mở rộng
  return makeSimpleResult(
    localizeSpokenTextForDialect(
      `Câu hỏi này chưa có sẵn trong danh mục thủ tục và quy định lưu tại hệ thống. Cháu sẽ nhờ Trợ lý Gemini AI tra cứu thông tin mở rộng hỗ trợ Bác nhé ạ.`,
      ward.dialectProfile
    ),
    {
      handledLocally: false,
      shouldUseGemini: true,
      suggestedQuestions: dialectCfg.quickTapQuestions
    }
  );
};
