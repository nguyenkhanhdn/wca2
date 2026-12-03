import { Ward, Counter, Officer, PublicService } from '../types';

export const WARD_QUANGNAM: Ward = {
  id: 'ward-quangnam-tamky',
  name: 'Phường Tam Kỳ',
  district: 'Thành phố Tam Kỳ',
  city: 'Tỉnh Quảng Nam',
  address: 'Số 70 Hùng Vương, phường Tam Kỳ, tỉnh Quảng Nam',
  hotline: '0235 3852 119',
  workingHours: 'Thứ Hai đến Thứ Sáu: Sáng 07h30 - 11h30 | Chiều 13h30 - 17h00',
  supportOfficer: 'Đ/c Nguyễn Tấn Tín (Quầy Hướng dẫn ngay cửa vào)',
  description:
    'Trung tâm Phục vụ Hành chính công Phường Tam Kỳ, tỉnh Quảng Nam — phục vụ bà con tận tình, hỗ trợ ngôn ngữ địa phương Quảng Nam (ở mô, mần răng, khai sanh, tiền già, chứng thơ...) giúp người lớn tuổi dễ nghe, dễ hiểu.',
  dialectProfile: 'quangnam'
};

export const COUNTERS_QUANGNAM: Counter[] = [
  {
    id: 'qn-counter-1',
    wardId: 'ward-quangnam-tamky',
    code: 'Ô số 1',
    name: 'Tiếp nhận & Trả kết quả Tư pháp - Hộ tịch (Bàn 1)',
    officerId: 'qn-officer-1',
    officerName: 'Đ/c Võ Văn Quảng',
    primaryField: 'Tư pháp - Hộ tịch',
    description: 'Tiếp nhận khai sinh (khai sanh), kết hôn (hôn thú), khai tử, xác nhận độc thân.',
    positionNumber: 1,
    colorTheme: 'blue',
    isActive: true
  },
  {
    id: 'qn-counter-2',
    wardId: 'ward-quangnam-tamky',
    code: 'Ô số 2',
    name: 'Tiếp nhận Chứng thực bản sao & Chữ ký (Bàn 2)',
    officerId: 'qn-officer-2',
    officerName: 'Đ/c Phan Thị Thu Cúc',
    primaryField: 'Tư pháp - Chứng thực',
    description: 'Sao y công chứng giấy tờ, bằng cấp, căn cước công dân, chứng thực chữ ký, ủy quyền.',
    positionNumber: 2,
    colorTheme: 'blue',
    isActive: true
  },
  {
    id: 'qn-counter-3',
    wardId: 'ward-quangnam-tamky',
    code: 'Ô số 3',
    name: 'Dân tộc - Tôn giáo - Nội vụ & Thu lệ phí',
    officerId: 'qn-officer-3',
    officerName: 'Đ/c Huỳnh Ngọc Bảo',
    primaryField: 'Dân tộc - Tôn giáo - Nội vụ',
    description: 'Tiếp nhận đăng ký sinh hoạt tôn giáo, lễ hội tín ngưỡng và thu lệ phí tại quầy.',
    positionNumber: 3,
    colorTheme: 'purple',
    isActive: true
  },
  {
    id: 'qn-counter-4',
    wardId: 'ward-quangnam-tamky',
    code: 'Ô số 4',
    name: 'Hộ kinh doanh & An toàn thực phẩm',
    officerId: 'qn-officer-4',
    officerName: 'Đ/c Lê Thị Mỹ Duyên',
    primaryField: 'Kinh doanh & ATTP',
    description: 'Cấp giấy phép mở quán ăn, quán mì Quảng, tạp hóa và giấy chứng nhận vệ sinh ATTP.',
    positionNumber: 4,
    colorTheme: 'emerald',
    isActive: true
  },
  {
    id: 'qn-counter-5',
    wardId: 'ward-quangnam-tamky',
    code: 'Ô số 5',
    name: 'Chính sách Xã hội, Người cao tuổi & Hưu trí',
    officerId: 'qn-officer-5',
    officerName: 'Đ/c Trần Đình Sang',
    primaryField: 'An sinh xã hội & Hưu trí',
    description: 'Giải quyết trợ cấp người cao tuổi 70-75 tuổi, chế độ hưu trí, khuyết tật, miễn giảm học phí.',
    positionNumber: 5,
    colorTheme: 'teal',
    isActive: true
  },
  {
    id: 'qn-counter-6',
    wardId: 'ward-quangnam-tamky',
    code: 'Ô số 6',
    name: 'Công Thương & Hỗ trợ Nộp hồ sơ trực tuyến VNeID',
    officerId: 'qn-officer-6',
    officerName: 'Đ/c Trương Thị Kim Ngân',
    primaryField: 'Công Thương & Dịch vụ số',
    description: 'Giấy phép bán lẻ thuốc lá, rượu bia; hỗ trợ cài VNeID mức 2 và nộp hồ sơ trực tuyến.',
    positionNumber: 6,
    colorTheme: 'amber',
    isActive: true
  },
  {
    id: 'qn-counter-guide',
    wardId: 'ward-quangnam-tamky',
    code: 'Quầy Hướng dẫn',
    name: 'Quầy Tiếp đón, Lấy số & Viết hộ Tờ khai miễn phí',
    officerId: 'qn-officer-guide',
    officerName: 'Đ/c Nguyễn Tấn Tín',
    primaryField: 'Tiếp đón & Viết hộ đơn',
    description: 'Phát mẫu đơn, viết hộ tờ khai cho người lớn tuổi, lấy số thứ tự và chỉ dẫn vào đúng ô.',
    positionNumber: 7,
    colorTheme: 'indigo',
    isActive: true
  },
  {
    id: 'qn-counter-facility',
    wardId: 'ward-quangnam-tamky',
    code: 'Khu Tiện ích',
    name: 'Khu Photocopy miễn phí & Tiện ích Công dân',
    officerId: 'qn-officer-facility',
    officerName: 'Đ/c Bùi Thị Thanh Thảo',
    primaryField: 'Photocopy & Tiện ích',
    description: 'Photo giấy tờ miễn phí cho bà con, chuẩn bị nước trà nóng, kính lão đọc chữ.',
    positionNumber: 8,
    colorTheme: 'rose',
    isActive: true
  }
];

