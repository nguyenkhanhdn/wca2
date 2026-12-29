import {
  Ward,
  Counter,
  Officer,
  ResidentialGroup,
  WardMapCluster,
  WardMapConfig,
  CivicIssueReport,
  SosAlert,
  UrgentNotification,
  HouseholdRecord,
  CommunityProgram,
  CommunitySubmission
} from '../types';

/**
 * Dữ liệu Phường Hải Vân, thành phố Đà Nẵng (thành lập từ 01/07/2025 trên cơ sở
 * sáp nhập phường Hòa Hiệp Bắc, phường Hòa Hiệp Nam, xã Hòa Bắc và một phần xã Hòa Liên).
 * Ngày 29/06/2026, HĐND phường Hải Vân sắp xếp từ 103 tổ dân phố còn 29 tổ dân phố.
 * Trụ sở UBND: Số 20 đường Nguyễn Phước Chu (Nguyễn Phúc Chu), phường Hải Vân, TP. Đà Nẵng.
 * Tọa độ trung tâm khu vực trụ sở: ~16.1278°N, 108.1210°E.
 */

export const WARD_HAIVAN: Ward = {
  id: 'ward-haivan',
  name: 'Phường Hải Vân',
  district: 'Thành phố Đà Nẵng',
  city: 'Thành phố Đà Nẵng',
  address: 'Số 20 đường Nguyễn Phước Chu, phường Hải Vân, thành phố Đà Nẵng',
  hotline: '0236 3842 119',
  workingHours: 'Thứ Hai đến Thứ Sáu: Sáng 07h30 - 11h30 | Chiều 13h30 - 17h00',
  supportOfficer: 'Đ/c Nguyễn Minh Tấn (Quầy Hướng dẫn & Tiếp đón công dân)',
  description:
    'Trung tâm Phục vụ Hành chính công Phường Hải Vân (phường loại đặc biệt, diện tích hơn 406 km², gồm 29 tổ dân phố phân bố từ ven vịnh Nam Ô - Xuân Thiều đến vùng thung lũng sông Cu Đê - Hòa Bắc).',
  dialectProfile: 'danang'
};

export const HAIVAN_COUNTERS: Counter[] = [
  {
    id: 'hv-counter-1',
    wardId: 'ward-haivan',
    code: 'Ô số 1',
    name: 'Tiếp nhận & Trả kết quả Tư pháp - Hộ tịch (Bàn 1)',
    officerId: 'hv-officer-1',
    officerName: 'Đ/c Lê Quang Hải',
    primaryField: 'Tư pháp - Hộ tịch',
    description: 'Chuyên trách khai sinh, kết hôn, khai tử, trích lục hộ tịch cho 29 tổ dân phố.',
    positionNumber: 1,
    colorTheme: 'blue',
    isActive: true
  },
  {
    id: 'hv-counter-2',
    wardId: 'ward-haivan',
    code: 'Ô số 2',
    name: 'Chứng thực bản sao & Chữ ký (Bàn 2)',
    officerId: 'hv-officer-2',
    officerName: 'Đ/c Trần Thị Bích Thủy',
    primaryField: 'Tư pháp - Chứng thực',
    description: 'Sao y bản chính, chứng thực chữ ký, sơ yếu lý lịch, giấy ủy quyền.',
    positionNumber: 2,
    colorTheme: 'blue',
    isActive: true
  },
  {
    id: 'hv-counter-3',
    wardId: 'ward-haivan',
    code: 'Ô số 3',
    name: 'Dân tộc - Tôn giáo - Nội vụ & Đồng bào Cơ Tu',
    officerId: 'hv-officer-3',
    officerName: 'Đ/c Đinh Văn Minh',
    primaryField: 'Dân tộc - Tôn giáo - Nội vụ',
    description: 'Hỗ trợ thủ tục tôn giáo, dân tộc thiểu số (Tà Lang - Giàn Bí), thi đua và thu lệ phí.',
    positionNumber: 3,
    colorTheme: 'purple',
    isActive: true
  },
  {
    id: 'hv-counter-4',
    wardId: 'ward-haivan',
    code: 'Ô số 4',
    name: 'Đăng ký Hộ kinh doanh, Du lịch sinh thái & ATTP',
    officerId: 'hv-officer-4',
    officerName: 'Đ/c Phạm Thị Thu Hà',
    primaryField: 'Đăng ký kinh doanh & ATTP',
    description: 'Cấp phép hộ kinh doanh, dịch vụ biển Xuân Thiều, nước mắm Nam Ô, du lịch sinh thái Hòa Bắc.',
    positionNumber: 4,
    colorTheme: 'emerald',
    isActive: true
  },
  {
    id: 'hv-counter-5',
    wardId: 'ward-haivan',
    code: 'Ô số 5',
    name: 'Văn hóa - Giáo dục - Y tế & Chính sách Xã hội',
    officerId: 'hv-officer-5',
    officerName: 'Đ/c Võ Ngọc Hoàng',
    primaryField: 'Văn hóa - Xã hội & An sinh',
    description: 'Trợ cấp người cao tuổi, hộ nghèo, cận nghèo, người có công, BHYT & học phí.',
    positionNumber: 5,
    colorTheme: 'teal',
    isActive: true
  },
  {
    id: 'hv-counter-6',
    wardId: 'ward-haivan',
    code: 'Ô số 6',
    name: 'Công Thương, Địa chính & Nộp trực tuyến',
    officerId: 'hv-officer-6',
    officerName: 'Đ/c Nguyễn Thị Kim Oanh',
    primaryField: 'Công Thương & Dịch vụ số',
    description: 'Thủ tục hành chính khác, hỗ trợ nộp hồ sơ trực tuyến DVC Quốc gia và đóng dấu kết quả.',
    positionNumber: 6,
    colorTheme: 'amber',
    isActive: true
  },
  {
    id: 'hv-counter-guide',
    wardId: 'ward-haivan',
    code: 'Quầy Hướng dẫn',
    name: 'Quầy Tiếp đón, Lấy số & Trợ giúp số Công dân',
    officerId: 'hv-officer-guide',
    officerName: 'Đ/c Nguyễn Minh Tấn',
    primaryField: 'Tiếp đón & Trợ giúp số',
    description: 'Phát số thứ tự, hỗ trợ người lớn tuổi và đồng bào vùng cao viết tờ khai, tra cứu bản đồ tổ.',
    positionNumber: 7,
    colorTheme: 'indigo',
    isActive: true
  },
  {
    id: 'hv-counter-facility',
    wardId: 'ward-haivan',
    code: 'Khu Tiện ích',
    name: 'Khu Tiện ích Công dân & Hỗ trợ lưu động',
    officerId: 'hv-officer-facility',
    officerName: 'Đ/c Hồ Thị Lan Hương',
    primaryField: 'Tiện ích & Cơ sở vật chất',
    description: 'Photocopy miễn phí, nước uống, ghế nghỉ và điều phối lịch tiếp nhận lưu động cụm Hòa Bắc.',
    positionNumber: 8,
    colorTheme: 'rose',
    isActive: true
  }
];

