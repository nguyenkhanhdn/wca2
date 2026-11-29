// Web Speech Synthesis (TTS) & Recognition (STT) cho Kiosk Offline
// Chuẩn hóa phát âm tiếng Việt: "AI" -> "Ây ai", "Đ/c" -> "đồng chí", "BHYT" -> "bảo hiểm i tế", "VNeID" -> "Vi En Ai đi"

let activeUtterances = [];
let speechQueue = [];
let isQueuePlaying = false;
let heartbeatInterval = null;
let currentOnEndCallback = null;
let currentOnErrorCallback = null;
let cachedVoices = [];

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const updateVoices = () => {
    try {
      cachedVoices = window.speechSynthesis.getVoices();
    } catch (e) {
      // Ignore
    }
  };
  updateVoices();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = updateVoices;
  }
}

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isSpeechRecognitionSupported() {
  return typeof window !== 'undefined' && 
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
}

export function prepareVietnameseSpokenText(rawText) {
  if (!rawText) return '';

  const UPPER_VIET = 'A-ZÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴĐ';
  const LOWER_VIET = 'a-zàáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ';
  const VIET_CHARS = `${LOWER_VIET}${UPPER_VIET}0-9`;
  const wordRe = (pattern, flags = 'g') =>
    new RegExp(`(?<![${VIET_CHARS}])(?:${pattern})(?![${VIET_CHARS}])`, flags);

  const DOC_MAP = {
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

  const AGENCY_MAP = {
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

  const resolveAgency = (code) => {
    if (!code) return '';
    if (AGENCY_MAP[code]) return AGENCY_MAP[code];
    const qhMatch = code.match(/^(UBTVQH|QH)(\d+)$/);
    if (qhMatch && AGENCY_MAP[qhMatch[1]]) {
      return `${AGENCY_MAP[qhMatch[1]]} khóa ${qhMatch[2]}`;
    }
    return '';
  };

  let text = rawText
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_#`~[\]]/g, ' ')
    .replace(/\s+/g, ' ');

  // 0a. Tiền tố ký thay / thay mặt có dấu chấm (TRƯỚC khi chuẩn hóa dấu)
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

  // 0b. Khoảng thời gian, ngày tháng và khoảng số (TRƯỚC khi bỏ dấu gạch ngang & gạch chéo)
  text = text
    .replace(/\b0?(\d{1,2})h00\b/gi, '$1 giờ')
    .replace(/\b0?(\d{1,2})h(\d{2})\b/gi, '$1 giờ $2')
    .replace(/(Thứ\s+\d)\s*[-–—]\s*(Thứ\s+\d)/gi, '$1 đến $2')
    .replace(/(từ\s+(?:đủ\s+)?)(\d+(?:\s*giờ(?:\s*\d+)?)?)\s*[-–—]\s*(\d+(?:\s*giờ(?:\s*\d+)?)?)/gi, '$1$2 đến $3')
    .replace(/(\d+(?:\s*giờ(?:\s*\d+)?)?)\s*[-–—]\s*(\d+(?:\s*giờ(?:\s*\d+)?)?)/gi, 'từ $1 đến $2')
    .replace(/(?<![\d/])(\d{1,2})\/(\d{1,2})\/(\d{4})(?![\d/])/g, 'ngày $1 tháng $2 năm $3');

  // 0c. Số hiệu văn bản pháp quy & ký hiệu ghép (VD: 123/2015/NĐ-CP, 04/2020/TT-BTP, QĐ-TTg, 31/2024/QH15)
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
        const parts = [num];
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

  text = text
    .replace(/[-–—]/g, ' ')
    .replace(/\s+/g, ' ');

  // 1. Mở rộng "Đ/c" / "đ/c" thành "đồng chí"
  text = text
    .replace(/[Đđ]\/c\.?\s*/gi, 'đồng chí ')
    .replace(/(?:\b|^)[Đđ]c\.?\s+(?=[A-ZÀ-Ỹ])/g, 'đồng chí ');

  // 2. Dấu gạch chéo lựa chọn: ưu tiên cụm TM/CK, SX/SXKD
  text = text
    .replace(wordRe('TM\\s*\\/\\s*CK'), 'tiền mặt hoặc chuyển khoản')
    .replace(wordRe('SX\\s*\\/\\s*SXKD'), 'sản xuất hoặc sản xuất kinh doanh');

  text = text.replace(new RegExp('([' + VIET_CHARS + ']+)\\s*\\/\\s*([' + VIET_CHARS + ']+)', 'g'), '$1 hoặc $2');
  text = text.replace(/\//g, ' ');
  text = text.replace(/\s+/g, ' ');

  // 3. Chuẩn hóa "AI" thành duy nhất "Ây ai"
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

  // 4. Mở rộng từ viết tắt hành chính, pháp lý, kinh tế, chức danh & cơ quan Nhà nước
  // 4a. Nhóm đa nghĩa theo ngữ cảnh (BCT, TT, CT, CN, TM)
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

  // 4b. Từ viết tắt đơn nghĩa (ưu tiên dài trước ngắn, biên Unicode chuẩn tiếng Việt)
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
    .replace(/\bP\.?\s*Sơn Trà\b/gi, 'Phường Sơn Trà');

  // 5. Chuẩn hóa chữ "y" đơn lẻ thành âm "i", không đọc "y dài"
  text = text.replace(new RegExp('(?<![' + VIET_CHARS + '])[Yy]\\s+tế(?![' + VIET_CHARS + '])', 'g'), 'i tế');
  text = text.replace(new RegExp('(?<![' + VIET_CHARS + '])[Yy](?![' + VIET_CHARS + '])', 'g'), 'i');

  // 6. Số ngày và tiền tệ
  text = text
    .replace(/\b01\s+(ngày|tháng|năm(?!\s+\d{4})|phút|giờ|bản|lần)\b/gi, 'một $1')
    .replace(/\b02\s+(ngày|tháng|năm(?!\s+\d{4})|phút|giờ|bản|lần)\b/gi, 'hai $1')
    .replace(/\b03\s+(ngày|tháng|năm(?!\s+\d{4})|phút|giờ|bản|lần)\b/gi, 'ba $1')
    .replace(/\b04\s+(ngày|tháng|năm(?!\s+\d{4})|phút|giờ|bản|lần)\b/gi, 'bốn $1')
    .replace(/\b05\s+(ngày|tháng|năm(?!\s+\d{4})|phút|giờ|bản|lần)\b/gi, 'năm $1')
    .replace(/\b0([6-9])\s+(ngày|tháng|năm(?!\s+\d{4})|phút|giờ|bản|lần)\b/gi, '$1 $2')
    .replace(/\b0(\d)\s+đến\b/gi, '$1 đến')
    .replace(/\bđến\s+0(\d)\b/gi, 'đến $1')
    .replace(/(\d+)\.000\s*(?:VNĐ|vnd|đ|đồng)?/gi, '$1 nghìn đồng')
    .replace(/\bVNĐ\b|\bVND\b/gi, 'đồng');

  // 7. Loại bỏ từ và cụm từ bị lặp liên tiếp (VD: "thủ tục Thủ tục", "từ từ 15", "miễn phí lệ phí", "UBND (Ủy ban nhân dân)")
  const DUP_PHRASES = '(?:thủ tục hành chính|văn bản quy phạm pháp luật|văn bản chỉ đạo điều hành|ủy ban thường vụ quốc hội|bộ văn hóa, thể thao và du lịch|bộ giáo dục và đào tạo|bộ khoa học và công nghệ|bộ nông nghiệp và môi trường|bộ dân tộc và tôn giáo|bộ kế hoạch và đầu tư|bộ lao động, thương binh và xã hội|viện kiểm sát nhân dân tối cao|viện kiểm sát nhân dân|tòa án nhân dân tối cao|tòa án nhân dân|ban chấp hành trung ương|thủ tướng chính phủ|phó thủ tướng chính phủ|ủy ban nhân dân|hội đồng nhân dân|căn cước công dân|bảo hiểm xã hội|bảo hiểm i tế|bảo hiểm thất nghiệp|trách nhiệm hữu hạn|hợp đồng lao động|bộ công thương|bộ chính trị|bộ tài chính|bộ xây dựng|bộ tư pháp|bộ ngoại giao|bộ công an|bộ quốc phòng|bộ nội vụ|bộ i tế|chính phủ|quốc hội|trung ương|chủ tịch|bộ trưởng|thứ trưởng|giám đốc|nghị định|thông tư|quyết định|nghị quyết|chỉ thị|thủ tục|hồ sơ|giấy tờ|lệ phí|chi phí|đăng ký|chứng thực|xác nhận|đồng chí|bảo hiểm|căn cước|trợ lý|tờ khai|bản chính|bản sao|thời hạn|thời gian|kết quả|bệnh viện|trạm i tế|ủy ban|miễn phí|bắt buộc|bước|bàn|ô|số|mã|trang|lần|ngày)';
  text = text
    // Gộp cặp viết tắt kèm chú thích trong ngoặc trước khi bỏ ngoặc (VD: "UBND (Ủy ban nhân dân)")
    .replace(new RegExp('(?<![' + VIET_CHARS + '])(' + DUP_PHRASES + ')\\s*\\(\\s*\\1\\s*\\)', 'gi'), '$1')
    .replace(/[()]/g, ', ')
    .replace(new RegExp('(?<![' + VIET_CHARS + '])miễn\\s+phí\\s+lệ\\s+phí(?![' + VIET_CHARS + '])', 'gi'), 'miễn phí')
    .replace(new RegExp('(?<![' + VIET_CHARS + '])từ\\s+từ(?=\\s+(?:đủ\\s+)?\\d)', 'gi'), 'từ')
    .replace(new RegExp('(?<![' + VIET_CHARS + '])(' + DUP_PHRASES + ')\\s+\\1(?![' + VIET_CHARS + '])', 'gi'), '$1')
    .replace(new RegExp('(?<![' + VIET_CHARS + '])(' + DUP_PHRASES + ')\\s+\\1(?![' + VIET_CHARS + '])', 'gi'), '$1')
    .replace(/,\s*([.!?])/g, '$1')
    .replace(/,\s*,+/g, ',')
    .replace(/\s+,/g, ',')
    .replace(/,\s*$/g, '')
    .replace(/\s+/g, ' ');

  return text.trim();
}

export function getVietnameseVoice() {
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

  const viVoices = voices.filter(v => 
    v.lang.toLowerCase().startsWith('vi') || 
    v.lang.toLowerCase().includes('vn') ||
    v.name.toLowerCase().includes('vietnam')
  );

  if (viVoices.length === 0) return voices[0] || null;

  // Ưu tiên Microsoft Natural / Online / Google Tiếng Việt
  const natural = viVoices.find(v => 
    v.name.toLowerCase().includes('natural') || 
    v.name.toLowerCase().includes('online') || 
    v.name.toLowerCase().includes('neural')
  );
  if (natural) return natural;

  const google = viVoices.find(v => v.name.toLowerCase().includes('google'));
  if (google) return google;

  return viVoices[0];
}

export function stopSpeaking() {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
  }
  isQueuePlaying = false;
  speechQueue = [];
  activeUtterances = [];

  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch (e) {
      console.warn('Speech cancel error:', e);
    }
  }

  if (currentOnEndCallback) {
    const cb = currentOnEndCallback;
    currentOnEndCallback = null;
    cb();
  }
}

function splitIntoSentences(text) {
  const normalized = text.replace(/([.!?;\n])\s+/g, '$1|');
  const rawParts = normalized.split('|');
  const sentences = [];

  for (let part of rawParts) {
    part = part.trim();
    if (!part) continue;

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
}

export function speakText(text, speed = 0.90, onStart, onEnd, onError) {
  if (!isSpeechSynthesisSupported()) {
    onError && onError('Trình duyệt không hỗ trợ đọc giọng nói');
    return;
  }

  stopSpeaking();
  const preparedText = prepareVietnameseSpokenText(text);
  if (!preparedText) return;

  const sentences = splitIntoSentences(preparedText);
  if (sentences.length === 0) return;

  speechQueue = [...sentences];
  isQueuePlaying = true;
  currentOnEndCallback = onEnd || null;
  currentOnErrorCallback = onError || null;

  onStart && onStart();

  if (heartbeatInterval) clearInterval(heartbeatInterval);
  heartbeatInterval = setInterval(() => {
    if (isQueuePlaying && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      try {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      } catch (e) {}
    }
  }, 7000);

  const playNext = () => {
    if (!isQueuePlaying) return;

    if (speechQueue.length === 0) {
      isQueuePlaying = false;
      if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
        heartbeatInterval = null;
      }
      activeUtterances = [];
      const cb = currentOnEndCallback;
      currentOnEndCallback = null;
      cb && cb();
      return;
    }

    const currentSentence = speechQueue.shift();
    const utterance = new SpeechSynthesisUtterance(currentSentence);
    utterance.lang = 'vi-VN';
    utterance.rate = Math.max(0.75, Math.min(1.2, speed || 0.90));
    utterance.pitch = 1.0;

    const voice = getVietnameseVoice();
    if (voice) {
      utterance.voice = voice;
    }

    activeUtterances.push(utterance);
    window.__activeSpeechUtterance = utterance;

    utterance.onend = () => {
      setTimeout(() => {
        if (isQueuePlaying) {
          playNext();
        }
      }, 140);
    };

    utterance.onerror = (e) => {
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      setTimeout(() => {
        if (isQueuePlaying) {
          playNext();
        }
      }, 100);
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      currentOnErrorCallback && currentOnErrorCallback(err);
    }
  };

  playNext();
}

export class VoiceRecognizer {
  constructor(handlers) {
    this.handlers = handlers;
    this.recognition = null;
    this.isListening = false;

    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.lang = 'vi-VN';
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.maxAlternatives = 3;

        this.recognition.onstart = () => {
          this.isListening = true;
          this.handlers.onStart && this.handlers.onStart();
        };

        this.recognition.onresult = (event) => {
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
            this.handlers.onResult(finalTranscript.trim(), true);
          } else if (interimTranscript) {
            this.handlers.onResult(interimTranscript.trim(), false);
          }
        };

        this.recognition.onerror = (event) => {
          this.isListening = false;
          let errorMessage = 'Không nhận diện được giọng nói';
          if (event.error === 'not-allowed') {
            errorMessage = 'Vui lòng cho phép truy cập micro để thu âm';
          } else if (event.error === 'no-speech') {
            errorMessage = 'Chưa nghe thấy giọng nói, xin thử lại';
          }
          this.handlers.onError && this.handlers.onError(errorMessage);
        };

        this.recognition.onend = () => {
          this.isListening = false;
          this.handlers.onEnd && this.handlers.onEnd();
        };
      }
    }
  }

  start() {
    if (!this.recognition) {
      this.handlers.onError && this.handlers.onError('Trình duyệt chưa hỗ trợ nhận diện giọng nói trực tiếp');
      return;
    }
    if (this.isListening) return;
    try {
      this.recognition.start();
    } catch (e) {
      console.warn('Error starting recognition:', e);
    }
  }

  stop() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.warn('Error stopping recognition:', e);
      }
    }
  }
}