export const OFFICERS_QUANGNAM: Officer[] = COUNTERS_QUANGNAM.map((c, idx) => ({
  id: c.officerId,
  name: c.officerName.replace(/^Đ\/c\s+/i, 'Đồng chí '),
  title: `Chuyên viên ${c.primaryField}`,
  counterId: c.id,
  wardId: c.wardId,
  phone: `0235.3852.${201 + idx}`,
  fields: [c.primaryField],
  primaryDuties: [c.description, 'Hướng dẫn tận tình bà con bằng ngôn ngữ dễ hiểu, gần gũi'],
  concurrentRoles: idx === 2 ? ['Thủ quỹ thu lệ phí tại bộ phận Một cửa'] : undefined
}));

export const WARD_HUE: Ward = {
  id: 'ward-hue-thuanhoa',
  name: 'Phường Thuận Hóa',
  district: 'Quận Thuận Hóa',
  city: 'Thành phố Huế',
  address: 'Số 16 Lê Lợi, phường Thuận Hóa, thành phố Huế',
  hotline: '0234 3822 618',
  workingHours: 'Thứ Hai đến Thứ Sáu: Sáng 07h30 - 11h30 | Chiều 13h30 - 17h00',
  supportOfficer: 'Đ/c Tôn Thất Minh (Quầy Hướng dẫn ngay cửa vào)',
  description:
    'Trung tâm Phục vụ Hành chính công Phường Thuận Hóa, thành phố Huế — phục vụ nhẹ nhàng, kính trọng Ôn Mệ và bà con địa phương, hỗ trợ nghe hiểu tiếng Huế (chộ mô, răng rứa, chứng thơ, mần răng, tiền trợ cấp ôn mệ...).',
  dialectProfile: 'hue'
};

export const COUNTERS_HUE: Counter[] = [
  {
    id: 'hue-counter-1',
    wardId: 'ward-hue-thuanhoa',
    code: 'Ô số 1',
    name: 'Tiếp nhận & Trả kết quả Tư pháp - Hộ tịch (Bàn 1)',
    officerId: 'hue-officer-1',
    officerName: 'Đ/c Nguyễn Phước Bảo',
    primaryField: 'Tư pháp - Hộ tịch',
    description: 'Tiếp nhận khai sinh (khai sanh), kết hôn, khai tử, giấy xác nhận tình trạng hôn nhân.',
    positionNumber: 1,
    colorTheme: 'blue',
    isActive: true
  },
  {
    id: 'hue-counter-2',
    wardId: 'ward-hue-thuanhoa',
    code: 'Ô số 2',
    name: 'Chứng thực Bản sao & Chữ ký (Chứng thơ giấy tờ)',
    officerId: 'hue-officer-2',
    officerName: 'Đ/c Hoàng Thị Diệu Hiền',
    primaryField: 'Tư pháp - Chứng thực',
    description: 'Chứng thực sao y bản chính, chứng thực chữ ký sơ yếu lý lịch, giấy ủy quyền nhận lương hưu.',
    positionNumber: 2,
    colorTheme: 'blue',
    isActive: true
  },
  {
    id: 'hue-counter-3',
    wardId: 'ward-hue-thuanhoa',
    code: 'Ô số 3',
    name: 'Dân tộc - Tôn giáo - Nội vụ & Thu lệ phí',
    officerId: 'hue-officer-3',
    officerName: 'Đ/c Lê Công Minh Triết',
    primaryField: 'Dân tộc - Tôn giáo - Nội vụ',
    description: 'Đăng ký sinh hoạt tôn giáo tập trung, thông báo lễ hội chùa chiền/tín ngưỡng và thu lệ phí.',
    positionNumber: 3,
    colorTheme: 'purple',
    isActive: true
  },
  {
    id: 'hue-counter-4',
    wardId: 'ward-hue-thuanhoa',
    code: 'Ô số 4',
    name: 'Đăng ký Hộ kinh doanh & An toàn thực phẩm',
    officerId: 'hue-officer-4',
    officerName: 'Đ/c Trần Thị Ngọc Bích',
    primaryField: 'Kinh doanh & ATTP',
    description: 'Cấp phép mở quán bún bò Huế, quán chè, cửa hàng dịch vụ ăn uống và giấy chứng nhận ATTP.',
    positionNumber: 4,
    colorTheme: 'emerald',
    isActive: true
  },
  {
    id: 'hue-counter-5',
    wardId: 'ward-hue-thuanhoa',
    code: 'Ô số 5',
    name: 'Chính sách Xã hội, Ôn Mệ cao tuổi & Hưu trí',
    officerId: 'hue-officer-5',
    officerName: 'Đ/c Hồ Đắc Tuấn',
    primaryField: 'An sinh xã hội & Hưu trí',
    description: 'Hồ sơ trợ cấp Ôn Mệ 70-75 tuổi, chế độ hưu trí xã hội, người khuyết tật, miễn giảm học phí.',
    positionNumber: 5,
    colorTheme: 'teal',
    isActive: true
  },
  {
    id: 'hue-counter-6',
    wardId: 'ward-hue-thuanhoa',
    code: 'Ô số 6',
    name: 'Công Thương & Hỗ trợ Dịch vụ công Trực tuyến',
    officerId: 'hue-officer-6',
    officerName: 'Đ/c Nguyễn Thị Phương Thảo',
    primaryField: 'Công Thương & Dịch vụ số',
    description: 'Giấy phép bán lẻ thuốc lá, đồ uống có cồn; hỗ trợ Ôn Mệ cài VNeID và nộp hồ sơ trực tuyến.',
    positionNumber: 6,
    colorTheme: 'amber',
    isActive: true
  },
  {
    id: 'hue-counter-guide',
    wardId: 'ward-hue-thuanhoa',
    code: 'Quầy Hướng dẫn',
    name: 'Quầy Tiếp đón, Lấy số & Viết hộ Tờ khai cho Ôn Mệ',
    officerId: 'hue-officer-guide',
    officerName: 'Đ/c Tôn Thất Minh',
    primaryField: 'Tiếp đón & Viết hộ đơn',
    description: 'Phát mẫu đơn, viết giùm tờ khai cho Ôn Mệ mắt kém và hướng dẫn tới đúng ô chuyên môn.',
    positionNumber: 7,
    colorTheme: 'indigo',
    isActive: true
  },
  {
    id: 'hue-counter-facility',
    wardId: 'ward-hue-thuanhoa',
    code: 'Khu Tiện ích',
    name: 'Khu Photocopy miễn phí & Nước uống cho Công dân',
    officerId: 'hue-officer-facility',
    officerName: 'Đ/c Võ Thị Quỳnh Như',
    primaryField: 'Photocopy & Tiện ích',
    description: 'Photo giấy tờ miễn phí, bố trí kính lúp, bàn ghế ngồi nghỉ và nước trà phục vụ Ôn Mệ.',
    positionNumber: 8,
    colorTheme: 'rose',
    isActive: true
  }
];