export const HAIVAN_OFFICERS: Officer[] = HAIVAN_COUNTERS.map((c, idx) => ({
  id: c.officerId,
  name: c.officerName.replace(/^Đ\/c\s+/i, 'Đồng chí '),
  title: `Chuyên viên ${c.primaryField}`,
  counterId: c.id,
  wardId: c.wardId,
  phone: `0236.3842.${201 + idx}`,
  fields: [c.primaryField],
  primaryDuties: [c.description, 'Phối hợp 29 tổ dân phố thuộc Phường Hải Vân phục vụ người dân tận nơi'],
  concurrentRoles: idx === 2 ? ['Thủ quỹ thu lệ phí tại Bộ phận Một cửa'] : undefined
}));

// Bounding box of residential area covered by WARD_MAP_CONFIGS['ward-haivan']
const HV_CENTER_LAT = 16.126;
const HV_CENTER_LNG = 108.065;
const HV_LAT_SPAN = 0.088; // ~16.082 to 16.170
const HV_LNG_SPAN = 0.19; // ~107.970 to 108.160

function toMapXY(lat: number, lng: number): { mapX: number; mapY: number } {
  const rawX = 50 + ((lng - HV_CENTER_LNG) / HV_LNG_SPAN) * 100;
  const rawY = 50 - ((lat - HV_CENTER_LAT) / HV_LAT_SPAN) * 100;
  return {
    mapX: Math.max(4, Math.min(96, Math.round(rawX * 10) / 10)),
    mapY: Math.max(5, Math.min(95, Math.round(rawY * 10) / 10))
  };
}

/**
 * 6 cụm bản đồ không gian GIS tương ứng thực tế 29 Tổ dân phố Phường Hải Vân
 */
export const HAIVAN_CLUSTERS: WardMapCluster[] = [
  {
    id: 'hv-cluster-kimlien',
    wardId: 'ward-haivan',
    name: 'Cụm Kim Liên (Trung tâm hành chính)',
    shortName: 'Kim Liên',
    description: 'Khu vực chân đèo Hải Vân, Vũng Kim Liên, Ga Kim Liên và Trụ sở UBND Phường Hải Vân (20 Nguyễn Phước Chu).',
    color: '#163a5f',
    fillColor: '#1d4ed8',
    centerLat: 16.1292,
    centerLng: 108.1185,
    zoom: 15,
    estimatedAreaKm2: 6.4,
    estimatedHouseholds: 2150,
    estimatedPopulation: 8600,
    terrain: 'chan_deo',
    keyStreets: ['Nguyễn Phước Chu', 'Nguyễn Văn Cừ', 'Đường lên đèo Hải Vân', 'Khu Ga Kim Liên'],
    polygon: [
      [16.1355, 108.1125],
      [16.1342, 108.1228],
      [16.1235, 108.1245],
      [16.1220, 108.1145],
      [16.1288, 108.1105]
    ]
  },
  {
    id: 'hv-cluster-namo',
    wardId: 'ward-haivan',
    name: 'Cụm Nam Ô (Cửa sông Cu Đê)',
    shortName: 'Nam Ô',
    description: 'Làng chài cổ Nam Ô, Rạn đá Nam Ô, cửa sông Cu Đê và hành lang đường Nguyễn Lương Bằng phía Bắc.',
    color: '#0f766e',
    fillColor: '#0d9488',
    centerLat: 16.1185,
    centerLng: 108.1282,
    zoom: 15,
    estimatedAreaKm2: 4.8,
    estimatedHouseholds: 1890,
    estimatedPopulation: 7450,
    terrain: 'ven_bien',
    keyStreets: ['Nguyễn Lương Bằng', 'Cầu Nam Ô', 'Đường ra Rạn Nam Ô', 'Đường Ngô Sĩ Liên nối dài'],
    polygon: [
      [16.1255, 108.1215],
      [16.1260, 108.1338],
      [16.1112, 108.1342],
      [16.1118, 108.1220]
    ]
  },
  {
    id: 'hv-cluster-xuanthieu',
    wardId: 'ward-haivan',
    name: 'Cụm Xuân Thiều (Dọc vịnh Nam Ô)',
    shortName: 'Xuân Thiều',
    description: '8 tổ dân phố đông đúc trải dài dọc bãi biển Xuân Thiều, tuyến Nguyễn Tất Thành nối dài và khu dân cư ven biển.',
    color: '#0284c7',
    fillColor: '#0ea5e9',
    centerLat: 16.1065,
    centerLng: 108.1380,
    zoom: 14,
    estimatedAreaKm2: 7.2,
    estimatedHouseholds: 4320,
    estimatedPopulation: 17100,
    terrain: 'ven_bien',
    keyStreets: ['Nguyễn Tất Thành nối dài', 'Đường số 2 Xuân Thiều', 'Nguyễn Lương Bằng', 'Đường ven biển'],
    polygon: [
      [16.1170, 108.1295],
      [16.1182, 108.1465],
      [16.0935, 108.1518],
      [16.0942, 108.1325]
    ]
  },
  {
    id: 'hv-cluster-bautram',
    wardId: 'ward-haivan',
    name: 'Cụm Bàu Tràm (Đô thị mới Tây Bắc)',
    shortName: 'Bàu Tràm',
    description: '5 tổ dân phố khu vực hồ Bàu Tràm, Khu đô thị sinh thái Lakeside & Bàu Tràm, cửa ngõ đường Mê Linh.',
    color: '#6d28d9',
    fillColor: '#8b5cf6',
    centerLat: 16.0962,
    centerLng: 108.1268,
    zoom: 14,
    estimatedAreaKm2: 6.9,
    estimatedHouseholds: 3680,
    estimatedPopulation: 14650,
    terrain: 'do_thi',
    keyStreets: ['Đường Mê Linh', 'Đường số 5 Bàu Tràm', 'Nguyễn Lương Bằng', 'Khu Lakeside Palace'],
    polygon: [
      [16.1088, 108.1175],
      [16.1080, 108.1355],
      [16.0850, 108.1370],
      [16.0865, 108.1165]
    ]
  },
  {
    id: 'hv-cluster-thuytu',
    wardId: 'ward-haivan',
    name: 'Cụm Thủy Tú – Xuân Dương',
    shortName: 'Thủy Tú',
    description: '4 tổ dân phố khu vực hạ lưu sông Cu Đê, khu công nghiệp & dân cư Thủy Tú, chân núi Xuân Dương.',
    color: '#b45309',
    fillColor: '#f59e0b',
    centerLat: 16.1210,
    centerLng: 108.1010,
    zoom: 14,
    estimatedAreaKm2: 18.5,
    estimatedHouseholds: 1620,
    estimatedPopulation: 6250,
    terrain: 'chan_deo',
    keyStreets: ['Đường Tạ Quang Bửu', 'Đường ven sông Cu Đê', 'Cầu Thủy Tú', 'Đường tránh Nam Hải Vân'],
    polygon: [
      [16.1350, 108.0865],
      [16.1342, 108.1135],
      [16.1088, 108.1160],
      [16.1095, 108.0875]
    ]
  },
  {
    id: 'hv-cluster-hoabac',
    wardId: 'ward-haivan',
    name: 'Cụm Miền núi Hòa Bắc (Thượng nguồn Cu Đê)',
    shortName: 'Hòa Bắc',
    description: '5 tổ dân phố rộng lớn ven sông Cu Đê (Trường Định, Phò Nam, Nam Yên, Nam Mỹ và hai bản đồng bào Cơ Tu Tà Lang – Giàn Bí).',
    color: '#15803d',
    fillColor: '#22c55e',
    centerLat: 16.1295,
    centerLng: 108.0270,
    zoom: 12,
    estimatedAreaKm2: 362.3,
    estimatedHouseholds: 1580,
    estimatedPopulation: 5980,
    terrain: 'mien_nui',
    keyStreets: ['Đường ĐT601', 'Cầu Trường Định', 'Cầu Phò Nam', 'Cầu Tà Lang – Giàn Bí'],
    polygon: [
      [16.1610, 107.9720],
      [16.1560, 108.0820],
      [16.1050, 108.0820],
      [16.1020, 107.9740]
    ]
  }
];

