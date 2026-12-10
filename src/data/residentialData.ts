import {
  ResidentialGroup,
  CivicIssueReport,
  CivicIssueCategory,
  CivicIssueRoute,
  CivicIssueUrgency,
  WardMapConfig
} from '../types';

export const WARD_MAP_CONFIGS: Record<string, WardMapConfig> = {
  'ward-sontra': {
    wardId: 'ward-sontra',
    subtitle: 'Bản đồ số khu dân cư Phường Sơn Trà · Kết nối Tổ dân phố & UBND Phường',
    centerLat: 16.085,
    centerLng: 108.248,
    latSpan: 0.022,
    lngSpan: 0.028,
    waterEdge: 'right',
    waterLabel: 'Vịnh Đà Nẵng · Bến cá Thọ Quang',
    roads: [
      { id: 'r1', label: 'Đường Ngô Quyền', x1: 14, y1: 8, x2: 18, y2: 92, width: 3.5 },
      { id: 'r2', label: 'Đường Lê Đức Thọ', x1: 54, y1: 6, x2: 52, y2: 94, width: 3 },
      { id: 'r3', label: 'Đường Nguyễn Phan Vinh', x1: 12, y1: 42, x2: 84, y2: 40, width: 2.8 },
      { id: 'r4', label: 'Đường Chu Huy Mân', x1: 16, y1: 72, x2: 84, y2: 68, width: 2.5 },
      { id: 'r5', label: 'Đường Hoàng Sa', x1: 82, y1: 6, x2: 84, y2: 94, width: 3.5 }
    ],
    landmarks: [
      { id: 'lm-hq', label: 'UBND Phường Sơn Trà (06 Nguyễn Phan Vinh)', kind: 'hq', x: 52, y: 41 },
      { id: 'lm-mkt', label: 'Chợ Mai & Khu dân cư An Hải Bắc', kind: 'market', x: 30, y: 58 },
      { id: 'lm-park', label: 'Khu vực Cảng cá & Âu thuyền Thọ Quang', kind: 'park', x: 74, y: 22 }
    ]
  },
  'ward-quangnam-tamky': {
    wardId: 'ward-quangnam-tamky',
    subtitle: 'Bản đồ số khu dân cư Phường Tam Kỳ (Quảng Nam) · Khối phố & UBND Phường',
    centerLat: 15.573,
    centerLng: 108.474,
    latSpan: 0.024,
    lngSpan: 0.03,
    waterEdge: 'bottom',
    waterLabel: 'Sông Bàn Thạch',
    roads: [
      { id: 'qr1', label: 'Đường Hùng Vương', x1: 10, y1: 35, x2: 90, y2: 37, width: 3.5 },
      { id: 'qr2', label: 'Đường Phan Chu Trinh', x1: 14, y1: 66, x2: 88, y2: 64, width: 3 },
      { id: 'qr3', label: 'Đường Trần Cao Vân', x1: 34, y1: 8, x2: 36, y2: 84, width: 2.8 },
      { id: 'qr4', label: 'Đường Trưng Nữ Vương', x1: 66, y1: 8, x2: 68, y2: 84, width: 2.8 }
    ],
    landmarks: [
      { id: 'qlm-hq', label: 'UBND Phường Tam Kỳ (68 Hùng Vương)', kind: 'hq', x: 50, y: 36 },
      { id: 'qlm-mkt', label: 'Chợ Tam Kỳ', kind: 'market', x: 34, y: 54 },
      { id: 'qlm-park', label: 'Quảng trường 24/3', kind: 'park', x: 67, y: 22 }
    ]
  },
  'ward-hue-thuanhoa': {
    wardId: 'ward-hue-thuanhoa',
    subtitle: 'Bản đồ số khu dân cư Phường Thuận Hóa (TP. Huế) · Tổ dân phố & UBND Phường',
    centerLat: 16.463,
    centerLng: 107.592,
    latSpan: 0.02,
    lngSpan: 0.028,
    waterEdge: 'top',
    waterLabel: 'Sông Hương',
    roads: [
      { id: 'hr1', label: 'Đường Lê Lợi', x1: 10, y1: 24, x2: 90, y2: 26, width: 3.5 },
      { id: 'hr2', label: 'Đường Hùng Vương', x1: 48, y1: 24, x2: 50, y2: 92, width: 3.2 },
      { id: 'hr3', label: 'Đường Nguyễn Huệ', x1: 14, y1: 60, x2: 86, y2: 62, width: 2.8 },
      { id: 'hr4', label: 'Đường Đống Đa', x1: 22, y1: 25, x2: 24, y2: 88, width: 2.5 }
    ],
    landmarks: [
      { id: 'hlm-hq', label: 'UBND Phường Thuận Hóa (26 Lê Lợi)', kind: 'hq', x: 49, y: 26 },
      { id: 'hlm-mkt', label: 'Chợ An Cựu', kind: 'market', x: 52, y: 76 },
      { id: 'hlm-park', label: 'Công viên Thương Bạc · Bờ Nam', kind: 'park', x: 26, y: 24 }
    ]
  }
};

