export type ServiceCategory = 
  | 'tu_phap_ho_tich'
  | 'kinh_doanh_attp'
  | 'van_hoa_giao_duc_y_te'
  | 'dan_toc_ton_giao_noi_vu'
  | 'cong_thuong_khac'
  | 'huong_dan_ho_tro';

export type ServiceLevel = 'toan_trinh' | 'mot_phan' | 'truc_tiep';

export type DialectProfile = 'danang' | 'quangnam' | 'hue' | 'standard';

export interface Ward {
  id: string;
  name: string;
  district: string;
  city: string;
  address: string;
  hotline: string;
  workingHours: string;
  supportOfficer: string;
  description: string;
  dialectProfile?: DialectProfile;
}

export interface Officer {
  id: string;
  name: string;
  title: string;
  counterId: string;
  wardId: string;
  phone?: string;
  avatarUrl?: string;
  fields: string[];
  primaryDuties: string[];
  concurrentRoles?: string[];
  badgeColor?: string;
}

export interface Counter {
  id: string;
  wardId: string;
  code: string; // e.g. "Ô số 1", "Ô số 2", "Quầy Hướng dẫn"
  name: string;
  officerId: string;
  officerName: string;
  primaryField: string;
  description: string;
  positionNumber: number; // For layout grid order 1, 2, 3, 4, 5, 6...
  colorTheme: string; // Tailwind color e.g. 'emerald', 'sky', 'indigo', 'amber', 'rose'
  isActive: boolean;
}

export interface RequiredDocument {
  id: string;
  name: string;
  note?: string;
  isRequired: boolean;
  isOriginal: boolean;
  isCopyOrCertified: boolean;
  quantity?: number;
  sampleFormName?: string;
}

export interface ProcedureStep {
  stepNumber: number;
  title: string;
  description: string;
  counterNote?: string;
}

export interface PublicService {
  id: string;
  wardId: string;
  templateServiceId?: string; // Tham chiếu ID thủ tục chuẩn dùng chung biểu mẫu A4 & kịch bản tra cứu
  code: string; // Mã thủ tục hành chính
  name: string;
  category: ServiceCategory;
  level: ServiceLevel;
  counterId: string; // ID của ô tiếp nhận
  summary: string; // Tóm tắt ngắn gọn dễ hiểu cho người cao tuổi
  processingDuration: string; // Ví dụ: "Trong ngày", "03 ngày làm việc"
  fee: string; // Ví dụ: "Miễn phí", "10.000 VNĐ / bản"
  requiredDocuments: RequiredDocument[];
  steps: ProcedureStep[];
  audioScript: string; // Lời văn bản đọc chậm rãi dễ nghe cho người lớn tuổi
  legalBasis?: string[];
  faq?: { question: string; answer: string }[];
  searchKeywords: string[]; // Từ khóa tìm kiếm bằng giọng nói
  nationalPortalUrl?: string; // Đường dẫn đến dịch vụ tương ứng trên Cổng DVC Quốc gia (dichvucong.gov.vn)
  isPopular?: boolean;
}

export interface AccessibilityConfig {
  textScale: 'normal' | 'large' | 'xlarge';
  highContrast: boolean;
  voiceSpeed: number; // 0.8, 1.0, 1.2
  autoReadAloud: boolean;
}

export interface ResidentialGroup {
  hasPin?: boolean;
  id: string;
  wardId: string;
  name: string; // e.g., "Tổ dân phố 12", "Khối phố An Hà", "Tổ dân phố Phú Hội"
  areaDescription: string; // Các tuyến đường, kiệt/hẻm phụ trách
  meetingPoint: string; // Nhà văn hóa / điểm sinh hoạt cộng đồng
  leaderName: string; // Tổ trưởng TDP / Khối trưởng
  leaderRole?: string; // Chức danh (e.g., "Tổ trưởng Tổ dân phố", "Khối trưởng")
  leaderPhone: string;
  leaderZaloPhone: string;
  deputyLeaderName?: string; // Tổ phó / Người phụ trách thay thế khi bận
  deputyLeaderPhone?: string;
  digitalTeamName: string; // Tên Tổ Công nghệ số cộng đồng
  digitalTeamLeader: string;
  digitalTeamPhone: string;
  digitalTeamZaloPhone?: string; // Số Zalo riêng của Tổ CNSCĐ (nếu khác số ĐT)
  digitalTeamMembers?: string[]; // Danh sách thành viên hỗ trợ trong Tổ CNSCĐ
  supportSchedule: string;
  isActive?: boolean; // Trạng thái sẵn sàng hỗ trợ
  verifiedBy?: string; // Đơn vị / cá nhân xác nhận thông tin
  updatedAt?: string; // Thời điểm cập nhật gần nhất (ISO)
  mapX: number; // Tọa độ % (0-100) trên bản đồ số phường
  mapY: number; // Tọa độ % (0-100) trên bản đồ số phường
  lat: number;
  lng: number;
  clusterId?: string;
  clusterName?: string;
  estimatedHouseholds?: number;
  estimatedPopulation?: number;
}

