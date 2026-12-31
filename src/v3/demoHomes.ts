import { db } from '../context/wardSync';
import type { ResidentialGroup } from '../types';
import type { Row } from './cloud';

type GroupRef = Pick<ResidentialGroup, 'id' | 'name'> & Partial<ResidentialGroup>;

interface MemberSeed {
  name: string;
  year: number;
  female?: boolean;
  residence?: 'Thường trú' | 'Tạm trú';
  merit?: boolean;
  benefit?: boolean;
  alone?: boolean;
  disabled?: boolean;
  medical?: boolean;
  livelihood?: boolean;
}

interface HomeSeedTemplate {
  codeSuffix: string;
  groupIndex: number; // 0..4
  localIndex: number; // 0..5
  headOfHousehold: string;
  phone: string;
  address: string;
  directionsHint: string;
  policyCategories: string[];
  needsSupportTags: string[];
  business?: boolean;
  evac?: '' | 'Chờ hỗ trợ' | 'Đang di chuyển' | 'An toàn';
  evacNeeds?: string;
  shelter?: string;
  livelihood?: string;
  consent?: boolean;
  invitation?: string;
  beforeAid?: string;
  afterAid?: string;
  aidDate?: string;
  outcome?: '' | 'Có việc làm' | 'Tăng thu nhập' | 'Thoát nghèo';
  notes: string;
  members: MemberSeed[];
}

export interface DemoSeedResult {
  created: number;
  skipped: number;
  failed: number;
  syncedGroups: number;
  groupsUsed: string[];
  lastError: string;
}

// 6 distinct 2D offsets (~45m–160m apart) so no two pins ever overlap inside a residential group
const LOCAL_OFFSETS: [number, number][] = [
  [0.00055, -0.00085],
  [0.00095, 0.00035],
  [-0.00035, 0.00095],
  [-0.0009, 0.00015],
  [-0.00065, -0.00095],
  [0.00025, -0.00015]
];

// Fallback cluster spread when a group doesn't have its own lat/lng pin yet
const GROUP_SPREAD_OFFSETS: [number, number][] = [
  [0.0022, -0.0032],
  [0.0031, 0.0019],
  [-0.0018, -0.0028],
  [-0.0025, 0.0024],
  [0.0006, 0.0042]
];

function getWardCenter(wardId: string): { lat: number; lng: number } {
  if (wardId === 'ward-haivan') {
    return { lat: 16.0968, lng: 108.1265 };
  }
  if (wardId === 'ward-quangnam-tamky') {
    return { lat: 15.5736, lng: 108.474 };
  }
  if (wardId === 'ward-hue-thuanhoa') {
    return { lat: 16.4637, lng: 107.5909 };
  }
  // Default: Phường Sơn Trà
  return { lat: 16.0875, lng: 108.2465 };
}