interface RawTdpSeed {
  id: string;
  name: string;
  clusterId: string;
  lat: number;
  lng: number;
  areaDescription: string;
  meetingPoint: string;
  leaderName: string;
  leaderPhone: string;
  digitalTeamLeader: string;
  digitalTeamPhone: string;
  estimatedHouseholds: number;
  estimatedPopulation: number;
}

const RAW_HAIVAN_29_TDP: RawTdpSeed[] = [
  // Cụm Bàu Tràm (5 tổ)
  {
    id: 'hv-tdp-bautram-1',
    name: 'Tổ dân phố Bàu Tràm 1',
    clusterId: 'hv-cluster-bautram',
    lat: 16.0915,
    lng: 108.1215,
    areaDescription: 'Khu vực phía Nam hồ Bàu Tràm, tuyến đường Mê Linh nối dài và kiệt dân cư',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Bàu Tràm 1',
    leaderName: 'Bác Nguyễn Văn Tùng',
    leaderPhone: '0905310101',
    digitalTeamLeader: 'Anh Phạm Minh Khoa',
    digitalTeamPhone: '0914310101',
    estimatedHouseholds: 710,
    estimatedPopulation: 2820
  },
  {
    id: 'hv-tdp-bautram-2',
    name: 'Tổ dân phố Bàu Tràm 2',
    clusterId: 'hv-cluster-bautram',
    lat: 16.0952,
    lng: 108.1238,
    areaDescription: 'Khu tái định cư Bàu Tràm, tuyến đường số 3 và số 4',
    meetingPoint: 'Nhà văn hóa Bàu Tràm 2',
    leaderName: 'Cô Trần Thị Hồng Vân',
    leaderPhone: '0905310102',
    digitalTeamLeader: 'Chị Lê Thị Mỹ Duyên',
    digitalTeamPhone: '0914310102',
    estimatedHouseholds: 760,
    estimatedPopulation: 3040
  },
  {
    id: 'hv-tdp-bautram-3',
    name: 'Tổ dân phố Bàu Tràm 3',
    clusterId: 'hv-cluster-bautram',
    lat: 16.0992,
    lng: 108.1268,
    areaDescription: 'Khu vực trung tâm hồ điều tiết Bàu Tràm và khu đô thị mới',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Bàu Tràm 3',
    leaderName: 'Bác Đặng Quốc Hùng',
    leaderPhone: '0905310103',
    digitalTeamLeader: 'Anh Ngô Tấn Phát',
    digitalTeamPhone: '0914310103',
    estimatedHouseholds: 820,
    estimatedPopulation: 3290
  },
  {
    id: 'hv-tdp-bautram-4',
    name: 'Tổ dân phố Bàu Tràm 4',
    clusterId: 'hv-cluster-bautram',
    lat: 16.1028,
    lng: 108.1292,
    areaDescription: 'Trục đường Mê Linh - Nguyễn Lương Bằng, khu chung cư xã hội Bàu Tràm',
    meetingPoint: 'Phòng SHCĐ Chung cư Bàu Tràm 4',
    leaderName: 'Chú Lê Văn Dũng',
    leaderPhone: '0905310104',
    digitalTeamLeader: 'Chị Võ Thị Kim Anh',
    digitalTeamPhone: '0914310104',
    estimatedHouseholds: 740,
    estimatedPopulation: 2920
  },
  {
    id: 'hv-tdp-bautram-5',
    name: 'Tổ dân phố Bàu Tràm 5',
    clusterId: 'hv-cluster-bautram',
    lat: 16.0942,
    lng: 108.1318,
    areaDescription: 'Phía Đông Bàu Tràm, giáp tuyến đường sắt Bắc - Nam và đường Nguyễn Lương Bằng',
    meetingPoint: 'Nhà văn hóa Bàu Tràm 5',
    leaderName: 'Bác Huỳnh Thị Mai',
    leaderPhone: '0905310105',
    digitalTeamLeader: 'Bạn Trần Quốc Bảo',
    digitalTeamPhone: '0914310105',
    estimatedHouseholds: 650,
    estimatedPopulation: 2580
  },

  // Cụm Kim Liên (4 tổ)
  {
    id: 'hv-tdp-kimlien-1',
    name: 'Tổ dân phố Kim Liên 1',
    clusterId: 'hv-cluster-kimlien',
    lat: 16.1255,
    lng: 108.1155,
    areaDescription: 'Khu vực phía Nam đường Nguyễn Phước Chu, giáp chân đèo Hải Vân',
    meetingPoint: 'Nhà văn hóa Kim Liên 1 (Nguyễn Phước Chu)',
    leaderName: 'Bác Võ Đình Lực',
    leaderPhone: '0905310201',
    digitalTeamLeader: 'Chị Nguyễn Thị Thanh Tâm',
    digitalTeamPhone: '0914310201',
    estimatedHouseholds: 520,
    estimatedPopulation: 2080
  },
  {
    id: 'hv-tdp-kimlien-2',
    name: 'Tổ dân phố Kim Liên 2',
    clusterId: 'hv-cluster-kimlien',
    lat: 16.1282,
    lng: 108.1202,
    areaDescription: 'Khu trung tâm hành chính UBND Phường Hải Vân (20 Nguyễn Phước Chu) và Chợ Kim Liên',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Kim Liên 2',
    leaderName: 'Bác Phan Văn Hải',
    leaderPhone: '0905310202',
    digitalTeamLeader: 'Anh Đỗ Minh Tuấn',
    digitalTeamPhone: '0914310202',
    estimatedHouseholds: 580,
    estimatedPopulation: 2340
  },
  {
    id: 'hv-tdp-kimlien-3',
    name: 'Tổ dân phố Kim Liên 3',
    clusterId: 'hv-cluster-kimlien',
    lat: 16.1312,
    lng: 108.1172,
    areaDescription: 'Khu vực Ga Kim Liên, đường dẫn lên hầm đường bộ Hải Vân',
    meetingPoint: 'Nhà văn hóa Kim Liên 3 (Gần Ga Kim Liên)',
    leaderName: 'Cô Nguyễn Thị Hoa',
    leaderPhone: '0905310203',
    digitalTeamLeader: 'Bạn Hồ Nhật Nam',
    digitalTeamPhone: '0914310203',
    estimatedHouseholds: 540,
    estimatedPopulation: 2150
  },
  {
    id: 'hv-tdp-kimlien-4',
    name: 'Tổ dân phố Kim Liên 4',
    clusterId: 'hv-cluster-kimlien',
    lat: 16.1332,
    lng: 108.1208,
    areaDescription: 'Khu vực Vũng Kim Liên ven biển, cảng Liên Chiểu và sườn đèo phía Bắc',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Kim Liên 4',
    leaderName: 'Chú Trần Công Sơn',
    leaderPhone: '0905310204',
    digitalTeamLeader: 'Chị Huỳnh Ngọc Linh',
    digitalTeamPhone: '0914310204',
    estimatedHouseholds: 510,
    estimatedPopulation: 2030
  },

  // Cụm Nam Ô (3 tổ)
  {
    id: 'hv-tdp-namo-1',
    name: 'Tổ dân phố Nam Ô 1',
    clusterId: 'hv-cluster-namo',
    lat: 16.1228,
    lng: 108.1265,
    areaDescription: 'Làng nghề nước mắm cổ Nam Ô, khu di tích Lăng Ông và bờ Bắc cầu Nam Ô',
    meetingPoint: 'Nhà văn hóa Làng chài Nam Ô 1',
    leaderName: 'Bác Trần Ngọc Bảy',
    leaderPhone: '0905310301',
    digitalTeamLeader: 'Anh Võ Thành Đạt',
    digitalTeamPhone: '0914310301',
    estimatedHouseholds: 640,
    estimatedPopulation: 2530
  },
  {
    id: 'hv-tdp-namo-2',
    name: 'Tổ dân phố Nam Ô 2',
    clusterId: 'hv-cluster-namo',
    lat: 16.1188,
    lng: 108.1302,
    areaDescription: 'Khu vực Rạn đá Nam Ô, tuyến đường Nguyễn Lương Bằng đoạn qua chợ Nam Ô',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Nam Ô 2',
    leaderName: 'Cô Phạm Thị Cẩm Tú',
    leaderPhone: '0905310302',
    digitalTeamLeader: 'Chị Đặng Bảo Trâm',
    digitalTeamPhone: '0914310302',
    estimatedHouseholds: 660,
    estimatedPopulation: 2610
  },
  {
    id: 'hv-tdp-namo-3',
    name: 'Tổ dân phố Nam Ô 3',
    clusterId: 'hv-cluster-namo',
    lat: 16.1142,
    lng: 108.1262,
    areaDescription: 'Cửa sông Cu Đê, khu dân cư phía Tây cầu Nam Ô và đường vào Thủy Tú',
    meetingPoint: 'Nhà văn hóa Nam Ô 3',
    leaderName: 'Bác Nguyễn Hữu Phước',
    leaderPhone: '0905310303',
    digitalTeamLeader: 'Anh Bùi Tấn Lộc',
    digitalTeamPhone: '0914310303',
    estimatedHouseholds: 590,
    estimatedPopulation: 2310
  },

  // Cụm Miền núi Hòa Bắc (5 tổ)
  {
    id: 'hv-tdp-truongdinh',
    name: 'Tổ dân phố Trường Định',
    clusterId: 'hv-cluster-hoabac',
    lat: 16.1205,
    lng: 108.0745,
    areaDescription: 'Cửa ngõ Hòa Bắc, khu vực cầu Trường Định dọc ĐT601 ven sông Cu Đê',
    meetingPoint: 'Nhà văn hóa Tổ dân phố Trường Định',
    leaderName: 'Bác Lê Văn Hòa',
    leaderPhone: '0905310401',
    digitalTeamLeader: 'Chị Trương Thị Thảo',
    digitalTeamPhone: '0914310401',
    estimatedHouseholds: 360,
    estimatedPopulation: 1380
  },
  {
    id: 'hv-tdp-phonam',
    name: 'Tổ dân phố Phò Nam',
    clusterId: 'hv-cluster-hoabac',
    lat: 16.1288,
    lng: 108.0598,
    areaDescription: 'Khu trung tâm xã Hòa Bắc cũ, cầu Phò Nam và các tuyến du lịch sinh thái ven sông',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Phò Nam',
    leaderName: 'Bác Nguyễn Văn Thắng',
    leaderPhone: '0905310402',
    digitalTeamLeader: 'Anh Phan Quốc Huy',
    digitalTeamPhone: '0914310402',
    estimatedHouseholds: 390,
    estimatedPopulation: 1490
  },
  {
    id: 'hv-tdp-namyen',
    name: 'Tổ dân phố Nam Yên',
    clusterId: 'hv-cluster-hoabac',
    lat: 16.1356,
    lng: 108.0468,
    areaDescription: 'Thôn Nam Yên cũ dọc bờ Bắc sông Cu Đê, vùng trồng nông nghiệp sạch',
    meetingPoint: 'Nhà văn hóa Tổ dân phố Nam Yên',
    leaderName: 'Cô Đỗ Thị Bích Ngọc',
    leaderPhone: '0905310403',
    digitalTeamLeader: 'Chị Nguyễn Lan Phương',
    digitalTeamPhone: '0914310403',
    estimatedHouseholds: 340,
    estimatedPopulation: 1290
  },
  {
    id: 'hv-tdp-nammy',
    name: 'Tổ dân phố Nam Mỹ',
    clusterId: 'hv-cluster-hoabac',
    lat: 16.1338,
    lng: 108.0235,
    areaDescription: 'Khu vực thôn Nam Mỹ cũ, thung lũng giữa dãy núi Hải Vân và sông Cu Đê',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Nam Mỹ',
    leaderName: 'Chú Trần Văn Bình',
    leaderPhone: '0905310404',
    digitalTeamLeader: 'Anh Lê Hoàng Long',
    digitalTeamPhone: '0914310404',
    estimatedHouseholds: 270,
    estimatedPopulation: 1010
  },
  {
    id: 'hv-tdp-talang-gianbi',
    name: 'Tổ dân phố Tà Lang – Giàn Bí',
    clusterId: 'hv-cluster-hoabac',
    lat: 16.1185,
    lng: 107.9845,
    areaDescription: 'Cộng đồng đồng bào Cơ Tu khu vực cầu Tà Lang – Giàn Bí, thượng nguồn sông Cu Đê',
    meetingPoint: 'Nhà Gươl sinh hoạt cộng đồng Tà Lang – Giàn Bí',
    leaderName: 'Bác Đinh Văn Sơn (Già làng / Tổ trưởng)',
    leaderPhone: '0905310405',
    digitalTeamLeader: 'Chị Alăng Thị Hoa',
    digitalTeamPhone: '0914310405',
    estimatedHouseholds: 220,
    estimatedPopulation: 810
  },

  // Cụm Thủy Tú – Xuân Dương (4 tổ)
  {
    id: 'hv-tdp-thuytu-1',
    name: 'Tổ dân phố Thủy Tú 1',
    clusterId: 'hv-cluster-thuytu',
    lat: 16.1285,
    lng: 108.1065,
    areaDescription: 'Khu dân cư ven hạ lưu sông Cu Đê và đầu cầu Thủy Tú',
    meetingPoint: 'Nhà văn hóa Thủy Tú 1',
    leaderName: 'Bác Mai Xuân Tý',
    leaderPhone: '0905310501',
    digitalTeamLeader: 'Anh Trần Đức Anh',
    digitalTeamPhone: '0914310501',
    estimatedHouseholds: 420,
    estimatedPopulation: 1640
  },
  {
    id: 'hv-tdp-thuytu-2',
    name: 'Tổ dân phố Thủy Tú 2',
    clusterId: 'hv-cluster-thuytu',
    lat: 16.1222,
    lng: 108.1018,
    areaDescription: 'Khu vực trung tâm Thủy Tú, tuyến đường Tạ Quang Bửu và trường học',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Thủy Tú 2',
    leaderName: 'Cô Lê Thị Thanh Nga',
    leaderPhone: '0905310502',
    digitalTeamLeader: 'Chị Võ Ngọc Ánh',
    digitalTeamPhone: '0914310502',
    estimatedHouseholds: 430,
    estimatedPopulation: 1670
  },
  {
    id: 'hv-tdp-thuytu-3',
    name: 'Tổ dân phố Thủy Tú 3',
    clusterId: 'hv-cluster-thuytu',
    lat: 16.1148,
    lng: 108.0968,
    areaDescription: 'Khu vực phía Nam Thủy Tú, gần đường tránh Nam Hải Vân và cụm sản xuất',
    meetingPoint: 'Nhà văn hóa Thủy Tú 3',
    leaderName: 'Chú Hồ Văn Dũng',
    leaderPhone: '0905310503',
    digitalTeamLeader: 'Bạn Nguyễn Minh Đức',
    digitalTeamPhone: '0914310503',
    estimatedHouseholds: 390,
    estimatedPopulation: 1490
  },
  {
    id: 'hv-tdp-xuanduong',
    name: 'Tổ dân phố Xuân Dương',
    clusterId: 'hv-cluster-thuytu',
    lat: 16.1190,
    lng: 108.1088,
    areaDescription: 'Khu vực chân núi Xuân Dương, kiệt dân cư giáp sông Cu Đê và đường ven núi',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Xuân Dương',
    leaderName: 'Bác Võ Văn Tám',
    leaderPhone: '0905310504',
    digitalTeamLeader: 'Chị Phạm Thảo Vy',
    digitalTeamPhone: '0914310504',
    estimatedHouseholds: 380,
    estimatedPopulation: 1450
  },

  // Cụm Xuân Thiều (8 tổ)
  {
    id: 'hv-tdp-xuanthieu-1',
    name: 'Tổ dân phố Xuân Thiều 1',
    clusterId: 'hv-cluster-xuanthieu',
    lat: 16.1152,
    lng: 108.1338,
    areaDescription: 'Khu vực giáp bãi tắm Nam Ô – Xuân Thiều và tuyến Nguyễn Tất Thành nối dài',
    meetingPoint: 'Nhà văn hóa Xuân Thiều 1',
    leaderName: 'Bác Nguyễn Văn Thành',
    leaderPhone: '0905310601',
    digitalTeamLeader: 'Chị Trần Thị Thu Thủy',
    digitalTeamPhone: '0914310601',
    estimatedHouseholds: 530,
    estimatedPopulation: 2100
  },
  {
    id: 'hv-tdp-xuanthieu-2',
    name: 'Tổ dân phố Xuân Thiều 2',
    clusterId: 'hv-cluster-xuanthieu',
    lat: 16.1135,
    lng: 108.1378,
    areaDescription: 'Khu dân cư ven biển Xuân Thiều, các kiệt dịch vụ lưu trú và ẩm thực biển',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Xuân Thiều 2',
    leaderName: 'Cô Phạm Thị Mai Lan',
    leaderPhone: '0905310602',
    digitalTeamLeader: 'Anh Lê Quang Minh',
    digitalTeamPhone: '0914310602',
    estimatedHouseholds: 550,
    estimatedPopulation: 2180
  },
  {
    id: 'hv-tdp-xuanthieu-3',
    name: 'Tổ dân phố Xuân Thiều 3',
    clusterId: 'hv-cluster-xuanthieu',
    lat: 16.1105,
    lng: 108.1355,
    areaDescription: 'Khu phố thương mại đường Nguyễn Lương Bằng đoạn Xuân Thiều',
    meetingPoint: 'Nhà văn hóa Xuân Thiều 3',
    leaderName: 'Bác Hoàng Văn Phúc',
    leaderPhone: '0905310603',
    digitalTeamLeader: 'Chị Nguyễn Ngọc Hân',
    digitalTeamPhone: '0914310603',
    estimatedHouseholds: 560,
    estimatedPopulation: 2220
  },
  {
    id: 'hv-tdp-xuanthieu-4',
    name: 'Tổ dân phố Xuân Thiều 4',
    clusterId: 'hv-cluster-xuanthieu',
    lat: 16.1088,
    lng: 108.1408,
    areaDescription: 'Khu vực trung tâm bãi tắm Xuân Thiều và công viên ven biển',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Xuân Thiều 4',
    leaderName: 'Chú Đặng Văn Tài',
    leaderPhone: '0905310604',
    digitalTeamLeader: 'Anh Huỳnh Quốc Việt',
    digitalTeamPhone: '0914310604',
    estimatedHouseholds: 540,
    estimatedPopulation: 2140
  },
  {
    id: 'hv-tdp-xuanthieu-5',
    name: 'Tổ dân phố Xuân Thiều 5',
    clusterId: 'hv-cluster-xuanthieu',
    lat: 16.1058,
    lng: 108.1382,
    areaDescription: 'Khu dân cư nội khu Xuân Thiều, gần trường tiểu học và chợ địa phương',
    meetingPoint: 'Nhà văn hóa Xuân Thiều 5',
    leaderName: 'Cô Vũ Thị Hồng Nhung',
    leaderPhone: '0905310605',
    digitalTeamLeader: 'Bạn Phan Mỹ Linh',
    digitalTeamPhone: '0914310605',
    estimatedHouseholds: 570,
    estimatedPopulation: 2260
  },
  {
    id: 'hv-tdp-xuanthieu-6',
    name: 'Tổ dân phố Xuân Thiều 6',
    clusterId: 'hv-cluster-xuanthieu',
    lat: 16.1028,
    lng: 108.1425,
    areaDescription: 'Khu vực ven biển phía Nam bãi tắm Xuân Thiều và các tuyến đường nhánh',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Xuân Thiều 6',
    leaderName: 'Bác Trần Quốc Toản',
    leaderPhone: '0905310606',
    digitalTeamLeader: 'Anh Đỗ Văn Hải',
    digitalTeamPhone: '0914310606',
    estimatedHouseholds: 520,
    estimatedPopulation: 2060
  },
  {
    id: 'hv-tdp-xuanthieu-7',
    name: 'Tổ dân phố Xuân Thiều 7',
    clusterId: 'hv-cluster-xuanthieu',
    lat: 16.0998,
    lng: 108.1392,
    areaDescription: 'Khu vực đường Nguyễn Tất Thành nối dài giáp ranh Hòa Hiệp Nam cũ',
    meetingPoint: 'Nhà văn hóa Xuân Thiều 7',
    leaderName: 'Bác Nguyễn Công Lý',
    leaderPhone: '0905310607',
    digitalTeamLeader: 'Chị Trương Bảo Ngọc',
    digitalTeamPhone: '0914310607',
    estimatedHouseholds: 540,
    estimatedPopulation: 2130
  },
  {
    id: 'hv-tdp-xuanthieu-8',
    name: 'Tổ dân phố Xuân Thiều 8',
    clusterId: 'hv-cluster-xuanthieu',
    lat: 16.0968,
    lng: 108.1448,
    areaDescription: 'Cực Đông Nam Phường Hải Vân, giáp ranh phường Liên Chiểu ven vịnh Đà Nẵng',
    meetingPoint: 'Nhà sinh hoạt cộng đồng Xuân Thiều 8',
    leaderName: 'Cô Bùi Thị Ngọc Lan',
    leaderPhone: '0905310608',
    digitalTeamLeader: 'Anh Ngô Hoàng Sơn',
    digitalTeamPhone: '0914310608',
    estimatedHouseholds: 510,
    estimatedPopulation: 2010
  }
];

