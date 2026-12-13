import { db, saveGroup, useWardSync, type Ticket } from './wardSync';
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { 
  Ward, 
  Counter, 
  Officer, 
  PublicService, 
  AccessibilityConfig,
  ResidentialGroup,
  TdpSupportRequest,
  CivicIssueReport,
  CivicIssueStatus,
  SosAlert,
  SosStatus,
  UrgentNotification,
  HouseholdRecord,
  HouseholdVisitLog,
  CommunityProgram,
  CommunitySubmission,
  CommunitySubmissionStatus
} from '../types';
import { 
  INITIAL_WARDS, 
  INITIAL_COUNTERS, 
  INITIAL_OFFICERS, 
  INITIAL_SERVICES 
} from '../data/initialData';
import {
  INITIAL_RESIDENTIAL_GROUPS,
  INITIAL_CIVIC_REPORTS,
  INITIAL_SOS_ALERTS,
  INITIAL_URGENT_NOTIFICATIONS,
  SOS_STATUS_LABELS
} from '../data/residentialData';
import {
  INITIAL_HOUSEHOLDS,
  INITIAL_COMMUNITY_PROGRAMS,
  INITIAL_COMMUNITY_SUBMISSIONS,
  COMMUNITY_SUBMISSION_STATUS_LABELS
} from '../data/communityData';
import { speakText, stopSpeaking } from '../utils/speech';

export type ScreenType =
  | 'standby'
  | 'citizen_home'
  | 'service_detail'
  | 'mindmap_view'
  | 'admin'
  | 'precheck_guide'
  | 'tdp_connect'
  | 'civic_report'
  | 'sos_emergency'
  | 'community_rise';

export type AdminTabType =
  | 'services'
  | 'counters'
  | 'wards'
  | 'groups'
  | 'sos_alerts'
  | 'support'
  | 'reports'
  | 'community'
  | 'backup';

interface AppContextType {
  wards: Ward[];
  counters: Counter[];
  officers: Officer[];
  services: PublicService[];
  selectedWardId: string;
  selectedWard: Ward;
  currentScreen: ScreenType;
  selectedService: PublicService | null;
  selectedCounter: Counter | null;
  accessibility: AccessibilityConfig;
  isSpeaking: boolean;
  activePlayingText: string | null;

  // Navigation
  setCurrentScreen: (screen: ScreenType) => void;
  setSelectedWardId: (wardId: string) => void;
  selectService: (service: PublicService | null) => void;
  selectCounter: (counter: Counter | null) => void;

  // AI Assistant Modal
  isAIAssistantOpen: boolean;
  setIsAIAssistantOpen: (open: boolean) => void;
  openAIAssistant: (initialQuestion?: string | unknown, autoStartVoice?: boolean) => void;
  aiInitialQuestion: string | null;
  aiAutoStartVoice: boolean;
  clearAiInitialQuestion: () => void;

  // Global Pre-Check & TDP Connect Handoff
  precheckServiceId: string | null;
  setPrecheckServiceId: (serviceId: string | null) => void;
  tdpContextService: PublicService | null;
  tdpContextMissingDocs: string[];
  openTdpConnectWithContext: (service?: PublicService | null, missingDocs?: string[]) => void;

  // Global Printable Guide Modal (Large-print senior support)
  printableGuideState: {
    service: PublicService;
    checkedDocs?: Record<string, boolean>;
    largePrintDefault?: boolean;
  } | null;
  openPrintableGuideModal: (
    service: PublicService,
    checkedDocs?: Record<string, boolean>,
    largePrintDefault?: boolean
  ) => void;
  closePrintableGuideModal: () => void;

  // Pre-Visit Citizen Planner (Lưu danh sách thủ tục dự định đi làm)
  visitPlanIds: string[];
  isVisitPlanModalOpen: boolean;
  setIsVisitPlanModalOpen: (open: boolean) => void;
  toggleVisitPlanService: (serviceId: string) => void;
  addMultipleToVisitPlan: (serviceIds: string[]) => void;
  removeFromVisitPlan: (serviceId: string) => void;
  clearVisitPlan: () => void;

  // Global Sample Form & Blank Printable Form Modal
  sampleFormModalState: { service: PublicService; mode: 'filled' | 'blank' } | null;
  openSampleFormModal: (service: PublicService, mode?: 'filled' | 'blank') => void;
  closeSampleFormModal: () => void;

  // Admin Authentication & Tab Routing
  supportOnly: boolean;
  isAdminLoggedIn: boolean;
  isAdminLoginModalOpen: boolean;
  setIsAdminLoginModalOpen: (open: boolean) => void;
  loginAdmin: (password: string, username:string) => Promise<boolean>;
  publicTickets: Ticket[];
  syncMessage: string;
  logoutAdmin: () => void;
  adminActiveTab: AdminTabType;
  setAdminActiveTab: (tab: AdminTabType) => void;
  openAdminTab: (tab: AdminTabType) => void;

  // Accessibility
  setTextScale: (scale: 'normal' | 'large' | 'xlarge') => void;
  setHighContrast: (enabled: boolean) => void;
  setVoiceSpeed: (speed: number) => void;
  setAutoReadAloud: (enabled: boolean) => void;

  // Speech
  readText: (text: string) => void;
  stopAudio: () => void;

  // Admin CRUD operations
  addWard: (ward: Ward) => void;
  updateWard: (ward: Ward) => void;
  deleteWard: (id: string) => void;

  addCounter: (counter: Counter) => void;
  updateCounter: (counter: Counter) => void;
  deleteCounter: (id: string) => void;

  addOfficer: (officer: Officer) => void;
  updateOfficer: (officer: Officer) => void;
  deleteOfficer: (id: string) => void;

  addService: (service: PublicService) => void;
  updateService: (service: PublicService) => void;
  deleteService: (id: string) => void;

  // Neighborhood Groups, TDP Support & Civic Issue Reports
  residentialGroups: ResidentialGroup[];
  tdpRequests: TdpSupportRequest[];
  civicReports: CivicIssueReport[];
  addResidentialGroup: (group: ResidentialGroup) => Promise<boolean>;
  updateResidentialGroup: (group: ResidentialGroup) => Promise<boolean>;
  deleteResidentialGroup: (id: string) => Promise<boolean>;
  addTdpRequest: (req: TdpSupportRequest) => void;
  updateTdpRequestStatus: (id: string, status: TdpSupportRequest['status']) => void;
  deleteTdpRequest: (id: string) => void;
  addCivicReport: (report: CivicIssueReport) => Promise<string>;
  updateCivicReportStatus: (id: string, status: CivicIssueStatus | 'start' | 'contact') => void;
  deleteCivicReport: (id: string) => void;