export interface StatusLogEntry {
  actorId?: string;
  action?: string;
  status: string;
  label: string;
  timestamp: string;
  actor?: string;
  note?: string;
}

export interface TdpSupportRequest {
  id: string;
  wardId: string;
  groupId: string;
  groupName: string;
  recipientName?: string;
  recipientRole?: 'leader' | 'digital';
  recipientPhone?: string;
  serviceId?: string;
  serviceName?: string;
  channel: 'zalo' | 'sms' | 'call';
  supportType: string;
  citizenNote: string;
  missingDocsSummary?: string;
  status: 'da_gui' | 'dang_ho_tro' | 'hoan_thanh';
  createdAt: string;
  updatedAt?: string;
  statusLogs?: StatusLogEntry[];
}

export type CivicIssueCategory = 'dien' | 'duong' | 'rac' | 'an_ninh' | 'khac';
export type CivicIssueRoute = 'tdp_xu_ly' | 'chuyen_phuong';
export type CivicIssueUrgency = 'khan_cap' | 'uu_tien' | 'binh_thuong';
export type CivicIssueStatus =
  | 'moi_tiep_nhan'
  | 'tdp_dang_xu_ly'
  | 'da_chuyen_phuong'
  | 'da_hoan_thanh';

export type CivicIssueLocationMode = 'current_gps' | 'address_lookup' | 'map_pin';

export interface CivicIssueReport {
  hasMedia?: boolean;
  id: string;
  wardId: string;
  groupId?: string;
  groupName?: string;
  title: string;
  transcript: string;
  category: CivicIssueCategory;
  urgency: CivicIssueUrgency;
  routeTarget: CivicIssueRoute;
  routingReason: string;
  suggestedAction: string;
  locationLabel: string;
  locationMode?: CivicIssueLocationMode;
  mapX: number;
  mapY: number;
  lat?: number;
  lng?: number;
  audioDataUrl?: string;
  photoDataUrls?: string[];
  status: CivicIssueStatus;
  source: 'gemini' | 'local';
  createdAt: string;
  updatedAt?: string;
  statusLogs?: StatusLogEntry[];
}

export type SosIncidentType =
  | 'y_te'
  | 'chay_no'
  | 'an_ninh'
  | 'ngap_lut'
  | 'ho_tro_khan';

export type SosStatus =
  | 'da_tiep_nhan'
  | 'da_dieu_phoi'
  | 'dang_di_chuyen'
  | 'da_den_noi'
  | 'da_xu_ly';

export interface SosAlert {
  id: string;
  trackingCode: string;
  wardId: string;
  groupId?: string;
  groupName?: string;
  incidentType: SosIncidentType;
  reporterName?: string;
  reporterPhone?: string;
  note?: string;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  locationLabel: string;
  gpsAccuracyMeters?: number;
  status: SosStatus;
  assignedTeam: string;
  teamContactPhone?: string;
  etaMinutes?: number;
  timeline: StatusLogEntry[];
  createdAt: string;
  updatedAt: string;
}

export type UrgentNoticeSeverity = 'khan_cap' | 'canh_bao' | 'thong_tin';

export interface UrgentNotification {
  id: string;
  wardId: string;
  groupId?: string;
  groupName?: string;
  senderName: string;
  title: string;
  message: string;
  actionInstruction?: string;
  severity: UrgentNoticeSeverity;
  isActive: boolean;
  createdAt: string;
}

export interface WardMapLandmark {
  id: string;
  label: string;
  kind: 'hq' | 'market' | 'park' | 'water' | 'road';
  x: number;
  y: number;
}