const CLUSTER_BY_ID = new Map(HAIVAN_CLUSTERS.map((c) => [c.id, c]));

export const HAIVAN_RESIDENTIAL_GROUPS: ResidentialGroup[] = RAW_HAIVAN_29_TDP.map((seed) => {
  const { mapX, mapY } = toMapXY(seed.lat, seed.lng);
  const cluster = CLUSTER_BY_ID.get(seed.clusterId);
  return {
    id: seed.id,
    wardId: 'ward-haivan',
    name: seed.name,
    areaDescription: seed.areaDescription,
    meetingPoint: seed.meetingPoint,
    leaderName: seed.leaderName,
    leaderRole: 'Tổ trưởng Tổ dân phố',
    leaderPhone: seed.leaderPhone,
    leaderZaloPhone: seed.leaderPhone,
    digitalTeamName: `Tổ Công nghệ số cộng đồng ${seed.name.replace('Tổ dân phố ', '')}`,
    digitalTeamLeader: seed.digitalTeamLeader,
    digitalTeamPhone: seed.digitalTeamPhone,
    digitalTeamZaloPhone: seed.digitalTeamPhone,
    digitalTeamMembers: ['Đoàn thanh niên cụm', 'Chi hội Phụ nữ tổ'],
    supportSchedule:
      seed.clusterId === 'hv-cluster-hoabac'
        ? 'Trực tại Nhà văn hóa / Nhà Gươl sáng Thứ 3, 5, 7 & hỗ trợ tận nhà cho người cao tuổi'
        : 'Trực tiếp tại Nhà văn hóa 18h00 - 20h00 (Thứ 3, 5, 7) hoặc qua Zalo/SMS giờ hành chính',
    isActive: true,
    verifiedBy: 'Danh sách 29 tổ (2026) · Cần rà soát SĐT thực tế',
    updatedAt: '2026-07-01T08:00:00.000Z',
    hasPin: true,
    mapX,
    mapY,
    lat: seed.lat,
    lng: seed.lng,
    clusterId: seed.clusterId,
    clusterName: cluster?.shortName || seed.clusterId,
    estimatedHouseholds: seed.estimatedHouseholds,
    estimatedPopulation: seed.estimatedPopulation
  };
});