export function getWardMapConfig(wardId: string): WardMapConfig {
  return WARD_MAP_CONFIGS[wardId] || {
    wardId,
    subtitle: 'Bản đồ số khu dân cư phường · Kết nối Tổ dân phố & Bộ phận Một cửa',
    centerLat: 16.07,
    centerLng: 108.22,
    latSpan: 0.02,
    lngSpan: 0.026,
    waterEdge: 'none',
    roads: [
      { id: 'dr1', label: 'Trục đường chính', x1: 10, y1: 45, x2: 90, y2: 45, width: 3.2 },
      { id: 'dr2', label: 'Đường trung tâm', x1: 50, y1: 10, x2: 50, y2: 90, width: 3 }
    ],
    landmarks: [
      { id: 'dlm-hq', label: 'Trụ sở UBND Phường', kind: 'hq', x: 50, y: 45 }
    ]
  };
}

export const INITIAL_RESIDENTIAL_GROUPS: ResidentialGroup[] = [
  // Sơn Trà - Đà Nẵng
  {
    id: 'tdp-st-01',
    wardId: 'ward-sontra',
    name: 'Tổ dân phố 12 - Mân Thái',
    areaDescription: 'Khu vực đường Nguyễn Phan Vinh, kiệt 08 và kiệt 14 Nguyễn Phan Vinh',
    meetingPoint: 'Nhà văn hóa Tổ dân phố 12 (Kiệt 14 Nguyễn Phan Vinh)',
    leaderName: 'Bác Nguyễn Văn Hòa',
    leaderRole: 'Tổ trưởng Tổ dân phố',
    leaderPhone: '0905214891',
    leaderZaloPhone: '0905214891',
    deputyLeaderName: 'Chú Lê Văn Tám',
    deputyLeaderPhone: '0905814223',
    digitalTeamName: 'Tổ Công nghệ số cộng đồng số 04',
    digitalTeamLeader: 'Chị Trần Thị Mỹ Linh',
    digitalTeamPhone: '0914332678',
    digitalTeamZaloPhone: '0914332678',
    digitalTeamMembers: ['Anh Phạm Quốc Bảo (Đoàn TN)', 'Chị Nguyễn Lan Anh (Hội PN)'],
    supportSchedule: 'Trực tiếp tại Nhà văn hóa 18h00 - 20h00 (Thứ 3, 5, 7) hoặc hỗ trợ tại nhà khi gọi',
    isActive: true,
    verifiedBy: 'UBND Phường Sơn Trà',
    updatedAt: '2026-12-01T08:30:00.000Z',
    mapX: 36,
    mapY: 34,
    lat: 16.0882,
    lng: 108.2445
  },
  {
    id: 'tdp-st-02',
    wardId: 'ward-sontra',
    name: 'Tổ dân phố 25 - Thọ Quang',
    areaDescription: 'Khu vực đường Lê Đức Thọ, Bùi Quốc Hưng và khu chung cư Vũng Thùng',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Thọ Quang (45 Lê Đức Thọ)',
    leaderName: 'Bác Trần Quốc Dũng',
    leaderRole: 'Tổ trưởng Tổ dân phố',
    leaderPhone: '0905678342',
    leaderZaloPhone: '0905678342',
    deputyLeaderName: 'Cô Đỗ Thị Hiền',
    deputyLeaderPhone: '0914552091',
    digitalTeamName: 'Tổ Công nghệ số cộng đồng Thọ Quang',
    digitalTeamLeader: 'Anh Lê Minh Tuấn',
    digitalTeamPhone: '0935118429',
    digitalTeamZaloPhone: '0935118429',
    digitalTeamMembers: ['Bạn Hồ Nhật Minh (Tình nguyện viên)', 'Chị Võ Thị Thu (Công an KV)'],
    supportSchedule: 'Hỗ trợ người cao tuổi từ 08h00 - 17h00 hằng ngày qua Zalo/SMS',
    isActive: true,
    verifiedBy: 'UBND Phường Sơn Trà',
    updatedAt: '2026-12-01T08:30:00.000Z',
    mapX: 66,
    mapY: 28,
    lat: 16.0897,
    lng: 108.2528
  },
  {
    id: 'tdp-st-03',
    wardId: 'ward-sontra',
    name: 'Tổ dân phố 08 - Nại Hiên Đông',
    areaDescription: 'Tuyến đường Chu Huy Mân, Trần Thánh Tông và kiệt chợ Nại Hiên',
    meetingPoint: 'Nhà văn hóa Nại Hiên (28 Chu Huy Mân)',
    leaderName: 'Cô Phạm Thị Thu Cúc',
    leaderRole: 'Tổ trưởng Tổ dân phố',
    leaderPhone: '0913882405',
    leaderZaloPhone: '0913882405',
    digitalTeamName: 'Tổ Công nghệ số cộng đồng Nại Hiên',
    digitalTeamLeader: 'Bạn Ngô Hoàng Nam',
    digitalTeamPhone: '0983441920',
    digitalTeamZaloPhone: '0983441920',
    digitalTeamMembers: ['Chị Huỳnh Ngọc Ánh', 'Anh Đặng Quang Hải'],
    supportSchedule: 'Đến nhà hỗ trợ người cao tuổi, người khó khăn đi lại trong vòng 30 phút',
    isActive: true,
    verifiedBy: 'UBND Phường Sơn Trà',
    updatedAt: '2026-12-01T08:30:00.000Z',
    mapX: 28,
    mapY: 72,
    lat: 16.0796,
    lng: 108.2415
  },
  {
    id: 'tdp-st-04',
    wardId: 'ward-sontra',
    name: 'Tổ dân phố 19 - Phước Mỹ Bắc',
    areaDescription: 'Tuyến đường Hoàng Sa ven biển, Hồ Nghinh nối dài và khu dân cư ven biển',
    meetingPoint: 'Nhà sinh hoạt khu dân cư 19 (Đường Hoàng Sa)',
    leaderName: 'Chú Võ Thành Tâm',
    leaderRole: 'Tổ trưởng Tổ dân phố',
    leaderPhone: '0903519774',
    leaderZaloPhone: '0903519774',
    digitalTeamName: 'Tổ Công nghệ số cộng đồng Phước Mỹ',
    digitalTeamLeader: 'Chị Đặng Bảo Ngọc',
    digitalTeamPhone: '0905749112',
    digitalTeamZaloPhone: '0905749112',
    digitalTeamMembers: ['Anh Trần Nhật Khoa'],
    supportSchedule: 'Hỗ trợ kiểm tra trước giấy tờ hộ tịch, trợ cấp và phản ánh môi trường biển',
    isActive: true,
    verifiedBy: 'UBND Phường Sơn Trà',
    updatedAt: '2026-12-01T08:30:00.000Z',
    mapX: 76,
    mapY: 60,
    lat: 16.0825,
    lng: 108.2554
  },

  // Tam Kỳ - Quảng Nam
  {
    id: 'tdp-qn-01',
    wardId: 'ward-quangnam-tamky',
    name: 'Khối phố An Hà Tây',
    areaDescription: 'Khu vực đường Hùng Vương, kiệt Chợ Tam Kỳ và đường Trần Cao Vân',
    meetingPoint: 'Nhà văn hóa Khối phố An Hà Tây (32 Trần Cao Vân)',
    leaderName: 'Bác Huỳnh Tấn Bảy',
    leaderRole: 'Khối trưởng',
    leaderPhone: '0914228910',
    leaderZaloPhone: '0914228910',
    deputyLeaderName: 'Cô Nguyễn Thị Bé',
    deputyLeaderPhone: '0905331489',
    digitalTeamName: 'Tổ Công nghệ số cộng đồng An Hà Tây',
    digitalTeamLeader: 'Chị Nguyễn Thị Thu Thảo',
    digitalTeamPhone: '0905883104',
    digitalTeamZaloPhone: '0905883104',
    digitalTeamMembers: ['Anh Bùi Tấn Lộc', 'Bạn Phạm Thảo My'],
    supportSchedule: 'Trực tiếp hỗ trợ các bác kiểm tra hồ sơ mỗi sáng Thứ 2, 4, 6 tại Nhà văn hóa',
    isActive: true,
    verifiedBy: 'UBND Phường Tam Kỳ',
    updatedAt: '2026-12-01T08:30:00.000Z',
    mapX: 30,
    mapY: 42,
    lat: 15.5745,
    lng: 108.468
  },
  {
    id: 'tdp-qn-02',
    wardId: 'ward-quangnam-tamky',
    name: 'Khối phố Mỹ Hòa',
    areaDescription: 'Khu vực Quảng trường 24/3, đường Trưng Nữ Vương và tuyến dân cư phía Đông',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Mỹ Hòa',
    leaderName: 'Cô Phan Thị Sáu',
    leaderRole: 'Khối trưởng',
    leaderPhone: '0905419283',
    leaderZaloPhone: '0905419283',
    digitalTeamName: 'Tổ Công nghệ số cộng đồng Mỹ Hòa',
    digitalTeamLeader: 'Anh Lê Phước Thịnh',
    digitalTeamPhone: '0935664721',
    digitalTeamZaloPhone: '0935664721',
    digitalTeamMembers: ['Chị Trần Thị Diệu Hiền'],
    supportSchedule: 'Sẵn sàng ghé nhà hỗ trợ làm hồ sơ người cao tuổi, chế độ chính sách',
    isActive: true,
    verifiedBy: 'UBND Phường Tam Kỳ',
    updatedAt: '2026-12-01T08:30:00.000Z',
    mapX: 72,
    mapY: 28,
    lat: 15.578,
    lng: 108.481
  },
  {
    id: 'tdp-qn-03',
    wardId: 'ward-quangnam-tamky',
    name: 'Khối phố Xuân Đông',
    areaDescription: 'Khu vực đường Phan Chu Trinh và ven sông Bàn Thạch',
    meetingPoint: 'Nhà văn hóa Khối phố Xuân Đông',
    leaderName: 'Bác Trương Công Minh',
    leaderRole: 'Khối trưởng',
    leaderPhone: '0913775219',
    leaderZaloPhone: '0913775219',
    digitalTeamName: 'Tổ Công nghệ số cộng đồng Xuân Đông',
    digitalTeamLeader: 'Chị Võ Thị Hạnh',
    digitalTeamPhone: '0988219330',
    digitalTeamZaloPhone: '0988219330',
    digitalTeamMembers: ['Anh Nguyễn Văn Tài'],
    supportSchedule: 'Hỗ trợ từ 07h30 - 17h30 hằng ngày qua điện thoại & Zalo',
    isActive: true,
    verifiedBy: 'UBND Phường Tam Kỳ',
    updatedAt: '2026-12-01T08:30:00.000Z',
    mapX: 60,
    mapY: 70,
    lat: 15.568,
    lng: 108.477
  },

  // Thuận Hóa - Huế
  {
    id: 'tdp-hue-01',
    wardId: 'ward-hue-thuanhoa',
    name: 'Tổ dân phố 03 - Phú Hội',
    areaDescription: 'Kiệt đường Lê Lợi, Đống Đa và khu dân cư ven bờ Nam sông Hương',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Tổ 3 (Kiệt 18 Đống Đa)',
    leaderName: 'Ôn Tôn Thất Hùng',
    leaderRole: 'Tổ trưởng Tổ dân phố',
    leaderPhone: '0914115802',
    leaderZaloPhone: '0914115802',
    deputyLeaderName: 'Chú Nguyễn Hữu Phước',
    deputyLeaderPhone: '0905129884',
    digitalTeamName: 'Tổ Công nghệ số cộng đồng Phú Hội',
    digitalTeamLeader: 'Chị Nguyễn Thị Thanh Nhã',
    digitalTeamPhone: '0905312490',
    digitalTeamZaloPhone: '0905312490',
    digitalTeamMembers: ['Anh Lê Hoàng Anh (Đoàn TN)', 'Bạn Tôn Nữ Bảo Châu'],
    supportSchedule: 'Hỗ trợ Ôn Mệ kiểm tra trước giấy tờ, ghi tờ khai hộ vào buổi sáng & chiều',
    isActive: true,
    verifiedBy: 'UBND Phường Thuận Hóa',
    updatedAt: '2026-12-01T08:30:00.000Z',
    mapX: 25,
    mapY: 42,
    lat: 16.4648,
    lng: 107.586
  },
  {
    id: 'tdp-hue-02',
    wardId: 'ward-hue-thuanhoa',
    name: 'Tổ dân phố 07 - Vĩnh Ninh',
    areaDescription: 'Đường Hùng Vương, Nguyễn Huệ và các kiệt Trường An - Vĩnh Ninh',
    meetingPoint: 'Nhà văn hóa Tổ 7 Vĩnh Ninh (Kiệt 102 Nguyễn Huệ)',
    leaderName: 'Mệ Hoàng Thị Kim Liên',
    leaderRole: 'Tổ trưởng Tổ dân phố',
    leaderPhone: '0905772381',
    leaderZaloPhone: '0905772381',
    digitalTeamName: 'Tổ Công nghệ số cộng đồng Vĩnh Ninh',
    digitalTeamLeader: 'Anh Trần Quang Huy',
    digitalTeamPhone: '0934887125',
    digitalTeamZaloPhone: '0934887125',
    digitalTeamMembers: ['Chị Phạm Phương Thảo'],
    supportSchedule: 'Trực hỗ trợ Ôn Mệ cao tuổi tại nhà và nhận phản ánh vệ sinh, chiếu sáng kiệt',
    isActive: true,
    verifiedBy: 'UBND Phường Thuận Hóa',
    updatedAt: '2026-12-01T08:30:00.000Z',
    mapX: 62,
    mapY: 56,
    lat: 16.4615,
    lng: 107.596
  },
  {
    id: 'tdp-hue-03',
    wardId: 'ward-hue-thuanhoa',
    name: 'Tổ dân phố 11 - An Cựu',
    areaDescription: 'Khu vực Chợ An Cựu, ngã tư Hùng Vương - An Dương Vương',
    meetingPoint: 'Nhà văn hóa Tổ 11 An Cựu',
    leaderName: 'Chú Lê Văn Phước',
    leaderRole: 'Tổ trưởng Tổ dân phố',
    leaderPhone: '0913448902',
    leaderZaloPhone: '0913448902',
    digitalTeamName: 'Tổ Công nghệ số cộng đồng An Cựu',
    digitalTeamLeader: 'Chị Phan Bảo Trâm',
    digitalTeamPhone: '0906128447',
    digitalTeamZaloPhone: '0906128447',
    digitalTeamMembers: ['Anh Võ Đức Thắng'],
    supportSchedule: 'Hỗ trợ buôn bán nhỏ đăng ký hộ kinh doanh và trợ cấp Ôn Mệ',
    isActive: true,
    verifiedBy: 'UBND Phường Thuận Hóa',
    updatedAt: '2026-12-01T08:30:00.000Z',
    mapX: 52,
    mapY: 78,
    lat: 16.4565,
    lng: 107.593
  }
];

