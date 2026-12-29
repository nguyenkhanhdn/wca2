import {
  HouseholdPolicyCategory,
  HouseholdRecord,
  CommunityProgramCategory,
  CommunityProgram,
  CommunityActionType,
  CommunitySubmission,
  CommunitySubmissionStatus
} from '../types';
import {
  HAIVAN_HOUSEHOLDS,
  HAIVAN_COMMUNITY_PROGRAMS,
  HAIVAN_COMMUNITY_SUBMISSIONS
} from './haivanData';

export const POLICY_CATEGORY_META: Record<
  HouseholdPolicyCategory,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
  }
> = {
  gia_dinh_chinh_sach: {
    label: 'Gia đình chính sách',
    shortLabel: 'Chính sách',
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-200'
  },
  nguoi_co_cong: {
    label: 'Người có công với Cách mạng',
    shortLabel: 'Người có công',
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-400'
  },
  ho_ngheo: {
    label: 'Hộ nghèo',
    shortLabel: 'Hộ nghèo',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300'
  },
  ho_can_ngheo: {
    label: 'Hộ cận nghèo',
    shortLabel: 'Cận nghèo',
    badgeClass: 'bg-orange-100 text-orange-950 border-orange-300'
  },
  phu_nu_kho_khan: {
    label: 'Phụ nữ cần hỗ trợ sinh kế / việc làm',
    shortLabel: 'Phụ nữ khó khăn',
    badgeClass: 'bg-pink-100 text-pink-900 border-pink-300'
  },
  nguoi_cao_tuoi_neo_don: {
    label: 'Người cao tuổi neo đơn',
    shortLabel: 'NCT neo đơn',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300'
  },
  ho_dan_thuong: {
    label: 'Hộ dân cư ổn định',
    shortLabel: 'Hộ thường',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300'
  }
};

export const COMMUNITY_PROGRAM_CATEGORY_LABELS: Record<CommunityProgramCategory, string> = {
  day_nghe_phu_nu: 'Chi hội Phụ nữ · Dạy nghề',
  ho_tro_sinh_ke: 'Hỗ trợ sinh kế & Vốn vay',
  tham_hoi_chinh_sach: 'Thăm hỏi Gia đình chính sách',
  dao_tao_ky_nang_so: 'Tập huấn Kỹ năng số cộng đồng',
  tuyen_dung_viec_lam: 'Kết nối Việc làm tại chỗ'
};

export const COMMUNITY_ACTION_META: Record<
  CommunityActionType,
  {
    label: string;
    shortTitle: string;
    subtitle: string;
    badgeClass: string;
    cardClass: string;
  }