export const HAIVAN_MAP_CONFIG: WardMapConfig = {
  wardId: 'ward-haivan',
  subtitle: 'Bản đồ GIS dân cư Phường Hải Vân · 29 Tổ dân phố thuộc 6 cụm địa lý & Dữ liệu OpenStreetMap thời gian thực',
  centerLat: HV_CENTER_LAT,
  centerLng: HV_CENTER_LNG,
  latSpan: HV_LAT_SPAN,
  lngSpan: HV_LNG_SPAN,
  defaultZoom: 12,
  minZoom: 11,
  bbox: [16.082, 107.970, 16.170, 108.160],
  waterEdge: 'right',
  waterLabel: 'Vịnh Đà Nẵng · Bãi biển Xuân Thiều',
  roads: [
    { id: 'hv-r1', label: 'Đường Nguyễn Lương Bằng', x1: 82, y1: 35, x2: 88, y2: 92, width: 3.4 },
    { id: 'hv-r2', label: 'Đường Nguyễn Tất Thành nối dài', x1: 86, y1: 42, x2: 92, y2: 92, width: 3.0 },
    { id: 'hv-r3', label: 'Đường ĐT601 (dọc sông Cu Đê)', x1: 10, y1: 58, x2: 76, y2: 48, width: 2.8 },
    { id: 'hv-r4', label: 'Đường Nguyễn Phước Chu', x1: 72, y1: 45, x2: 83, y2: 47, width: 2.6 }
  ],
  landmarks: [
    {
      id: 'hv-lm-hq',
      label: 'UBND Phường Hải Vân (20 Nguyễn Phước Chu)',
      kind: 'hq',
      x: toMapXY(16.1278, 108.1210).mapX,
      y: toMapXY(16.1278, 108.1210).mapY
    },
    {
      id: 'hv-lm-namo',
      label: 'Làng chài & Rạn đá Nam Ô',
      kind: 'park',
      x: toMapXY(16.1205, 108.1305).mapX,
      y: toMapXY(16.1205, 108.1305).mapY
    },
    {
      id: 'hv-lm-hoabac',
      label: 'Nhà Gươl Tà Lang – Giàn Bí',
      kind: 'market',
      x: toMapXY(16.1185, 107.9845).mapX,
      y: toMapXY(16.1185, 107.9845).mapY
    }
  ],
  clusters: HAIVAN_CLUSTERS
};