export const INITIAL_CIVIC_REPORTS: CivicIssueReport[] = [
  {
    id: 'rep-st-01',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-01',
    groupName: 'Tổ dân phố 12 - Mân Thái',
    title: 'Đèn chiếu sáng kiệt 14 Nguyễn Phan Vinh bị tắt 2 bóng',
    transcript: 'Kiệt 14 đường Nguyễn Phan Vinh có 2 bóng đèn đường trước nhà văn hóa bị tắt tối om, mấy bác lớn tuổi đi bộ buổi tối dễ bị vấp ngã.',
    category: 'dien',
    urgency: 'uu_tien',
    routeTarget: 'tdp_xu_ly',
    routingReason: 'Hư hỏng đèn chiếu sáng trong kiệt dân cư, Tổ dân phố phối hợp kiểm tra cầu dao và báo đội điện chiếu sáng cơ sở xử lý ngay.',
    suggestedAction: 'Tổ trưởng Tổ dân phố 12 kiểm tra ngay trong tối nay và thay bóng đèn dân lập hoặc báo tổ điện phường.',
    locationLabel: 'Kiệt 14 Nguyễn Phan Vinh · Tổ dân phố 12',
    mapX: 39,
    mapY: 38,
    lat: 16.0875,
    lng: 108.245,
    status: 'tdp_dang_xu_ly',
    source: 'local',
    createdAt: new Date(Date.now() - 1000 * 60 * 140).toISOString()
  },
  {
    id: 'rep-st-02',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-03',
    groupName: 'Tổ dân phố 08 - Nại Hiên Đông',
    title: 'Hố ga thoát nước đường Chu Huy Mân bị sụp nắp, đọng nước',
    transcript: 'Ngay góc ngã ba Chu Huy Mân gần chợ Nại Hiên có nắp cống bị nứt sụp xuống, xe máy đi qua rất nguy hiểm và bốc mùi.',
    category: 'duong',
    urgency: 'khan_cap',
    routeTarget: 'chuyen_phuong',
    routingReason: 'Hạ tầng giao thông & nắp cống công trình công cộng bị hư hỏng nặng, vượt thẩm quyền tự xử lý của Tổ dân phố, cần UBND Phường cử bộ phận Đô thị & Xí nghiệp thoát nước khắc phục.',
    suggestedAction: 'Tổ dân phố đặt rào cảnh báo tạm thời ngay và chuyển thẳng UBND Phường Sơn Trà xử lý kỹ thuật.',
    locationLabel: 'Ngã ba Chu Huy Mân gần Chợ Mai · Tổ 08',
    mapX: 31,
    mapY: 66,
    lat: 16.0804,
    lng: 108.2422,
    status: 'da_chuyen_phuong',
    source: 'local',
    createdAt: new Date(Date.now() - 1000 * 60 * 420).toISOString()
  },
  {
    id: 'rep-qn-01',
    wardId: 'ward-quangnam-tamky',
    groupId: 'tdp-qn-01',
    groupName: 'Khối phố An Hà Tây',
    title: 'Điểm tập kết rác kiệt Trần Cao Vân chưa được thu gom hết',
    transcript: 'Đầu kiệt Trần Cao Vân gần chợ Tam Kỳ còn tồn 3 bao rác lớn từ hôm qua chưa chở hết, trời nắng có mùi hôi.',
    category: 'rac',
    urgency: 'uu_tien',
    routeTarget: 'tdp_xu_ly',
    routingReason: 'Tồn đọng rác sinh hoạt cục bộ đầu kiệt, Khối phố liên hệ trực tiếp tổ thu gom rác khu vực dọn ngay trong buổi chiều.',
    suggestedAction: 'Khối trưởng Khối phố An Hà Tây nhắc tổ môi trường thu gom sạch trong ngày.',
    locationLabel: 'Đầu kiệt Trần Cao Vân · Khối phố An Hà Tây',
    mapX: 34,
    mapY: 48,
    lat: 15.5734,
    lng: 108.469,
    status: 'tdp_dang_xu_ly',
    source: 'local',
    createdAt: new Date(Date.now() - 1000 * 60 * 210).toISOString()
  },
  {
    id: 'rep-hue-01',
    wardId: 'ward-hue-thuanhoa',
    groupId: 'tdp-hue-01',
    groupName: 'Tổ dân phố 03 - Phú Hội',
    title: 'Cây xanh gãy cành sà xuống dây điện đường Đống Đa',
    transcript: 'Gió lớn làm cành cây xà cừ ở góc đường Đống Đa gãy đè lên dây điện hạ thế, rất nguy hiểm cho bà con qua lại.',
    category: 'dien',
    urgency: 'khan_cap',
    routeTarget: 'chuyen_phuong',
    routingReason: 'Sự cố mất an toàn lưới điện & cây xanh đô thị, cần chuyển khẩn UBND Phường Thuận Hóa và Điện lực cắt tỉa, cô lập nguồn điện.',
    suggestedAction: 'UBND Phường Thuận Hóa phối hợp Điện lực và Công ty Cây xanh xử lý khẩn cấp.',
    locationLabel: 'Góc đường Đống Đa · Tổ 03 Phú Hội',
    mapX: 24,
    mapY: 46,
    lat: 16.464,
    lng: 107.5858,
    status: 'da_chuyen_phuong',
    source: 'local',
    createdAt: new Date(Date.now() - 1000 * 60 * 95).toISOString()
  }
];