function buildDemoTemplates(): HomeSeedTemplate[] {
  const y = new Date().getFullYear();
  return [
    // ==================== TỔ 1 (6 hộ) ====================
    {
      codeSuffix: '01-01',
      groupIndex: 0,
      localIndex: 0,
      headOfHousehold: 'Bà Trần Thị Mười (Mẹ liệt sĩ · Mẫu)',
      phone: '0905000101',
      address: 'Số 14/06 Kiệt 14 (Dữ liệu mẫu)',
      directionsHint: 'Từ điểm sinh hoạt tổ đi vào kiệt 80m, rẽ trái, nhà thứ 3 cổng xanh.',
      policyCategories: ['gia_dinh_chinh_sach', 'nguoi_co_cong'],
      needsSupportTags: ['Thăm hỏi định kỳ', 'Khám sức khỏe tại nhà'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Cần hỗ trợ di chuyển khi sơ tán',
      shelter: 'Nhà văn hóa phường',
      consent: true,
      invitation: 'Chương trình khám sức khỏe người có công',
      notes: 'Dữ liệu mẫu: Gia đình liệt sĩ, cụ bà 82 tuổi sống cùng cháu gái.',
      members: [
        { name: 'Trần Thị Mười', year: y - 82, female: true, merit: true },
        { name: 'Nguyễn Thị Lan Anh', year: y - 28, female: true, livelihood: true }
      ]
    },
    {
      codeSuffix: '01-02',
      groupIndex: 0,
      localIndex: 1,
      headOfHousehold: 'Chị Lê Thị Thu Hương (Hộ nghèo · Mẫu)',
      phone: '0905000102',
      address: 'Số 22 Kiệt 08 (Dữ liệu mẫu)',
      directionsHint: 'Từ trục đường chính rẽ vào kiệt 120m tới cuối hẻm bên trái.',
      policyCategories: ['ho_ngheo', 'phu_nu_kho_khan'],
      needsSupportTags: ['Học nghề may', 'Học bổng trẻ em khó khăn', 'Hỗ trợ sinh kế'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Mẹ đơn thân nuôi 2 con nhỏ',
      livelihood: 'Mong học nghề may & nhận hàng gia công',
      consent: true,
      invitation: 'Lớp dạy nghề may Chi hội Phụ nữ',
      beforeAid: 'Thu nhập bấp bênh',
      afterAid: 'Đang tham gia lớp nghề',
      aidDate: `${y}-11-20`,
      outcome: 'Tăng thu nhập',
      notes: 'Dữ liệu mẫu: Hộ nghèo, mẹ đơn thân nuôi 2 con nhỏ (dưới 6 tuổi & tiểu học).',
      members: [
        { name: 'Lê Thị Thu Hương', year: y - 34, female: true, benefit: true, livelihood: true },
        { name: 'Lê Minh Khang', year: y - 9, benefit: true },
        { name: 'Lê Ngọc Bảo Trâm', year: y - 4, female: true, benefit: true }
      ]
    },
    {
      codeSuffix: '01-03',
      groupIndex: 0,
      localIndex: 2,
      headOfHousehold: 'Ông Phạm Quốc Hùng (Kinh doanh · Mẫu)',
      phone: '0905000103',
      address: 'Số 35 Đường chính (Dữ liệu mẫu)',
      directionsHint: 'Mặt tiền đường chính, gần ngã ba trường học.',
      policyCategories: [],
      needsSupportTags: [],
      business: true,
      evac: 'An toàn',
      notes: 'Dữ liệu mẫu: Hộ kinh doanh tạp hóa nhỏ, có người thân tạm trú.',
      members: [
        { name: 'Phạm Quốc Hùng', year: y - 49 },
        { name: 'Võ Thị Hạnh', year: y - 46, female: true },
        { name: 'Phạm Tuấn Kiệt', year: y - 21, residence: 'Tạm trú' }
      ]
    },
    {
      codeSuffix: '01-04',
      groupIndex: 0,
      localIndex: 3,
      headOfHousehold: 'Ông Nguyễn Đình Lộc (NCT 70 tuổi · Mẫu)',
      phone: '0905000104',
      address: 'Số 07 Kiệt 02 (Dữ liệu mẫu)',
      directionsHint: 'Đi qua tiệm bánh mì 30m, nhà cấp 4 màu vàng bên phải.',
      policyCategories: ['nguoi_cao_tuoi_neo_don'],
      needsSupportTags: ['Mừng thọ 70 tuổi', 'Hỗ trợ nhu yếu phẩm'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Cụ ông 70 tuổi sống một mình, cần người gọi kiểm tra khi mưa bão',
      shelter: 'Nhà sinh hoạt cộng đồng tổ 1',
      notes: 'Dữ liệu mẫu: Người cao tuổi neo đơn đúng mốc mừng thọ 70 tuổi.',
      members: [
        { name: 'Nguyễn Đình Lộc', year: y - 70, alone: true, benefit: true }
      ]
    },
    {
      codeSuffix: '01-05',
      groupIndex: 0,
      localIndex: 4,
      headOfHousehold: 'Anh Đỗ Văn Trung (Trẻ dưới 6 tuổi · Mẫu)',
      phone: '0905000105',
      address: 'Số 19 Ngõ 11 (Dữ liệu mẫu)',
      directionsHint: 'Sát cạnh sân bóng chuyền khu dân cư.',
      policyCategories: ['ho_can_ngheo'],
      needsSupportTags: ['Hỗ trợ sữa & BHYT trẻ nhỏ'],
      evac: 'An toàn',
      notes: 'Dữ liệu mẫu: Hộ cận nghèo có 2 con nhỏ dưới 6 tuổi.',
      members: [
        { name: 'Đỗ Văn Trung', year: y - 33 },
        { name: 'Trần Thị Quỳnh', year: y - 30, female: true, livelihood: true },
        { name: 'Đỗ Minh Quân', year: y - 5, benefit: true },
        { name: 'Đỗ Ngọc Hân', year: y - 2, female: true, benefit: true }
      ]
    },
    {
      codeSuffix: '01-06',
      groupIndex: 0,
      localIndex: 5,
      headOfHousehold: 'Ông Hoàng Văn Tâm (Thương binh 1/4 · Mẫu)',
      phone: '0905000106',
      address: 'Số 44 Đường nhánh (Dữ liệu mẫu)',
      directionsHint: 'Đối diện hiệu sách mini, nhà có giàn hoa giấy.',
      policyCategories: ['gia_dinh_chinh_sach', 'nguoi_co_cong'],
      needsSupportTags: ['Chăm sóc y tế tại nhà', 'Thăm hỏi ngày lễ'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Thương binh nặng sử dụng máy trợ thở định kỳ',
      shelter: 'Trạm y tế phường',
      notes: 'Dữ liệu mẫu: Thương binh 1/4 phụ thuộc thiết bị y tế.',
      members: [
        { name: 'Hoàng Văn Tâm', year: y - 73, merit: true, medical: true, disabled: true },
        { name: 'Lê Thị Bé', year: y - 69, female: true }
      ]
    },

    // ==================== TỔ 2 (6 hộ) ====================
    {
      codeSuffix: '02-01',
      groupIndex: 1,
      localIndex: 0,
      headOfHousehold: 'Ông Đặng Văn Bảy (Thương binh 3/4 · Mẫu)',
      phone: '0905000201',
      address: 'Lô 12B Khu dân cư (Dữ liệu mẫu)',
      directionsHint: 'Gần nhà sinh hoạt cộng đồng, đi xuôi 150m rẽ phải.',
      policyCategories: ['gia_dinh_chinh_sach', 'nguoi_co_cong'],
      needsSupportTags: ['Thăm hỏi ngày lễ', 'Hỗ trợ BHYT'],
      evac: 'An toàn',
      shelter: 'Trường tiểu học gần tổ',
      notes: 'Dữ liệu mẫu: Thương binh 3/4 đúng diện mừng thọ 75 tuổi.',
      members: [
        { name: 'Đặng Văn Bảy', year: y - 75, merit: true },
        { name: 'Nguyễn Thị Hoa', year: y - 72, female: true }
      ]
    },
    {
      codeSuffix: '02-02',
      groupIndex: 1,
      localIndex: 1,
      headOfHousehold: 'Chị Huỳnh Thị Bích (Trẻ khuyết tật · Mẫu)',
      phone: '0905000202',
      address: 'Kiệt 19/4 Đường nội bộ (Dữ liệu mẫu)',
      directionsHint: 'Đi qua tiệm thuốc 50m rẽ vào kiệt 19, căn nhà thứ 4 bên phải.',
      policyCategories: ['ho_can_ngheo'],
      needsSupportTags: ['Hỗ trợ trẻ em khuyết tật', 'Học bổng & vật tư y tế'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Có trẻ khuyết tật vận động cần hỗ trợ bế/xe lăn',
      livelihood: 'Cần việc làm tại nhà để chăm con',
      consent: true,
      invitation: 'Tập huấn bán hàng online tại nhà',
      notes: 'Dữ liệu mẫu: Hộ cận nghèo có trẻ em 11 tuổi khuyết tật vận động.',
      members: [
        { name: 'Huỳnh Thị Bích', year: y - 39, female: true, livelihood: true },
        { name: 'Nguyễn Văn Tài', year: y - 41 },
        { name: 'Nguyễn Bảo Nam', year: y - 11, disabled: true, benefit: true }
      ]
    },
    {
      codeSuffix: '02-03',
      groupIndex: 1,
      localIndex: 2,
      headOfHousehold: 'Chị Ngô Thị Thanh Thảo (Phụ nữ khó khăn · Mẫu)',
      phone: '0905000203',
      address: 'Số 08 Ngõ 03 (Dữ liệu mẫu)',
      directionsHint: 'Sát cạnh sân sinh hoạt cộng đồng khu dân cư.',
      policyCategories: ['phu_nu_kho_khan'],
      needsSupportTags: ['Kết nối việc làm', 'Gửi trẻ mầm non'],
      livelihood: 'Mong học bán hàng online',
      notes: 'Dữ liệu mẫu: Hộ phụ nữ cần hỗ trợ sinh kế, có con nhỏ 5 tuổi.',
      members: [
        { name: 'Ngô Thị Thanh Thảo', year: y - 31, female: true, livelihood: true },
        { name: 'Trần Gia Huy', year: y - 5 }
      ]
    },
    {
      codeSuffix: '02-04',
      groupIndex: 1,
      localIndex: 3,
      headOfHousehold: 'Bà Mai Thị Lựu (NCT 80 tuổi · Mẫu)',
      phone: '0905000204',
      address: 'Số 31 Kiệt 07 (Dữ liệu mẫu)',
      directionsHint: 'Cuối kiệt 07, nhà mái tôn xanh cạnh cây bàng.',
      policyCategories: ['ho_ngheo'],
      needsSupportTags: ['Mừng thọ 80 tuổi', 'Theo dõi huyết áp'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Cụ bà 80 tuổi đi lại chậm, sống cùng con trai đi làm xa',
      notes: 'Dữ liệu mẫu: Hộ nghèo có người cao tuổi đúng mốc mừng thọ 80 tuổi.',
      members: [
        { name: 'Mai Thị Lựu', year: y - 80, female: true, benefit: true },
        { name: 'Phạm Văn Sơn', year: y - 52 }
      ]
    },
    {
      codeSuffix: '02-05',
      groupIndex: 1,
      localIndex: 4,
      headOfHousehold: 'Anh Vũ Minh Tuấn (Hộ tạm trú · Mẫu)',
      phone: '0905000205',
      address: 'Dãy trọ 12A, Phòng 02 (Dữ liệu mẫu)',
      directionsHint: 'Đường số 3 rẽ phải 60m, cổng dãy trọ màu kem.',
      policyCategories: [],
      needsSupportTags: ['Đăng ký BHYT trẻ nhỏ'],
      evac: 'An toàn',
      notes: 'Dữ liệu mẫu: Gia đình công nhân tạm trú có con nhỏ 3 tuổi.',
      members: [
        { name: 'Vũ Minh Tuấn', year: y - 32, residence: 'Tạm trú' },
        { name: 'Nguyễn Thị Nhung', year: y - 29, female: true, residence: 'Tạm trú' },
        { name: 'Vũ Gia Linh', year: y - 3, female: true, residence: 'Tạm trú' }
      ]
    },
    {
      codeSuffix: '02-06',
      groupIndex: 1,
      localIndex: 5,
      headOfHousehold: 'Bà Lê Thị Mỹ (Nhà trọ · Mẫu)',
      phone: '0905000206',
      address: 'Số 58 Đường số 4 (Dữ liệu mẫu)',
      directionsHint: 'Gần quán cà phê góc ngã tư, nhà 3 tầng có biển nhà trọ.',
      policyCategories: [],
      needsSupportTags: [],
      business: true,
      evac: 'An toàn',
      notes: 'Dữ liệu mẫu: Hộ kinh doanh dịch vụ nhà trọ 6 phòng.',
      members: [
        { name: 'Lê Thị Mỹ', year: y - 56, female: true },
        { name: 'Trần Hữu Phước', year: y - 58 },
        { name: 'Lê Hoàng Anh', year: y - 23, residence: 'Tạm trú' }
      ]
    },

    // ==================== TỔ 3 (6 hộ) ====================
    {
      codeSuffix: '03-01',
      groupIndex: 2,
      localIndex: 0,
      headOfHousehold: 'Bà Nguyễn Thị Sáu (NCT neo đơn · Mẫu)',
      phone: '0905000301',
      address: 'Kiệt 28/11 Khu thấp trũng (Dữ liệu mẫu)',
      directionsHint: 'Đi vào kiệt bên hông 60m, qua 2 căn nhà cấp 4 là tới.',
      policyCategories: ['nguoi_cao_tuoi_neo_don', 'ho_ngheo'],
      needsSupportTags: ['Theo dõi y tế', 'Sửa điện nước', 'Hỗ trợ nhu yếu phẩm'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Ưu tiên cao: Cụ 80 tuổi neo đơn, phụ thuộc thiết bị y tế',
      shelter: 'Trạm y tế phường',
      notes: 'Dữ liệu mẫu: Người cao tuổi neo đơn (80 tuổi - mừng thọ), phụ thuộc thiết bị y tế.',
      members: [
        { name: 'Nguyễn Thị Sáu', year: y - 80, female: true, alone: true, medical: true, benefit: true }
      ]
    },
    {
      codeSuffix: '03-02',
      groupIndex: 2,
      localIndex: 1,
      headOfHousehold: 'Bà Đỗ Thị Cúc (Vợ liệt sĩ · Mẫu)',
      phone: '0905000302',
      address: 'Số 16 Kiệt 05 (Dữ liệu mẫu)',
      directionsHint: 'Cách đầu kiệt 05 khoảng 40m, nhà mái ngói đỏ.',
      policyCategories: ['gia_dinh_chinh_sach', 'nguoi_co_cong'],
      needsSupportTags: ['Thăm hỏi gia đình chính sách'],
      evac: 'Đang di chuyển',
      shelter: 'Nhà văn hóa phường',
      notes: 'Dữ liệu mẫu: Gia đình liệt sĩ, sống cùng con và cháu nhỏ 3 tuổi.',
      members: [
        { name: 'Đỗ Thị Cúc', year: y - 78, female: true, merit: true },
        { name: 'Lê Văn Phong', year: y - 44 },
        { name: 'Lê Minh Châu', year: y - 3, female: true }
      ]
    },
    {
      codeSuffix: '03-03',
      groupIndex: 2,
      localIndex: 2,
      headOfHousehold: 'Anh Trương Quang Minh (Hộ tạm trú · Mẫu)',
      phone: '0905000303',
      address: 'Phòng trọ số 04, Kiệt 12 (Dữ liệu mẫu)',
      directionsHint: 'Cuối kiệt 12 dãy phòng trọ xanh.',
      policyCategories: ['ho_can_ngheo'],
      needsSupportTags: ['Hỗ trợ sữa & BHYT trẻ nhỏ'],
      notes: 'Dữ liệu mẫu: Hộ tạm trú hoàn cảnh khó khăn có con nhỏ 2 tuổi.',
      members: [
        { name: 'Trương Quang Minh', year: y - 29, residence: 'Tạm trú' },
        { name: 'Phan Thị Thu', year: y - 27, female: true, residence: 'Tạm trú', livelihood: true },
        { name: 'Trương Gia Bảo', year: y - 2, residence: 'Tạm trú', benefit: true }
      ]
    },
    {
      codeSuffix: '03-04',
      groupIndex: 2,
      localIndex: 3,
      headOfHousehold: 'Ông Cao Văn Hải (Bệnh binh · Mẫu)',
      phone: '0905000304',
      address: 'Số 03 Đường ven hồ (Dữ liệu mẫu)',
      directionsHint: 'Ngay sát bờ Đông hồ điều tiết, nhà tường gạch mộc.',
      policyCategories: ['gia_dinh_chinh_sach', 'nguoi_co_cong'],
      needsSupportTags: ['Hỗ trợ thuốc định kỳ', 'Khám tại nhà'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Bệnh binh cao tuổi có bệnh tim mạch',
      shelter: 'Nhà sinh hoạt cộng đồng tổ 3',
      notes: 'Dữ liệu mẫu: Bệnh binh 75 tuổi (mừng thọ) có theo dõi y tế.',
      members: [
        { name: 'Cao Văn Hải', year: y - 75, merit: true, medical: true },
        { name: 'Đặng Thị Lý', year: y - 71, female: true }
      ]
    },
    {
      codeSuffix: '03-05',
      groupIndex: 2,
      localIndex: 4,
      headOfHousehold: 'Chị Nguyễn Thị Phương (Trẻ khó khăn · Mẫu)',
      phone: '0905000305',
      address: 'Số 24 Kiệt 18 (Dữ liệu mẫu)',
      directionsHint: 'Đi vào kiệt 18 khoảng 90m, rẽ trái căn nhà cuối.',
      policyCategories: ['ho_ngheo', 'phu_nu_kho_khan'],
      needsSupportTags: ['Học bổng tiếp sức đến trường', 'Đồ dùng học tập'],
      livelihood: 'Nhận phụ bếp hoặc giúp việc theo giờ',
      consent: true,
      invitation: 'Kết nối việc làm Chi hội Phụ nữ',
      beforeAid: 'Thu nhập không ổn định',
      afterAid: 'Có việc làm bán thời gian gần nhà',
      aidDate: `${y}-11-12`,
      outcome: 'Có việc làm',
      notes: 'Dữ liệu mẫu: Hộ nghèo có 2 con đi học hoàn cảnh khó khăn.',
      members: [
        { name: 'Nguyễn Thị Phương', year: y - 38, female: true, benefit: true, livelihood: true },
        { name: 'Trần Hoàng Nam', year: y - 13, benefit: true },
        { name: 'Trần Thảo Vy', year: y - 10, female: true, benefit: true }
      ]
    },
    {
      codeSuffix: '03-06',
      groupIndex: 2,
      localIndex: 5,
      headOfHousehold: 'Anh Lê Quốc Việt (Kinh doanh ăn uống · Mẫu)',
      phone: '0905000306',
      address: 'Số 81 Trục đường chính (Dữ liệu mẫu)',
      directionsHint: 'Quán bún sáng ngay ngã ba công viên.',
      policyCategories: [],
      needsSupportTags: [],
      business: true,
      evac: 'An toàn',
      notes: 'Dữ liệu mẫu: Hộ kinh doanh quán ăn nhỏ.',
      members: [
        { name: 'Lê Quốc Việt', year: y - 42 },
        { name: 'Hồ Thị Trinh', year: y - 40, female: true },
        { name: 'Lê Minh Thư', year: y - 15, female: true }
      ]
    },

    // ==================== TỔ 4 (6 hộ) ====================
    {
      codeSuffix: '04-01',
      groupIndex: 3,
      localIndex: 0,
      headOfHousehold: 'Bà Hồ Thị Sen (Bà ngoại nuôi cháu · Mẫu)',
      phone: '0905000401',
      address: 'Số 09 Kiệt 42 (Dữ liệu mẫu)',
      directionsHint: 'Đi vào kiệt 42 khoảng 100m bên tay trái.',
      policyCategories: ['ho_ngheo'],
      needsSupportTags: ['Học bổng trẻ mồ côi', 'Quần áo sách vở', 'Thăm hỏi định kỳ'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Bà tuổi cao nuôi 2 cháu nhỏ đi học',
      notes: 'Dữ liệu mẫu: Hộ nghèo có 2 trẻ em hoàn cảnh đặc biệt khó khăn sống cùng bà ngoại 70 tuổi (mừng thọ).',
      members: [
        { name: 'Hồ Thị Sen', year: y - 70, female: true, benefit: true },
        { name: 'Võ Thị Yến Nhi', year: y - 12, female: true, benefit: true },
        { name: 'Võ Hoàng Long', year: y - 7, benefit: true }
      ]
    },
    {
      codeSuffix: '04-02',
      groupIndex: 3,
      localIndex: 1,
      headOfHousehold: 'Ông Bùi Văn Đức (Thương binh 2/4 · Mẫu)',
      phone: '0905000402',
      address: 'Số 41 Đường ven kênh (Dữ liệu mẫu)',
      directionsHint: 'Đối diện cổng phụ trường THCS.',
      policyCategories: ['gia_dinh_chinh_sach', 'nguoi_co_cong'],
      needsSupportTags: ['Kiểm tra huyết áp định kỳ', 'Hỗ trợ y tế tại nhà'],
      evac: 'An toàn',
      notes: 'Dữ liệu mẫu: Thương binh 2/4 có bệnh nền cần theo dõi thiết bị y tế.',
      members: [
        { name: 'Bùi Văn Đức', year: y - 74, merit: true, medical: true },
        { name: 'Mai Thị Tuyết', year: y - 71, female: true }
      ]
    },
    {
      codeSuffix: '04-03',
      groupIndex: 3,
      localIndex: 2,
      headOfHousehold: 'Ông Lý Văn Thành (Nhà trọ · Mẫu)',
      phone: '0905000403',
      address: 'Số 72 Đường liên tổ (Dữ liệu mẫu)',
      directionsHint: 'Nhà 2 tầng mặt tiền đường liên tổ.',
      policyCategories: [],
      needsSupportTags: [],
      business: true,
      notes: 'Dữ liệu mẫu: Hộ kinh doanh nhà trọ nhỏ, có khách tạm trú.',
      members: [
        { name: 'Lý Văn Thành', year: y - 53 },
        { name: 'Đinh Thị Kim', year: y - 50, female: true },
        { name: 'Nguyễn Ngọc Ánh', year: y - 24, female: true, residence: 'Tạm trú' },
        { name: 'Trần Đức Mạnh', year: y - 26, residence: 'Tạm trú' }
      ]
    },
    {
      codeSuffix: '04-04',
      groupIndex: 3,
      localIndex: 3,
      headOfHousehold: 'Ông Đinh Công Toàn (NCT 85 tuổi · Mẫu)',
      phone: '0905000404',
      address: 'Số 15 Ngõ 21 (Dữ liệu mẫu)',
      directionsHint: 'Rẽ trái sau trạm biến áp, nhà thứ 2 có hàng rào dâm bụt.',
      policyCategories: ['nguoi_cao_tuoi_neo_don', 'gia_dinh_chinh_sach'],
      needsSupportTags: ['Mừng thọ 85 tuổi', 'Chăm sóc người cao tuổi'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Cụ 85 tuổi neo đơn, thính lực giảm',
      shelter: 'Nhà sinh hoạt cộng đồng tổ 4',
      notes: 'Dữ liệu mẫu: Người cao tuổi neo đơn đúng mốc mừng thọ 85 tuổi.',
      members: [
        { name: 'Đinh Công Toàn', year: y - 85, merit: true, alone: true, benefit: true }
      ]
    },
    {
      codeSuffix: '04-05',
      groupIndex: 3,
      localIndex: 4,
      headOfHousehold: 'Chị Trương Thị Hằng (Hộ cận nghèo · Mẫu)',
      phone: '0905000405',
      address: 'Căn 305 Chung cư xã hội (Dữ liệu mẫu)',
      directionsHint: 'Lối vào sảnh B, tầng 3.',
      policyCategories: ['ho_can_ngheo', 'phu_nu_kho_khan'],
      needsSupportTags: ['Hỗ trợ học phí mầm non', 'Vay vốn bán hàng'],
      livelihood: 'Bán hàng ăn sáng tại sảnh chung cư',
      consent: true,
      invitation: 'Tập huấn an toàn thực phẩm & hỗ trợ vốn nhỏ',
      notes: 'Dữ liệu mẫu: Hộ cận nghèo có con 1 tuổi và mẹ già 65 tuổi.',
      members: [
        { name: 'Trương Thị Hằng', year: y - 30, female: true, livelihood: true },
        { name: 'Nguyễn Thị Bích Nga', year: y - 65, female: true },
        { name: 'Lê Minh Khôi', year: y - 1, benefit: true }
      ]
    },
    {
      codeSuffix: '04-06',
      groupIndex: 3,
      localIndex: 5,
      headOfHousehold: 'Anh Phạm Hữu Nghĩa (Người khuyết tật · Mẫu)',
      phone: '0905000406',
      address: 'Số 29 Kiệt 14 (Dữ liệu mẫu)',
      directionsHint: 'Cạnh cửa hàng sửa xe máy, nhà mái bằng.',
      policyCategories: ['ho_can_ngheo'],
      needsSupportTags: ['Hỗ trợ phương tiện phục hồi chức năng'],
      evac: 'Đang di chuyển',
      shelter: 'Trường tiểu học gần tổ',
      notes: 'Dữ liệu mẫu: Hộ cận nghèo có thành viên khuyết tật vận động.',
      members: [
        { name: 'Phạm Hữu Nghĩa', year: y - 47, disabled: true, benefit: true },
        { name: 'Võ Thị Thu Trang', year: y - 44, female: true, livelihood: true }
      ]
    },

    // ==================== TỔ 5 (6 hộ) ====================
    {
      codeSuffix: '05-01',
      groupIndex: 4,
      localIndex: 0,
      headOfHousehold: 'Ông Nguyễn Văn Năm (NCT neo đơn · Mẫu)',
      phone: '0905000501',
      address: 'Số 05 Kiệt 09 (Dữ liệu mẫu)',
      directionsHint: 'Từ đầu kiệt 09 đi thẳng 50m, nhà cổng sắt xám.',
      policyCategories: ['nguoi_cao_tuoi_neo_don', 'ho_can_ngheo'],
      needsSupportTags: ['Chăm sóc người cao tuổi', 'Hỗ trợ thực phẩm'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Cụ 85 tuổi sống một mình, mắt kém',
      notes: 'Dữ liệu mẫu: Người cao tuổi neo đơn (85 tuổi - mừng thọ).',
      members: [
        { name: 'Nguyễn Văn Năm', year: y - 85, alone: true, benefit: true }
      ]
    },
    {
      codeSuffix: '05-02',
      groupIndex: 4,
      localIndex: 1,
      headOfHousehold: 'Chị Võ Thị Kim Loan (Con liệt sĩ · Mẫu)',
      phone: '0905000502',
      address: 'Số 18 Đường nhánh (Dữ liệu mẫu)',
      directionsHint: 'Gần chợ khu dân cư, cách ngã tư 90m.',
      policyCategories: ['gia_dinh_chinh_sach', 'nguoi_co_cong', 'phu_nu_kho_khan'],
      needsSupportTags: ['Kết nối việc làm', 'Thăm hỏi gia đình chính sách'],
      livelihood: 'Nhận may gia công & bán hàng online',
      consent: true,
      invitation: 'Phiên giao dịch việc làm tại phường',
      beforeAid: 'Thiếu việc làm ổn định',
      afterAid: 'Đã nhận việc tại xưởng may địa phương',
      aidDate: `${y}-12-01`,
      outcome: 'Có việc làm',
      notes: 'Dữ liệu mẫu: Gia đình chính sách, phụ nữ đã được hỗ trợ kết nối việc làm.',
      members: [
        { name: 'Võ Thị Kim Loan', year: y - 43, female: true, merit: true, livelihood: true },
        { name: 'Võ Thị Mỹ Duyên', year: y - 16, female: true }
      ]
    },
    {
      codeSuffix: '05-03',
      groupIndex: 4,
      localIndex: 2,
      headOfHousehold: 'Anh Phan Văn Bình (Hộ nghèo · Mẫu)',
      phone: '0905000503',
      address: 'Số 27 Kiệt 31 (Dữ liệu mẫu)',
      directionsHint: 'Rẽ phải ở cuối đường nhánh, căn nhà thứ 2.',
      policyCategories: ['ho_ngheo'],
      needsSupportTags: ['Học bổng trẻ em nghèo', 'Vay vốn sinh kế'],
      consent: true,
      invitation: 'Chương trình hỗ trợ học bổng đầu năm học',
      beforeAid: 'Hộ nghèo thu nhập thấp',
      afterAid: 'Ổn định hơn nhờ hỗ trợ vốn',
      aidDate: `${y}-12-10`,
      outcome: 'Thoát nghèo',
      notes: 'Dữ liệu mẫu: Hộ nghèo đông con, 2 trẻ nhỏ khó khăn (4 & 8 tuổi).',
      members: [
        { name: 'Phan Văn Bình', year: y - 37, benefit: true },
        { name: 'Trần Thị Nga', year: y - 35, female: true, benefit: true, livelihood: true },
        { name: 'Phan Gia An', year: y - 8, benefit: true },
        { name: 'Phan Ngọc Linh', year: y - 4, female: true, benefit: true }
      ]
    },
    {
      codeSuffix: '05-04',
      groupIndex: 4,
      localIndex: 3,
      headOfHousehold: 'Cụ Bà Nguyễn Thị Chín (NCT 90 tuổi · Mẫu)',
      phone: '0905000504',
      address: 'Số 11 Ngõ 16 (Dữ liệu mẫu)',
      directionsHint: 'Gần miếu làng, nhà cấp 4 sân gạch đỏ.',
      policyCategories: ['gia_dinh_chinh_sach'],
      needsSupportTags: ['Mừng thọ 90 tuổi', 'Chăm sóc sức khỏe định kỳ'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Cụ 90 tuổi cần xe hỗ trợ khi di chuyển sơ tán',
      shelter: 'Nhà văn hóa phường',
      notes: 'Dữ liệu mẫu: Cụ bà đúng mốc mừng thọ 90 tuổi, sống cùng con gái.',
      members: [
        { name: 'Nguyễn Thị Chín', year: y - 90, female: true, merit: true, medical: true },
        { name: 'Đặng Thị Hồng', year: y - 61, female: true }
      ]
    },
    {
      codeSuffix: '05-05',
      groupIndex: 4,
      localIndex: 4,
      headOfHousehold: 'Anh Nguyễn Minh Hải (Tạm trú · Mẫu)',
      phone: '0905000505',
      address: 'Phòng trọ số 09, Đường sắt (Dữ liệu mẫu)',
      directionsHint: 'Song song tuyến đường sắt phía Đông, cổng xanh lá.',
      policyCategories: [],
      needsSupportTags: ['Hỗ trợ tiêm chủng trẻ dưới 6 tuổi'],
      evac: 'An toàn',
      notes: 'Dữ liệu mẫu: Hộ tạm trú có 1 trẻ 2 tuổi.',
      members: [
        { name: 'Nguyễn Minh Hải', year: y - 31, residence: 'Tạm trú' },
        { name: 'Lê Thị Diễm', year: y - 28, female: true, residence: 'Tạm trú' },
        { name: 'Nguyễn Thiên Ân', year: y - 2, residence: 'Tạm trú' }
      ]
    },
    {
      codeSuffix: '05-06',
      groupIndex: 4,
      localIndex: 5,
      headOfHousehold: 'Bà Trần Thị Thu Hà (Kinh doanh tạp hóa · Mẫu)',
      phone: '0905000506',
      address: 'Số 63 Đường Nguyễn Lương Bằng nối dài (Dữ liệu mẫu)',
      directionsHint: 'Mặt tiền đường lớn, bên cạnh tiệm điện nước.',
      policyCategories: [],
      needsSupportTags: [],
      business: true,
      evac: 'An toàn',
      notes: 'Dữ liệu mẫu: Hộ kinh doanh tạp hóa & vật tư nhỏ lẻ.',
      members: [
        { name: 'Trần Thị Thu Hà', year: y - 48, female: true },
        { name: 'Nguyễn Văn Sơn', year: y - 50 },
        { name: 'Nguyễn Thảo My', year: y - 19, female: true }
      ]
    }
  ];
}

async function resolveActiveTargetGroups(
  wardId: string,
  groups: GroupRef[]
): Promise<{ targetGroups: GroupRef[]; syncedGroups: number; error: string }> {
  const firstFive = groups.slice(0, 5);
  if (!db || firstFive.length === 0) {
    return { targetGroups: firstFive, syncedGroups: 0, error: '' };
  }

  // Load currently registered rows in public.wca_groups for this ward
  const { data: existingRows, error: fetchErr } = await db
    .from('wca_groups')
    .select('id,payload')
    .order('id');

  if (fetchErr) {
    return { targetGroups: firstFive, syncedGroups: 0, error: fetchErr.message };
  }

  const dbMap = new Map<string, GroupRef>();
  for (const row of existingRows || []) {
    if (row.payload && row.payload.wardId === wardId && row.payload.isActive !== false) {
      dbMap.set(row.id, row.payload as GroupRef);
    }
  }

  // Ensure the UI's first 5 groups (e.g. hv-tdp-bautram-1..5) exist in public.wca_groups
  // so wca_private.active_team(wardId, groupId) passes during wca3_save.
  let syncedGroups = 0;
  let lastSyncError = '';
  const ensured: GroupRef[] = [];

  for (const g of firstFive) {
    if (dbMap.has(g.id)) {
      ensured.push(g);
      continue;
    }
    const cleanPayload: GroupRef = {
      ...g,
      id: g.id,
      wardId,
      isActive: true
    };
    const { data: upserted, error: upsertErr } = await db
      .from('wca_groups')
      .upsert({ id: g.id, payload: cleanPayload })
      .select('id')
      .single();

    if (upsertErr || !upserted) {
      lastSyncError = upsertErr?.message || `Không đồng bộ được tổ ${g.name} vào cơ sở dữ liệu.`;
    } else {
      syncedGroups += 1;
      ensured.push(cleanPayload);
    }
  }

  if (ensured.length === firstFive.length) {
    return { targetGroups: ensured, syncedGroups, error: '' };
  }

  // Fallback: if syncing missing groups was denied, use the first 5 active groups already registered in Supabase
  const existingForWard = [...dbMap.values()].slice(0, 5);
  if (existingForWard.length > 0) {
    return { targetGroups: existingForWard, syncedGroups, error: lastSyncError };
  }

  return { targetGroups: ensured.length ? ensured : firstFive, syncedGroups, error: lastSyncError };
}

export async function seedDemoHouseholdsForFirstFiveGroups(
  wardId: string,
  groups: GroupRef[],
  existingHomes: Row[]
): Promise<DemoSeedResult> {
  if (!db) {
    return {
      created: 0,
      skipped: 0,
      failed: 0,
      syncedGroups: 0,
      groupsUsed: [],
      lastError: 'Chưa kết nối Supabase.'
    };
  }

  if (groups.length === 0) {
    return {
      created: 0,
      skipped: 0,
      failed: 0,
      syncedGroups: 0,
      groupsUsed: [],
      lastError: 'Phường này chưa có tổ dân phố nào.'
    };
  }

  const { targetGroups, syncedGroups, error: groupError } = await resolveActiveTargetGroups(
    wardId,
    groups
  );

  if (targetGroups.length === 0) {
    return {
      created: 0,
      skipped: 0,
      failed: 0,
      syncedGroups,
      groupsUsed: [],
      lastError: groupError || 'Không tìm thấy tổ dân phố hợp lệ trên máy chủ.'
    };
  }

  const center = getWardCenter(wardId);
  const existingIds = new Set(existingHomes.map((h) => h.id));
  const existingCodes = new Set(
    existingHomes.map((h) => String(h.houseCode || '').trim().toLowerCase()).filter(Boolean)
  );
  const templates = buildDemoTemplates();
  const y = new Date().getFullYear();

  let created = 0;
  let skipped = 0;
  let failed = 0;
  let lastError = groupError;

  for (let idx = 0; idx < templates.length; idx++) {
    const tpl = templates[idx];
    const groupIdx = tpl.groupIndex % targetGroups.length;
    const targetGroup = targetGroups[groupIdx];
    const id = `demo-hh-${wardId}-${String(idx + 1).padStart(2, '0')}`;
    const houseCode = `DEMO-${tpl.codeSuffix}`;

    if (existingIds.has(id) || existingCodes.has(houseCode.toLowerCase())) {
      skipped += 1;
      continue;
    }

    const hasOwnPin =
      targetGroup.lat != null &&
      targetGroup.lng != null &&
      Number.isFinite(Number(targetGroup.lat)) &&
      Number.isFinite(Number(targetGroup.lng)) &&
      (Number(targetGroup.lat) !== 0 || Number(targetGroup.lng) !== 0);

    const [spreadLat, spreadLng] = GROUP_SPREAD_OFFSETS[groupIdx % GROUP_SPREAD_OFFSETS.length];
    const baseLat = hasOwnPin ? Number(targetGroup.lat) : center.lat + spreadLat;
    const baseLng = hasOwnPin ? Number(targetGroup.lng) : center.lng + spreadLng;
    const [dLat, dLng] = LOCAL_OFFSETS[tpl.localIndex % LOCAL_OFFSETS.length];

    const lat = Number((baseLat + dLat).toFixed(6));
    const lng = Number((baseLng + dLng).toFixed(6));

    const members = tpl.members.map((m, mIdx) => ({
      id: `${id}-m${mIdx + 1}`,
      name: m.name,
      year: m.year,
      residence: m.residence || 'Thường trú',
      female: Boolean(m.female),
      merit: Boolean(m.merit),
      benefit: Boolean(m.benefit),
      alone: Boolean(m.alone),
      disabled: Boolean(m.disabled),
      medical: Boolean(m.medical),
      livelihood: Boolean(m.livelihood)
    }));

    const payload: Partial<Row> = {
      id,
      wardId,
      groupId: targetGroup.id,
      groupName: targetGroup.name,
      houseCode,
      headOfHousehold: tpl.headOfHousehold,
      phone: tpl.phone,
      address: `${tpl.address} · ${targetGroup.name}`,
      directionsHint: tpl.directionsHint,
      memberCount: members.length,
      elderlyCount: members.filter((m) => y - m.year >= 60).length,
      femaleCount: members.filter((m) => m.female).length,
      policyCategories: tpl.policyCategories,
      needsSupportTags: tpl.needsSupportTags,
      visitLogs: [],
      members,
      business: Boolean(tpl.business),
      evac: tpl.evac || '',
      evacNeeds: tpl.evacNeeds || '',
      shelter: tpl.shelter || '',
      livelihood: tpl.livelihood || '',
      consent: Boolean(tpl.consent),
      consentedAt: tpl.consent ? new Date().toISOString() : null,
      invitation: tpl.consent ? tpl.invitation || '' : '',
      beforeAid: tpl.beforeAid || '',
      afterAid: tpl.afterAid || '',
      aidDate: tpl.aidDate || '',
      outcome: tpl.outcome || '',
      notes: tpl.notes,
      mapX: 50,
      mapY: 50,
      lat,
      lng
    };

    const { error } = await db.rpc('wca3_save', {
      k: 'home',
      w: wardId,
      i: id,
      v: 0,
      b: payload,
      drop_row: false
    });

    if (error) {
      failed += 1;
      lastError = error.message;
    } else {
      created += 1;
      existingIds.add(id);
      existingCodes.add(houseCode.toLowerCase());
    }
  }

  return {
    created,
    skipped,
    failed,
    syncedGroups,
    groupsUsed: targetGroups.map((g) => g.name),
    lastError
  };
}