export interface WardMapRoad {
  id: string;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width?: number;
}

export interface WardMapCluster {
  id: string;
  wardId: string;
  name: string;
  shortName: string;
  description: string;
  color: string;
  fillColor: string;
  centerLat: number;
  centerLng: number;
  zoom: number;
  estimatedAreaKm2?: number;
  estimatedHouseholds?: number;
  estimatedPopulation?: number;
  polygon: Array<[number, number]>; // [lat, lng]
  keyStreets?: string[];
  terrain?: 'ven_bien' | 'do_thi' | 'chan_deo' | 'mien_nui';
}

export interface WardMapConfig {
  wardId: string;
  subtitle: string;
  centerLat: number;
  centerLng: number;
  latSpan: number; // ~degrees height represented by 0-100 mapY
  lngSpan: number; // ~degrees width represented by 0-100 mapX
  defaultZoom?: number;
  minZoom?: number;
  bbox?: [number, number, number, number]; // [south, west, north, east] for Overpass API
  waterEdge?: 'right' | 'top' | 'bottom' | 'none';
  waterLabel?: string;
  roads: WardMapRoad[];
  landmarks: WardMapLandmark[];
  clusters?: WardMapCluster[];
}

export type HouseholdPolicyCategory =
  | 'gia_dinh_chinh_sach'
  | 'ho_ngheo'
  | 'ho_can_ngheo'
  | 'nguoi_co_cong'
  | 'phu_nu_kho_khan'
  | 'nguoi_cao_tuoi_neo_don'
  | 'ho_dan_thuong';

export interface HouseholdVisitLog {
  id: string;
  visitedAt: string;
  visitorUnit: string; // e.g. "Chi hội Phụ nữ Tổ 12 & Tổ trưởng"
  purpose: string;
  supportGiven?: string;
  note?: string;
}

export interface HouseholdRecord {
  id: string;
  wardId: string;
  groupId: string;
  groupName: string;
  houseCode: string;
  headOfHousehold: string;
  phone?: string;
  address: string;
  directionsHint: string;
  memberCount: number;
  femaleCount: number;
  elderlyCount: number;
  policyCategories: HouseholdPolicyCategory[];
  womenAssociationMember?: boolean;
  needsSupportTags: string[];
  notes: string;
  mapX: number;
  mapY: number;
  lat: number;
  lng: number;
  visitLogs: HouseholdVisitLog[];
  updatedAt: string;
}

export type CommunityProgramCategory =
  | 'day_nghe_phu_nu'
  | 'ho_tro_sinh_ke'
  | 'tham_hoi_chinh_sach'
  | 'dao_tao_ky_nang_so'
  | 'tuyen_dung_viec_lam';

export interface CommunityProgram {
  id: string;
  wardId: string;
  groupId?: string; // undefined = toàn phường
  groupName?: string;
  title: string;
  category: CommunityProgramCategory;
  organizer: string; // e.g. "Chi hội Phụ nữ Phường & Tổ 12"
  schedule: string;
  location: string;
  targetAudience: string;
  supportBenefits: string;
  slotsTotal: number;
  slotsRegistered: number;
  isActive: boolean;
  createdAt: string;
}

export type CommunityActionType =
  | 'hoc_nghe_ho_tro'
  | 'de_nghi_giup'
  | 'bao_nguoi_can_giup'
  | 'dang_ky_tinh_nguyen'
  | 'dong_gop'
  | 'tuyen_dung';

export type CommunitySubmissionStatus =
  | 'moi_tiep_nhan'
  | 'dang_ket_noi'
  | 'da_hoan_thanh';

export interface CommunitySubmission {
  id: string;
  wardId: string;
  groupId?: string;
  groupName?: string;
  actionType: CommunityActionType;
  programId?: string;
  programTitle?: string;
  applicantName: string;
  applicantPhone?: string;
  targetPersonName?: string; // Dùng cho "Báo người cần được quan tâm"
  targetAddress?: string;
  title: string;
  details: string;
  contributionOrJobMeta?: string; // Ví dụ: mức lương tuyển dụng hoặc vật phẩm đóng góp
  status: CommunitySubmissionStatus;
  createdAt: string;
  updatedAt?: string;
  statusLogs?: StatusLogEntry[];
}