export const CATEGORY_LABELS: Record<CivicIssueCategory, string> = {
  dien: 'Điện · Chiếu sáng',
  duong: 'Đường sá · Cống rãnh',
  rac: 'Rác thải · Vệ sinh',
  an_ninh: 'An ninh · Trật tự',
  khac: 'Vấn đề dân sinh khác'
};

export const URGENCY_LABELS: Record<CivicIssueUrgency, string> = {
  khan_cap: 'Khẩn cấp',
  uu_tien: 'Ưu tiên xử lý sớm',
  binh_thuong: 'Thông thường'
};

export const ROUTE_LABELS: Record<CivicIssueRoute, string> = {
  tdp_xu_ly: 'Gửi thẳng Tổ dân phố xử lý ngay',
  chuyen_phuong: 'Chuyển lên UBND Phường xử lý'
};

export function findNearestGroup(
  groups: ResidentialGroup[],
  mapX: number,
  mapY: number
): ResidentialGroup | undefined {
  if (!groups.length) return undefined;
  let best = groups[0];
  let bestDist = Infinity;
  for (const g of groups) {
    const dx = g.mapX - mapX;
    const dy = g.mapY - mapY;
    const dist = dx * dx + dy * dy;
    if (dist < bestDist) {
      bestDist = dist;
      best = g;
    }
  }
  return best;
}