  // SOS Emergency & Tracking + Urgent Notifications
  sosAlerts: SosAlert[];
  urgentNotifications: UrgentNotification[];
  readNotificationIds: string[];
  isNotificationDrawerOpen: boolean;
  setIsNotificationDrawerOpen: (open: boolean) => void;
  latestToastNotification: UrgentNotification | null;
  dismissToastNotification: () => void;
  sosFocusTrackingCode: string | null;
  openSosScreen: (trackingCode?: string) => void;
  clearSosFocusTrackingCode: () => void;
  addSosAlert: (alert: SosAlert) => void;
  updateSosAlert: (
    id: string,
    patch: {
      status?: SosStatus;
      assignedTeam?: string;
      teamContactPhone?: string;
      etaMinutes?: number;
      timelineNote?: string;
      actor?: string;
    }
  ) => void;
  deleteSosAlert: (id: string) => void;
  addUrgentNotification: (notice: UrgentNotification) => void;
  toggleUrgentNotification: (id: string) => void;
  deleteUrgentNotification: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Community Rise (Chung tay vươn lên) & Household Registry by TDP
  households: HouseholdRecord[];
  communityPrograms: CommunityProgram[];
  communitySubmissions: CommunitySubmission[];
  communityFocusTab: 'actions' | 'households' | 'programs' | null;
  openCommunityScreen: (tab?: 'actions' | 'households' | 'programs') => void;
  clearCommunityFocusTab: () => void;
  addHousehold: (hh: HouseholdRecord) => void;
  updateHousehold: (hh: HouseholdRecord) => void;
  deleteHousehold: (id: string) => void;
  addHouseholdVisitLog: (householdId: string, log: HouseholdVisitLog) => void;
  addCommunityProgram: (program: CommunityProgram) => void;
  updateCommunityProgram: (program: CommunityProgram) => void;
  deleteCommunityProgram: (id: string) => void;
  addCommunitySubmission: (sub: CommunitySubmission) => void;
  updateCommunitySubmissionStatus: (id: string, status: CommunitySubmissionStatus) => void;
  deleteCommunitySubmission: (id: string) => void;

  resetToDefault: () => void;
  exportBackupJSON: () => string;
  importBackupJSON: (jsonStr: string) => boolean;

  // Filtered queries for currently selected ward
  currentWardCounters: Counter[];
  currentWardOfficers: Officer[];
  currentWardServices: PublicService[];
  currentWardGroups: ResidentialGroup[];
  currentWardTdpRequests: TdpSupportRequest[];
  currentWardCivicReports: CivicIssueReport[];
  currentWardSosAlerts: SosAlert[];
  currentWardUrgentNotifications: UrgentNotification[];
  activeWardUrgentNotifications: UrgentNotification[];
  unreadWardNotificationCount: number;
  currentWardHouseholds: HouseholdRecord[];
  currentWardCommunityPrograms: CommunityProgram[];
  currentWardCommunitySubmissions: CommunitySubmission[];
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  WARDS: 'dvc_sontra_wards_v3',
  COUNTERS: 'dvc_sontra_counters_v3',
  OFFICERS: 'dvc_sontra_officers_v3',
  SERVICES: 'dvc_sontra_services_v3',
  SELECTED_WARD: 'dvc_sontra_sel_ward_v3',
  ACCESSIBILITY: 'dvc_sontra_a11y_v3',
  VISIT_PLAN: 'dvc_sontra_visit_plan_v1',
  GROUPS: 'dvc_sontra_tdp_groups_v1',
  TDP_REQUESTS: 'dvc_sontra_tdp_requests_v1',
  CIVIC_REPORTS: 'dvc_sontra_civic_reports_v1',
  SOS_ALERTS: 'dvc_sontra_sos_alerts_v1',
  URGENT_NOTIFICATIONS: 'dvc_sontra_urgent_notifications_v1',
  READ_NOTIFICATIONS: 'dvc_sontra_read_notifications_v1',
  HOUSEHOLDS: 'dvc_sontra_households_v1',
  COMMUNITY_PROGRAMS: 'dvc_sontra_community_programs_v1',
  COMMUNITY_SUBMISSIONS: 'dvc_sontra_community_submissions_v1'
};

const CIVIC_STATUS_TEXT: Record<CivicIssueStatus, string> = {
  moi_tiep_nhan: 'Mới tiếp nhận',
  tdp_dang_xu_ly: 'Tổ dân phố đang xử lý',
  da_chuyen_phuong: 'UBND Phường đã tiếp nhận',
  da_hoan_thanh: 'Đã hoàn thành'
};

const TDP_STATUS_TEXT: Record<TdpSupportRequest['status'], string> = {
  da_gui: 'Đã gửi yêu cầu',
  dang_ho_tro: 'Đang hỗ trợ',
  hoan_thanh: 'Hoàn thành'
};

function playUrgentAlertTone() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [784, 988, 784].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.08, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.12);
    });
  } catch {
    // ignore audio autoplay restriction
  }
}

const INITIAL_PORTAL_URLS_BY_ID: Record<string, string> = INITIAL_SERVICES.reduce((acc, srv) => {
  if (srv.nationalPortalUrl) {
    acc[srv.id] = srv.nationalPortalUrl;
  }
  return acc;
}, {} as Record<string, string>);

const isLegacyGeneratedPortalUrl = (url?: string): boolean => {
  if (!url || typeof url !== 'string') return true;
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'https://dichvucong.gov.vn/') return true;
  if (trimmed.startsWith('https://vpcp.dichvucong.gov.vn/')) return false;
  return (
    trimmed.startsWith('https://dichvucong.gov.vn/tim-kiem-thu-tuc-hanh-chinh') ||
    trimmed.startsWith('https://dichvucong.gov.vn/dvc-chi-tiet-nhom-su-kien-cho-cong-dan/') ||
    trimmed.includes('dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=') ||
    trimmed.includes('dichvucong.gov.vn/p/home/dvc-chi-tiet-thu-tuc-hanh-chinh.html')
  );
};