export const OFFICERS_HUE: Officer[] = COUNTERS_HUE.map((c, idx) => ({
  id: c.officerId,
  name: c.officerName.replace(/^Đ\/c\s+/i, 'Đồng chí '),
  title: `Chuyên viên ${c.primaryField}`,
  counterId: c.id,
  wardId: c.wardId,
  phone: `0234.3822.${301 + idx}`,
  fields: [c.primaryField],
  primaryDuties: [c.description, 'Tiếp đón Ôn Mệ nhẹ nhàng, ân cần theo phong cách hành chính thân thiện Huế'],
  concurrentRoles: idx === 2 ? ['Thủ quỹ thu lệ phí tại bộ phận Một cửa'] : undefined
}));

interface RegionalPatch {
  summary?: string;
  audioScript: string;
  extraKeywords: string[];
  extraFaq?: { question: string; answer: string }[];
}

const QUANGNAM_PATCHES: Record<string, RegionalPatch> = {
  'srv-khai-sinh': {
    summary: 'Làm giấy khai sanh cho con cháu mới đẻ, tự động liên thông nhập khẩu thường trú và cấp thẻ bảo hiểm y tế miễn phí.',
    audioScript:
      'Dạ chào Bác ạ! Bác muốn đi làm giấy khai sanh cho cháu ngoại hay cháu nội, Bác mang Giấy chứng sinh bản chính ở bệnh viện, Căn cước công dân với Giấy kết hôn của cha mẹ cháu ra Ô số 1 gặp đồng chí Võ Văn Quảng nghen. Nếu chưa biết viết đơn, ghé Quầy Hướng dẫn gặp chú Tín viết giùm miễn phí. Thủ tục ni làm miễn phí cho trẻ em ạ.',
    extraKeywords: ['khai sanh', 'giấy khai sanh', 'làm khai sanh ở mô', 'cháu ngoại mới đẻ', 'bệnh viện tam kỳ'],
    extraFaq: [
      {
        question: 'Ông bà ngoại đi làm khai sanh giùm cháu ở Tam Kỳ có đặng không?',
        answer: 'Dạ đặng lắm ạ! Ông bà mang Giấy chứng sinh bản chính và CCCD của mình tới Ô số 1 gặp đồng chí Quảng để làm luôn, không cần giấy ủy quyền chi hết.'
      }
    ]
  },
  'srv-ket-hon': {
    summary: 'Đăng ký kết hôn (làm hôn thú) cho đôi bạn trẻ cư trú tại phường Tam Kỳ, trao giấy trong ngày.',
    audioScript:
      'Dạ chào Bác và hai em! Đi đăng ký kết hôn, làm hôn thú thì hai người cùng có mặt tại Ô số 1 gặp đồng chí Võ Văn Quảng, mang theo Căn cước công dân bản chính. Làm xong nhận Giấy chứng nhận kết hôn ngay trong ngày, miễn phí hoàn toàn ạ.',
    extraKeywords: ['làm hôn thú', 'cưới vợ', 'lấy chồng', 'kết hôn ở mô']
  },
  'srv-khai-tu': {
    summary: 'Đăng ký khai tử khi nhà có người mất, liên thông xóa thường trú và hỗ trợ chế độ mai táng.',
    audioScript:
      'Dạ xin chia buồn cùng gia đình Bác. Khi đi làm giấy khai tử cho người thân qua đời, Bác mang Giấy báo tử của bệnh viện hoặc tổ dân phố cùng Căn cước công dân của người mất tới Ô số 1 gặp đồng chí Võ Văn Quảng để được giải quyết ưu tiên ngay trong ngày, không tốn tiền lệ phí ạ.',
    extraKeywords: ['giấy báo tử', 'khai tử ở mô', 'người mất', 'làm đám ma']
  },
  'srv-chung-thuc-ban-sao': {
    summary: 'Chứng thơ, sao y công chứng các loại giấy tờ, căn cước công dân, bằng cấp, sổ đỏ lấy liền.',
    audioScript:
      'Dạ chào Bác! Bác đi chứng thơ, công chứng sao y giấy tờ thì mang bản gốc với bản photo tới Ô số 2 gặp cô Phan Thị Thu Cúc nghen. Nếu chưa photo sẵn ở nhà thì Bác qua bàn bên cạnh gặp cô Thảo photo miễn phí cho người lớn tuổi, ngồi chờ tầm 15 đến 20 phút là xong liền ạ.',
    extraKeywords: ['chứng thơ', 'đi chứng thơ', 'sao i', 'công chứng sao i', 'cang cước', 'chứng thực ở mô']
  },
  'srv-chung-thuc-chu-ky': {
    summary: 'Chứng thực chữ ký trong sơ yếu lý lịch, giấy ủy quyền lãnh lương hưu, giấy cam kết.',
    audioScript:
      'Dạ chào Bác! Khi đi chứng thực chữ ký hay giấy ủy quyền lãnh tiền giùm, Bác mang Căn cước công dân với giấy đó tới Ô số 2 gặp cô Cúc. Nhớ dặn kỹ là đừng ký tên sẵn ở nhà nghen Bác, tới trước mặt cán bộ mới ký để đóng dấu xác nhận, lệ phí 10 nghìn đồng một trường hợp ạ.',
    extraKeywords: ['chứng thực chữ ký ở mô', 'ủy quyền lãnh lương hưu', 'sơ yếu lý lịch', 'ký tên trước mặt cán bộ']
  },
  'srv-xac-nhan-hon-nhan': {
    summary: 'Cấp giấy xác nhận độc thân hoặc tình trạng hôn nhân để mua bán nhà đất, vay ngân hàng, kết hôn.',
    audioScript:
      'Dạ chào Bác! Cần xin giấy chứng nhận độc thân để làm ăn, mua bán đất hay cho con cưới hỏi, Bác mang Căn cước công dân tới Ô số 1 gặp đồng chí Võ Văn Quảng nghen. Lệ phí 15 nghìn đồng một bản, giải quyết ngay trong ngày nếu không cần xác minh ở nơi khác.',
    extraKeywords: ['giấy độc thân', 'xác nhận độc thân', 'chưa có vợ', 'chưa có chồng']
  },
  'srv-ton-giao-sinh-hoat': {
    summary: 'Đăng ký sinh hoạt tôn giáo tập trung, lễ hội tín ngưỡng tại địa bàn phường Tam Kỳ.',
    audioScript:
      'Dạ chào Bác! Đại diện cơ sở tôn giáo, đình chùa muốn thông báo lễ hội hay sinh hoạt tôn giáo tập trung thì nộp hồ sơ tại Ô số 3 gặp đồng chí Huỳnh Ngọc Bảo. Thủ tục ni hoàn toàn miễn phí ạ.',
    extraKeywords: ['lễ hội', 'chùa chiền', 'nhà thờ', 'sinh hoạt tôn giáo ở mô']
  },
  'srv-ho-kinh-doanh-moi': {
    summary: 'Cấp giấy phép mở hộ kinh doanh cá thể cho quán mì Quảng, quán ăn, tiệm tạp hóa, buôn bán tại nhà.',
    audioScript:
      'Dạ chào Bác! Bà con mình muốn mở quán mì Quảng, tiệm tạp hóa hay buôn bán nhỏ thì ghé Ô số 4 gặp cô Lê Thị Mỹ Duyên để đăng ký Hộ kinh doanh nghen. Mang theo Căn cước công dân với hợp đồng thuê mặt bằng hoặc sổ đỏ photo. Cô Duyên sẽ hướng dẫn ghi ngành nghề đàng hoàng, 3 ngày làm việc là có giấy phép ạ.',
    extraKeywords: ['quán mì quảng', 'mở quán mì quảng', 'tiệm tạp hóa', 'mở tiệm buôn bán', 'mần giấy phép kinh doanh']
  },
  'srv-an-toan-thuc-pham': {
    summary: 'Cấp giấy chứng nhận vệ sinh an toàn thực phẩm cho quán ăn, quán mì Quảng, cơ sở giải khát.',
    audioScript:
      'Dạ chào Bác! Sau khi có giấy phép kinh doanh quán ăn uống rồi, Bác qua Ô số 4 gặp cô Lê Thị Mỹ Duyên làm thủ tục chứng nhận an toàn thực phẩm nghen. Đoàn kiểm tra của phường sẽ tới coi bếp ăn đạt chuẩn rồi cấp giấy có giá trị 3 năm.',
    extraKeywords: ['vệ sinh quán ăn', 'an toàn thực phẩm quán mì quảng', 'giấy vệ sinh thực phẩm']
  },
  'srv-tro-cap-nguoi-cao-tuoi': {
    summary: 'Làm hồ sơ lãnh tiền già, trợ cấp xã hội hàng tháng và thẻ BHYT miễn phí cho người từ đủ 70, 75, 80 tuổi.',
    audioScript:
      'Dạ chúc Bác luôn mạnh khỏe nghen! Ở Quảng Nam mình, Bác hoặc người nhà đủ 70 tuổi thuộc hộ nghèo cận nghèo, hoặc từ đủ 75 tuổi trở lên không có lương hưu thì mang Căn cước công dân ra Ô số 5 gặp đồng chí Trần Đình Sang để làm hồ sơ lãnh tiền già hàng tháng và cấp thẻ bảo hiểm y tế miễn phí 100 phần trăm ạ.',
    extraKeywords: ['tiền già', 'lãnh tiền già', 'trợ cấp người già', 'mần răng lãnh tiền già', '70 tuổi', '75 tuổi']
  },
  'srv-huu-tri': {
    summary: 'Giải quyết chế độ hưu trí, lãnh lương hưu, trợ cấp hưu trí xã hội và chuyển nơi nhận lương hưu.',
    audioScript:
      'Dạ chào Bác! Bác cần hỏi thủ tục lãnh lương hưu, chuyển nơi nhận tiền hưu hay trợ cấp hưu trí xã hội thì mang Căn cước công dân với sổ bảo hiểm xã hội tới Ô số 5 gặp đồng chí Trần Đình Sang nghen. Cán bộ sẽ hỗ trợ nộp hồ sơ trực tuyến trên Cổng Dịch vụ công Quốc gia giúp Bác nhanh gọn, miễn phí ạ.',
    extraKeywords: ['tiền hưu', 'lãnh tiền hưu', 'hưu chý', 'chế độ hưu trí ở mô', 'sổ bảo hiểm xã hội']
  },
  'srv-tro-cap-khuyet-tat': {
    summary: 'Xác định mức độ khuyết tật và giải quyết trợ cấp cho người tàn tật, chất độc da cam.',
    audioScript:
      'Dạ chào Bác! Gia đình cần làm hồ sơ xác nhận khuyết tật cho người thân thì mang bệnh án hoặc giấy ra viện cùng Căn cước công dân tới Ô số 5 gặp đồng chí Trần Đình Sang để được hướng dẫn chi tiết, không tốn lệ phí ạ.',
    extraKeywords: ['người tàn tật', 'trợ cấp tàn tật', 'chất độc da cam', 'làm giấy khuyết tật ở mô']
  },
  'srv-mien-giam-hoc-phi': {
    summary: 'Xác nhận đơn xin miễn giảm học phí cho con em hộ nghèo, hộ cận nghèo đang đi học.',
    audioScript:
      'Dạ chào Bác! Bác đi xác nhận đơn xin miễn giảm học phí cho cháu đang đi học thì mang giấy mẫu của nhà trường với sổ hộ nghèo ra Ô số 5 gặp đồng chí Trần Đình Sang. Phường ký đóng dấu ngay trong ngày và miễn phí hoàn toàn ạ.',
    extraKeywords: ['xin giảm học phí', 'con đi học', 'hộ nghèo', 'xác nhận đơn học phí ở mô']
  },
  'srv-ban-le-thuoc-la-ruou': {
    summary: 'Cấp giấy phép bán lẻ thuốc lá, rượu bia cho tiệm tạp hóa, nhà hàng kinh doanh đúng quy định.',
    audioScript:
      'Dạ chào Bác! Tiệm tạp hóa hay quán ăn có bán lẻ thuốc lá, rượu bia thì Bác ghé Ô số 6 gặp cô Trương Thị Kim Ngân nộp bản sao giấy phép hộ kinh doanh và hợp đồng với nhà phân phối để xin cấp phép nghen.',
    extraKeywords: ['tạp hóa bán thuốc lá', 'bán rượu bia', 'giấy phép bán lẻ ở mô']
  },
  'srv-ho-tro-vneid-dvc': {
    summary: 'Cầm tay chỉ việc cài VNeID mức 2 và nộp hồ sơ trực tuyến miễn phí cho bà con và người lớn tuổi.',
    audioScript:
      'Dạ chào Bác! Nếu Bác chưa rành điện thoại thông minh, cứ ghé Ô số 6 gặp cô Ngân hoặc Quầy Hướng dẫn gặp chú Tín ngay cửa vào. Cán bộ phường cài Vi En Ai đi mức 2 và bấm nộp hồ sơ qua mạng giúp Bác hoàn toàn miễn phí ạ.',
    extraKeywords: ['cài vi en ai đi', 'làm trên điện thoại', 'nộp qua mạng', 'chỉ giùm nộp hồ sơ']
  }
};