> = {
  hoc_nghe_ho_tro: {
    label: 'Đăng ký học nghề / Tham gia chương trình hỗ trợ',
    shortTitle: 'HỌC NGHỀ & HỖ TRỢ',
    subtitle: 'Lớp dạy nghề Chi hội Phụ nữ, tập huấn bán hàng, hỗ trợ vốn sinh kế',
    badgeClass: 'bg-pink-100 text-pink-900',
    cardClass: 'bg-pink-50 border-pink-300 hover:border-pink-500 text-pink-950'
  },
  de_nghi_giup: {
    label: 'Đề nghị được giúp đỡ',
    shortTitle: 'ĐỀ NGHỊ ĐƯỢC GIÚP',
    subtitle: 'Gia đình khó khăn, ốm đau, người già cần hỗ trợ trực tiếp tại nhà',
    badgeClass: 'bg-amber-100 text-amber-950',
    cardClass: 'bg-amber-50 border-amber-300 hover:border-amber-500 text-amber-950'
  },
  bao_nguoi_can_giup: {
    label: 'Báo người cần được quan tâm',
    shortTitle: 'BÁO NGƯỜI CẦN QUAN TÂM',
    subtitle: 'Hàng xóm báo giúp hoàn cảnh neo đơn, khó khăn để Tổ & Chi hội thăm hỏi',
    badgeClass: 'bg-teal-100 text-teal-950',
    cardClass: 'bg-teal-50 border-teal-300 hover:border-teal-500 text-teal-950'
  },
  dang_ky_tinh_nguyen: {
    label: 'Đăng ký tình nguyện viên',
    shortTitle: 'ĐĂNG KÝ TÌNH NGUYỆN',
    subtitle: 'Tham gia đội tình nguyện giúp việc nhà, dạy nghề, khám bệnh tại Tổ',
    badgeClass: 'bg-emerald-100 text-emerald-900',
    cardClass: 'bg-emerald-50 border-emerald-300 hover:border-emerald-500 text-emerald-950'
  },
  dong_gop: {
    label: 'Đóng góp / Tài trợ cộng đồng',
    shortTitle: 'ĐÓNG GÓP & TÀI TRỢ',
    subtitle: 'Ủng hộ học bổng, dụng cụ nghề, nhu yếu phẩm tới đúng hộ cần giúp',
    badgeClass: 'bg-sky-100 text-sky-900',
    cardClass: 'bg-sky-50 border-sky-300 hover:border-sky-500 text-sky-950'
  },
  tuyen_dung: {
    label: 'Tuyển dụng / Nhận người làm',
    shortTitle: 'TUYỂN DỤNG VIỆC LÀM',
    subtitle: 'Cơ sở sản xuất, hộ kinh doanh nhận học viên phụ nữ & lao động địa phương',
    badgeClass: 'bg-indigo-100 text-indigo-900',
    cardClass: 'bg-indigo-50 border-indigo-300 hover:border-indigo-500 text-indigo-950'
  }
};

export const COMMUNITY_SUBMISSION_STATUS_LABELS: Record<CommunitySubmissionStatus, string> = {
  moi_tiep_nhan: 'Mới tiếp nhận',
  dang_ket_noi: 'Tổ / Chi hội đang kết nối',
  da_hoan_thanh: 'Đã xử lý / Kết nối xong'
};

