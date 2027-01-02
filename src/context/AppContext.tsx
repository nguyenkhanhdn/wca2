import {useCloud,rpc} from '../v3/cloud';
import {deviceNotice} from '../utils/deviceNotice';
import { db, saveGroup, useWardSync, type Ticket } from './wardSync';
import React, { useMemo, createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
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
  INITIAL_URGENT_NOTIFICATIONS,
} from '../data/residentialData';
import {
  INITIAL_HOUSEHOLDS,
  INITIAL_COMMUNITY_PROGRAMS,
  INITIAL_COMMUNITY_SUBMISSIONS,
  COMMUNITY_SUBMISSION_STATUS_LABELS
} from '../data/communityData';
import { primeAudioPlayback, speakText, stopSpeaking } from '../utils/speech';

export type ScreenType =
  | 'standby'
  | 'citizen_home'
  | 'service_detail'
  | 'mindmap_view'
  | 'admin'
  | 'precheck_guide'
  | 'tdp_connect'
  | 'civic_report'
  | 'gis_map'
  | 'sos_emergency'
  | 'community_rise';

export type AdminTabType =
  | 'office'
  | 'services'
  | 'counters'
  | 'wards'
  | 'groups'
  | 'sos_alerts'
  | 'support'
  | 'reports'
  | 'community'
  | 'alerts';

interface AppContextType {
  cloud: ReturnType<typeof useCloud>;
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
  urgentNotifications: UrgentNotification[];
  readNotificationIds: string[];
  isNotificationDrawerOpen: boolean;
  setIsNotificationDrawerOpen: (open: boolean) => void;
  latestToastNotification: UrgentNotification | null;
  dismissToastNotification: () => void;
  sosFocusTrackingCode: string | null;
  openSosScreen: (trackingCode?: string) => void;
  clearSosFocusTrackingCode: () => void;
  addUrgentNotification: (notice: UrgentNotification) => Promise<boolean>;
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
  addHousehold: (hh: HouseholdRecord) => Promise<boolean>;
  updateHousehold: (hh: HouseholdRecord) => Promise<boolean>;
  deleteHousehold: (id: string) => void;
  addHouseholdVisitLog: (householdId: string, log: HouseholdVisitLog) => Promise<boolean>;
  addCommunityProgram: (program: CommunityProgram) => void;
  updateCommunityProgram: (program: CommunityProgram) => void;
  deleteCommunityProgram: (id: string) => void;
  addCommunitySubmission: (sub: CommunitySubmission) => Promise<string>;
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

  const [communityFocusTab, setCommunityFocusTab] = useState<'actions' | 'households' | 'programs' | null>(null);