const HUE_PATCHES: Record<string, RegionalPatch> = {
  'srv-khai-sinh': {
    summary: 'Đăng ký khai sanh cho cháu nhỏ mới sinh, liên thông luôn thường trú và thẻ BHYT miễn phí.',
    audioScript:
      'Dạ thưa Ôn, thưa Mệ ạ! Ôn Mệ đi làm giấy khai sanh cho cháu thì mang theo Giấy chứng sinh bản chính ở bệnh viện, Căn cước công dân và Giấy kết hôn của cha mạ cháu tới Ô số 1 gặp chú Nguyễn Phước Bảo ạ. Nếu Ôn Mệ mỏi mắt khó viết thì ghé Quầy Hướng dẫn gặp chú Minh viết giùm miễn phí. Thủ tục ni miễn phí hoàn toàn cho cháu nhỏ ạ.',
    extraKeywords: ['khai sanh', 'mệ làm khai sanh cho cháu', 'chộ mô làm khai sanh', 'cha mạ', 'bệnh viện trung ương huế'],
    extraFaq: [
      {
        question: 'Ôn Mệ đi làm giấy khai sanh giùm cho cháu được không rứa?',
        answer: 'Dạ thưa Ôn Mệ được ạ! Ôn hoặc Mệ chỉ cần mang Giấy chứng sinh bản chính và Căn cước công dân ra Ô số 1 gặp đồng chí Bảo là làm được liền, nỏ cần giấy ủy quyền chi mô ạ.'
      }
    ]
  },
  'srv-ket-hon': {
    summary: 'Đăng ký kết hôn cho công dân cư trú tại phường Thuận Hóa, trao giấy chứng nhận trang trọng trong ngày.',
    audioScript:
      'Dạ thưa Ôn Mệ và hai anh chị! Đi đăng ký kết hôn thì cả hai cùng có mặt tại Ô số 1 gặp đồng chí Nguyễn Phước Bảo, mang Căn cước công dân bản chính. Làm xong nhận Giấy chứng nhận kết hôn ngay trong ngày và miễn phí ạ.',
    extraKeywords: ['làm hôn thú', 'đăng ký cưới', 'cưới hỏi', 'chộ mô đăng ký kết hôn']
  },
  'srv-khai-tu': {
    summary: 'Đăng ký khai tử khi gia đình có người thân qua đời, liên thông xóa thường trú và chế độ mai táng.',
    audioScript:
      'Dạ thưa Ôn Mệ, con xin chia buồn cùng gia đình. Gia đình mang Giấy báo tử và Căn cước công dân của người đã mất tới Ô số 1 gặp đồng chí Nguyễn Phước Bảo để được ưu tiên làm trích lục khai tử ngay trong ngày, miễn phí lệ phí ạ.',
    extraKeywords: ['báo tử', 'khai tử chộ mô', 'người mất', 'giấy chứng tử']
  },
  'srv-chung-thuc-ban-sao': {
    summary: 'Chứng thơ, sao y công chứng Căn cước công dân, bằng cấp, học bạ, sổ đỏ nhận kết quả sau 15-30 phút.',
    audioScript:
      'Dạ thưa Ôn, thưa Mệ! Ôn Mệ đi chứng thơ, sao y giấy tờ thì mang bản gốc với bản photo tới Ô số 2 gặp cô Hoàng Thị Diệu Hiền ạ. Nếu chưa kịp photo ở nhà thì ghé Khu Tiện ích gặp cô Như photo miễn phí cho Ôn Mệ, ngồi nghỉ uống nước trà chừng 15 đến 20 phút là lấy đặng ngay ạ.',
    extraKeywords: ['chứng thơ', 'đi chứng thơ chộ mô', 'sao y giấy tờ', 'công chứng bằng cấp', 'photo miễn phí']
  },
  'srv-chung-thuc-chu-ky': {
    summary: 'Chứng thực chữ ký trong sơ yếu lý lịch, giấy ủy quyền lãnh lương hưu, giấy cam kết cá nhân.',
    audioScript:
      'Dạ thưa Ôn Mệ! Khi đi chứng thực chữ ký hay giấy ủy quyền lãnh tiền hưu, Ôn Mệ mang Căn cước công dân và tờ giấy chưa ký sẵn tới Ô số 2 gặp cô Hoàng Thị Diệu Hiền. Tới quầy Ôn Mệ ký trực tiếp trước mặt cán bộ, lệ phí 10 nghìn đồng một trường hợp ạ.',
    extraKeywords: ['chứng thực chữ ký chộ mô', 'ủy quyền lãnh lương hưu', 'giấy ủy quyền ôn mệ']
  },
  'srv-xac-nhan-hon-nhan': {
    summary: 'Cấp giấy xác nhận tình trạng hôn nhân (giấy độc thân) để chuyển nhượng nhà đất, vay vốn, kết hôn.',
    audioScript:
      'Dạ thưa Ôn Mệ! Xin giấy xác nhận độc thân hay tình trạng hôn nhân thì mang Căn cước công dân tới Ô số 1 gặp đồng chí Nguyễn Phước Bảo. Lệ phí 15 nghìn đồng một bản, giải quyết trong ngày làm việc ạ.',
    extraKeywords: ['giấy độc thân', 'chưa có vợ chồng', 'xác nhận hôn nhân chộ mô']
  },
  'srv-ton-giao-sinh-hoat': {
    summary: 'Tiếp nhận đăng ký sinh hoạt tôn giáo tập trung, thông báo lễ hội tại các cơ sở thờ tự ở Thuận Hóa.',
    audioScript:
      'Dạ thưa Ôn Mệ và quý vị! Đại diện chùa chiền, nhà thờ, cơ sở tín ngưỡng muốn đăng ký sinh hoạt tôn giáo tập trung hay thông báo lễ hội thì nộp văn bản tại Ô số 3 gặp đồng chí Lê Công Minh Triết. Thủ tục ni hoàn toàn miễn phí ạ.',
    extraKeywords: ['chùa chiền', 'lễ hội phật đản', 'sinh hoạt tôn giáo', 'nhà thờ huế']
  },
  'srv-ho-kinh-doanh-moi': {
    summary: 'Đăng ký mở hộ kinh doanh cá thể cho quán bún bò Huế, quán chè, cơm hến, sạp hàng chợ.',
    audioScript:
      'Dạ thưa Ôn Mệ và bà con! Muốn mở quán bún bò Huế, quán chè, cơm hến hay sạp buôn bán nhỏ thì ghé Ô số 4 gặp cô Trần Thị Ngọc Bích để làm giấy phép Hộ kinh doanh ạ. Mang theo Căn cước công dân với hợp đồng thuê mặt bằng hoặc sổ đỏ photo, sau 3 ngày làm việc là có kết quả ạ.',
    extraKeywords: ['quán bún bò', 'bún bò huế', 'quán chè huế', 'cơm hến', 'sạp chợ đông ba', 'mở quán ăn ở huế']
  },
  'srv-an-toan-thuc-pham': {
    summary: 'Cấp giấy chứng nhận cơ sở đủ điều kiện an toàn thực phẩm cho quán bún bò, quán ăn, giải khát.',
    audioScript:
      'Dạ thưa Ôn Mệ! Với quán ăn uống như bún bò Huế, cơm hến hay nước giải khát, sau khi có giấy hộ kinh doanh thì ghé Ô số 4 gặp cô Trần Thị Ngọc Bích để làm chứng nhận an toàn thực phẩm. Đoàn y tế phường sẽ tới kiểm tra và cấp giấy có giá trị 3 năm ạ.',
    extraKeywords: ['an toàn thực phẩm quán bún bò', 'vệ sinh quán ăn huế', 'giấy attp chộ mô']
  },
  'srv-tro-cap-nguoi-cao-tuoi': {
    summary: 'Hồ sơ hưởng trợ cấp xã hội hàng tháng và thẻ BHYT miễn phí cho Ôn Mệ từ đủ 70, 75, 80 tuổi.',
    audioScript:
      'Dạ con kính chúc Ôn, chúc Mệ luôn bình an mạnh khỏe ạ! Ôn Mệ từ đủ 70 tuổi thuộc hộ nghèo cận nghèo, hoặc từ đủ 75 tuổi trở lên không có lương hưu, chỉ cần mang Căn cước công dân tới Ô số 5 gặp đồng chí Hồ Đắc Tuấn để được viết hộ tờ khai hưởng tiền trợ cấp hàng tháng và cấp thẻ bảo hiểm y tế miễn phí 100 phần trăm ạ.',
    extraKeywords: ['tiền trợ cấp ôn mệ', 'ôn mệ cao tuổi', 'tiền người già', 'lãnh tiền già chộ mô', '75 tuổi']
  },
  'srv-huu-tri': {
    summary: 'Giải quyết chế độ hưu trí, hưởng lương hưu, trợ cấp hưu trí xã hội và chuyển nơi nhận lương hưu.',
    audioScript:
      'Dạ thưa Ôn, thưa Mệ! Khi cần giải quyết chế độ hưu trí, chuyển nơi nhận tiền hưu hay hỏi trợ cấp hưu trí xã hội, Ôn Mệ mang Căn cước công dân với sổ bảo hiểm xã hội tới Ô số 5 gặp đồng chí Hồ Đắc Tuấn. Con cháu cán bộ tại quầy sẽ bấm nộp trực tuyến trên Cổng Dịch vụ công Quốc gia giúp Ôn Mệ miễn phí ạ.',
    extraKeywords: ['tiền hưu', 'lãnh lương hưu', 'chế độ hưu trí chộ mô', 'ôn mệ hỏi lương hưu', 'bảo hiểm xã hội huế']
  },
  'srv-tro-cap-khuyet-tat': {
    summary: 'Xác định mức độ khuyết tật và giải quyết chế độ trợ cấp hàng tháng tại phường Thuận Hóa.',
    audioScript:
      'Dạ thưa Ôn Mệ! Khi cần xác định mức độ khuyết tật cho người thân, gia đình mang bệnh án, giấy ra viện và Căn cước công dân tới Ô số 5 gặp đồng chí Hồ Đắc Tuấn để được hướng dẫn thủ tục họp Hội đồng đánh giá, hoàn toàn miễn phí ạ.',
    extraKeywords: ['khuyết tật', 'người tàn tật', 'trợ cấp khuyết tật chộ mô']
  },
  'srv-mien-giam-hoc-phi': {
    summary: 'Xác nhận đơn xin miễn giảm học phí và hỗ trợ chi phí học tập cho con cháu đang đi học.',
    audioScript:
      'Dạ thưa Ôn Mệ! Gia đình cần xác nhận đơn miễn giảm học phí cho cháu đi học thì mang đơn của nhà trường và sổ hộ nghèo tới Ô số 5 gặp đồng chí Hồ Đắc Tuấn. Phường xác nhận đóng dấu ngay trong ngày và miễn phí ạ.',
    extraKeywords: ['miễn giảm học phí', 'xin giảm học phí chộ mô', 'hộ nghèo huế']
  },
  'srv-ban-le-thuoc-la-ruou': {
    summary: 'Cấp giấy phép bán lẻ thuốc lá, đồ uống có cồn cho cửa hàng tạp hóa, nhà hàng kinh doanh tại Huế.',
    audioScript:
      'Dạ thưa Ôn Mệ! Cửa hàng có bán lẻ thuốc lá hoặc rượu bia thì ghé Ô số 6 gặp cô Nguyễn Thị Phương Thảo mang theo bản sao giấy phép hộ kinh doanh và hợp đồng với nhà phân phối để làm thủ tục cấp phép ạ.',
    extraKeywords: ['bán lẻ thuốc lá', 'bán rượu bia', 'giấy phép bán lẻ chộ mô']
  },
  'srv-ho-tro-vneid-dvc': {
    summary: 'Hướng dẫn Ôn Mệ cài VNeID mức 2 và nộp hồ sơ trực tuyến miễn phí ngay tại quầy.',
    audioScript:
      'Dạ thưa Ôn, thưa Mệ! Nếu Ôn Mệ chưa quen dùng điện thoại thông minh, cứ ghé Ô số 6 gặp cô Thảo hoặc Quầy Hướng dẫn gặp chú Minh ngay cửa vào. Cán bộ sẽ cầm tay chỉ việc, cài Vi En Ai đi và nộp hồ sơ qua mạng giùm Ôn Mệ hoàn toàn miễn phí ạ.',
    extraKeywords: ['cài vi en ai đi', 'ô số 6 hướng dẫn', 'nộp hồ sơ qua mạng giùm ôn mệ']
  }
};