export const INITIAL_HOUSEHOLDS: HouseholdRecord[] = [
  ...HAIVAN_HOUSEHOLDS,
  // PHƯỜNG SƠN TRÀ
  {
    id: 'hh-st-01',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-01',
    groupName: 'Tổ dân phố 12 - Mân Thái',
    houseCode: 'ST12-004',
    headOfHousehold: 'Bác Trần Thị Mười (Mẹ liệt sĩ / NCT)',
    phone: '0905214801',
    address: 'Số 14/06 Kiệt 14 Nguyễn Phan Vinh, Tổ 12',
    directionsHint:
      'Từ Nhà văn hóa Tổ 12 đi thẳng vào kiệt 14 Nguyễn Phan Vinh khoảng 80m, rẽ trái ở ngã ba đầu tiên, nhà thứ 3 bên tay phải có cổng sơn xanh.',
    memberCount: 2,
    femaleCount: 2,
    elderlyCount: 1,
    policyCategories: ['gia_dinh_chinh_sach', 'nguoi_co_cong'],
    womenAssociationMember: true,
    needsSupportTags: ['Thăm hỏi định kỳ', 'Khám sức khỏe tại nhà'],
    notes: 'Bác tuổi cao đi lại chậm, sống cùng cháu gái làm nghề may gia công.',
    mapX: 39,
    mapY: 36,
    lat: 16.0878,
    lng: 108.245,
    updatedAt: '2026-12-05T08:30:00.000Z',
    visitLogs: [
      {
        id: 'vlog-st-01',
        visitedAt: '2026-11-28T09:00:00.000Z',
        visitorUnit: 'Chi hội Phụ nữ Tổ 12 & Tổ trưởng Nguyễn Văn Hòa',
        purpose: 'Thăm hỏi gia đình chính sách & kiểm tra sức khỏe định kỳ',
        supportGiven: 'Quà dinh dưỡng & hỗ trợ đo huyết áp',
        note: 'Bác khỏe, mong cháu gái được học thêm khóa cắt may nâng cao của Chi hội.'
      }
    ]
  },
  {
    id: 'hh-st-02',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-01',
    groupName: 'Tổ dân phố 12 - Mân Thái',
    houseCode: 'ST12-019',
    headOfHousehold: 'Chị Lê Thị Thu Hương',
    phone: '0935612490',
    address: 'Số 22 Kiệt 08 Nguyễn Phan Vinh, Tổ 12',
    directionsHint:
      'Từ đường Nguyễn Phan Vinh rẽ vào Kiệt 08 (cạnh tiệm tạp hóa Cô Ba), đi thẳng 120m tới cuối hẻm nhỏ bên trái.',
    memberCount: 4,
    femaleCount: 3,
    elderlyCount: 0,
    policyCategories: ['ho_ngheo', 'phu_nu_kho_khan'],
    womenAssociationMember: true,
    needsSupportTags: ['Học nghề may / nấu ăn', 'Việc làm tại chỗ', 'Hỗ trợ vốn sinh kế'],
    notes: 'Mẹ đơn thân nuôi 2 con nhỏ đi học, rất mong được học nghề và nhận hàng gia công về làm tại nhà.',
    mapX: 33,
    mapY: 40,
    lat: 16.0872,
    lng: 108.2432,
    updatedAt: '2026-12-06T10:15:00.000Z',
    visitLogs: [
      {
        id: 'vlog-st-02',
        visitedAt: '2026-12-02T14:30:00.000Z',
        visitorUnit: 'Chi hội Phụ nữ Phường Sơn Trà',
        purpose: 'Khảo sát nhu cầu học nghề phụ nữ hộ nghèo',
        supportGiven: 'Tư vấn đăng ký lớp Dạy nghề May & Giới thiệu vay vốn NHCSXH',
        note: 'Chị Hương đăng ký lớp May công nghiệp buổi tối.'
      }
    ]
  },
  {
    id: 'hh-st-03',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-02',
    groupName: 'Tổ dân phố 25 - Thọ Quang',
    houseCode: 'ST25-008',
    headOfHousehold: 'Bác Đặng Văn Bảy (Thương binh 3/4)',
    phone: '0905884312',
    address: 'Lô 12B Đường Lê Đức Thọ (gần Nhà SHCĐ Thọ Quang)',
    directionsHint:
      'Từ Nhà sinh hoạt cộng đồng Thọ Quang (45 Lê Đức Thọ) đi xuôi về hướng Âu thuyền 150m, rẽ phải vào dãy nhà liền kề lô 12B.',
    memberCount: 3,
    femaleCount: 1,
    elderlyCount: 2,
    policyCategories: ['nguoi_co_cong', 'gia_dinh_chinh_sach'],
    womenAssociationMember: false,
    needsSupportTags: ['Thăm hỏi ngày lễ', 'Hỗ trợ hồ sơ BHYT'],
    notes: 'Hai bác lớn tuổi, con trai đi làm ăn xa.',
    mapX: 69,
    mapY: 26,
    lat: 16.0901,
    lng: 108.2535,
    updatedAt: '2026-12-04T09:00:00.000Z',
    visitLogs: [
      {
        id: 'vlog-st-03',
        visitedAt: '2026-11-20T08:45:00.000Z',
        visitorUnit: 'Tổ trưởng Trần Quốc Dũng & Hội CCB',
        purpose: 'Thăm hỏi sức khỏe & hướng dẫn gia hạn thẻ BHYT người có công',
        supportGiven: 'Hỗ trợ làm thủ tục trực tuyến tại nhà'
      }
    ]
  },
  {
    id: 'hh-st-04',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-03',
    groupName: 'Tổ dân phố 08 - Nại Hiên Đông',
    houseCode: 'ST08-011',
    headOfHousehold: 'Bà Nguyễn Thị Sáu',
    phone: '0913772108',
    address: 'Kiệt 28/11 Chu Huy Mân, Tổ 08',
    directionsHint:
      'Từ Nhà văn hóa Nại Hiên (28 Chu Huy Mân) đi vào kiệt bên hông 60m, rẽ phải qua 2 căn nhà cấp 4 là tới.',
    memberCount: 1,
    femaleCount: 1,
    elderlyCount: 1,
    policyCategories: ['nguoi_cao_tuoi_neo_don', 'ho_can_ngheo', 'phu_nu_kho_khan'],
    womenAssociationMember: true,
    needsSupportTags: ['Hỗ trợ nhu yếu phẩm', 'Thăm hỏi sức khỏe', 'Sửa chữa điện nước'],
    notes: 'Sống một mình ở tuổi 76, mắt kém, cần người hỗ trợ dọn dẹp và đi chợ khi trái gió trở trời.',
    mapX: 26,
    mapY: 75,
    lat: 16.0791,
    lng: 108.241,
    updatedAt: '2026-12-07T07:45:00.000Z',
    visitLogs: [
      {
        id: 'vlog-st-04',
        visitedAt: '2026-12-06T16:00:00.000Z',
        visitorUnit: 'Tổ trưởng Phạm Thị Thu Cúc & Đội tình nguyện Tổ 08',
        purpose: 'Kiểm tra hệ thống điện sinh hoạt & tặng gạo hỗ trợ tháng 12',
        supportGiven: '10kg gạo + kiểm tra bóng đèn bếp'
      }
    ]
  },
  {
    id: 'hh-st-05',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-04',
    groupName: 'Tổ dân phố 19 - Phước Mỹ Bắc',
    houseCode: 'ST19-005',
    headOfHousehold: 'Chị Võ Thị Kim Loan',
    phone: '0905749811',
    address: 'Kiệt 42 Hồ Nghinh nối dài, Tổ 19',
    directionsHint:
      'Từ ngã ba Hoàng Sa - Hồ Nghinh nối dài đi vào 200m, rẽ phải vào kiệt 42, căn nhà thứ 5 bên trái.',
    memberCount: 3,
    femaleCount: 2,
    elderlyCount: 0,
    policyCategories: ['ho_can_ngheo', 'phu_nu_kho_khan'],
    womenAssociationMember: true,
    needsSupportTags: ['Học nghề chế biến hải sản / bán hàng online', 'Kết nối việc làm'],
    notes: 'Chồng mất sớm, đang bán đồ ăn sáng nhỏ trước nhà, muốn học cách bán hàng trên Zalo và làm món ăn vặt.',
    mapX: 74,
    mapY: 63,
    lat: 16.0821,
    lng: 108.2548,
    updatedAt: '2026-12-08T11:20:00.000Z',
    visitLogs: []
  },

  // PHƯỜNG TAM KỲ - QUẢNG NAM
  {
    id: 'hh-qn-01',
    wardId: 'ward-quangnam-tamky',
    groupId: 'tdp-qn-01',
    groupName: 'Khối phố An Hà Tây',
    houseCode: 'KT01-012',
    headOfHousehold: 'Bác Huỳnh Thị Lựu (Vợ Liệt sĩ)',
    phone: '0914228977',
    address: 'Số 32/9 Kiệt Trần Cao Vân, Khối phố An Hà Tây',
    directionsHint:
      'Từ Nhà văn hóa Khối phố An Hà Tây đi thẳng vào kiệt 32 Trần Cao Vân khoảng 100m, nhà cuối dãy bên phải.',
    memberCount: 2,
    femaleCount: 2,
    elderlyCount: 1,
    policyCategories: ['gia_dinh_chinh_sach', 'nguoi_co_cong'],
    womenAssociationMember: true,
    needsSupportTags: ['Thăm hỏi chính sách', 'Hỗ trợ làm giấy tờ tại nhà'],
    notes: 'Gia đình chính sách tiêu biểu, cháu gái đang tìm việc làm thêm tại Tam Kỳ.',
    mapX: 32,
    mapY: 45,
    lat: 15.5741,
    lng: 108.4686,
    updatedAt: '2026-12-03T09:00:00.000Z',
    visitLogs: []
  },
  {
    id: 'hh-qn-02',
    wardId: 'ward-quangnam-tamky',
    groupId: 'tdp-qn-02',
    groupName: 'Khối phố Mỹ Hòa',
    houseCode: 'KT02-007',
    headOfHousehold: 'Chị Nguyễn Thị Bích Ngọc',
    phone: '0935664710',
    address: 'Kiệt 15 Trưng Nữ Vương, Khối phố Mỹ Hòa',
    directionsHint:
      'Từ Quảng trường 24/3 rẽ vào đường Trưng Nữ Vương 250m, vào kiệt 15 bên tay trái.',
    memberCount: 4,
    femaleCount: 3,
    elderlyCount: 1,
    policyCategories: ['ho_ngheo', 'phu_nu_kho_khan'],
    womenAssociationMember: true,
    needsSupportTags: ['Học nghề đan lát / may', 'Hỗ trợ học bổng con nhỏ'],
    notes: 'Hộ nghèo có mẹ già hay đau ốm, cần việc làm linh hoạt giờ giấc.',
    mapX: 70,
    mapY: 31,
    lat: 15.5774,
    lng: 108.4802,
    updatedAt: '2026-12-04T15:10:00.000Z',
    visitLogs: []
  },

  // PHƯỜNG THUẬN HÓA - HUẾ
  {
    id: 'hh-hue-01',
    wardId: 'ward-hue-thuanhoa',
    groupId: 'tdp-hue-01',
    groupName: 'Tổ dân phố 03 - Phú Hội',
    houseCode: 'HU03-016',
    headOfHousehold: 'Mệ Tôn Nữ Thị Diệu (Người có công)',
    phone: '0914115890',
    address: 'Kiệt 18/4 Đống Đa, Tổ 03 Phú Hội',
    directionsHint:
      'Từ Nhà sinh hoạt cộng đồng Tổ 3 (Kiệt 18 Đống Đa) đi sâu vào trong 50m, nhà cổng gỗ bên tay trái.',
    memberCount: 2,
    femaleCount: 2,
    elderlyCount: 1,
    policyCategories: ['nguoi_co_cong', 'gia_dinh_chinh_sach', 'nguoi_cao_tuoi_neo_don'],
    womenAssociationMember: true,
    needsSupportTags: ['Thăm hỏi sức khỏe', 'Hỗ trợ sửa mái tôn mùa mưa'],
    notes: 'Mệ ở cùng cháu gái đang học nghề làm bánh Huế.',
    mapX: 27,
    mapY: 44,
    lat: 16.4644,
    lng: 107.5865,
    updatedAt: '2026-12-05T09:20:00.000Z',
    visitLogs: []
  },
  {
    id: 'hh-hue-02',
    wardId: 'ward-hue-thuanhoa',
    groupId: 'tdp-hue-02',
    groupName: 'Tổ dân phố 07 - Vĩnh Ninh',
    houseCode: 'HU07-021',
    headOfHousehold: 'Chị Trần Thị Thanh Mai',
    phone: '0934887199',
    address: 'Kiệt 102 Nguyễn Huệ, Tổ 07 Vĩnh Ninh',
    directionsHint:
      'Từ Nhà văn hóa Tổ 7 Vĩnh Ninh (Kiệt 102 Nguyễn Huệ) đi thẳng 70m, rẽ phải hẻm nhỏ thứ 2.',
    memberCount: 3,
    femaleCount: 2,
    elderlyCount: 0,
    policyCategories: ['ho_can_ngheo', 'phu_nu_kho_khan'],
    womenAssociationMember: true,
    needsSupportTags: ['Học nghề thêu / làm bánh Huế', 'Hỗ trợ bán hàng online'],
    notes: 'Hội viên Chi hội Phụ nữ Tổ 7, mong tham gia lớp nghề truyền thống kết hợp bán online.',
    mapX: 60,
    mapY: 59,
    lat: 16.461,
    lng: 107.5952,
    updatedAt: '2026-12-06T14:00:00.000Z',
    visitLogs: []
  }
];

