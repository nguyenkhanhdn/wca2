import { DialectProfile } from '../types';

export interface DialectRule {
  id: string;
  region: 'quangnam' | 'hue' | 'chung_trung';
  dialectPatterns: string[]; // Các cách nói/viết địa phương hoặc âm đọc gần đúng của STT
  standardReplacement: string; // Thuật ngữ hành chính chuẩn tương ứng
  category: 'xung_ho' | 'hoi_dap' | 'ho_tich_chung_thuc' | 'an_sinh_huu_tri' | 'kinh_doanh_doi_song';
  note?: string;
}

export interface DialectConfig {
  id: DialectProfile;
  label: string;
  shortLabel: string;
  regionTag: string;
  citizenHonorific: string;
  citizenLower: string;
  assistantSelfRef: string;
  heroTitle: string;
  heroSubtitle: string;
  searchPlaceholder: string;
  aiWelcomeGreeting: (wardName: string) => string;
  aiGoodbyeMessage: (wardName: string) => string;
  navbarTestAudio: (wardName: string) => string;
  quickTapQuestions: string[];
  externalSampleQuestions: string[];
  ttsProsody: {
    rateMultiplier: number;
    pitch: number;
  };
  regionalWordsHint: string;
}

export function stripVietnameseTones(str: string): string {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export const DIALECT_PROFILES: Record<DialectProfile, DialectConfig> = {
  danang: {
    id: 'danang',
    label: 'Giọng Đà Nẵng — Sơn Trà (Thân thiện, rõ ràng)',
    shortLabel: 'Đà Nẵng',
    regionTag: 'Thành phố Đà Nẵng',
    citizenHonorific: 'Bác',
    citizenLower: 'bác',
    assistantSelfRef: 'cháu',
    heroTitle: 'Kính chào Bác! Hôm nay Bác cần làm giấy tờ gì?',
    heroSubtitle: 'Bác có thể chạm chọn các mục bên dưới hoặc bấm vào nút Micro để nói trực tiếp.',
    searchPlaceholder: 'Gõ tên thủ tục hoặc câu hỏi (ví dụ: Làm khai sinh cần mẫu đơn gì?)',
    aiWelcomeGreeting: (wardName) =>
      `Kính chào Bác! Cháu là Trợ lý AI Một cửa ${wardName}. Bác cần hỏi về thủ tục, mẫu tờ khai hay quy định nào, Bác chạm vào gợi ý, gõ câu hỏi hoặc bấm nút Nói cho cháu nghe nhé!`,
    aiGoodbyeMessage: (wardName) =>
      `Dạ vâng, cháu rất vui vì đã hỗ trợ được Bác! Kính chúc Bác luôn dồi dào sức khỏe và làm thủ tục thật thuận lợi tại UBND ${wardName}.`,
    navbarTestAudio: (wardName) =>
      `Kính chào Bác! Hệ thống hỗ trợ dịch vụ công số ${wardName} sẵn sàng phục vụ Bác.`,
    quickTapQuestions: [
      'Làm giấy khai sinh cần mẫu tờ khai và giấy tờ gì?',
      'Người cao tuổi 70 đến 80 tuổi được hưởng trợ cấp thế nào?',
      'Thủ tục giải quyết chế độ Hưu trí làm ở đâu?',
      'Mắt kém chưa biết viết tờ khai thì ai hỗ trợ?'
    ],
    externalSampleQuestions: [
      'Làm sổ đỏ, sang tên nhà đất nộp ở đâu tại Đà Nẵng?',
      'Cấp đổi thẻ Căn cước công dân gắn chip ở đâu?',
      'Bố mẹ chưa đăng ký kết hôn thì làm giấy khai sinh cho con thế nào?'
    ],
    ttsProsody: {
      rateMultiplier: 1.0,
      pitch: 1.0
    },
    regionalWordsHint: 'Hiểu tiếng Đà Nẵng — miền Trung (ở mô, làm răng, khai sanh, chứng thơ...)'
  },
  quangnam: {
    id: 'quangnam',
    label: 'Giọng Quảng Nam (Gần gũi, mộc mạc, dễ hiểu)',
    shortLabel: 'Quảng Nam',
    regionTag: 'Tỉnh Quảng Nam',
    citizenHonorific: 'Bác',
    citizenLower: 'bác',
    assistantSelfRef: 'cháu',
    heroTitle: 'Dạ chào Bác! Bữa ni Bác cần làm giấy tờ chi ạ?',
    heroSubtitle: 'Bác cứ nói tự nhiên tiếng Quảng mình (ở mô, mần răng, khai sanh, tiền già...) hoặc chạm vô mục bên dưới nghen.',
    searchPlaceholder: 'Gõ hoặc nói tiếng Quảng (ví dụ: Làm khai sanh cho cháu ở mô?, Lãnh tiền già...)',
    aiWelcomeGreeting: (wardName) =>
      `Dạ chào Bác ạ! Cháu là Trợ lý Một cửa ở ${wardName}. Bữa ni Bác muốn hỏi làm giấy tờ chi, ở ô mô, hết mấy tiền thì Bác cứ nói tự nhiên cho cháu nghe nghen!`,
    aiGoodbyeMessage: (wardName) =>
      `Dạ rồi, cháu mừng vì giúp đặng cho Bác! Chúc Bác luôn mạnh khỏe, đi làm giấy tờ ở ${wardName} nhanh gọn nghe Bác.`,
    navbarTestAudio: (wardName) =>
      `Dạ chào Bác ạ! Hệ thống Một cửa ${wardName} nghe hiểu giọng Quảng Nam và sẵn sàng hướng dẫn Bác rõ ràng từng bước ạ.`,
    quickTapQuestions: [
      'Tui muốn làm giấy khai sanh cho cháu ngoại thì nộp ở ô mô?',
      'Mần răng để lãnh tiền trợ cấp người già 70, 75 tuổi?',
      'Thủ tục lãnh tiền hưu trí, lương hưu mần ở mô?',
      'Mở quán mì Quảng, tiệm tạp hóa cần giấy tờ chi?'
    ],
    externalSampleQuestions: [
      'Làm sổ đỏ, sang tên nhà đất ở Tam Kỳ, Quảng Nam nộp chỗ mô?',
      'Đổi thẻ căn cước công dân gắn chip ở Tam Kỳ làm ở mô?',
      'Bố mẹ chưa đăng ký kết hôn thì làm khai sanh cho con răng?'
    ],
    ttsProsody: {
      rateMultiplier: 0.97,
      pitch: 0.98
    },
    regionalWordsHint: 'Tối ưu tiếng Quảng Nam: ở mô, mần răng, bữa ni, đặng, khai sanh, quán mì Quảng, lãnh tiền già...'
  },
  hue: {
    id: 'hue',
    label: 'Giọng Huế (Nhẹ nhàng, lễ phép, thưa Ôn/Mệ)',
    shortLabel: 'Huế',
    regionTag: 'Thành phố Huế',
    citizenHonorific: 'Ôn Mệ',
    citizenLower: 'Ôn Mệ',
    assistantSelfRef: 'con',
    heroTitle: 'Dạ thưa Ôn, thưa Mệ! Bữa ni Ôn Mệ cần làm giấy tờ chi rứa ạ?',
    heroSubtitle: 'Ôn Mệ cứ nói nhẹ nhàng tiếng Huế mình (chộ mô, răng rứa, chứng thơ, tiền hưu...) hoặc chạm vô mục bên dưới ạ.',
    searchPlaceholder: 'Gõ hoặc nói tiếng Huế (ví dụ: Chứng thơ giấy tờ chộ mô?, Tiền trợ cấp ôn mệ...)',
    aiWelcomeGreeting: (wardName) =>
      `Dạ thưa Ôn, thưa Mệ ạ! Con là Trợ lý Một cửa ở ${wardName}. Bữa ni Ôn Mệ cần hỏi thủ tục chi, nộp ở chộ mô hay cần mẫu đơn chi thì Ôn Mệ cứ nói chậm rãi cho con nghe với ạ!`,
    aiGoodbyeMessage: (wardName) =>
      `Dạ thưa Ôn Mệ, con rất vui vì đã thưa gửi giúp đặng cho Ôn Mệ! Con kính chúc Ôn Mệ luôn bình an, mạnh khỏe và làm hồ sơ thuận lợi tại ${wardName} ạ.`,
    navbarTestAudio: (wardName) =>
      `Dạ thưa Ôn, thưa Mệ ạ! Hệ thống Một cửa ${wardName} luôn lắng nghe giọng Huế và hướng dẫn Ôn Mệ nhẹ nhàng, rõ ràng từng bước ạ.`,
    quickTapQuestions: [
      'Mệ muốn làm khai sanh cho cháu thì nộp chộ mô rứa?',
      'Ôn Mệ 70 đến 75 tuổi xin tiền trợ cấp người cao tuổi mần răng?',
      'Thủ tục giải quyết hưu trí, lương hưu hỏi ở ô mô ạ?',
      'Mở quán bún bò Huế, quán chè nhỏ cần xin giấy phép chi?'
    ],
    externalSampleQuestions: [
      'Làm sổ đỏ, sang tên đất đai ở thành phố Huế nộp ở chộ mô?',
      'Cấp đổi thẻ căn cước công dân tại Huế đi làm ở mô rứa?',
      'Cha mạ chưa đăng ký kết hôn thì làm khai sanh cho cháu răng?'
    ],
    ttsProsody: {
      rateMultiplier: 0.93,
      pitch: 0.96
    },
    regionalWordsHint: 'Tối ưu tiếng Huế: Ôn Mệ, chộ mô, răng rứa, nỏ biết, bữa ni, chứng thơ, quán bún bò...'
  },
  standard: {
    id: 'standard',
    label: 'Tiếng Việt phổ thông chuẩn',
    shortLabel: 'Phổ thông',
    regionTag: 'Chuẩn Quốc gia',
    citizenHonorific: 'Bác',
    citizenLower: 'bác',
    assistantSelfRef: 'cháu',
    heroTitle: 'Kính chào Bác! Hôm nay Bác cần làm thủ tục gì?',
    heroSubtitle: 'Bác chạm chọn thủ tục bên dưới hoặc bấm Micro để tìm kiếm bằng giọng nói.',
    searchPlaceholder: 'Nhập tên thủ tục hoặc câu hỏi cần tra cứu...',
    aiWelcomeGreeting: (wardName) =>
      `Kính chào Bác! Cháu là Trợ lý AI Một cửa ${wardName}. Xin mời Bác chọn hoặc nói câu hỏi cần hỗ trợ ạ.`,
    aiGoodbyeMessage: (wardName) =>
      `Cảm ơn Bác! Kính chúc Bác sức khỏe và hoàn tất thủ tục thuận lợi tại UBND ${wardName}.`,
    navbarTestAudio: (wardName) =>
      `Kính chào Bác! Hệ thống dịch vụ công ${wardName} đã sẵn sàng phục vụ.`,
    quickTapQuestions: [
      'Làm giấy khai sinh cần mẫu tờ khai và giấy tờ gì?',
      'Người cao tuổi 70 đến 80 tuổi được hưởng trợ cấp thế nào?',
      'Thủ tục giải quyết chế độ Hưu trí làm ở đâu?',
      'Mắt kém chưa biết viết tờ khai thì ai hỗ trợ?'
    ],
    externalSampleQuestions: [
      'Làm sổ đỏ, sang tên nhà đất nộp ở cơ quan nào?',
      'Cấp đổi thẻ Căn cước công dân gắn chip ở đâu?',
      'Bố mẹ chưa đăng ký kết hôn thì làm giấy khai sinh cho con thế nào?'
    ],
    ttsProsody: {
      rateMultiplier: 1.0,
      pitch: 1.0
    },
    regionalWordsHint: 'Nhận diện tiếng Việt chuẩn toàn quốc kết hợp hỗ trợ từ địa phương.'
  }
};

export const getDialectConfig = (dialect?: DialectProfile): DialectConfig => {
  if (dialect && DIALECT_PROFILES[dialect]) {
    return DIALECT_PROFILES[dialect];
  }
  return DIALECT_PROFILES.danang;
};

/**
 * Bộ từ điển chuẩn hóa ngôn ngữ địa phương Quảng Nam & Huế -> Tiếng Việt hành chính chuẩn.
 * Dùng chung cho:
 * 1) Tìm kiếm thanh search (CitizenHome)
 * 2) Nhận diện giọng nói STT (VoiceSearchModal, AIAssistantModal)
 * 3) Bộ máy phân tích cục bộ (aiAssistant.ts)
 * 4) Xuất file JSON từ điển độc lập (tu_dien_tieng_noi_quangnam_hue.json)
 */
export const REGIONAL_DIALECT_LEXICON: DialectRule[] = [
  // 1. Xưng hô & Đại từ vùng miền Quảng Nam / Huế
  {
    id: 'xh-01',
    region: 'hue',
    dialectPatterns: ['on me', 'on voi me', 'me muon', 'on muon', 'me hoi', 'on hoi', 'me di', 'on di'],
    standardReplacement: 'bac nguoi cao tuoi',
    category: 'xung_ho',
    note: 'Cách gọi kính trọng người lớn tuổi ở Huế (Ôn: ông, Mệ: bà)'
  },
  {
    id: 'xh-02',
    region: 'chung_trung',
    dialectPatterns: ['tui', 'tui muon', 'tau', 'toa'],
    standardReplacement: 'toi',
    category: 'xung_ho',
    note: 'Đại từ ngôi thứ nhất phổ biến tại Quảng Nam, Huế'
  },
  {
    id: 'xh-03',
    region: 'hue',
    dialectPatterns: ['bo ma', 'ba ma', 'cha ma', 'me cha'],
    standardReplacement: 'bo me cha me',
    category: 'xung_ho',
    note: 'Cách gọi cha mẹ tại Huế và Bắc Trung Bộ'
  },
  {
    id: 'xh-04',
    region: 'quangnam',
    dialectPatterns: ['cau mo', 'chu thim', 'o duong', 'bac chau'],
    standardReplacement: 'nguoi than gia dinh',
    category: 'xung_ho'
  },

  // 2. Từ hỏi & Cấu trúc câu đặc trưng Quảng Nam / Huế
  {
    id: 'hd-01',
    region: 'chung_trung',
    dialectPatterns: ['cho mo', 'o mo', 'noi mo', 'ban mo', 'quay mo', 'o cho mo', 'tai mo'],
    standardReplacement: 'o dau o nao ban nao quay nao',
    category: 'hoi_dap',
    note: 'Hỏi địa điểm, quầy tiếp nhận (mô = đâu/nào)'
  },
  {
    id: 'hd-02',
    region: 'chung_trung',
    dialectPatterns: ['man rang', 'lam rang', 'rang rua', 'the mo', 'mo te rang rua'],
    standardReplacement: 'lam sao nhu the nao',
    category: 'hoi_dap',
    note: 'Hỏi quy trình, cách thực hiện'
  },
  {
    id: 'hd-03',
    region: 'chung_trung',
    dialectPatterns: ['chi', 'cai chi', 'giay chi', 'giay to chi', 'thu tuc chi', 'ho so chi', 'mau chi'],
    standardReplacement: 'gi giay to gi thu tuc gi mau gi',
    category: 'hoi_dap',
    note: '"Chi" nghĩa là "gì"'
  },
  {
    id: 'hd-04',
    region: 'chung_trung',
    dialectPatterns: ['may tien', 'het may', 'ton may', 'may dong', 'co ton tien khong', 'co mat tien khong', 'co mat tien hong'],
    standardReplacement: 'bao nhieu tien le phi mat phi',
    category: 'hoi_dap',
    note: 'Hỏi về lệ phí, chi phí'
  },
  {
    id: 'hd-05',
    region: 'chung_trung',
    dialectPatterns: ['may ngay lay dang', 'lau hong', 'lau khong', 'may bua xong', 'chac chung mo xong', 'may ngay xong'],
    standardReplacement: 'bao lau may ngay thoi han hoan thanh',
    category: 'hoi_dap',
    note: 'Hỏi thời hạn giải quyết ("đặng" = được, "bữa" = ngày)'
  },
  {
    id: 'hd-06',
    region: 'hue',
    dialectPatterns: ['no co', 'no biet', 'no thay', 'hong co', 'hong biet', 'hong ro'],
    standardReplacement: 'khong co khong biet khong ro',
    category: 'hoi_dap',
    note: '"Nỏ" (Huế) và "hổng/hông" (Quảng Nam) nghĩa là "không"'
  },
  {
    id: 'hd-07',
    region: 'chung_trung',
    dialectPatterns: ['bua ni', 'chu', 'hoi ni', 'bua mo', 'mai mot'],
    standardReplacement: 'hom nay bay gio',
    category: 'hoi_dap',
    note: 'Từ chỉ thời gian miền Trung'
  },
  {
    id: 'hd-08',
    region: 'chung_trung',
    dialectPatterns: ['viet giup', 'ghi gium', 'ghi ho', 'viet ho', 'mat lo mo', 'mat mo'],
    standardReplacement: 'mat kem viet ho huong dan',
    category: 'hoi_dap',
    note: 'Nhờ cán bộ quầy hướng dẫn viết hộ tờ khai'
  },

  // 3. Tư pháp - Hộ tịch - Chứng thực (Kèm lỗi nhận diện âm STT hay gặp)
  {
    id: 'tp-01',
    region: 'chung_trung',
    dialectPatterns: ['khai sanh', 'giay khai sanh', 'lam khai sanh', 'khoi sanh', 'cho chau ngoai', 'cho con moi de', 'moi sinh'],
    standardReplacement: 'giay khai sinh dang ky khai sinh',
    category: 'ho_tich_chung_thuc',
    note: 'Người Quảng Nam & Huế phát âm "sinh" gần với "sanh"'
  },
  {
    id: 'tp-02',
    region: 'chung_trung',
    dialectPatterns: ['ho tich', 'hu tich', 'tu phap hu tich'],
    standardReplacement: 'tu phap ho tich',
    category: 'ho_tich_chung_thuc',
    note: 'Biến âm "hộ" -> "hụ" dễ bị STT ghi nhầm'
  },
  {
    id: 'tp-03',
    region: 'quangnam',
    dialectPatterns: ['cang cuoc', 'can cuoc cong dan', 'cang cuoc cong dan', 'the cang cuoc', 'cccd'],
    standardReplacement: 'can cuoc cong dan cccd',
    category: 'ho_tich_chung_thuc',
    note: 'Âm Quảng Nam "căn" đọc nặng hoặc bẹt thành "căng/cang"'
  },
  {
    id: 'tp-04',
    region: 'chung_trung',
    dialectPatterns: ['chung tho', 'di chung tho', 'chung thuc', 'sao y', 'sao i', 'cong chung sao i', 'photo cong chung', 'dong dau giay to'],
    standardReplacement: 'chung thuc ban sao tu ban chinh sao y cong chung',
    category: 'ho_tich_chung_thuc',
    note: '"Chứng thơ" là cách nói dân dã của người dân Quảng Nam và Huế cho việc chứng thực giấy tờ'
  },
  {
    id: 'tp-05',
    region: 'chung_trung',
    dialectPatterns: ['ky ten chung thuc', 'chung thuc chu ki', 'uy quyen', 'uy quin', 'giay cam ket', 'so yeu li lich'],
    standardReplacement: 'chung thuc chu ky uy quyen so yeu ly lich',
    category: 'ho_tich_chung_thuc'
  },
  {
    id: 'tp-06',
    region: 'chung_trung',
    dialectPatterns: ['giay doc than', 'chua co vo', 'chua co chong', 'o gia', 'xac nhan doc than', 'chung nhan doc than'],
    standardReplacement: 'xac nhan tinh trang hon nhan doc than',
    category: 'ho_tich_chung_thuc'
  },
  {
    id: 'tp-07',
    region: 'chung_trung',
    dialectPatterns: ['cuoi vo', 'lay chong', 'hon thu', 'lam hon thu', 'giay ket hon', 'di dang ky cuoi'],
    standardReplacement: 'dang ky ket hon',
    category: 'ho_tich_chung_thuc',
    note: '"Làm hôn thú" là cách gọi quen thuộc của người lớn tuổi miền Trung'
  },
  {
    id: 'tp-08',
    region: 'chung_trung',
    dialectPatterns: ['bao tu', 'khai tu', 'nguoi mat', 'qua doi', 'lam dam ma', 'giay chet', 'nguoi chet'],
    standardReplacement: 'dang ky khai tu giay bao tu',
    category: 'ho_tich_chung_thuc'
  },

  // 4. An sinh xã hội, Người cao tuổi & Hưu trí
  {
    id: 'as-01',
    region: 'chung_trung',
    dialectPatterns: ['tien gia', 'lanh tien gia', 'tien nguoi gia', 'tro cap nguoi gia', 'tien on me', 'tro cap on me', '70 tuoi', '75 tuoi', '80 tuoi', 'gia roi'],
    standardReplacement: 'tro cap xa hoi nguoi cao tuoi 70 tuoi 75 tuoi',
    category: 'an_sinh_huu_tri',
    note: 'Gọi dân dã: tiền già / tiền trợ cấp Ôn Mệ cao tuổi'
  },
  {
    id: 'as-02',
    region: 'chung_trung',
    dialectPatterns: ['tien huu', 'lanh tien huu', 'luong huu', 'so huu', 'nghi huu', 'huu chy', 'huu tri', 'bao hiem xa hoi', 'tien bhxh'],
    standardReplacement: 'huu tri luong huu che do huu tri bao hiem xa hoi',
    category: 'an_sinh_huu_tri',
    note: 'Biến âm "trí" đôi khi STT ghi thành "chý/chí" hoặc gọi tắt "tiền hưu"'
  },
  {
    id: 'as-03',
    region: 'chung_trung',
    dialectPatterns: ['tan tat', 'nguoi tan tat', 'khuyet tat', 'nguoi benh tat', 'chat doc da cam', 'tro cap khuyet tat'],
    standardReplacement: 'nguoi khuyet tat tro cap khuyet tat',
    category: 'an_sinh_huu_tri'
  },
  {
    id: 'as-04',
    region: 'chung_trung',
    dialectPatterns: ['xin giam hoc phi', 'mien hoc phi', 'tien di hoc', 'con di hoc', 'sinh vien ngheo', 'ho ngheo'],
    standardReplacement: 'mien giam hoc phi ho tro chi phi hoc tap',
    category: 'an_sinh_huu_tri'
  },

  // 5. Hộ kinh doanh, Đời sống, Tôn giáo & Số hóa tại Quảng Nam / Huế
  {
    id: 'kd-01',
    region: 'quangnam',
    dialectPatterns: ['quan mi quang', 'ban mi quang', 'quan cao lau', 'quan bun', 'tiem tap hoa', 'mo quan', 'buon ban nho', 'giay phep buon ban'],
    standardReplacement: 'ho kinh doanh dang ky ho kinh doanh ca the',
    category: 'kinh_doanh_doi_song',
    note: 'Quán mì Quảng, Cao Lầu, tiệm tạp hóa tại Quảng Nam'
  },
  {
    id: 'kd-02',
    region: 'hue',
    dialectPatterns: ['quan bun bo', 'bun bo hue', 'quan che hue', 'com hen', 'banh beo nam loc', 'mo hang an', 'sap cho dong ba'],
    standardReplacement: 'ho kinh doanh dang ky ho kinh doanh ca the an toan thuc pham',
    category: 'kinh_doanh_doi_song',
    note: 'Quán bún bò Huế, cơm hến, sạp chợ tại Huế'
  },
  {
    id: 'kd-03',
    region: 'chung_trung',
    dialectPatterns: ['ve sinh quan an', 've sinh thuc pham', 'bep an', 'giay ve sinh', 'attp'],
    standardReplacement: 'an toan thuc pham giay chung nhan an toan thuc pham',
    category: 'kinh_doanh_doi_song'
  },
  {
    id: 'kd-04',
    region: 'hue',
    dialectPatterns: ['chua chien', 'le hoi', 'le phat dan', 'cung te', 'nha tho', 'tu vien', 'ton giao', 'tin nguong'],
    standardReplacement: 'sinh hoat ton giao tap trung tin nguong',
    category: 'kinh_doanh_doi_song',
    note: 'Thủ tục thông báo sinh hoạt tôn giáo tập trung rất phổ biến tại Huế'
  },
  {
    id: 'kd-05',
    region: 'chung_trung',
    dialectPatterns: ['ban ruou', 'ban bia', 'ban thuoc la', 'quan nhau', 'tap hoa ban thuoc'],
    standardReplacement: 'ban le thuoc la ban le ruou do uong co con',
    category: 'kinh_doanh_doi_song'
  },
  {
    id: 'kd-06',
    region: 'chung_trung',
    dialectPatterns: ['cai vi en ai di', 'dinh danh dien tu', 'dinh danh muc 2', 'muc hai', 'nop qua mang', 'nop tren dien thoai', 'lam tren mang'],
    standardReplacement: 'vneid dinh danh muc 2 nop ho so truc tuyen',
    category: 'kinh_doanh_doi_song'
  },
  {
    id: 'kd-07',
    region: 'chung_trung',
    dialectPatterns: ['photo giay to', 'sao chup', 'in to khai', 'nuoc uong', 'kinh lao', 'kinh lup'],
    standardReplacement: 'photocopy khu tien ich nuoc uong kinh lup',
    category: 'kinh_doanh_doi_song'
  }
];

export function getMatchedDialectStandardPhrases(rawText: string): string[] {
  const norm = stripVietnameseTones(rawText);
  if (!norm) return [];

  const phrases: string[] = [];
  for (const rule of REGIONAL_DIALECT_LEXICON) {
    if (rule.category === 'xung_ho' || rule.category === 'hoi_dap') continue;
    for (const pat of rule.dialectPatterns) {
      const escaped = pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`, 'i');
      if (regex.test(norm)) {
        phrases.push(rule.standardReplacement);
        break;
      }
    }
  }
  return phrases;
}

const SEARCH_STOPWORDS = new Set([
  'o', 'mo', 'chi', 'la', 'va', 'cho', 'cua', 'nguoi', 'thu', 'tuc', 'giay', 'to',
  'dau', 'nao', 'ban', 'quay', 'sao', 'nhu', 'the', 'nay', 'hom', 'bay', 'gio',
  'lam', 'man', 'rang', 'rua', 'co', 'khong', 'hong', 'no', 'duoc', 'dang', 'ky',
  'tai', 'hoi', 'xem', 'coi', 'muon', 'can', 'di', 've', 'voi', 'tui', 'toi',
  'bac', 'on', 'me', 'chau', 'con', 'nghen', 'nha', 'nhe', 'ca', 'bi', 'mat', 'xin', 'het', 'may', 'tien'
]);

const DISTINCTIVE_STANDARD_PHRASES = [
  'giay khai sinh', 'khai sinh', 'tu phap ho tich', 'ho tich',
  'can cuoc cong dan', 'cccd', 'chung thuc ban sao', 'chung thuc', 'sao y',
  'chung thuc chu ky', 'uy quyen', 'so yeu ly lich',
  'tinh trang hon nhan', 'doc than', 'dang ky ket hon', 'ket hon',
  'khai tu', 'giay bao tu',
  'nguoi cao tuoi', 'tro cap xa hoi', 'huu tri', 'luong huu', 'bao hiem xa hoi',
  'khuyet tat', 'mien giam hoc phi',
  'ho kinh doanh', 'an toan thuc pham',
  'ton giao', 'tin nguong', 'ban le thuoc la', 'ban le ruou', 'do uong co con',
  'vneid', 'dinh danh muc 2', 'photocopy', 'khu tien ich'
];

export function matchesDialectSearch(rawQuery: string, haystackRaw: string): boolean {
  const rawNorm = stripVietnameseTones(rawQuery);
  if (!rawNorm) return true;
  const haystack = stripVietnameseTones(haystackRaw);

  if (haystack.includes(rawNorm)) return true;

  // 1. Check distinctive statutory phrases triggered by matched domain dialect rules
  const matchedReplacements = getMatchedDialectStandardPhrases(rawQuery);
  if (matchedReplacements.length > 0) {
    const joined = matchedReplacements.join(' ');
    const candidatePhrases = DISTINCTIVE_STANDARD_PHRASES.filter((phrase) => joined.includes(phrase));
    if (candidatePhrases.some((phrase) => haystack.includes(phrase))) {
      return true;
    }
  }

  // 2. Fallback to meaningful raw tokens (whole words preferred)
  const rawContentTokens = Array.from(
    new Set(rawNorm.split(/[^a-z0-9]+/).filter((t) => t.length > 1 && !SEARCH_STOPWORDS.has(t)))
  );
  const tokensToCheck = rawContentTokens.length > 0
    ? rawContentTokens
    : Array.from(new Set(rawNorm.split(/[^a-z0-9]+/).filter((t) => t.length > 1)));

  if (tokensToCheck.length === 0) return false;
  const haystackWords = new Set(haystack.split(/[^a-z0-9]+/).filter(Boolean));
  const hitCount = tokensToCheck.filter((tok) => haystackWords.has(tok) || (tok.length >= 4 && haystack.includes(tok))).length;

  return hitCount >= Math.min(2, tokensToCheck.length);
}

/**
 * Chuẩn hóa câu hỏi/từ khóa của công dân có chứa tiếng địa phương Quảng Nam / Huế
 * Trả về chuỗi không dấu đã được bổ sung các từ khóa chuẩn hành chính tương ứng
 * (vẫn giữ nguyên chuỗi gốc không dấu để khớp chính xác searchKeywords địa phương).
 */
export function normalizeRegionalDialectForSearch(
  rawText: string,
  _dialect?: DialectProfile
): string {
  const norm = stripVietnameseTones(rawText);
  if (!norm) return '';

  const addedStandards: string[] = [];
  for (const rule of REGIONAL_DIALECT_LEXICON) {
    for (const pat of rule.dialectPatterns) {
      const escaped = pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`, 'i');
      if (regex.test(norm)) {
        addedStandards.push(rule.standardReplacement);
        break;
      }
    }
  }

  if (addedStandards.length === 0) return norm;
  return `${norm} ${addedStandards.join(' ')}`.replace(/\s+/g, ' ').trim();
}