function adaptLegalAndSteps(
  baseServices: PublicService[],
  ward: Ward,
  counters: Counter[],
  patches: Record<string, RegionalPatch>,
  idPrefix: string
): PublicService[] {
  const counterMap = new Map(counters.map((c) => [c.id.replace(`${idPrefix}-`, ''), c]));
  const guideCounter = counters.find((c) => c.id.endsWith('guide'));

  return baseServices.map((srv) => {
    const patch = patches[srv.id];
    const mappedCounter = counterMap.get(srv.counterId) || counters[0];
    const newCounterId = mappedCounter.id;
    const baseOfficerShort = mappedCounter.officerName;
    const guideOfficerShort = guideCounter?.officerName || ward.supportOfficer;

    const localizedSteps = srv.steps.map((st, idx) => {
      let desc = st.description
        .replace(/Đ\/c\s+Đinh Phú Thịnh/g, baseOfficerShort)
        .replace(/Đ\/c\s+Đỗ Tấn Nhật/g, baseOfficerShort)
        .replace(/Đ\/c\s+Trần Đặng Bích Thuận/g, baseOfficerShort)
        .replace(/Đ\/c\s+Lê Thị Hồng Hạnh/g, baseOfficerShort)
        .replace(/Đ\/c\s+Hà Vương/g, baseOfficerShort)
        .replace(/Đ\/c\s+Phạm Thị Thái Nguyên/g, baseOfficerShort)
        .replace(/Đ\/c\s+Phạm Duy Đại/g, guideOfficerShort)
        .replace(/Phường Sơn Trà/g, ward.name);

      if (ward.dialectProfile === 'hue') {
        desc = desc.replace(/\bBác\b/g, 'Ôn Mệ');
      }

      const note = (st.counterNote || '')
        .replace(/Đ\/c\s+Đại/g, guideOfficerShort)
        .replace(/Đ\/c\s+Đinh Phú Thịnh|Đ\/c\s+Đỗ Tấn Nhật|Đ\/c\s+Trần Đặng Bích Thuận|Đ\/c\s+Lê Thị Hồng Hạnh|Đ\/c\s+Hà Vương|Đ\/c\s+Phạm Thị Thái Nguyên/g, baseOfficerShort)
        .replace(/UBND Phường Sơn Trà/g, `UBND ${ward.name}`);

      return {
        stepNumber: st.stepNumber || idx + 1,
        title: st.title,
        description: desc,
        counterNote: note || mappedCounter.code
      };
    });

    const baseFaq = (srv.faq || []).map((f) => ({
      question: f.question,
      answer: f.answer.replace(/Phường Sơn Trà/g, ward.name)
    }));

    return {
      ...srv,
      id: `${idPrefix}-${srv.id}`,
      wardId: ward.id,
      templateServiceId: srv.id,
      counterId: newCounterId,
      summary: patch?.summary || srv.summary,
      audioScript: patch?.audioScript || srv.audioScript,
      searchKeywords: Array.from(new Set([...srv.searchKeywords, ...(patch?.extraKeywords || [])])),
      steps: localizedSteps,
      faq: patch?.extraFaq ? [...patch.extraFaq, ...baseFaq] : baseFaq,
      requiredDocuments: srv.requiredDocuments.map((d, dIdx) => ({
        ...d,
        id: `${idPrefix}-${d.id}-${dIdx}`,
        note: d.note
          ? d.note
              .replace(/Đ\/c\s+Phạm Duy Đại/g, guideOfficerShort)
              .replace(/Phường Sơn Trà/g, ward.name)
          : undefined
      }))
    };
  });
}