export const INITIAL_COMMUNITY_PROGRAMS: CommunityProgram[] = [
  ...HAIVAN_COMMUNITY_PROGRAMS,
  {
    id: 'prog-st-01',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-01',
    groupName: 'Tổ dân phố 12 - Mân Thái',
    title: 'Lớp Dạy nghề May & Sửa đồ gia đình miễn phí cho Phụ nữ Tổ 12',
    category: 'day_nghe_phu_nu',
    organizer: 'Chi hội Phụ nữ Tổ 12 & Hội LHPN Phường Sơn Trà',
    schedule: 'Tối Thứ 3, 5, 7 (18h30 - 20h30) · Khai giảng tuần tới',
    location: 'Nhà văn hóa Tổ dân phố 12 (Kiệt 14 Nguyễn Phan Vinh)',
    targetAudience: 'Phụ nữ hộ nghèo, cận nghèo, mẹ đơn thân & nữ thanh niên tại Tổ',
    supportBenefits: 'Miễn 100% học phí, tài trợ vải thực hành & giới thiệu nhận hàng may gia công tại nhà',
    slotsTotal: 20,
    slotsRegistered: 11,
    isActive: true,
    createdAt: '2026-12-02T08:00:00.000Z'
  },
  {
    id: 'prog-st-02',
    wardId: 'ward-sontra',
    title: 'Tập huấn Làm đặc sản mắm/bánh & Bán hàng Zalo cho Hội viên Phụ nữ',
    category: 'ho_tro_sinh_ke',
    organizer: 'Hội LHPN Phường Sơn Trà & Tổ Công nghệ số cộng đồng',
    schedule: 'Sáng Chủ Nhật (08h00 - 11h00)',
    location: 'Hội trường UBND Phường Sơn Trà (06 Nguyễn Phan Vinh)',
    targetAudience: 'Phụ nữ buôn bán nhỏ, hộ cận nghèo toàn Phường Sơn Trà',
    supportBenefits: 'Hướng dẫn đóng gói thực phẩm sạch, tạo gian hàng Zalo và hỗ trợ tiếp cận vốn vay ưu đãi',
    slotsTotal: 35,
    slotsRegistered: 22,
    isActive: true,
    createdAt: '2026-12-03T08:00:00.000Z'
  },
  {
    id: 'prog-st-03',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-03',
    groupName: 'Tổ dân phố 08 - Nại Hiên Đông',
    title: 'Chiến dịch Thăm hỏi & Khám sức khỏe tại nhà cho Người cao tuổi, Chính sách',
    category: 'tham_hoi_chinh_sach',
    organizer: 'UBND Phường Sơn Trà, Trạm Y tế & Chi hội Phụ nữ Tổ 08',
    schedule: 'Thứ 7 hàng tuần (07h30 - 11h00)',
    location: 'Đến từng hộ gia đình chính sách, hộ nghèo, NCT neo đơn theo bản đồ Tổ',
    targetAudience: 'Gia đình chính sách, người có công, người cao tuổi neo đơn',
    supportBenefits: 'Đo huyết áp, tư vấn thuốc, trao quà nhu yếu phẩm & hỗ trợ sửa điện nước',
    slotsTotal: 30,
    slotsRegistered: 16,
    isActive: true,
    createdAt: '2026-12-04T08:00:00.000Z'
  },
  {
    id: 'prog-qn-01',
    wardId: 'ward-quangnam-tamky',
    groupId: 'tdp-qn-02',
    groupName: 'Khối phố Mỹ Hòa',
    title: 'Lớp Dạy nghề Đan lát thủ công & May túi vải cho Chi hội Phụ nữ',
    category: 'day_nghe_phu_nu',
    organizer: 'Chi hội Phụ nữ Khối phố Mỹ Hòa & Hội LHPN Phường Tam Kỳ',
    schedule: 'Sáng Thứ 2, 4, 6 (08h00 - 10h30)',
    location: 'Nhà sinh hoạt cộng đồng Khối phố Mỹ Hòa',
    targetAudience: 'Phụ nữ hộ nghèo, cận nghèo và lao động nữ nhàn rỗi',
    supportBenefits: 'Bao tiêu đầu ra sản phẩm thủ công, thu nhập ổn định ngay tại nhà',
    slotsTotal: 25,
    slotsRegistered: 14,
    isActive: true,
    createdAt: '2026-12-03T08:00:00.000Z'
  },
  {
    id: 'prog-hue-01',
    wardId: 'ward-hue-thuanhoa',
    groupId: 'tdp-hue-02',
    groupName: 'Tổ dân phố 07 - Vĩnh Ninh',
    title: 'Lớp Nghề Làm bánh Huế & Kết nối bán hàng du lịch cho Phụ nữ Tổ 07',
    category: 'day_nghe_phu_nu',
    organizer: 'Chi hội Phụ nữ Tổ 07 Vĩnh Ninh & UBND Phường Thuận Hóa',
    schedule: 'Chiều Thứ 3, Thứ 5 (14h30 - 17h00)',
    location: 'Nhà văn hóa Tổ 7 Vĩnh Ninh (Kiệt 102 Nguyễn Huệ)',
    targetAudience: 'Hội viên phụ nữ, hộ cận nghèo cần tạo sinh kế',
    supportBenefits: 'Truyền nghề miễn phí từ nghệ nhân địa phương & hỗ trợ kết nối tiêu thụ',
    slotsTotal: 20,
    slotsRegistered: 13,
    isActive: true,
    createdAt: '2026-12-04T08:00:00.000Z'
  }
];