export const HAIVAN_CIVIC_REPORTS: CivicIssueReport[] = [
  {
    id: 'rep-hv-01',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-kimlien-2',
    groupName: 'Tổ dân phố Kim Liên 2',
    title: 'Đèn chiếu sáng đường Nguyễn Phước Chu gần Ga Kim Liên nhấp nháy',
    transcript:
      'Đoạn đường Nguyễn Phước Chu cách trụ sở UBND khoảng 150m có 2 trụ đèn đường buổi tối nhấp nháy liên tục, đề nghị tổ điện kiểm tra.',
    category: 'dien',
    urgency: 'uu_tien',
    routeTarget: 'tdp_xu_ly',
    routingReason: 'Sự cố đèn chiếu sáng khu dân cư trung tâm Kim Liên, Tổ dân phố phối hợp tổ điện phường kiểm tra ngay.',
    suggestedAction: 'Tổ trưởng Kim Liên 2 xác minh vị trí trụ đèn và báo đội chiếu sáng.',
    locationLabel: 'Đường Nguyễn Phước Chu · TDP Kim Liên 2',
    ...(() => {
      const p = toMapXY(16.1288, 108.1192);
      return { mapX: p.mapX, mapY: p.mapY };
    })(),
    lat: 16.1288,
    lng: 108.1192,
    status: 'tdp_dang_xu_ly',
    source: 'local',
    createdAt: new Date(Date.now() - 1000 * 60 * 110).toISOString()
  },
  {
    id: 'rep-hv-02',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-namo-2',
    groupName: 'Tổ dân phố Nam Ô 2',
    title: 'Rác thải dạt vào khu vực lối xuống Rạn đá Nam Ô sau triều cường',
    transcript:
      'Sau đợt sóng lớn sáng nay, có nhiều rác nhựa và rong biển dạt vào lối xuống bãi Rạn Nam Ô cần tổ môi trường dọn dẹp sớm.',
    category: 'rac',
    urgency: 'uu_tien',
    routeTarget: 'tdp_xu_ly',
    routingReason: 'Vệ sinh môi trường ven biển khu du lịch cộng đồng Nam Ô.',
    suggestedAction: 'Phối hợp Chi hội Phụ nữ Nam Ô 2 và tổ môi trường thu gom trong ngày.',
    locationLabel: 'Lối xuống Rạn đá Nam Ô · TDP Nam Ô 2',
    ...(() => {
      const p = toMapXY(16.1198, 108.1312);
      return { mapX: p.mapX, mapY: p.mapY };
    })(),
    lat: 16.1198,
    lng: 108.1312,
    status: 'moi_tiep_nhan',
    source: 'local',
    createdAt: new Date(Date.now() - 1000 * 60 * 55).toISOString()
  },
  {
    id: 'rep-hv-03',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-talang-gianbi',
    groupName: 'Tổ dân phố Tà Lang – Giàn Bí',
    title: 'Đoạn đường ĐT601 gần dốc Giàn Bí có đất đá rơi sau mưa đêm',
    transcript:
      'Đêm qua mưa lớn làm đất đá sạt nhẹ xuống lề đường ĐT601 đoạn qua cầu Tà Lang – Giàn Bí, đề nghị đặt biển cảnh báo và dọn sớm.',
    category: 'duong',
    urgency: 'khan_cap',
    routeTarget: 'chuyen_phuong',
    routingReason: 'Sự cố an toàn giao thông tuyến đường đồi núi ĐT601, vượt thẩm quyền tự xử lý của tổ dân phố.',
    suggestedAction: 'Tổ dân phố đặt cảnh báo tạm và báo ngay Ban chỉ huy Phòng chống thiên tai Phường Hải Vân.',
    locationLabel: 'Tuyến ĐT601 gần cầu Tà Lang – Giàn Bí',
    ...(() => {
      const p = toMapXY(16.1202, 107.9885);
      return { mapX: p.mapX, mapY: p.mapY };
    })(),
    lat: 16.1202,
    lng: 107.9885,
    status: 'da_chuyen_phuong',
    source: 'local',
    createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString()
  }
];

