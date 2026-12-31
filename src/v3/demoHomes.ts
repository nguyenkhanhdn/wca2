import { rpc, type Row } from './cloud';

interface GroupRef {
  id: string;
  name: string;
  lat?: number | null;
  lng?: number | null;
}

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
  dLat: number;
  dLng: number;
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

function getWardCenter(wardId: string): { lat: number; lng: number } {
  if (wardId === 'ward-haivan') {
    return { lat: 16.1278, lng: 108.121 };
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
    // TỔ 1
    {
      codeSuffix: '01-01',
      groupIndex: 0,
      dLat: 0.0012,
      dLng: -0.0022,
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
      notes: 'Dữ liệu mẫu: Gia đình liệt sĩ, cụ bà tuổi cao sống cùng cháu gái.',
      members: [
        { name: 'Trần Thị Mười', year: y - 82, female: true, merit: true },
        { name: 'Nguyễn Thị Lan Anh', year: y - 28, female: true, livelihood: true }
      ]
    },
    {
      codeSuffix: '01-02',
      groupIndex: 0,
      dLat: 0.0005,
      dLng: -0.0016,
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
      dLat: 0.0017,
      dLng: -0.0011,
      headOfHousehold: 'Ông Phạm Quốc Hùng (Mẫu)',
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

    // TỔ 2
    {
      codeSuffix: '02-01',
      groupIndex: 1,
      dLat: 0.0028,
      dLng: 0.0015,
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
      dLat: 0.0021,
      dLng: 0.0024,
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
      dLat: 0.0033,
      dLng: 0.0021,
      headOfHousehold: 'Chị Ngô Thị Thanh Thảo (Mẫu)',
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

    // TỔ 3
    {
      codeSuffix: '03-01',
      groupIndex: 2,
      dLat: -0.0014,
      dLng: -0.0029,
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
      dLat: -0.0021,
      dLng: -0.0019,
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
      dLat: -0.0008,
      dLng: -0.0036,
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

    // TỔ 4
    {
      codeSuffix: '04-01',
      groupIndex: 3,
      dLat: -0.0024,
      dLng: 0.0018,
      headOfHousehold: 'Bà Hồ Thị Sen (Bà ngoại nuôi cháu · Mẫu)',
      phone: '0905000401',
      address: 'Số 09 Kiệt 42 (Dữ liệu mẫu)',
      directionsHint: 'Đi vào kiệt 42 khoảng 100m bên tay trái.',
      policyCategories: ['ho_ngheo'],
      needsSupportTags: ['Học bổng trẻ mồ côi', 'Quần áo sách vở', 'Thăm hỏi định kỳ'],
      evac: 'Chờ hỗ trợ',
      evacNeeds: 'Bà tuổi cao nuôi 2 cháu nhỏ đi học',
      notes: 'Dữ liệu mẫu: Hộ nghèo có 2 trẻ em hoàn cảnh đặc biệt khó khăn sống cùng bà ngoại 70 tuổi.',
      members: [
        { name: 'Hồ Thị Sen', year: y - 70, female: true, benefit: true },
        { name: 'Võ Thị Yến Nhi', year: y - 12, female: true, benefit: true },
        { name: 'Võ Hoàng Long', year: y - 7, benefit: true }
      ]
    },
    {
      codeSuffix: '04-02',
      groupIndex: 3,
      dLat: -0.0016,
      dLng: 0.0029,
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
      dLat: -0.0031,
      dLng: 0.0026,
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

    // TỔ 5
    {
      codeSuffix: '05-01',
      groupIndex: 4,
      dLat: 0.0002,
      dLng: 0.0044,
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
      dLat: 0.0009,
      dLng: 0.0038,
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
      dLat: -0.0006,
      dLng: 0.0049,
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
    }
  ];
}

export async function seedDemoHouseholdsForFirstFiveGroups(
  wardId: string,
  groups: GroupRef[],
  existingHomes: Row[]
): Promise<{ created: number; skipped: number; failed: number; groupsUsed: string[] }> {
  const firstFive = groups.slice(0, 5);
  if (firstFive.length === 0) {
    return { created: 0, skipped: 0, failed: 0, groupsUsed: [] };
  }

  const center = getWardCenter(wardId);
  const existingIds = new Set(existingHomes.map((h) => h.id));
  const templates = buildDemoTemplates();

  let created = 0;
  let skipped = 0;
  let failed = 0;

  for (let idx = 0; idx < templates.length; idx++) {
    const tpl = templates[idx];
    const targetGroup = firstFive[tpl.groupIndex % firstFive.length];
    const id = `demo-hh-${wardId}-${String(idx + 1).padStart(2, '0')}`;

    if (existingIds.has(id)) {
      skipped += 1;
      continue;
    }

    const baseLat =
      Number.isFinite(targetGroup.lat) && targetGroup.lat ? Number(targetGroup.lat) : center.lat;
    const baseLng =
      Number.isFinite(targetGroup.lng) && targetGroup.lng ? Number(targetGroup.lng) : center.lng;

    // If the group itself has its own GPS pin, keep households clustered tight around it
    const useTightOffset = Number.isFinite(targetGroup.lat) && Number.isFinite(targetGroup.lng);
    const localIdx = idx % 3;
    const lat = useTightOffset
      ? Number((baseLat + (localIdx - 1) * 0.0005).toFixed(6))
      : Number((baseLat + tpl.dLat).toFixed(6));
    const lng = useTightOffset
      ? Number((baseLng + (localIdx - 1) * 0.0006).toFixed(6))
      : Number((baseLng + tpl.dLng).toFixed(6));

    const y = new Date().getFullYear();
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
      houseCode: `DEMO-${tpl.codeSuffix}`,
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

    try {
      await rpc('save', {
        k: 'home',
        w: wardId,
        i: id,
        v: 0,
        b: payload,
        drop_row: false
      });
      created += 1;
    } catch {
      failed += 1;
    }
  }

  return {
    created,
    skipped,
    failed,
    groupsUsed: firstFive.map((g) => g.name)
  };
}