  const [currentScreen, setCurrentScreenState] = useState<ScreenType>('standby');
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(false);
  const [supportOnly,setSupportOnly]=useState(false);
  const cloud=useCloud(selectedWardId,isAdminLoggedIn && currentScreen==='admin');
  const {wards,counters,officers,services,urgentNotifications,households,communityPrograms,communitySubmissions}=useMemo(()=>{
  const wards:Ward[]=cloud.list('ward').length?cloud.list('ward') as unknown as Ward[]:INITIAL_WARDS;
  const counters=cloud.data?cloud.list('counter') as unknown as Counter[]:INITIAL_COUNTERS;
  const officers=cloud.data?cloud.list('officer') as unknown as Officer[]:INITIAL_OFFICERS;
  const services=cloud.data?cloud.list('service') as unknown as PublicService[]:INITIAL_SERVICES;
  const urgentNotifications=cloud.list('alert') as unknown as UrgentNotification[];
  const households=cloud.list('home') as unknown as HouseholdRecord[];
  const communityPrograms=cloud.list('program') as unknown as CommunityProgram[];
  const communitySubmissions=cloud.list('submission') as unknown as CommunitySubmission[];
    return {wards,counters,officers,services,urgentNotifications,households,communityPrograms,communitySubmissions}
  },[cloud.data]);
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
  const lastReadRequestedAtRef = React.useRef<number>(0);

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
    primeAudioPlayback();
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
        setAdminActiveTab(tab=>tab==='sos_alerts'?tab:'support');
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
      localStorage.setItem(STORAGE_KEYS.SELECTED_WARD, selectedWardId);
      localStorage.setItem(STORAGE_KEYS.ACCESSIBILITY, JSON.stringify(accessibility));
      localStorage.setItem(STORAGE_KEYS.VISIT_PLAN, JSON.stringify(visitPlanIds));
      if (!db) localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(residentialGroups));
      if (!db) localStorage.setItem(STORAGE_KEYS.CIVIC_REPORTS, JSON.stringify(civicReports));
      localStorage.setItem(STORAGE_KEYS.READ_NOTIFICATIONS, JSON.stringify(readNotificationIds));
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

  // Stop speech when changing screens, unless speech was just triggered as part of the navigation click
  useEffect(() => {
    const elapsed = Date.now() - lastReadRequestedAtRef.current;
    if (elapsed >= 0 && elapsed < 800) {
      return;
    }
    stopSpeaking();
    setIsSpeaking(false);
    setActivePlayingText(null);
  }, [currentScreen]);

  const selectedWardForSpeech = wards.find(w => w.id === selectedWardId) || wards[0] || INITIAL_WARDS[0];

  const readText = useCallback((text: string) => {
    if (!text) return;
    lastReadRequestedAtRef.current = Date.now();
    setActivePlayingText(text);
    speakText(
      text,
      accessibility.voiceSpeed,
      () => setIsSpeaking(true),
      () => {
        setIsSpeaking(false);
        setActivePlayingText(null);
      },
      (err) => {
        console.warn('[AppContext] Audio playback error:', err);
        setIsSpeaking(false);
        setActivePlayingText(null);
      },
      selectedWardForSpeech?.dialectProfile
    );
  }, [accessibility.voiceSpeed, selectedWardForSpeech?.dialectProfile]);

  const stopAudio = useCallback(() => {
    lastReadRequestedAtRef.current = 0;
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
      // Trigger audio synchronously within the user click gesture before switching screens
      if (accessibility.autoReadAloud && service.audioScript) {
        readText(service.audioScript);
      }
      setCurrentScreen('service_detail');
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
  const addWard = (x:Ward)=>cloud.save('ward',x);
  const updateWard=addWard;
  const deleteWard=(id:string)=>{if(wards.length>1 && id!==selectedWardId)void cloud.remove('ward',id);else alert('Hãy chuyển địa bàn trước khi lưu trữ phường này.')};
  const addCounter=(x:Counter)=>cloud.save('counter',x);
  const updateCounter=addCounter;
  const deleteCounter=(id:string)=>cloud.remove('counter',id);
  const addOfficer=(x:Officer)=>cloud.save('officer',x);
  const updateOfficer=addOfficer;
  const deleteOfficer=(id:string)=>cloud.remove('officer',id);
  const addService=(x:PublicService)=>cloud.save('service',{...x,nationalPortalUrl:sanitizeServiceNationalPortalUrl(x)});
  const updateService=addService;
  const deleteService=(id:string)=>cloud.remove('service',id);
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

  // Urgent Notifications CRUD & Read Tracking
  const addUrgentNotification=(x:UrgentNotification)=>cloud.save('alert',x)
  const toggleUrgentNotification=(id:string)=>{const n=urgentNotifications.find(x=>x.id===id);if(n)void cloud.save('alert',{...n,isActive:!n.isActive})}
  const deleteUrgentNotification=(id:string)=>cloud.remove('alert',id)
  const known=React.useRef<Set<string>|null>(null)
  useEffect(()=>{known.current=null},[selectedWardId])
  useEffect(()=>{
    if(!cloud.data)return
    const live=urgentNotifications.filter(n=>n.isActive&&(!n.groupId||n.groupId===localStorage.getItem('wca-team-'+selectedWardId)))
    const fresh=live.find(n=>known.current&&!known.current.has(n.id))
    known.current=new Set(live.map(n=>n.id))
    if(fresh){setLatestToastNotification(fresh);playUrgentAlertTone();void deviceNotice('WCA','Có cảnh báo mới','wca-alert')}
  },[urgentNotifications])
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
  const addHousehold=(x:HouseholdRecord)=>cloud.save('home',x)
  const updateHousehold=addHousehold
  const deleteHousehold=(id:string)=>cloud.remove('home',id)
  const addHouseholdVisitLog=(id:string,log:HouseholdVisitLog)=>{
    const h=households.find(x=>x.id===id)
    return h?cloud.save('home',{...h,visitLogs:[log,...h.visitLogs]}):Promise.resolve(false)
  }
  const addCommunityProgram=(p:CommunityProgram)=>cloud.save('program',p)
  const updateCommunityProgram=addCommunityProgram
  const deleteCommunityProgram=(id:string)=>cloud.remove('program',id)
  const addCommunitySubmission=async(b:CommunitySubmission)=>{
    try{const code=await rpc('submit',{w:selectedWardId,b});cloud.reload();return code as string}
    catch{alert('Chưa ghi nhận. Kiểm tra mạng hoặc số chỗ còn lại.');return ''}
  }
  const updateCommunitySubmissionStatus=(id:string,status:CommunitySubmissionStatus)=>{
    const s=communitySubmissions.find(x=>x.id===id)
    if(s)void cloud.save('submission',{...s,status,statusLogs:[...(s.statusLogs||[]),{status,label:COMMUNITY_SUBMISSION_STATUS_LABELS[status],timestamp:new Date().toISOString()}]})
  }
  const deleteCommunitySubmission=(id:string)=>cloud.remove('submission',id)
  const resetToDefault=()=>alert('Đã khóa khôi phục cục bộ. Dữ liệu hiện được quản lý tập trung.')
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

  const importBackupJSON=(_json:string)=>false;
  // Compute current ward details
  const selectedWard = wards.find(w => w.id === selectedWardId) || wards[0] || INITIAL_WARDS[0];
  const currentWardCounters = counters.filter(c => c.wardId === selectedWardId);
  const currentWardOfficers = officers.filter(o => o.wardId === selectedWardId);
  const currentWardServices = services.filter(s => s.wardId === selectedWardId);
  const currentWardGroups = residentialGroups.filter(g => g.wardId === selectedWardId);
  const currentWardTdpRequests = tdpRequests.filter(r => r.wardId === selectedWardId);
  const currentWardCivicReports = civicReports.filter(r => r.wardId === selectedWardId);
  const currentWardUrgentNotifications = urgentNotifications.filter(n => n.wardId === selectedWardId);
  const activeWardUrgentNotifications = currentWardUrgentNotifications.filter(n => n.isActive && (!n.groupId || n.groupId===localStorage.getItem('wca-team-'+selectedWardId)));
  const unreadWardNotificationCount = activeWardUrgentNotifications.filter(
    n => !readNotificationIds.includes(n.id)
  ).length;
  const currentWardHouseholds = households.filter(h => h.wardId === selectedWardId);
  const currentWardCommunityPrograms = communityPrograms.filter(p => p.wardId === selectedWardId);
  const currentWardCommunitySubmissions = communitySubmissions.filter(s => s.wardId === selectedWardId);

  return (
    <AppContext.Provider
      value={{
        cloud, wards,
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
        urgentNotifications,
        readNotificationIds,
        isNotificationDrawerOpen,
        setIsNotificationDrawerOpen,
        latestToastNotification,
        dismissToastNotification,
        sosFocusTrackingCode,
        openSosScreen,
        clearSosFocusTrackingCode,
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