export const HAIVAN_URGENT_NOTIFICATIONS: UrgentNotification[] = [
  {
    id: 'notif-hv-01',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-talang-gianbi',
    groupName: 'Cụm Miền núi Hòa Bắc (5 tổ)',
    senderName: 'Ban chỉ huy PCTT UBND Phường Hải Vân',
    title: 'Cảnh báo an toàn giao thông tuyến ĐT601 qua sông Cu Đê khi có mưa lớn',
    message:
      'Đề nghị bà con các tổ Trường Định, Phò Nam, Nam Yên, Nam Mỹ và Tà Lang – Giàn Bí hạn chế qua ngầm tràn khi nước sông Cu Đê dâng cao. Luôn theo dõi bản tin tổ trưởng.',
    actionInstruction: 'Cần cứu hộ hoặc hỗ trợ khẩn cấp vui lòng bấm SOS trên màn hình hoặc gọi 114 / 0236 3842 119.',
    severity: 'canh_bao',
    isActive: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString()
  }
];

export const HAIVAN_SOS_ALERTS: SosAlert[] = [
  {
    id: 'sos-hv-01',
    trackingCode: 'SOS-HV-4012',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-xuanthieu-2',
    groupName: 'Tổ dân phố Xuân Thiều 2',
    incidentType: 'y_te',
    reporterName: 'Chị Nguyễn Thị Lan',
    reporterPhone: '0905318902',
    note: 'Người lớn tuổi khó thở nhẹ gần khu bãi tắm Xuân Thiều, cần hỗ trợ y tế.',
    lat: 16.1132,
    lng: 108.1382,
    ...(() => {
      const p = toMapXY(16.1132, 108.1382);
      return { mapX: p.mapX, mapY: p.mapY };
    })(),
    locationLabel: 'Kiệt dịch vụ biển · TDP Xuân Thiều 2',
    gpsAccuracyMeters: 16,
    status: 'dang_di_chuyen',
    assignedTeam: 'Trạm Y tế Phường Hải Vân & Cấp cứu 115',
    teamContactPhone: '115',
    etaMinutes: 5,
    createdAt: new Date(Date.now() - 1000 * 60 * 7).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    timeline: [
      {
        status: 'da_tiep_nhan',
        label: 'Tiếp nhận tín hiệu SOS kèm tọa độ GPS tại cụm Xuân Thiều',
        timestamp: new Date(Date.now() - 1000 * 60 * 7).toISOString(),
        actor: 'Hệ thống Kiosk SOS'
      },
      {
        status: 'dang_di_chuyen',
        label: 'Tổ Y tế lưu động & xe 115 đang tiếp cận vị trí',
        timestamp: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
        actor: 'Trực ban Phường Hải Vân'
      }
    ]
  }
];

