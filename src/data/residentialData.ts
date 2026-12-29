import {
  ResidentialGroup,
  CivicIssueReport,
  CivicIssueCategory,
  CivicIssueRoute,
  CivicIssueUrgency,
  WardMapConfig,
  SosAlert,
  SosIncidentType,
  SosStatus,
  UrgentNotification
} from '../types';
import {
  HAIVAN_MAP_CONFIG,
  HAIVAN_RESIDENTIAL_GROUPS,
  HAIVAN_CIVIC_REPORTS,
  HAIVAN_SOS_ALERTS,
  HAIVAN_URGENT_NOTIFICATIONS
} from './haivanData';

export const WARD_MAP_CONFIGS: Record<string, WardMapConfig> = {
  'ward-haivan': HAIVAN_MAP_CONFIG,
  'ward-sontra': {
    wardId: 'ward-sontra',
    subtitle: 'Bản đồ số khu dân cư Phường Sơn Trà · Kết nối Tổ dân phố & UBND Phường',
    centerLat: 16.085,
    centerLng: 108.248,
    latSpan: 0.022,
    lngSpan: 0.028,
    defaultZoom: 15,
    minZoom: 13,
    bbox: [16.070, 108.230, 16.100, 108.266],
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
    defaultZoom: 15,
    minZoom: 13,
    bbox: [15.558, 108.456, 15.588, 108.494],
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
    defaultZoom: 15,
    minZoom: 13,
    bbox: [16.450, 107.575, 16.476, 107.610],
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
  // Hải Vân - Đà Nẵng (29 Tổ dân phố thuộc 6 cụm địa lý)
  ...HAIVAN_RESIDENTIAL_GROUPS,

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
  ...HAIVAN_CIVIC_REPORTS,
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

export const SOS_INCIDENT_META: Record<
  SosIncidentType,
  {
    label: string;
    shortLabel: string;
    description: string;
    defaultTeam: string;
    recommendedHotline: string;
    colorClass: string;
  }
> = {
  y_te: {
    label: 'Cấp cứu Y tế · Đột quỵ / Tai nạn',
    shortLabel: 'Cấp cứu Y tế',
    description: 'Ngất xỉu, khó thở, đau ngực, tai nạn chảy máu cần xe cấp cứu 115 & y tế phường',
    defaultTeam: 'Tổ Y tế lưu động Phường & Cấp cứu 115',
    recommendedHotline: '115',
    colorClass: 'bg-red-50 border-red-400 text-red-900'
  },
  chay_no: {
    label: 'Cháy nổ · Chập điện khẩn cấp',
    shortLabel: 'Cháy nổ / Điện',
    description: 'Phát hiện khói lửa, chập cháy cột điện, rò rỉ gas nguy hiểm',
    defaultTeam: 'Đội PCCC cơ sở Phường & Cảnh sát PCCC 114',
    recommendedHotline: '114',
    colorClass: 'bg-orange-50 border-orange-400 text-orange-950'
  },
  an_ninh: {
    label: 'An ninh · Trộm cướp / Gây rối',
    shortLabel: 'An ninh 113',
    description: 'Đe dọa an toàn, trộm cướp, xô xát hoặc người lạ xâm nhập nguy hiểm',
    defaultTeam: 'Công an Phường & Tổ Bảo vệ ANTT cơ sở',
    recommendedHotline: '113',
    colorClass: 'bg-indigo-50 border-indigo-400 text-indigo-950'
  },
  ngap_lut: {
    label: 'Thiên tai · Cây đổ / Ngập sâu',
    shortLabel: 'Thiên tai / Ngập',
    description: 'Cây đổ chặn lối, ngập nước vào nhà, sạt lở hoặc sập mái nhà',
    defaultTeam: 'Ban Chỉ huy Phòng chống thiên tai Phường & Dân quân',
    recommendedHotline: '114',
    colorClass: 'bg-amber-50 border-amber-400 text-amber-950'
  },
  ho_tro_khan: {
    label: 'Người cao tuổi té ngã / Kẹt cửa',
    shortLabel: 'Té ngã / Cần giúp gấp',
    description: 'Người già ở một mình bị té ngã, kẹt trong nhà cần Tổ trưởng & hàng xóm tới ngay',
    defaultTeam: 'Tổ trưởng Tổ dân phố & Tổ Công nghệ số cộng đồng',
    recommendedHotline: 'Tổ trưởng',
    colorClass: 'bg-rose-50 border-rose-400 text-rose-950'
  }
};

export const SOS_STATUS_LABELS: Record<SosStatus, string> = {
  da_tiep_nhan: 'Đã tiếp nhận tín hiệu SOS',
  da_dieu_phoi: 'Đã điều phối đội tiếp cận',
  dang_di_chuyen: 'Đội đang trên đường đến',
  da_den_noi: 'Đội đã có mặt tại hiện trường',
  da_xu_ly: 'Đã xử lý an toàn'
};

export const INITIAL_SOS_ALERTS: SosAlert[] = [
  ...HAIVAN_SOS_ALERTS,
  {
    id: 'sos-init-01',
    trackingCode: 'SOS-ST-1024',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-01',
    groupName: 'Tổ dân phố 12 - Mân Thái',
    incidentType: 'ho_tro_khan',
    reporterName: 'Bác Trần Thị Hạnh',
    reporterPhone: '0905612834',
    note: 'Bác bị trượt chân trong sân, cần Tổ trưởng và người hỗ trợ đến mở cổng.',
    lat: 16.0872,
    lng: 108.2446,
    mapX: 37,
    mapY: 36,
    locationLabel: 'Kiệt 14 Nguyễn Phan Vinh · Tổ dân phố 12',
    gpsAccuracyMeters: 18,
    status: 'dang_di_chuyen',
    assignedTeam: 'Tổ trưởng Nguyễn Văn Hòa & Tổ Bảo vệ ANTT Tổ 12',
    teamContactPhone: '0905214891',
    etaMinutes: 4,
    createdAt: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    timeline: [
      {
        status: 'da_tiep_nhan',
        label: 'Hệ thống tiếp nhận SOS kèm vị trí GPS (sai số 18m)',
        timestamp: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
        actor: 'Hệ thống Kiosk SOS'
      },
      {
        status: 'da_dieu_phoi',
        label: 'Trực ban Phường đã chuyển thông tin khẩn tới Tổ trưởng Tổ 12',
        timestamp: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
        actor: 'Trực ban UBND Phường Sơn Trà'
      },
      {
        status: 'dang_di_chuyen',
        label: 'Bác Nguyễn Văn Hòa & Tổ Bảo vệ ANTT đang di chuyển tới Kiệt 14 Nguyễn Phan Vinh (còn ~4 phút)',
        timestamp: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
        actor: 'Đội hỗ trợ Tổ 12'
      }
    ]
  },
  {
    id: 'sos-init-02',
    trackingCode: 'SOS-QN-2041',
    wardId: 'ward-quangnam-tamky',
    groupId: 'tdp-qn-01',
    groupName: 'Khối phố An Hà Tây',
    incidentType: 'y_te',
    reporterName: 'Anh Lê Minh Quân',
    reporterPhone: '0914223889',
    note: 'Người cao tuổi tụt huyết áp tại kiệt Trần Cao Vân.',
    lat: 15.5736,
    lng: 108.4694,
    mapX: 35,
    mapY: 46,
    locationLabel: 'Kiệt 28 Trần Cao Vân · Khối phố An Hà Tây',
    gpsAccuracyMeters: 22,
    status: 'dang_di_chuyen',
    assignedTeam: 'Trạm Y tế Phường Tam Kỳ & Khối trưởng Đỗ Tấn Phước',
    teamContactPhone: '0905712340',
    etaMinutes: 5,
    createdAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
    timeline: [
      {
        status: 'da_tiep_nhan',
        label: 'Tiếp nhận SOS Y tế kèm tọa độ GPS',
        timestamp: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
        actor: 'Hệ thống Kiosk SOS'
      },
      {
        status: 'dang_di_chuyen',
        label: 'Tổ y tế lưu động & Khối trưởng đang đến hiện trường',
        timestamp: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
        actor: 'Trạm Y tế Phường Tam Kỳ'
      }
    ]
  },
  {
    id: 'sos-init-03',
    trackingCode: 'SOS-HU-3018',
    wardId: 'ward-hue-thuanhoa',
    groupId: 'tdp-hue-01',
    groupName: 'Tổ dân phố 03 - Phú Hội',
    incidentType: 'chay_no',
    reporterName: 'Mệ Trần Thị Bích',
    reporterPhone: '0905312490',
    note: 'Chập điện cột đèn đầu kiệt Chu Văn An có tia lửa.',
    lat: 16.4648,
    lng: 107.586,
    mapX: 25,
    mapY: 42,
    locationLabel: 'Đầu kiệt Chu Văn An · Tổ 03 Phú Hội',
    gpsAccuracyMeters: 15,
    status: 'da_dieu_phoi',
    assignedTeam: 'Đội PCCC cơ sở Phường Thuận Hóa & Điện lực',
    teamContactPhone: '114',
    etaMinutes: 6,
    createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    timeline: [
      {
        status: 'da_tiep_nhan',
        label: 'Tiếp nhận SOS Cháy nổ/Chập điện kèm tọa độ GPS',
        timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
        actor: 'Hệ thống Kiosk SOS'
      },
      {
        status: 'da_dieu_phoi',
        label: 'Đã báo Đội PCCC cơ sở & Điện lực cô lập nguồn điện',
        timestamp: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
        actor: 'Trực ban Phường Thuận Hóa'
      }
    ]
  }
];

export const INITIAL_URGENT_NOTIFICATIONS: UrgentNotification[] = [
  ...HAIVAN_URGENT_NOTIFICATIONS,
  {
    id: 'notif-st-01',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-01',
    groupName: 'Tổ dân phố 12 - Mân Thái',
    senderName: 'Bác Nguyễn Văn Hòa · Tổ trưởng TDP 12',
    title: 'Cảnh báo khẩn: Cắt điện xử lý sự cố đường dây Kiệt 14 Nguyễn Phan Vinh',
    message:
      'Điện lực phối hợp Tổ dân phố tạm ngắt điện khu vực Kiệt 08 & Kiệt 14 Nguyễn Phan Vinh từ 14h00 đến 16h30 hôm nay để thay dây bị sự cố. Bà con lưu ý rút phích cắm thiết bị và giữ an toàn cho người cao tuổi.',
    actionInstruction: 'Nếu có người già dùng máy thở hoặc cần hỗ trợ, gọi ngay Tổ trưởng 0905 214 891 hoặc bấm nút SOS.',
    severity: 'khan_cap',
    isActive: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 25).toISOString()
  },
  {
    id: 'notif-st-02',
    wardId: 'ward-sontra',
    groupId: 'tdp-st-02',
    groupName: 'Tổ dân phố 05 - Thọ Quang',
    senderName: 'Tổ CNSCĐ Số 02 & UBND Phường Sơn Trà',
    title: 'Thông báo hỗ trợ người cao tuổi cập nhật VNeID tại Nhà văn hóa Tổ 05',
    message:
      'Chiều nay từ 14h30 - 17h00, Tổ Công nghệ số cộng đồng trực hỗ trợ bà con cài VNeID mức 2 và kiểm tra hồ sơ trợ cấp xã hội ngay tại 45 Lê Đức Thọ.',
    actionInstruction: 'Bác mang theo CCCD gắn chip và điện thoại di động.',
    severity: 'thong_tin',
    isActive: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString()
  },
  {
    id: 'notif-qn-01',
    wardId: 'ward-quangnam-tamky',
    groupId: 'tdp-qn-01',
    groupName: 'Khối phố An Hà Tây',
    senderName: 'Khối trưởng Đỗ Tấn Phước',
    title: 'Cảnh báo mưa lớn cục bộ & dọn thoát nước kiệt Trần Cao Vân',
    message:
      'Dự báo chiều tối có mưa to gió giật, đề nghị bà con Khối phố An Hà Tây kiểm tra mái tôn, khơi thông nắp cống trước nhà và hạn chế ra đường khi gió lớn.',
    actionInstruction: 'Cần hỗ trợ khẩn cấp vui lòng bấm SOS trên màn hình hoặc gọi 0905 712 340.',
    severity: 'canh_bao',
    isActive: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 40).toISOString()
  },
  {
    id: 'notif-hue-01',
    wardId: 'ward-hue-thuanhoa',
    groupId: 'tdp-hue-01',
    groupName: 'Tổ dân phố 03 - Phú Hội',
    senderName: 'Bác Tôn Thất Hùng · Tổ trưởng TDP 03',
    title: 'Cảnh báo an toàn giao thông & cây xanh góc đường Đống Đa',
    message:
      'Đội Cây xanh & Điện lực đang tỉa cành cây gãy sà dây điện tại góc đường Đống Đa. Kính báo Ôn Mệ và bà con tạm đi vòng qua đường Lê Lợi trong 1 giờ tới.',
    actionInstruction: 'Liên hệ khẩn Tổ trưởng 0914 225 601 nếu cần hỗ trợ đi lại.',
    severity: 'khan_cap',
    isActive: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString()
  }
];

export function findNearestGroup(
  groups: ResidentialGroup[],
  mapX: number,
  mapY: number
): ResidentialGroup | undefined {
  groups=groups.filter(g=>g.hasPin!==false);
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