export const sanitizeServiceNationalPortalUrl = (service: Partial<PublicService>): string => {
  const rawUrl = typeof service.nationalPortalUrl === 'string' ? service.nationalPortalUrl.trim() : '';

  // Keep verified vpcp.dichvucong.gov.vn URLs untouched (all 4 official path variants)
  if (rawUrl.startsWith('https://vpcp.dichvucong.gov.vn/')) {
    return rawUrl;
  }

  // Upgrade legacy or non-vpcp URLs on built-in services to the updated official portal URL
  if (service.id && INITIAL_PORTAL_URLS_BY_ID[service.id] && isLegacyGeneratedPortalUrl(rawUrl)) {
    return INITIAL_PORTAL_URLS_BY_ID[service.id];
  }

  // If empty or default root and service has a procedure code, link directly to procedure details
  const baseServiceId = service.templateServiceId || service.id;
  if (!rawUrl || rawUrl === 'https://dichvucong.gov.vn/') {
    if (service.code && service.code.trim() !== '' && baseServiceId !== 'srv-ho-tro-vneid-dvc') {
      return `https://vpcp.dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=${encodeURIComponent(service.code.trim())}`;
    }
    return 'https://dichvucong.gov.vn/';
  }
  return rawUrl;
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Load from localStorage or defaults (auto-merge newly added regional wards/datasets)
  const [wards, setWards] = useState<Ward[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.WARDS);
      if (saved) {
        const parsed: Ward[] = JSON.parse(saved);
        const migrated = parsed
          .filter(w => w.id !== 'ward-anhai' && w.id !== 'ward-naihiendong')
          .map(w => {
            if (w.id === 'ward-sontra') {
              return {
                ...w,
                district: 'Thành phố Đà Nẵng',
                city: 'Thành phố Đà Nẵng',
                address: 'Số 06 Nguyễn Phan Vinh, phường Sơn Trà, thành phố Đà Nẵng',
                hotline: '0913 415 457',
                dialectProfile: w.dialectProfile || 'danang',
                description: 'Trung tâm Phục vụ Hành chính công Phường Sơn Trà đặt tại Số 06 Nguyễn Phan Vinh, phường Sơn Trà, thành phố Đà Nẵng - Lấy người dân làm trung tâm phục vụ.'
              };
            }
            const defaultWard = INITIAL_WARDS.find(d => d.id === w.id);
            return {
              ...defaultWard,
              ...w,
              dialectProfile: w.dialectProfile || defaultWard?.dialectProfile || 'standard'
            };
          });
        const existingWardIds = new Set(migrated.map(w => w.id));
        const missingWards = INITIAL_WARDS.filter(d => !existingWardIds.has(d.id));
        return [...migrated, ...missingWards];
      }
      return INITIAL_WARDS;
    } catch {
      return INITIAL_WARDS;
    }
  });

  const [counters, setCounters] = useState<Counter[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.COUNTERS);
      if (saved) {
        const parsed: Counter[] = JSON.parse(saved);
        const existingIds = new Set(parsed.map(c => c.id));
        const missing = INITIAL_COUNTERS.filter(d => !existingIds.has(d.id));
        return [...parsed, ...missing];
      }
      return INITIAL_COUNTERS;
    } catch {
      return INITIAL_COUNTERS;
    }
  });

  const [officers, setOfficers] = useState<Officer[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.OFFICERS);
      if (saved) {
        const parsed: Officer[] = JSON.parse(saved);
        const existingIds = new Set(parsed.map(o => o.id));
        const missing = INITIAL_OFFICERS.filter(d => !existingIds.has(d.id));
        return [...parsed, ...missing];
      }
      return INITIAL_OFFICERS;
    } catch {
      return INITIAL_OFFICERS;
    }
  });

  const [services, setServices] = useState<PublicService[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SERVICES);
      if (saved) {
        const parsed: PublicService[] = JSON.parse(saved);
        const migrated = parsed.map(s => {
          const defaultSrv = INITIAL_SERVICES.find(d => d.id === s.id);
          if (defaultSrv) {
            const shouldUpgradeLegacyPortal =
              defaultSrv.nationalPortalUrl?.startsWith('https://vpcp.dichvucong.gov.vn/') &&
              isLegacyGeneratedPortalUrl(s.nationalPortalUrl);
            return {
              ...defaultSrv,
              ...s,
              code: shouldUpgradeLegacyPortal ? defaultSrv.code : (s.code || defaultSrv.code),
              name: shouldUpgradeLegacyPortal ? defaultSrv.name : (s.name || defaultSrv.name),
              wardId: s.wardId || defaultSrv.wardId,
              templateServiceId: s.templateServiceId || defaultSrv.templateServiceId,
              summary:
                s.id === 'srv-tro-cap-nguoi-cao-tuoi' && s.summary?.includes('75-80 tuổi')
                  ? defaultSrv.summary
                  : s.summary || defaultSrv.summary,
              audioScript:
                s.id === 'srv-tro-cap-nguoi-cao-tuoi' && s.summary?.includes('75-80 tuổi')
                  ? defaultSrv.audioScript
                  : s.audioScript || defaultSrv.audioScript,
              searchKeywords:
                Array.isArray(s.searchKeywords) && s.searchKeywords.length >= defaultSrv.searchKeywords.length
                  ? s.searchKeywords
                  : defaultSrv.searchKeywords,
              legalBasis:
                Array.isArray(s.legalBasis) && s.legalBasis.length > 0
                  ? s.legalBasis
                  : defaultSrv.legalBasis,
              requiredDocuments:
                Array.isArray(s.requiredDocuments) && s.requiredDocuments.length > 0
                  ? s.requiredDocuments
                  : defaultSrv.requiredDocuments,
              steps:
                Array.isArray(s.steps) && s.steps.length > 0
                  ? s.steps
                  : defaultSrv.steps,
              faq:
                Array.isArray(s.faq) && s.faq.length > 0
                  ? s.faq
                  : defaultSrv.faq,
              nationalPortalUrl: shouldUpgradeLegacyPortal
                ? defaultSrv.nationalPortalUrl
                : sanitizeServiceNationalPortalUrl(s)
            };
          }
          return {
            ...s,
            nationalPortalUrl: sanitizeServiceNationalPortalUrl(s)
          };
        });
        // Merge in any newly added default services (e.g. Quảng Nam, Huế datasets) if not yet saved
        const existingIds = new Set(migrated.map(s => s.id));
        const missingDefaults = INITIAL_SERVICES.filter(d => !existingIds.has(d.id));
        return [...migrated, ...missingDefaults];
      }
      return INITIAL_SERVICES;
    } catch {
      return INITIAL_SERVICES;
    }
  });

  const [selectedWardId, setSelectedWardIdState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SELECTED_WARD);
      if (saved && saved !== 'ward-anhai' && saved !== 'ward-naihiendong') {
        return saved;
      }
      return 'ward-sontra';
    } catch {
      return 'ward-sontra';
    }
  });

  const [accessibility, setAccessibility] = useState<AccessibilityConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ACCESSIBILITY);
      return saved ? JSON.parse(saved) : {
        textScale: 'large', // Default to large text for senior citizens
        highContrast: false,
        voiceSpeed: 0.9,
        autoReadAloud: true
      };
    } catch {
      return {
        textScale: 'large',
        highContrast: false,
        voiceSpeed: 0.9,
        autoReadAloud: true
      };
    }
  });

  const [localGroups, setResidentialGroups] = useState<ResidentialGroup[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.GROUPS);
      if (saved) {
        const parsed: ResidentialGroup[] = JSON.parse(saved);
        const migrated = parsed.map((g) => {
          const fallback = INITIAL_RESIDENTIAL_GROUPS.find((d) => d.id === g.id);
          return {
            ...fallback,
            ...g,
            leaderRole: g.leaderRole || fallback?.leaderRole || 'Tổ trưởng Tổ dân phố',
            leaderZaloPhone: g.leaderZaloPhone || g.leaderPhone,
            digitalTeamZaloPhone: g.digitalTeamZaloPhone || g.digitalTeamPhone,
            digitalTeamMembers: g.digitalTeamMembers ?? fallback?.digitalTeamMembers ?? [],
            isActive: g.isActive !== false
          };
        });
        const existingIds = new Set(migrated.map((g) => g.id));
        const missing = INITIAL_RESIDENTIAL_GROUPS.filter((g) => !existingIds.has(g.id));
        return [...migrated, ...missing];
      }
      return INITIAL_RESIDENTIAL_GROUPS;
    } catch {
      return INITIAL_RESIDENTIAL_GROUPS;
    }
  });

  const [tdpRequests, setTdpRequests] = useState<TdpSupportRequest[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TDP_REQUESTS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [localReports, setCivicReports] = useState<CivicIssueReport[]>(() => {
    if(db) return [];
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CIVIC_REPORTS);
      if (saved) {
        const parsed: CivicIssueReport[] = JSON.parse(saved);
        const existingIds = new Set(parsed.map(r => r.id));
        const missing = INITIAL_CIVIC_REPORTS.filter(r => !existingIds.has(r.id));
        return [...parsed, ...missing];
      }
      return INITIAL_CIVIC_REPORTS;
    } catch {
      return INITIAL_CIVIC_REPORTS;
    }
  });

  const [sosAlerts, setSosAlerts] = useState<SosAlert[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SOS_ALERTS);
      if (saved) {
        const parsed: SosAlert[] = JSON.parse(saved);
        const existingIds = new Set(parsed.map(a => a.id));
        const missing = INITIAL_SOS_ALERTS.filter(a => !existingIds.has(a.id));
        return [...parsed, ...missing];
      }
      return INITIAL_SOS_ALERTS;
    } catch {
      return INITIAL_SOS_ALERTS;
    }
  });

  const [urgentNotifications, setUrgentNotifications] = useState<UrgentNotification[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.URGENT_NOTIFICATIONS);
      if (saved) {
        const parsed: UrgentNotification[] = JSON.parse(saved);
        const existingIds = new Set(parsed.map(n => n.id));
        const missing = INITIAL_URGENT_NOTIFICATIONS.filter(n => !existingIds.has(n.id));
        return [...parsed, ...missing];
      }
      return INITIAL_URGENT_NOTIFICATIONS;
    } catch {
      return INITIAL_URGENT_NOTIFICATIONS;
    }
  });

  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.READ_NOTIFICATIONS);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState<boolean>(false);
  const [latestToastNotification, setLatestToastNotification] = useState<UrgentNotification | null>(null);
  const [sosFocusTrackingCode, setSosFocusTrackingCode] = useState<string | null>(null);

  const [households, setHouseholds] = useState<HouseholdRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.HOUSEHOLDS);
      if (saved) {
        const parsed: HouseholdRecord[] = JSON.parse(saved);
        const existingIds = new Set(parsed.map(h => h.id));
        const missing = INITIAL_HOUSEHOLDS.filter(h => !existingIds.has(h.id));
        return [...parsed, ...missing];
      }
      return INITIAL_HOUSEHOLDS;
    } catch {
      return INITIAL_HOUSEHOLDS;
    }
  });

  const [communityPrograms, setCommunityPrograms] = useState<CommunityProgram[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.COMMUNITY_PROGRAMS);
      if (saved) {
        const parsed: CommunityProgram[] = JSON.parse(saved);
        const existingIds = new Set(parsed.map(p => p.id));
        const missing = INITIAL_COMMUNITY_PROGRAMS.filter(p => !existingIds.has(p.id));
        return [...parsed, ...missing];
      }
      return INITIAL_COMMUNITY_PROGRAMS;
    } catch {
      return INITIAL_COMMUNITY_PROGRAMS;
    }
  });

  const [communitySubmissions, setCommunitySubmissions] = useState<CommunitySubmission[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.COMMUNITY_SUBMISSIONS);
      if (saved) {
        const parsed: CommunitySubmission[] = JSON.parse(saved);
        const existingIds = new Set(parsed.map(s => s.id));
        const missing = INITIAL_COMMUNITY_SUBMISSIONS.filter(s => !existingIds.has(s.id));
        return [...parsed, ...missing];
      }
      return INITIAL_COMMUNITY_SUBMISSIONS;
    } catch {
      return INITIAL_COMMUNITY_SUBMISSIONS;
    }
  });

  const [communityFocusTab, setCommunityFocusTab] = useState<'actions' | 'households' | 'programs' | null>(null);

  const [currentScreen, setCurrentScreenState] = useState<ScreenType>('standby');
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(false);
  const [supportOnly,setSupportOnly]=useState(false);
  const shared = useWardSync(selectedWardId,isAdminLoggedIn && !supportOnly && currentScreen==='admin');
  const residentialGroups = db ? shared.groups : localGroups;
  const civicReports = db ? shared.reports : localReports;
  useEffect(()=> {
    const sub=db?.auth.onAuthStateChange(event=>{
      if(event==='SIGNED_OUT') {
        setIsAdminLoggedIn(false);
        setCurrentScreenState(old=>old==='admin'?'citizen_home':old);
      }
    });
    return ()=>sub?.data.subscription.unsubscribe();
  },[]);
  const [isAdminLoginModalOpen, setIsAdminLoginModalOpen] = useState<boolean>(false);
  const [adminActiveTab, setAdminActiveTab] = useState<AdminTabType>('services');
  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState<boolean>(false);
  const [aiInitialQuestion, setAiInitialQuestion] = useState<string | null>(null);
  const [aiAutoStartVoice, setAiAutoStartVoice] = useState<boolean>(false);
  const [precheckServiceId, setPrecheckServiceId] = useState<string | null>(null);
  const [tdpContextService, setTdpContextService] = useState<PublicService | null>(null);
  const [tdpContextMissingDocs, setTdpContextMissingDocs] = useState<string[]>([]);
  const [printableGuideState, setPrintableGuideState] = useState<{
    service: PublicService;
    checkedDocs?: Record<string, boolean>;
    largePrintDefault?: boolean;
  } | null>(null);
  const [isVisitPlanModalOpen, setIsVisitPlanModalOpen] = useState<boolean>(false);
  const [visitPlanIds, setVisitPlanIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.VISIT_PLAN);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [selectedService, setSelectedService] = useState<PublicService | null>(null);
  const [selectedCounter, setSelectedCounter] = useState<Counter | null>(null);
  const [sampleFormModalState, setSampleFormModalState] = useState<{
    service: PublicService;
    mode: 'filled' | 'blank';
  } | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [activePlayingText, setActivePlayingText] = useState<string | null>(null);

  const openSosScreen = useCallback((trackingCode?: string) => {
    stopSpeaking();
    setIsSpeaking(false);
    setActivePlayingText(null);
    setSosFocusTrackingCode(trackingCode?.trim() || null);
    setCurrentScreenState('sos_emergency');
  }, []);

  const clearSosFocusTrackingCode = useCallback(() => {
    setSosFocusTrackingCode(null);
  }, []);

  const openCommunityScreen = useCallback((tab?: 'actions' | 'households' | 'programs') => {
    stopSpeaking();
    setIsSpeaking(false);
    setActivePlayingText(null);
    setCommunityFocusTab(tab || null);
    setCurrentScreenState('community_rise');
  }, []);

  const clearCommunityFocusTab = useCallback(() => {
    setCommunityFocusTab(null);
  }, []);

  const dismissToastNotification = useCallback(() => {
    setLatestToastNotification(null);
  }, []);

  const toggleVisitPlanService = useCallback((serviceId: string) => {
    setVisitPlanIds((prev) =>
      prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId]
    );
  }, []);

  const addMultipleToVisitPlan = useCallback((serviceIds: string[]) => {
    setVisitPlanIds((prev) => {
      const next = new Set(prev);
      serviceIds.forEach((id) => next.add(id));
      return Array.from(next);
    });
  }, []);

  const removeFromVisitPlan = useCallback((serviceId: string) => {
    setVisitPlanIds((prev) => prev.filter((id) => id !== serviceId));
  }, []);

  const clearVisitPlan = useCallback(() => {
    setVisitPlanIds([]);
  }, []);

  const openAIAssistant = useCallback((initialQuestion?: string | unknown, autoStartVoice = false) => {
    if (typeof initialQuestion === 'string' && initialQuestion.trim()) {
      setAiInitialQuestion(initialQuestion.trim());
    } else {
      setAiInitialQuestion(null);
    }
    setAiAutoStartVoice(Boolean(autoStartVoice));
    setIsAIAssistantOpen(true);
  }, []);

  const clearAiInitialQuestion = useCallback(() => {
    setAiInitialQuestion(null);
    setAiAutoStartVoice(false);
  }, []);

  const openTdpConnectWithContext = useCallback(
    (service?: PublicService | null, missingDocs: string[] = []) => {
      stopSpeaking();
      setIsSpeaking(false);
      setActivePlayingText(null);
      setTdpContextService(service || null);
      setTdpContextMissingDocs(missingDocs);
      setIsAIAssistantOpen(false);
      setCurrentScreenState('tdp_connect');
    },
    []
  );

  const openPrintableGuideModal = useCallback(
    (
      service: PublicService,
      checkedDocs?: Record<string, boolean>,
      largePrintDefault = true
    ) => {
      stopSpeaking();
      setIsSpeaking(false);
      setActivePlayingText(null);
      setPrintableGuideState({ service, checkedDocs, largePrintDefault });
    },
    []
  );

  const closePrintableGuideModal = useCallback(() => {
    setPrintableGuideState(null);
  }, []);

  const openSampleFormModal = useCallback(
    (service: PublicService, mode: 'filled' | 'blank' = 'blank') => {
      stopSpeaking();
      setIsSpeaking(false);
      setActivePlayingText(null);
      setSampleFormModalState({ service, mode });
    },
    []
  );

  const closeSampleFormModal = useCallback(() => {
    stopSpeaking();
    setIsSpeaking(false);
    setActivePlayingText(null);
    setSampleFormModalState(null);
  }, []);

  const setCurrentScreen = (screen: ScreenType) => {
    if (screen === 'admin' && !isAdminLoggedIn) {
      setIsAdminLoginModalOpen(true);
      return;
    }
    setCurrentScreenState(screen);
  };

  const openAdminTab = useCallback(
    (tab: AdminTabType) => {
      setAdminActiveTab(tab);
      if (!isAdminLoggedIn) {
        setIsAdminLoginModalOpen(true);
        return;
      }
      setCurrentScreenState('admin');
    },
    [isAdminLoggedIn]
  );

  const loginAdmin = async (password: string, username:string) => {
    if(db) {
      const login = username.trim();
      const email = login.includes('@') ? login : `${login.toLowerCase()}@wca2.example.com`;
      const {data,error}=await db.auth.signInWithPassword({email,password});
      if(error || !data.user) return false;
      const admin=await db.from('wca_admins').select('uid').eq('uid',data.user.id).maybeSingle();
      if(!admin.data){
        const roles=await db.rpc('wca_support_roles');
        if(!roles.data?.length){await db.auth.signOut();return false;}
        setSelectedWardIdState(roles.data[0].ward);
        setAdminActiveTab('support');
      }
      setSupportOnly(!admin.data);
      setIsAdminLoggedIn(true);
      setIsAdminLoginModalOpen(false);
      setCurrentScreenState('admin');
      return true;
    }
    return false;
  };

  const logoutAdmin = () => {
    void db?.auth.signOut({scope:'local'});
    setIsAdminLoggedIn(false);
    setCurrentScreenState('citizen_home');
  };

  // Sync state to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.WARDS, JSON.stringify(wards));
      localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(counters));
      localStorage.setItem(STORAGE_KEYS.OFFICERS, JSON.stringify(officers));
      localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(services));
      localStorage.setItem(STORAGE_KEYS.SELECTED_WARD, selectedWardId);
      localStorage.setItem(STORAGE_KEYS.ACCESSIBILITY, JSON.stringify(accessibility));
      localStorage.setItem(STORAGE_KEYS.VISIT_PLAN, JSON.stringify(visitPlanIds));
      if (!db) localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(residentialGroups));
      localStorage.setItem(STORAGE_KEYS.TDP_REQUESTS, JSON.stringify(tdpRequests));
      if (!db) localStorage.setItem(STORAGE_KEYS.CIVIC_REPORTS, JSON.stringify(civicReports));
      localStorage.setItem(STORAGE_KEYS.SOS_ALERTS, JSON.stringify(sosAlerts));
      localStorage.setItem(STORAGE_KEYS.URGENT_NOTIFICATIONS, JSON.stringify(urgentNotifications));
      localStorage.setItem(STORAGE_KEYS.READ_NOTIFICATIONS, JSON.stringify(readNotificationIds));
      localStorage.setItem(STORAGE_KEYS.HOUSEHOLDS, JSON.stringify(households));
      localStorage.setItem(STORAGE_KEYS.COMMUNITY_PROGRAMS, JSON.stringify(communityPrograms));
      localStorage.setItem(STORAGE_KEYS.COMMUNITY_SUBMISSIONS, JSON.stringify(communitySubmissions));
    } catch (e) {
      console.error('Failed to sync to localStorage:', e);
    }
  }, [
    wards,
    counters,
    officers,
    services,
    selectedWardId,
    accessibility,
    visitPlanIds,
    residentialGroups,
    tdpRequests,
    civicReports,
    sosAlerts,
    urgentNotifications,
    readNotificationIds,
    households,
    communityPrograms,
    communitySubmissions
  ]);

  // Apply HTML class for high-contrast and text scale
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('high-contrast', 'text-scale-normal', 'text-scale-large', 'text-scale-xlarge');
    if (accessibility.highContrast) {
      root.classList.add('high-contrast');
    }
    root.classList.add(`text-scale-${accessibility.textScale}`);
  }, [accessibility]);

  // Handle Idle Inactivity: return to standby screen after 180s in citizen mode
  useEffect(() => {
    if (currentScreen === 'standby' || currentScreen === 'admin') return;

    let timeoutId: any;
    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        stopSpeaking();
        setIsSpeaking(false);
        setCurrentScreen('standby');
        setSelectedService(null);
      }, 180000); // 3 minutes of total inactivity
    };

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach(e => window.addEventListener(e, resetTimer));
    resetTimer();

    return () => {
      clearTimeout(timeoutId);
      events.forEach(e => window.removeEventListener(e, resetTimer));
    };
  }, [currentScreen]);

  // Stop speech when changing screens
  useEffect(() => {
    stopSpeaking();
    setIsSpeaking(false);
    setActivePlayingText(null);
  }, [currentScreen]);

  const selectedWardForSpeech = wards.find(w => w.id === selectedWardId) || wards[0] || INITIAL_WARDS[0];

  const readText = useCallback((text: string) => {
    if (!text) return;
    setActivePlayingText(text);
    speakText(
      text,
      accessibility.voiceSpeed,
      () => setIsSpeaking(true),
      () => {
        setIsSpeaking(false);
        setActivePlayingText(null);
      },
      () => {
        setIsSpeaking(false);
        setActivePlayingText(null);
      },
      selectedWardForSpeech?.dialectProfile
    );
  }, [accessibility.voiceSpeed, selectedWardForSpeech?.dialectProfile]);

  const stopAudio = useCallback(() => {
    stopSpeaking();
    setIsSpeaking(false);
    setActivePlayingText(null);
  }, []);

  const setSelectedWardId = (wardId: string) => {
    setSelectedWardIdState(wardId);
    setSelectedService(null);
    setSelectedCounter(null);
  };

  const selectService = (service: PublicService | null) => {
    setSelectedService(service);
    if (service) {
      setCurrentScreen('service_detail');
      // If auto-read is enabled, read summary
      if (accessibility.autoReadAloud && service.audioScript) {
        setTimeout(() => {
          readText(service.audioScript);
        }, 400);
      }
    }
  };

  const selectCounter = (counter: Counter | null) => {
    setSelectedCounter(counter);
  };

  // Accessibility handlers
  const setTextScale = (scale: 'normal' | 'large' | 'xlarge') => {
    setAccessibility(prev => ({ ...prev, textScale: scale }));
  };

  const setHighContrast = (enabled: boolean) => {
    setAccessibility(prev => ({ ...prev, highContrast: enabled }));
  };

  const setVoiceSpeed = (speed: number) => {
    setAccessibility(prev => ({ ...prev, voiceSpeed: speed }));
  };

  const setAutoReadAloud = (enabled: boolean) => {
    setAccessibility(prev => ({ ...prev, autoReadAloud: enabled }));
  };

  // Admin CRUD for Wards
  const addWard = (ward: Ward) => {
    setWards(prev => [...prev, ward]);
  };

  const updateWard = (ward: Ward) => {
    setWards(prev => prev.map(w => w.id === ward.id ? ward : w));
  };

  const deleteWard = (id: string) => {
    if (wards.length <= 1) {
      alert('Không thể xóa toàn bộ phường. Cần giữ ít nhất 1 phường.');
      return;
    }
    setWards(prev => prev.filter(w => w.id !== id));
    if (selectedWardId === id) {
      setSelectedWardIdState(wards.find(w => w.id !== id)?.id || '');
    }
  };

  // Admin CRUD for Counters
  const addCounter = (counter: Counter) => {
    setCounters(prev => [...prev, counter]);
  };

  const updateCounter = (counter: Counter) => {
    setCounters(prev => prev.map(c => c.id === counter.id ? counter : c));
  };

  const deleteCounter = (id: string) => {
    setCounters(prev => prev.filter(c => c.id !== id));
  };

  // Admin CRUD for Officers
  const addOfficer = (officer: Officer) => {
    setOfficers(prev => [...prev, officer]);
  };

  const updateOfficer = (officer: Officer) => {
    setOfficers(prev => prev.map(o => o.id === officer.id ? officer : o));
  };

  const deleteOfficer = (id: string) => {
    setOfficers(prev => prev.filter(o => o.id !== id));
  };

  // Admin CRUD for Services
  const addService = (service: PublicService) => {
    const sanitized: PublicService = {
      ...service,
      nationalPortalUrl: sanitizeServiceNationalPortalUrl(service)
    };
    setServices(prev => [sanitized, ...prev]);
  };

  const updateService = (service: PublicService) => {
    const sanitized: PublicService = {
      ...service,
      nationalPortalUrl: sanitizeServiceNationalPortalUrl(service)
    };
    setServices(prev => prev.map(s => s.id === sanitized.id ? sanitized : s));
  };

  const deleteService = (id: string) => {
    setServices(prev => prev.filter(s => s.id !== id));
  };

  // Neighborhood Groups, TDP Support Requests & Civic Reports CRUD
  const addResidentialGroup = async (group: ResidentialGroup) => {
    const normalized: ResidentialGroup = {
      ...group,
      isActive: group.isActive !== false,
      leaderZaloPhone: group.leaderZaloPhone || group.leaderPhone,
      digitalTeamZaloPhone: group.digitalTeamZaloPhone || group.digitalTeamPhone,
      updatedAt: new Date().toISOString()
    };
    if(db) {
      const ok=await saveGroup(normalized.id,normalized);
      if(ok) shared.reload();
      return ok;
    }
    setResidentialGroups(prev => [...prev, normalized]);
    return true;
  };

  const updateResidentialGroup = async (group: ResidentialGroup) => {
    const normalized: ResidentialGroup = {
      ...group,
      isActive: group.isActive !== false,
      leaderZaloPhone: group.leaderZaloPhone || group.leaderPhone,
      digitalTeamZaloPhone: group.digitalTeamZaloPhone || group.digitalTeamPhone,
      updatedAt: new Date().toISOString()
    };
    if(db) {
      const ok=await saveGroup(normalized.id,normalized);
      if(ok) shared.reload();
      return ok;
    }
    setResidentialGroups(prev => prev.map(g => g.id === normalized.id ? normalized : g));
    return true;
  };

  const deleteResidentialGroup = async (id: string) => {
    if(db) {
      const ok=await saveGroup(id,null);
      if(ok) shared.reload();
      return ok;
    }
    setResidentialGroups(prev => prev.filter(g => g.id !== id));
    return true;
  };

  const addTdpRequest = (req: TdpSupportRequest) => {
    const now = req.createdAt || new Date().toISOString();
    const withLog: TdpSupportRequest = {
      ...req,
      createdAt: now,
      updatedAt: now,
      statusLogs: req.statusLogs?.length
        ? req.statusLogs
        : [
            {
              status: req.status,
              label: `Kết nối ${req.channel.toUpperCase()} tới ${req.recipientName || req.groupName}`,
              timestamp: now,
              note: req.supportType
            }
          ]
    };
    setTdpRequests(prev => [withLog, ...prev]);
  };

  const updateTdpRequestStatus = (id: string, status: TdpSupportRequest['status']) => {
    const now = new Date().toISOString();
    setTdpRequests(prev =>
      prev.map(r => {
        if (r.id !== id) return r;
        const baseLogs =
          r.statusLogs && r.statusLogs.length > 0
            ? r.statusLogs
            : [
                {
                  status: r.status,
                  label: `Khởi tạo yêu cầu ${r.channel.toUpperCase()}`,
                  timestamp: r.createdAt
                }
              ];
        return {
          ...r,
          status,
          updatedAt: now,
          statusLogs: [
            ...baseLogs,
            {
              status,
              label: TDP_STATUS_TEXT[status] || status,
              timestamp: now,
              actor: 'Cán bộ / Tổ dân phố'
            }
          ]
        };
      })
    );
  };

  const deleteTdpRequest = (id: string) => {
    setTdpRequests(prev => prev.filter(r => r.id !== id));
  };

  const addCivicReport = async (report: CivicIssueReport) => {
    if(db){
      const {data,error}=await db.rpc('wca_submit',{report});
      if(error || !data) throw new Error('Chưa xác nhận được phản ánh. Hãy kiểm tra kết nối hoặc giảm dung lượng ảnh và ghi âm.');
      shared.reload();
      return String(data);
    }
    const now = report.createdAt || new Date().toISOString();
    const withLog: CivicIssueReport = {
      ...report,
      createdAt: now,
      updatedAt: now,
      statusLogs: report.statusLogs?.length
        ? report.statusLogs
        : [
            {
              status: report.status,
              label: CIVIC_STATUS_TEXT[report.status] || 'Mới tiếp nhận',
              timestamp: now,
              note: report.routingReason
            }
          ]
    };
    setCivicReports(prev => [withLog, ...prev]);
    return report.id;
  };

  const updateCivicReportStatus = async (id: string, status: CivicIssueStatus | 'start' | 'contact') => {
    if(db) {
      const {error}=await db.rpc('wca_change',{code:id,new_status:status});
      if(error) window.alert('Không thể cập nhật phản ánh. Vui lòng kiểm tra quyền và kết nối.');
      shared.reload();
      return;
    }
    if(status==='start'||status==='contact') return;
    const now = new Date().toISOString();
    setCivicReports(prev =>
      prev.map(r => {
        if (r.id !== id) return r;
        const baseLogs =
          r.statusLogs && r.statusLogs.length > 0
            ? r.statusLogs
            : [
                {
                  status: r.status,
                  label: CIVIC_STATUS_TEXT[r.status] || 'Mới tiếp nhận',
                  timestamp: r.createdAt
                }
              ];
        return {
          ...r,
          status,
          updatedAt: now,
          statusLogs: [
            ...baseLogs,
            {
              status,
              label: CIVIC_STATUS_TEXT[status] || status,
              timestamp: now,
              actor: 'Quản trị / Tổ dân phố'
            }
          ]
        };
      })
    );
  };

  const deleteCivicReport = async (id: string) => {
    if(db) {
      const {error}=await db.rpc('wca_change',{code:id,new_status:'delete'});
      if(error) window.alert('Không thể cập nhật phản ánh. Vui lòng kiểm tra quyền và kết nối.');
      shared.reload();
      return;
    }
    setCivicReports(prev => prev.filter(r => r.id !== id));
  };

  // SOS Alerts CRUD
  const addSosAlert = (alert: SosAlert) => {
    setSosAlerts(prev => [alert, ...prev]);
  };

  const updateSosAlert = (
    id: string,
    patch: {
      status?: SosStatus;
      assignedTeam?: string;
      teamContactPhone?: string;
      etaMinutes?: number;
      timelineNote?: string;
      actor?: string;
    }
  ) => {
    const now = new Date().toISOString();
    setSosAlerts(prev =>
      prev.map(item => {
        if (item.id !== id) return item;
        const nextStatus = patch.status ?? item.status;
        const nextTeam = patch.assignedTeam ?? item.assignedTeam;
        const statusChanged = nextStatus !== item.status;
        const teamChanged = nextTeam !== item.assignedTeam;
        const logLabel =
          patch.timelineNote?.trim() ||
          (statusChanged
            ? `${SOS_STATUS_LABELS[nextStatus]} · Đội phụ trách: ${nextTeam}`
            : teamChanged
            ? `Cập nhật đội điều phối: ${nextTeam}`
            : 'Cập nhật thông tin điều phối SOS');

        return {
          ...item,
          status: nextStatus,
          assignedTeam: nextTeam,
          teamContactPhone: patch.teamContactPhone ?? item.teamContactPhone,
          etaMinutes: patch.etaMinutes ?? item.etaMinutes,
          updatedAt: now,
          timeline: [
            ...item.timeline,
            {
              status: nextStatus,
              label: logLabel,
              timestamp: now,
              actor: patch.actor || 'Trực ban Quản trị Phường'
            }
          ]
        };
      })
    );
  };

  const deleteSosAlert = (id: string) => {
    setSosAlerts(prev => prev.filter(a => a.id !== id));
  };

  // Urgent Notifications CRUD & Read Tracking
  const addUrgentNotification = (notice: UrgentNotification) => {
    setUrgentNotifications(prev => [notice, ...prev]);
    if (notice.isActive) {
      setLatestToastNotification(notice);
      playUrgentAlertTone();
      try {
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(notice.title, {
            body: `${notice.senderName}: ${notice.message}`
          });
        }
      } catch {
        // ignore notification errors in iframe
      }
    }
  };

  const toggleUrgentNotification = (id: string) => {
    setUrgentNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, isActive: !n.isActive } : n))
    );
  };

  const deleteUrgentNotification = (id: string) => {
    setUrgentNotifications(prev => prev.filter(n => n.id !== id));
  };

  const markNotificationRead = (id: string) => {
    setReadNotificationIds(prev => (prev.includes(id) ? prev : [...prev, id]));
  };

  const markAllNotificationsRead = () => {
    const wardNotifIds = urgentNotifications
      .filter(n => n.wardId === selectedWardId && n.isActive)
      .map(n => n.id);
    setReadNotificationIds(prev => Array.from(new Set([...prev, ...wardNotifIds])));
  };

  // Households, Community Programs & Submissions CRUD
  const addHousehold = (hh: HouseholdRecord) => {
    setHouseholds(prev => [hh, ...prev]);
  };

  const updateHousehold = (hh: HouseholdRecord) => {
    setHouseholds(prev => prev.map(item => (item.id === hh.id ? { ...hh, updatedAt: new Date().toISOString() } : item)));
  };

  const deleteHousehold = (id: string) => {
    setHouseholds(prev => prev.filter(item => item.id !== id));
  };

  const addHouseholdVisitLog = (householdId: string, log: HouseholdVisitLog) => {
    setHouseholds(prev =>
      prev.map(hh =>
        hh.id === householdId
          ? {
              ...hh,
              updatedAt: log.visitedAt,
              visitLogs: [log, ...hh.visitLogs]
            }
          : hh
      )
    );
  };

  const addCommunityProgram = (program: CommunityProgram) => {
    setCommunityPrograms(prev => [program, ...prev]);
  };

  const updateCommunityProgram = (program: CommunityProgram) => {
    setCommunityPrograms(prev => prev.map(p => (p.id === program.id ? program : p)));
  };

  const deleteCommunityProgram = (id: string) => {
    setCommunityPrograms(prev => prev.filter(p => p.id !== id));
  };

  const addCommunitySubmission = (sub: CommunitySubmission) => {
    const now = sub.createdAt || new Date().toISOString();
    const withLog: CommunitySubmission = {
      ...sub,
      createdAt: now,
      updatedAt: now,
      statusLogs: sub.statusLogs?.length
        ? sub.statusLogs
        : [
            {
              status: sub.status,
              label: COMMUNITY_SUBMISSION_STATUS_LABELS[sub.status] || 'Mới tiếp nhận',
              timestamp: now,
              note: sub.programTitle || sub.title
            }
          ]
    };
    setCommunitySubmissions(prev => [withLog, ...prev]);

    if (sub.programId) {
      setCommunityPrograms(prev =>
        prev.map(prog =>
          prog.id === sub.programId
            ? { ...prog, slotsRegistered: Math.min(prog.slotsTotal, prog.slotsRegistered + 1) }
            : prog
        )
      );
    }
  };

  const updateCommunitySubmissionStatus = (id: string, status: CommunitySubmissionStatus) => {
    const now = new Date().toISOString();
    setCommunitySubmissions(prev =>
      prev.map(item => {
        if (item.id !== id) return item;
        const baseLogs =
          item.statusLogs && item.statusLogs.length > 0
            ? item.statusLogs
            : [
                {
                  status: item.status,
                  label: COMMUNITY_SUBMISSION_STATUS_LABELS[item.status] || 'Mới tiếp nhận',
                  timestamp: item.createdAt
                }
              ];
        return {
          ...item,
          status,
          updatedAt: now,
          statusLogs: [
            ...baseLogs,
            {
              status,
              label: COMMUNITY_SUBMISSION_STATUS_LABELS[status] || status,
              timestamp: now,
              actor: 'Cán bộ Tổ / Chi hội Phụ nữ'
            }
          ]
        };
      })
    );
  };

  const deleteCommunitySubmission = (id: string) => {
    setCommunitySubmissions(prev => prev.filter(item => item.id !== id));
  };

  // Reset to default data
  const resetToDefault = () => {
    if (window.confirm('Khôi phục toàn bộ danh mục dịch vụ và sơ đồ chuẩn? Mọi chỉnh sửa tùy biến sẽ được đưa về mặc định.')) {
      setWards(INITIAL_WARDS);
      setCounters(INITIAL_COUNTERS);
      setOfficers(INITIAL_OFFICERS);
      setServices(INITIAL_SERVICES);
      setResidentialGroups(INITIAL_RESIDENTIAL_GROUPS);
      setTdpRequests([]);
      setCivicReports(INITIAL_CIVIC_REPORTS);
      setSosAlerts(INITIAL_SOS_ALERTS);
      setUrgentNotifications(INITIAL_URGENT_NOTIFICATIONS);
      setReadNotificationIds([]);
      setHouseholds(INITIAL_HOUSEHOLDS);
      setCommunityPrograms(INITIAL_COMMUNITY_PROGRAMS);
      setCommunitySubmissions(INITIAL_COMMUNITY_SUBMISSIONS);
      setSelectedWardIdState('ward-sontra');
      setSelectedService(null);
      setSelectedCounter(null);
      localStorage.clear();
      alert('Đã khôi phục dữ liệu gốc thành công!');
    }
  };

  const exportBackupJSON = (): string => {
    const data = {
      version: '2.1',
      timestamp: new Date().toISOString(),
      wards,
      counters,
      officers,
      services,
      residentialGroups,
      tdpRequests,
      civicReports
    };
    return JSON.stringify(data, null, 2);
  };

  const importBackupJSON = (jsonStr: string): boolean => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed.wards && parsed.counters && parsed.services) {
        setWards(parsed.wards);
        setCounters(parsed.counters);
        setOfficers(parsed.officers || INITIAL_OFFICERS);
        setServices(parsed.services);
        if (Array.isArray(parsed.residentialGroups)) {
          setResidentialGroups(parsed.residentialGroups);
        }
        if (Array.isArray(parsed.tdpRequests)) {
          setTdpRequests(parsed.tdpRequests);
        }
        if (Array.isArray(parsed.civicReports)) {
          setCivicReports(parsed.civicReports);
        }
        if (parsed.wards.length > 0) {
          setSelectedWardIdState(parsed.wards[0].id);
        }
        alert('Nhập dữ liệu thành công!');
        return true;
      } else if (parsed.ward && parsed.counters && parsed.services) {
        const targetWard: Ward = parsed.ward;
        setWards(prev => [...prev.filter(w => w.id !== targetWard.id), targetWard]);
        setCounters(prev => [...prev.filter(c => c.wardId !== targetWard.id), ...parsed.counters]);
        if (Array.isArray(parsed.officers)) {
          setOfficers(prev => [...prev.filter(o => o.wardId !== targetWard.id), ...parsed.officers]);
        }
        if (Array.isArray(parsed.residentialGroups)) {
          setResidentialGroups(prev => [
            ...prev.filter(g => g.wardId !== targetWard.id),
            ...parsed.residentialGroups
          ]);
        }
        setServices(prev => [...prev.filter(s => s.wardId !== targetWard.id), ...parsed.services]);
        setSelectedWardIdState(targetWard.id);
        alert(`Đã nhập thành công bộ dữ liệu địa phương cho ${targetWard.name}!`);
        return true;
      } else {
        alert('Tệp dữ liệu không đúng cấu trúc hợp lệ.');
        return false;
      }
    } catch (e) {
      alert('Lỗi định dạng tệp JSON: ' + (e as any).message);
      return false;
    }
  };

  // Compute current ward details
  const selectedWard = wards.find(w => w.id === selectedWardId) || wards[0] || INITIAL_WARDS[0];
  const currentWardCounters = counters.filter(c => c.wardId === selectedWardId);
  const currentWardOfficers = officers.filter(o => o.wardId === selectedWardId);
  const currentWardServices = services.filter(s => s.wardId === selectedWardId);
  const currentWardGroups = residentialGroups.filter(g => g.wardId === selectedWardId);
  const currentWardTdpRequests = tdpRequests.filter(r => r.wardId === selectedWardId);
  const currentWardCivicReports = civicReports.filter(r => r.wardId === selectedWardId);
  const currentWardSosAlerts = sosAlerts.filter(a => a.wardId === selectedWardId);
  const currentWardUrgentNotifications = urgentNotifications.filter(n => n.wardId === selectedWardId);
  const activeWardUrgentNotifications = currentWardUrgentNotifications.filter(n => n.isActive);
  const unreadWardNotificationCount = activeWardUrgentNotifications.filter(
    n => !readNotificationIds.includes(n.id)
  ).length;
  const currentWardHouseholds = households.filter(h => h.wardId === selectedWardId);
  const currentWardCommunityPrograms = communityPrograms.filter(p => p.wardId === selectedWardId);
  const currentWardCommunitySubmissions = communitySubmissions.filter(s => s.wardId === selectedWardId);

  return (
    <AppContext.Provider
      value={{
        wards,
        counters,
        officers,
        services,
        selectedWardId,
        selectedWard,
        currentScreen,
        selectedService,
        selectedCounter,
        accessibility,
        isSpeaking,
        activePlayingText,
        setCurrentScreen,
        setSelectedWardId,
        selectService,
        selectCounter,
        isAIAssistantOpen,
        setIsAIAssistantOpen,
        openAIAssistant,
        aiInitialQuestion,
        aiAutoStartVoice,
        clearAiInitialQuestion,
        precheckServiceId,
        setPrecheckServiceId,
        tdpContextService,
        tdpContextMissingDocs,
        openTdpConnectWithContext,
        printableGuideState,
        openPrintableGuideModal,
        closePrintableGuideModal,
        visitPlanIds,
        isVisitPlanModalOpen,
        setIsVisitPlanModalOpen,
        toggleVisitPlanService,
        addMultipleToVisitPlan,
        removeFromVisitPlan,
        clearVisitPlan,
        sampleFormModalState,
        openSampleFormModal,
        closeSampleFormModal,
        supportOnly,
        isAdminLoggedIn,
        isAdminLoginModalOpen,
        setIsAdminLoginModalOpen,
        publicTickets:shared.tickets,
        syncMessage:shared.message,
        loginAdmin,
        logoutAdmin,
        adminActiveTab,
        setAdminActiveTab,
        openAdminTab,
        setTextScale,
        setHighContrast,
        setVoiceSpeed,
        setAutoReadAloud,
        readText,
        stopAudio,
        addWard,
        updateWard,
        deleteWard,
        addCounter,
        updateCounter,
        deleteCounter,
        addOfficer,
        updateOfficer,
        deleteOfficer,
        addService,
        updateService,
        deleteService,
        residentialGroups,
        tdpRequests,
        civicReports,
        addResidentialGroup,
        updateResidentialGroup,
        deleteResidentialGroup,
        addTdpRequest,
        updateTdpRequestStatus,
        deleteTdpRequest,
        addCivicReport,
        updateCivicReportStatus,
        deleteCivicReport,
        sosAlerts,
        urgentNotifications,
        readNotificationIds,
        isNotificationDrawerOpen,
        setIsNotificationDrawerOpen,
        latestToastNotification,
        dismissToastNotification,
        sosFocusTrackingCode,
        openSosScreen,
        clearSosFocusTrackingCode,
        addSosAlert,
        updateSosAlert,
        deleteSosAlert,
        addUrgentNotification,
        toggleUrgentNotification,
        deleteUrgentNotification,
        markNotificationRead,
        markAllNotificationsRead,
        resetToDefault,
        exportBackupJSON,
        importBackupJSON,
        currentWardCounters,
        currentWardOfficers,
        currentWardServices,
        currentWardGroups,
        currentWardTdpRequests,
        currentWardCivicReports,
        currentWardSosAlerts,
        currentWardUrgentNotifications,
        activeWardUrgentNotifications,
        unreadWardNotificationCount,
        households,
        communityPrograms,
        communitySubmissions,
        communityFocusTab,
        openCommunityScreen,
        clearCommunityFocusTab,
        addHousehold,
        updateHousehold,
        deleteHousehold,
        addHouseholdVisitLog,
        addCommunityProgram,
        updateCommunityProgram,
        deleteCommunityProgram,
        addCommunitySubmission,
        updateCommunitySubmissionStatus,
        deleteCommunitySubmission,
        currentWardHouseholds,
        currentWardCommunityPrograms,
        currentWardCommunitySubmissions
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