export const INITIAL_COMMUNITY_SUBMISSIONS: CommunitySubmission[] = [
  ...HAIVAN_COMMUNITY_SUBMISSIONS,
  {
    id: 'csub-st-01',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-01',
    groupName: 'Tổ dân phố 12 - Mân Thái',
    actionType: 'hoc_nghe_ho_tro',
    programId: 'prog-st-01',
    programTitle: 'Lớp Dạy nghề May & Sửa đồ gia đình miễn phí cho Phụ nữ Tổ 12',
    applicantName: 'Chị Lê Thị Thu Hương',
    applicantPhone: '0935612490',
    title: 'Đăng ký học lớp May & Sửa đồ gia đình buổi tối',
    details: 'Chị Hương thuộc hộ nghèo Tổ 12, xin theo học khóa may buổi tối để có thể nhận hàng về làm thêm tại nhà.',
    status: 'dang_ket_noi',
    createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    statusLogs: [
      {
        status: 'moi_tiep_nhan',
        label: 'Tiếp nhận đăng ký học nghề tại Kiosk',
        timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString()
      },
      {
        status: 'dang_ket_noi',
        label: 'Chi hội Phụ nữ Tổ 12 đã xếp lịch nhập học khóa mới',
        timestamp: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
        actor: 'Chi hội Phụ nữ Tổ 12'
      }
    ]
  },
  {
    id: 'csub-st-02',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-03',
    groupName: 'Tổ dân phố 08 - Nại Hiên Đông',
    actionType: 'bao_nguoi_can_giup',
    applicantName: 'Anh Phạm Văn Tín (Hàng xóm cùng kiệt)',
    applicantPhone: '0905318422',
    targetPersonName: 'Bà Nguyễn Thị Sáu (76 tuổi, sống một mình)',
    targetAddress: 'Kiệt 28/11 Chu Huy Mân, Tổ 08',
    title: 'Báo hộ bà Sáu bị hỏng bóng đèn bếp & cần thăm hỏi sức khỏe',
    details: 'Mấy hôm nay bà Sáu đau khớp gối không tự đi chợ được, bóng đèn khu bếp bị cháy. Nhờ Tổ trưởng và Chi hội ghé hỗ trợ giúp.',
    status: 'moi_tiep_nhan',
    createdAt: new Date(Date.now() - 1000 * 60 * 65).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 65).toISOString(),
    statusLogs: [
      {
        status: 'moi_tiep_nhan',
        label: 'Người dân báo tin cần quan tâm tại Tổ 08',
        timestamp: new Date(Date.now() - 1000 * 60 * 65).toISOString()
      }
    ]
  },
  {
    id: 'csub-st-03',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-02',
    groupName: 'Tổ dân phố 25 - Thọ Quang',
    actionType: 'tuyen_dung',
    applicantName: 'Xưởng May Gia Công Minh Tâm (Khu vực Thọ Quang)',
    applicantPhone: '0914889201',
    targetAddress: '58 Lê Đức Thọ, Phường Sơn Trà',
    title: 'Tuyển 05 thợ phụ may hoặc nhận học viên sau lớp dạy nghề Chi hội Phụ nữ',
    details: 'Nhận chị em phụ nữ địa phương làm việc theo ca linh hoạt hoặc nhận hàng về nhà làm sau khi hoàn thành lớp đào tạo may của phường.',
    contributionOrJobMeta: 'Thu nhập 6.5 - 9 triệu/tháng · Hỗ trợ nhận việc tại nhà',
    status: 'dang_ket_noi',
    createdAt: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    statusLogs: [
      {
        status: 'moi_tiep_nhan',
        label: 'Tiếp nhận tin tuyển dụng cộng đồng',
        timestamp: new Date(Date.now() - 1000 * 60 * 300).toISOString()
      },
      {
        status: 'dang_ket_noi',
        label: 'Đã gắn kết nối với học viên lớp Dạy nghề Chi hội Phụ nữ',
        timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
        actor: 'Hội LHPN Phường Sơn Trà'
      }
    ]
  },
  {
    id: 'csub-qn-01',
    wardId: 'ward-quangnam-tamky',
    groupId: 'tdp-qn-02',
    groupName: 'Khối phố Mỹ Hòa',
    actionType: 'dong_gop',
    applicantName: 'Hội Doanh nghiệp trẻ Tam Kỳ',
    applicantPhone: '0905112889',
    title: 'Ủng hộ 10 bộ dụng cụ đan lát & 20 phần quà gia đình chính sách',
    details: 'Tài trợ trực tiếp cho lớp dạy nghề Chi hội Phụ nữ Khối phố Mỹ Hòa và thăm hỏi các hộ chính sách dịp cuối năm.',
    contributionOrJobMeta: '10 bộ dụng cụ nghề + 20 suất quà',
    status: 'moi_tiep_nhan',
    createdAt: new Date(Date.now() - 1000 * 60 * 110).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 110).toISOString(),
    statusLogs: [
      {
        status: 'moi_tiep_nhan',
        label: 'Tiếp nhận đăng ký đóng góp tài trợ',
        timestamp: new Date(Date.now() - 1000 * 60 * 110).toISOString()
      }
    ]
  },
  {
    id: 'csub-hue-01',
    wardId: 'ward-hue-thuanhoa',
    groupId: 'tdp-hue-01',
    groupName: 'Tổ dân phố 03 - Phú Hội',
    actionType: 'dang_ky_tinh_nguyen',
    applicantName: 'Đoàn viên Lê Hoàng Anh (Thợ điện nước)',
    applicantPhone: '0934128900',
    title: 'Đăng ký tình nguyện sửa điện nước miễn phí cho các Mệ cao tuổi',
    details: 'Sẵn sàng hỗ trợ kiểm tra, sửa chữa bóng đèn, công tắc, vòi nước cho các hộ gia đình chính sách và người cao tuổi neo đơn vào cuối tuần.',
    status: 'dang_ket_noi',
    createdAt: new Date(Date.now() - 1000 * 60 * 150).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 80).toISOString(),
    statusLogs: [
      {
        status: 'moi_tiep_nhan',
        label: 'Tiếp nhận đăng ký tình nguyện viên',
        timestamp: new Date(Date.now() - 1000 * 60 * 150).toISOString()
      },
      {
        status: 'dang_ket_noi',
        label: 'Tổ dân phố 03 đã kết nối lịch hỗ trợ cuối tuần',
        timestamp: new Date(Date.now() - 1000 * 60 * 80).toISOString()
      }
    ]
  }
];