export function buildRegionalDatasets(baseSonTraServices: PublicService[]) {
  const servicesQuangNam = adaptLegalAndSteps(
    baseSonTraServices,
    WARD_QUANGNAM,
    COUNTERS_QUANGNAM,
    QUANGNAM_PATCHES,
    'qn'
  );

  const servicesHue = adaptLegalAndSteps(
    baseSonTraServices,
    WARD_HUE,
    COUNTERS_HUE,
    HUE_PATCHES,
    'hue'
  );

  return {
    wards: [WARD_QUANGNAM, WARD_HUE],
    counters: [...COUNTERS_QUANGNAM, ...COUNTERS_HUE],
    officers: [...OFFICERS_QUANGNAM, ...OFFICERS_HUE],
    services: [...servicesQuangNam, ...servicesHue],
    quangNamBundle: {
      version: '2.0',
      locale: 'quangnam',
      ward: WARD_QUANGNAM,
      counters: COUNTERS_QUANGNAM,
      officers: OFFICERS_QUANGNAM,
      services: servicesQuangNam
    },
    hueBundle: {
      version: '2.0',
      locale: 'hue',
      ward: WARD_HUE,
      counters: COUNTERS_HUE,
      officers: OFFICERS_HUE,
      services: servicesHue
    }
  };
}