function replaceVnBoundary(text: string, phraseRegex: string, replacement: string, flags = 'gi'): string {
  const safeFlags = flags.includes('u') ? flags : `${flags}u`;
  const re = new RegExp(`(^|[^\\p{L}\\p{N}_])(${phraseRegex})(?=[^\\p{L}\\p{N}_]|$)`, safeFlags);
  return text.replace(re, (_, prefix: string) => `${prefix}${replacement}`);
}

/**
 * Điều chỉnh nhẹ lời thoại đọc ra (TTS) để mang âm sắc và cách xưng hô gần gũi của từng vùng
 * nhưng tuyệt đối không làm sai lệch thuật ngữ pháp lý, số liệu, tên riêng hay ký hiệu hồ sơ.
 */
export function localizeSpokenTextForDialect(
  text: string,
  dialect?: DialectProfile
): string {
  if (!text || !dialect || dialect === 'standard' || dialect === 'danang') {
    return text;
  }

  let localized = text;

  if (dialect === 'quangnam') {
    // Giữ xưng hô Bác / cháu, thêm nét mộc mạc gần gũi Quảng Nam ở đầu/cuối câu chào thông thường
    localized = localized
      .replace(/^Kính chào Bác!/i, 'Dạ chào Bác ạ!')
      .replace(/^Chào Bác!/i, 'Dạ chào Bác ạ!')
      .replace(/xem và in/gi, 'coi và in');
    localized = replaceVnBoundary(localized, 'nhé ạ', 'nghen Bác', 'gi');
    localized = localized.replace(/(^|[^\p{L}\p{N}_])nhé(?=[.!?]?$)/iu, '$1nghen');
  } else if (dialect === 'hue') {
    // Trong giao tiếp Huế kính trọng người lớn tuổi thường thưa "Ôn Mệ" và trợ lý xưng "con"
    localized = localized
      .replace(/^Dạ thưa Bác,/i, 'Dạ thưa Ôn Mệ,')
      .replace(/^Dạ thưa Bác!/i, 'Dạ thưa Ôn, thưa Mệ!')
      .replace(/^Kính chào Bác!/i, 'Dạ thưa Ôn, thưa Mệ!')
      .replace(/^Chào Bác!/i, 'Dạ thưa Ôn, thưa Mệ!')
      .replace(/Kính chúc Bác/g, 'Con kính chúc Ôn Mệ')
      .replace(/ở đâu/gi, 'ở mô');

    localized = replaceVnBoundary(localized, 'Bác', 'Ôn Mệ', 'g');
    localized = replaceVnBoundary(localized, 'Cháu là', 'Con là', 'g');
    localized = replaceVnBoundary(localized, 'cháu sẽ', 'con sẽ', 'gi');
    localized = replaceVnBoundary(localized, 'cháu xin', 'con xin', 'gi');
    localized = replaceVnBoundary(localized, 'cháu rất vui', 'con rất vui', 'gi');
    localized = replaceVnBoundary(localized, 'cháu hướng dẫn', 'con hướng dẫn', 'gi');
    localized = replaceVnBoundary(localized, 'cháu đang', 'con đang', 'gi');
    localized = replaceVnBoundary(localized, 'cho cháu nghe', 'cho con nghe', 'gi');
    localized = replaceVnBoundary(localized, 'nhé ạ', 'với ạ', 'gi');
    localized = localized.replace(/(^|[^\p{L}\p{N}_])nhé(?=[.!?]?$)/iu, '$1ạ');
  }

  return localized;
}