export const HAIVAN_HOUSEHOLDS: HouseholdRecord[] = [
  {
    id: 'hh-hv-01',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-kimlien-2',
    groupName: 'Tổ dân phố Kim Liên 2',
    houseCode: 'HV-KL2-004',
    headOfHousehold: 'Bác Trần Văn Đấu (Thương binh 3/4)',
    phone: '0905312004',
    address: 'Số 48 Đường Nguyễn Phước Chu, TDP Kim Liên 2',
    directionsHint: 'Từ UBND Phường Hải Vân (20 Nguyễn Phước Chu) đi về hướng Ga Kim Liên khoảng 180m, nhà bên tay phải.',
    memberCount: 2,
    femaleCount: 1,
    elderlyCount: 2,
    policyCategories: ['gia_dinh_chinh_sach', 'nguoi_co_cong'],
    womenAssociationMember: true,
    needsSupportTags: ['Thăm hỏi ngày lễ', 'Khám sức khỏe tại nhà'],
    notes: 'Gia đình chính sách gương mẫu, hai bác lớn tuổi đi lại chậm.',
    ...(() => {
      const p = toMapXY(16.1286, 108.1198);
      return { mapX: p.mapX, mapY: p.mapY };
    })(),
    lat: 16.1286,
    lng: 108.1198,
    visitLogs: [],
    updatedAt: '2026-12-01T08:30:00.000Z'
  },
  {
    id: 'hh-hv-02',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-namo-1',
    groupName: 'Tổ dân phố Nam Ô 1',
    houseCode: 'HV-NO1-018',
    headOfHousehold: 'Chị Nguyễn Thị Kim Liên',
    phone: '0935312018',
    address: 'Kiệt Lăng Ông, Làng chài Nam Ô 1',
    directionsHint: 'Từ Nhà văn hóa Làng chài Nam Ô 1 rẽ trái vào kiệt 70m, gần cơ sở làm nước mắm truyền thống.',
    memberCount: 4,
    femaleCount: 3,
    elderlyCount: 0,
    policyCategories: ['ho_can_ngheo', 'phu_nu_kho_khan'],
    womenAssociationMember: true,
    needsSupportTags: ['Học nghề đóng gói đặc sản', 'Hỗ trợ vốn sinh kế'],
    notes: 'Mong được tham gia lớp tập huấn bán nước mắm Nam Ô trực tuyến của Chi hội Phụ nữ.',
    ...(() => {
      const p = toMapXY(16.1225, 108.1271);
      return { mapX: p.mapX, mapY: p.mapY };
    })(),
    lat: 16.1225,
    lng: 108.1271,
    visitLogs: [],
    updatedAt: '2026-12-02T09:00:00.000Z'
  },
  {
    id: 'hh-hv-03',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-xuanthieu-4',
    groupName: 'Tổ dân phố Xuân Thiều 4',
    houseCode: 'HV-XT4-011',
    headOfHousehold: 'Bà Lê Thị Tám',
    phone: '0913312011',
    address: 'Kiệt 22 đường số 2 Xuân Thiều, TDP Xuân Thiều 4',
    directionsHint: 'Từ công viên bãi tắm Xuân Thiều đi vào 200m, rẽ phải kiệt 22.',
    memberCount: 1,
    femaleCount: 1,
    elderlyCount: 1,
    policyCategories: ['nguoi_cao_tuoi_neo_don', 'ho_ngheo'],
    womenAssociationMember: true,
    needsSupportTags: ['Hỗ trợ nhu yếu phẩm', 'Kiểm tra điện sinh hoạt'],
    notes: 'Sống một mình, mắt kém cần tổ dân phố hỗ trợ định kỳ.',
    ...(() => {
      const p = toMapXY(16.1084, 108.1401);
      return { mapX: p.mapX, mapY: p.mapY };
    })(),
    lat: 16.1084,
    lng: 108.1401,
    visitLogs: [],
    updatedAt: '2026-12-04T10:00:00.000Z'
  },
  {
    id: 'hh-hv-04',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-bautram-3',
    groupName: 'Tổ dân phố Bàu Tràm 3',
    houseCode: 'HV-BT3-027',
    headOfHousehold: 'Chị Hồ Thị Thảo',
    phone: '0905312027',
    address: 'Khu dân cư ven hồ Bàu Tràm, TDP Bàu Tràm 3',
    directionsHint: 'Từ Nhà SHCĐ Bàu Tràm 3 đi thẳng dọc bờ hồ phía Đông 120m.',
    memberCount: 3,
    femaleCount: 2,
    elderlyCount: 0,
    policyCategories: ['phu_nu_kho_khan', 'ho_can_ngheo'],
    womenAssociationMember: true,
    needsSupportTags: ['Học nghề may', 'Kết nối việc làm gần nhà'],
    notes: 'Mẹ đơn thân có 2 con nhỏ đi học tiểu học.',
    ...(() => {
      const p = toMapXY(16.0989, 108.1275);
      return { mapX: p.mapX, mapY: p.mapY };
    })(),
    lat: 16.0989,
    lng: 108.1275,
    visitLogs: [],
    updatedAt: '2026-12-05T14:20:00.000Z'
  },
  {
    id: 'hh-hv-05',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-thuytu-2',
    groupName: 'Tổ dân phố Thủy Tú 2',
    houseCode: 'HV-TT2-009',
    headOfHousehold: 'Bác Phạm Văn Bốn',
    phone: '0905312009',
    address: 'Đường Tạ Quang Bửu nối dài, TDP Thủy Tú 2',
    directionsHint: 'Từ Nhà SHCĐ Thủy Tú 2 đi về hướng cầu Thủy Tú 100m, nhà có hàng rào cây xanh.',
    memberCount: 2,
    femaleCount: 1,
    elderlyCount: 2,
    policyCategories: ['gia_dinh_chinh_sach'],
    womenAssociationMember: false,
    needsSupportTags: ['Thăm hỏi định kỳ', 'Hỗ trợ hồ sơ BHYT'],
    notes: 'Hộ chính sách khu vực hạ lưu sông Cu Đê.',
    ...(() => {
      const p = toMapXY(16.1225, 108.1022);
      return { mapX: p.mapX, mapY: p.mapY };
    })(),
    lat: 16.1225,
    lng: 108.1022,
    visitLogs: [],
    updatedAt: '2026-12-05T16:00:00.000Z'
  },
  {
    id: 'hh-hv-06',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-talang-gianbi',
    groupName: 'Tổ dân phố Tà Lang – Giàn Bí',
    houseCode: 'HV-TLGB-006',
    headOfHousehold: 'Chị Alăng Thị Mai',
    phone: '0914312006',
    address: 'Gần Nhà Gươl Tà Lang – Giàn Bí, ĐT601',
    directionsHint: 'Qua cầu Tà Lang – Giàn Bí rẽ phải 90m cạnh Nhà Gươl truyền thống.',
    memberCount: 5,
    femaleCount: 3,
    elderlyCount: 1,
    policyCategories: ['ho_ngheo', 'phu_nu_kho_khan'],
    womenAssociationMember: true,
    needsSupportTags: ['Học nghề dệt thổ cẩm', 'Du lịch cộng đồng'],
    notes: 'Hội viên đồng bào Cơ Tu tham gia tổ hợp tác dệt thổ cẩm.',
    ...(() => {
      const p = toMapXY(16.1182, 107.9852);
      return { mapX: p.mapX, mapY: p.mapY };
    })(),
    lat: 16.1182,
    lng: 107.9852,
    visitLogs: [],
    updatedAt: '2026-12-06T09:15:00.000Z'
  }
];

export const HAIVAN_COMMUNITY_PROGRAMS: CommunityProgram[] = [
  {
    id: 'prog-hv-01',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-namo-1',
    groupName: 'Cụm Nam Ô & Xuân Thiều',
    title: 'Tập huấn Thương mại điện tử đặc sản Nước mắm Nam Ô & Dịch vụ biển',
    category: 'ho_tro_sinh_ke',
    organizer: 'Hội LHPN Phường Hải Vân & Tổ CNSCĐ cụm Nam Ô',
    schedule: 'Sáng Thứ 7 (08h00 - 11h00)',
    location: 'Nhà văn hóa Làng chài Nam Ô 1',
    targetAudience: 'Phụ nữ hộ cận nghèo, cơ sở làm nghề truyền thống Nam Ô',
    supportBenefits: 'Miễn phí khóa học, hỗ trợ thiết kế nhãn mác & đăng bán Zalo',
    slotsTotal: 30,
    slotsRegistered: 17,
    isActive: true,
    createdAt: '2026-12-02T08:00:00.000Z'
  },
  {
    id: 'prog-hv-02',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-talang-gianbi',
    groupName: 'Cụm Miền núi Hòa Bắc',
    title: 'Hỗ trợ Bảo tồn Nghề dệt Thổ cẩm Cơ Tu & Đón khách du lịch sinh thái',
    category: 'day_nghe_phu_nu',
    organizer: 'Chi hội Phụ nữ Hòa Bắc & MTTQ Phường Hải Vân',
    schedule: 'Chiều Thứ 5 hằng tuần (14h00 - 16h30)',
    location: 'Nhà Gươl Tà Lang – Giàn Bí',
    targetAudience: 'Phụ nữ đồng bào Cơ Tu và hộ nghèo, cận nghèo cụm Hòa Bắc',
    supportBenefits: 'Hỗ trợ nguyên liệu sợi dệt và kết nối đầu ra sản phẩm thủ công',
    slotsTotal: 25,
    slotsRegistered: 15,
    isActive: true,
    createdAt: '2026-12-04T08:00:00.000Z'
  }
];

export const HAIVAN_COMMUNITY_SUBMISSIONS: CommunitySubmission[] = [
  {
    id: 'csub-hv-01',
    wardId: 'ward-haivan',
    groupId: 'hv-tdp-talang-gianbi',
    groupName: 'Tổ dân phố Tà Lang – Giàn Bí',
    actionType: 'hoc_nghe_ho_tro',
    programId: 'prog-hv-02',
    programTitle: 'Hỗ trợ Bảo tồn Nghề dệt Thổ cẩm Cơ Tu & Đón khách du lịch sinh thái',
    applicantName: 'Chị Alăng Thị Mai',
    applicantPhone: '0914312006',
    title: 'Đăng ký lớp dệt thổ cẩm & làm hướng dẫn viên cộng đồng',
    details: 'Mong muốn học thêm kỹ năng giới thiệu sản phẩm cho khách du lịch cuối tuần tại Hòa Bắc.',
    status: 'moi_tiep_nhan',
    createdAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 140).toISOString()
  }
];