export function classifyCivicIssueLocally(
  rawText: string,
  nearestGroup?: ResidentialGroup
): {
  title: string;
  category: CivicIssueCategory;
  urgency: CivicIssueUrgency;
  routeTarget: CivicIssueRoute;
  routingReason: string;
  suggestedAction: string;
  spokenSummary: string;
} {
  const lower = rawText.toLowerCase();

  let category: CivicIssueCategory = 'khac';
  if (/điện|đèn đường|bóng đèn|đèn chiếu|chiếu sáng|cột điện|dây điện|cầu dao|mất điện|chập|cháy nổ|bóng tối/.test(lower) || /\bđèn\b/.test(lower)) {
    category = 'dien';
  } else if (/đường|hố ga|nắp cống|ngập|nước đọng|ổ gà|sụt lún|vỉa hè|giao thông|cầu/.test(lower)) {
    category = 'duong';
  } else if (/rác|hôi|môi trường|cây xanh|cỏ|bụi|nước thải|thu gom/.test(lower)) {
    category = 'rac';
  } else if (/an ninh|trộm|đánh nhau|ồn ào|karaoke|quấy rối|xe chạy ẩu|người lạ|cờ bạc/.test(lower)) {
    category = 'an_ninh';
  }

  const isSevereWardIssue =
    /chập|nổ|đứt dây|cột điện|sập|sụp|ngập sâu|hố lớn|trộm|đánh nhau|nguy hiểm|tai nạn|cấp cứu|nhiều ngày|kéo dài|xả thải|cây đổ|gãy cây/.test(
      lower
    );

  const urgency: CivicIssueUrgency = isSevereWardIssue
    ? 'khan_cap'
    : /tắt|hỏng|hôi|bẩn|rác|ồn|vỡ|tắc|nghẹt/.test(lower)
      ? 'uu_tien'
      : 'binh_thuong';

  const routeTarget: CivicIssueRoute =
    isSevereWardIssue ||
    (category === 'duong' && /hố ga|sụp|sụt|ngập|ổ gà|vỉa hè/.test(lower)) ||
    (category === 'dien' && /dây điện|cột điện|biến áp|mất điện cả khu/.test(lower))
      ? 'chuyen_phuong'
      : 'tdp_xu_ly';

  const groupLabel = nearestGroup?.name || 'Tổ dân phố tại khu vực';

  const routingReason =
    routeTarget === 'chuyen_phuong'
      ? `Phản ánh thuộc nhóm hạ tầng/an toàn mức phường (${CATEGORY_LABELS[category]}), vượt khả năng xử lý tại chỗ nên chuyển thẳng UBND Phường chỉ đạo chuyên môn khắc phục.`
      : `Phản ánh sự cố dân sinh quy mô nhỏ trong kiệt/cụm dân cư, ${groupLabel} có thể kiểm tra và xử lý trực tiếp ngay trong ngày.`;

  const suggestedAction =
    routeTarget === 'chuyen_phuong'
      ? `${groupLabel} đặt cảnh báo an toàn ban đầu và chuyển ngay lên bộ phận chuyên môn UBND Phường xử lý.`
      : `${groupLabel} tiếp nhận xử lý trực tiếp hoặc nhắc nhở/liên hệ tổ dịch vụ cơ sở khắc phục ngay.`;

  const shortClean = rawText.trim().slice(0, 72);
  const title = shortClean.length > 10 ? shortClean : `Phản ánh ${CATEGORY_LABELS[category].toLowerCase()}`;

  const spokenSummary =
    routeTarget === 'chuyen_phuong'
      ? `Hệ thống đã ghi nhận phản ánh về ${CATEGORY_LABELS[category]} tại ${groupLabel} và phân loại chuyển thẳng lên Ủy ban nhân dân Phường xử lý sớm nhất.`
      : `Hệ thống đã ghi nhận phản ánh về ${CATEGORY_LABELS[category]} và gửi thẳng tới ${groupLabel} để kiểm tra xử lý ngay cho Bác.`;

  return {
    title,
    category,
    urgency,
    routeTarget,
    routingReason,
    suggestedAction,
    spokenSummary
  };
}
