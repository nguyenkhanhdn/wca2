import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { 
  Ward, 
  Counter, 
  Officer, 
  PublicService, 
  AccessibilityConfig,
  ServiceCategory
} from '../types';
import { 
  INITIAL_WARDS, 
  INITIAL_COUNTERS, 
  INITIAL_OFFICERS, 
  INITIAL_SERVICES 
} from '../data/initialData';
import { speakText, stopSpeaking } from '../utils/speech';

export type ScreenType = 'standby' | 'citizen_home' | 'service_detail' | 'mindmap_view' | 'admin';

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
  openAIAssistant: (initialQuestion?: string | unknown) => void;
  aiInitialQuestion: string | null;
  clearAiInitialQuestion: () => void;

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

  // Admin Authentication
  isAdminLoggedIn: boolean;
  isAdminLoginModalOpen: boolean;
  setIsAdminLoginModalOpen: (open: boolean) => void;
  loginAdmin: (password: string) => boolean;
  logoutAdmin: () => void;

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

  resetToDefault: () => void;
  exportBackupJSON: () => string;
  importBackupJSON: (jsonStr: string) => boolean;

  // Filtered queries for currently selected ward
  currentWardCounters: Counter[];
  currentWardOfficers: Officer[];
  currentWardServices: PublicService[];
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  WARDS: 'dvc_sontra_wards_v3',
  COUNTERS: 'dvc_sontra_counters_v3',
  OFFICERS: 'dvc_sontra_officers_v3',
  SERVICES: 'dvc_sontra_services_v3',
  SELECTED_WARD: 'dvc_sontra_sel_ward_v3',
  ACCESSIBILITY: 'dvc_sontra_a11y_v3',
  VISIT_PLAN: 'dvc_sontra_visit_plan_v1'
};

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
  return (
    trimmed.includes('dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=') ||
    trimmed.includes('dvc-chi-tiet-thu-tuc-hanh-chinh.html')
  );
};

export const sanitizeServiceNationalPortalUrl = (service: Partial<PublicService>): string => {
  let url = service.nationalPortalUrl;
  if (url && typeof url === 'string') {
    url = url.trim();
    // Auto-correct old broken format
    if (url.includes('dvc-chi-tiet-thu-tuc-hanh-chinh.html')) {
      url = url.replace('dvc-chi-tiet-thu-tuc-hanh-chinh.html', 'dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html');
    }
  }
  // If empty/legacy for a built-in service that now has a direct DVC Quốc gia URL, prefer the official updated URL
  if (service.id && INITIAL_PORTAL_URLS_BY_ID[service.id] && isLegacyGeneratedPortalUrl(url)) {
    return INITIAL_PORTAL_URLS_BY_ID[service.id];
  }
  // If empty or default root and service has a procedure code, link directly to procedure details
  const baseServiceId = service.templateServiceId || service.id;
  if (!url || url === '' || url === 'https://dichvucong.gov.vn/') {
    if (service.code && service.code.trim() !== '' && baseServiceId !== 'srv-ho-tro-vneid-dvc') {
      return `https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=${encodeURIComponent(service.code.trim())}`;
    }
    return 'https://dichvucong.gov.vn/';
  }
  return url;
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
            return {
              ...defaultSrv,
              ...s,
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
              nationalPortalUrl: sanitizeServiceNationalPortalUrl(s)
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

  const [currentScreen, setCurrentScreenState] = useState<ScreenType>('standby');
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(false);
  const [isAdminLoginModalOpen, setIsAdminLoginModalOpen] = useState<boolean>(false);
  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState<boolean>(false);
  const [aiInitialQuestion, setAiInitialQuestion] = useState<string | null>(null);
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

  const openAIAssistant = useCallback((initialQuestion?: string | unknown) => {
    if (typeof initialQuestion === 'string' && initialQuestion.trim()) {
      setAiInitialQuestion(initialQuestion.trim());
    } else {
      setAiInitialQuestion(null);
    }
    setIsAIAssistantOpen(true);
  }, []);

  const clearAiInitialQuestion = useCallback(() => {
    setAiInitialQuestion(null);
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

  const loginAdmin = (password: string): boolean => {
    const validPasswords = ['admin', 'admin123', 'sontra2026', 'sontra@2026'];
    if (validPasswords.includes(password.trim())) {
      setIsAdminLoggedIn(true);
      setIsAdminLoginModalOpen(false);
      setCurrentScreenState('admin');
      return true;
    }
    return false;
  };

  const logoutAdmin = () => {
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
    } catch (e) {
      console.error('Failed to sync to localStorage:', e);
    }
  }, [wards, counters, officers, services, selectedWardId, accessibility, visitPlanIds]);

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

  // Reset to default data
  const resetToDefault = () => {
    if (window.confirm('Khôi phục toàn bộ danh mục dịch vụ và sơ đồ chuẩn của Phường Sơn Trà? Mọi chỉnh sửa tùy biến sẽ được đưa về mặc định.')) {
      setWards(INITIAL_WARDS);
      setCounters(INITIAL_COUNTERS);
      setOfficers(INITIAL_OFFICERS);
      setServices(INITIAL_SERVICES);
      setSelectedWardIdState('ward-sontra');
      setSelectedService(null);
      setSelectedCounter(null);
      localStorage.clear();
      alert('Đã khôi phục dữ liệu gốc thành công!');
    }
  };

  const exportBackupJSON = (): string => {
    const data = {
      version: '2.0',
      timestamp: new Date().toISOString(),
      wards,
      counters,
      officers,
      services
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
        clearAiInitialQuestion,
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
        isAdminLoggedIn,
        isAdminLoginModalOpen,
        setIsAdminLoginModalOpen,
        loginAdmin,
        logoutAdmin,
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
        resetToDefault,
        exportBackupJSON,
        importBackupJSON,
        currentWardCounters,
        currentWardOfficers,
        currentWardServices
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
