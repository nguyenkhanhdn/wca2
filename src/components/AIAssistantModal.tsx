import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Clock,
  CreditCard,
  FileText,
  CheckCircle2,
  ArrowRight,
  Printer,
  RotateCcw,
  ExternalLink,
  ChevronRight,
  Building2,
  Check,
  Maximize2,
  Minimize2,
  Send,
  Scale,
  MapPin,
  AlertCircle,
  Loader2,
  MessageSquareText,
  FilePenLine,
  CheckSquare,
  Square,
  Users,
  Minus
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SAMPLE_FORMS_BY_SERVICE } from '../data/sampleForms';
import { AIAssistantIcon } from './AIAssistantIcon';
import { VoiceRecognizer, primeAudioPlayback, speakText, stopSpeaking } from '../utils/speech';
import { analyzeCitizenSpeech, AIAnalysisResult } from '../utils/aiAssistant';
import { getDialectConfig } from '../data/regionalDialects';
import { PublicService, Counter, Officer } from '../types';

interface AIAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface GeminiStructuredAnswer {
  answer: string;
  spokenSummary: string;
  matchedServiceId: string;
  counterInfo: string;
  requiredFormsAndDocs: string[];
  stepByStepGuide: string[];
  feeAndDuration: string;
  legalRegulations: string[];
  followUpSuggestions: string[];
}

interface ConversationTurn {
  id: string;
  question: string;
  source: 'gemini' | 'local';
  geminiData?: GeminiStructuredAnswer;
  matchedService?: PublicService | null;
  matchedCounter?: Counter | null;
  matchedOfficer?: Officer | null;
}

const INACTIVITY_TIMEOUT_SECONDS = 45;

export const AIAssistantModal: React.FC<AIAssistantModalProps> = ({
  isOpen,
  onClose
}) => {
  const {
    currentWardServices,
    currentWardCounters,
    currentWardOfficers,
    selectedWard,
    selectService,
    selectCounter,
    setCurrentScreen,
    accessibility,
    setTextScale,
    setAutoReadAloud,
    aiInitialQuestion,
    aiAutoStartVoice,
    clearAiInitialQuestion,
    openSampleFormModal,
    openPrintableGuideModal,
    openTdpConnectWithContext
  } = useApp();

  const [isListening, setIsListening] = useState(false);
  const [questionInput, setQuestionInput] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [audioNotice, setAudioNotice] = useState<{ message: string; text: string; turnId?: string } | null>(null);
  const [apiError, setApiError] = useState<{ code?: string; message: string; pendingQuestion: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeakingState, setIsSpeakingState] = useState(false);
  const [activeSpokenId, setActiveSpokenId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ConversationTurn[]>([]);
  const [checkedDocsByTurn, setCheckedDocsByTurn] = useState<Record<string, Record<string, boolean>>>({});
  const [isConfirmedGoodbye, setIsConfirmedGoodbye] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(INACTIVITY_TIMEOUT_SECONDS);
  const [isMaximized, setIsMaximized] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);

  const recognizerRef = useRef<VoiceRecognizer | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const goodbyeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSpeakingStateRef = useRef<boolean>(false);
  const isLoadingRef = useRef<boolean>(false);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const submitQuestionRef = useRef<(q: string, forceGemini?: boolean) => Promise<void> | void>(() => {});

  const resetInactivityTimer = useCallback(() => {
    setSecondsRemaining(INACTIVITY_TIMEOUT_SECONDS);
  }, []);

  const speakAI = useCallback((text: string, turnId?: string, onEndCallback?: () => void) => {
    if (!text.trim()) return;
    if (recognizerRef.current) {
      recognizerRef.current.stop();
    }
    setIsListening(false);
    setAudioNotice(null);
    isSpeakingStateRef.current = true;
    setIsSpeakingState(true);
    setActiveSpokenId(turnId || 'system');
    setSecondsRemaining(INACTIVITY_TIMEOUT_SECONDS);

    speakText(
      text,
      accessibility.voiceSpeed || 0.9,
      () => {
        isSpeakingStateRef.current = true;
        setIsSpeakingState(true);
      },
      () => {
        isSpeakingStateRef.current = false;
        setIsSpeakingState(false);
        setActiveSpokenId(null);
        setSecondsRemaining(INACTIVITY_TIMEOUT_SECONDS);
        onEndCallback?.();
      },
      (err) => {
        console.warn('[AIAssistant] Audio playback error:', err);
        isSpeakingStateRef.current = false;
        setIsSpeakingState(false);
        setActiveSpokenId(null);
        setSecondsRemaining(INACTIVITY_TIMEOUT_SECONDS);
        setAudioNotice({
          message:
            typeof err === 'string' && err.trim()
              ? err
              : 'Chưa phát được âm thanh tự động. Bác hãy bấm nút Nghe lại bên cạnh.',
          text,
          turnId
        });
      },
      selectedWard.dialectProfile
    );
  }, [accessibility.voiceSpeed, selectedWard.dialectProfile]);

  const stopAllSpeech = useCallback(() => {
    stopSpeaking();
    isSpeakingStateRef.current = false;
    setIsSpeakingState(false);
    setActiveSpokenId(null);
    setAudioNotice(null);
  }, []);

  const runLocalCatalogLookup = useCallback((rawQuestion: string) => {
    const activeSrvId = [...turns].reverse().find((t) => t.matchedService)?.matchedService?.id;
    const localResult: AIAnalysisResult = analyzeCitizenSpeech(
      rawQuestion,
      currentWardServices,
      currentWardCounters,
      currentWardOfficers,
      selectedWard,
      activeSrvId
    );

    const turnId = `local-${Date.now()}`;
    const srv = localResult.service;
    const cnt = localResult.counter;
    const off = localResult.officer;
    const syntheticData = localResult.structuredAnswer;

    const newTurn: ConversationTurn = {
      id: turnId,
      question: rawQuestion,
      source: 'local',
      geminiData: syntheticData,
      matchedService: srv,
      matchedCounter: cnt,
      matchedOfficer: off
    };

    setApiError(null);
    setTurns(prev => [...prev, newTurn]);
    if (accessibility.autoReadAloud) {
      speakAI(syntheticData.spokenSummary || syntheticData.answer, turnId);
    }
  }, [turns, currentWardServices, currentWardCounters, currentWardOfficers, selectedWard, accessibility.autoReadAloud, speakAI]);

  const submitQuestion = useCallback(async (rawQuestion: string, forceGemini = false) => {
    const cleanQ = rawQuestion.trim();
    if (!cleanQ || isLoadingRef.current) return;

    resetInactivityTimer();
    primeAudioPlayback();
    stopAllSpeech();
    if (recognizerRef.current) {
      recognizerRef.current.stop();
    }
    setIsListening(false);
    setApiError(null);
    setMicError(null);
    setAudioNotice(null);
    setQuestionInput('');

    const activeSrvId = [...turns].reverse().find((t) => t.matchedService)?.matchedService?.id;
    const localResult = analyzeCitizenSpeech(
      cleanQ,
      currentWardServices,
      currentWardCounters,
      currentWardOfficers,
      selectedWard,
      activeSrvId
    );

    if (localResult.isConfirmation) {
      setIsConfirmedGoodbye(true);
      speakAI(localResult.spokenResponse, 'goodbye', () => {
        goodbyeTimerRef.current = setTimeout(() => {
          stopAllSpeech();
          onClose();
          setCurrentScreen('standby');
        }, 1500);
      });
      return;
    }

    // Toàn bộ câu hỏi về thủ tục, hồ sơ giấy tờ, biểu phí, thời gian hoàn thành, quy trình & quy định sẵn có
    // được truy vấn trực tiếp từ dữ liệu hệ thống, KHÔNG gọi đến Gemini AI.
    if (!forceGemini && localResult.handledLocally) {
      const turnId = `local-${Date.now()}`;
      const newTurn: ConversationTurn = {
        id: turnId,
        question: cleanQ,
        source: 'local',
        geminiData: localResult.structuredAnswer,
        matchedService: localResult.service,
        matchedCounter: localResult.counter,
        matchedOfficer: localResult.officer
      };
      setTurns(prev => [...prev, newTurn]);
      if (accessibility.autoReadAloud) {
        speakAI(localResult.structuredAnswer.spokenSummary || localResult.structuredAnswer.answer, turnId);
      }
      resetInactivityTimer();
      return;
    }

    // Chỉ gọi Gemini AI khi hỏi thông tin NGOÀI các thủ tục và quy định có sẵn trong hệ thống
    isLoadingRef.current = true;
    setIsLoading(true);

    try {
      const historyPayload = turns.slice(-4).flatMap((t) => ([
        { role: 'user' as const, text: t.question },
        { role: 'assistant' as const, text: t.geminiData?.answer || '' }
      ]));

      const response = await fetch('/api/gemini/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: cleanQ,
          history: historyPayload,
          ward: {
            id: selectedWard.id,
            name: selectedWard.name,
            address: selectedWard.address,
            hotline: selectedWard.hotline,
            workingHours: selectedWard.workingHours,
            supportOfficer: selectedWard.supportOfficer,
            dialectProfile: selectedWard.dialectProfile
          },
          counters: currentWardCounters.map(c => ({
            id: c.id,
            code: c.code,
            name: c.name,
            officerName: c.officerName,
            primaryField: c.primaryField,
            positionNumber: c.positionNumber
          })),
          services: currentWardServices.map(s => ({
            id: s.id,
            code: s.code,
            name: s.name,
            category: s.category,
            level: s.level,
            counterId: s.counterId,
            summary: s.summary,
            processingDuration: s.processingDuration,
            fee: s.fee,
            requiredDocuments: s.requiredDocuments.map(d => ({
              name: d.name,
              note: d.note,
              isRequired: d.isRequired,
              isOriginal: d.isOriginal,
              sampleFormName: d.sampleFormName
            })),
            steps: s.steps,
            legalBasis: s.legalBasis,
            faq: s.faq
          }))
        })
      });

      const payload = await response.json();

      if (!response.ok) {
        setApiError({
          code: payload?.code || 'API_ERROR',
          message: payload?.error || 'Không thể kết nối tới trợ lý Gemini lúc này.',
          pendingQuestion: cleanQ
        });
        return;
      }

      const data = payload as GeminiStructuredAnswer;
      const matchedService = data.matchedServiceId
        ? currentWardServices.find(s => s.id === data.matchedServiceId) || null
        : null;
      const matchedCounter = matchedService
        ? currentWardCounters.find(c => c.id === matchedService.counterId) || null
        : null;
      const matchedOfficer = matchedCounter
        ? currentWardOfficers.find(o => o.counterId === matchedCounter.id) ||
          currentWardOfficers.find(o => o.name === matchedCounter.officerName) ||
          null
        : null;

      const turnId = `gemini-${Date.now()}`;
      const newTurn: ConversationTurn = {
        id: turnId,
        question: cleanQ,
        source: 'gemini',
        geminiData: data,
        matchedService,
        matchedCounter,
        matchedOfficer
      };

      setTurns(prev => [...prev, newTurn]);

      if (accessibility.autoReadAloud) {
        speakAI(data.spokenSummary || data.answer, turnId);
      }
    } catch {
      setApiError({
        code: 'NETWORK_ERROR',
        message: 'Không thể kết nối mạng tới máy chủ hỏi đáp. Bác có thể kiểm tra mạng hoặc bấm tra cứu nhanh từ danh mục tại chỗ bên dưới.',
        pendingQuestion: cleanQ
      });
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
      resetInactivityTimer();
    }
  }, [
    resetInactivityTimer,
    stopAllSpeech,
    currentWardServices,
    currentWardCounters,
    currentWardOfficers,
    selectedWard,
    turns,
    accessibility.autoReadAloud,
    speakAI,
    onClose,
    setCurrentScreen
  ]);

  useEffect(() => {
    submitQuestionRef.current = submitQuestion;
  }, [submitQuestion]);

  // Auto-scroll when new conversation turns arrive
  useEffect(() => {
    if (turns.length > 0) {
      bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [turns.length, isLoading]);

  // Handle modal open/close lifecycle & optional initial question
  useEffect(() => {
    if (!isOpen) {
      stopAllSpeech();
      isLoadingRef.current = false;
      setIsLoading(false);
      if (recognizerRef.current) {
        recognizerRef.current.stop();
      }
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      if (goodbyeTimerRef.current) clearTimeout(goodbyeTimerRef.current);
      setIsListening(false);
      setQuestionInput('');
      setMicError(null);
      setApiError(null);
      setTurns([]);
      setIsConfirmedGoodbye(false);
      setIsMinimized(false);
      return;
    }

    setSecondsRemaining(INACTIVITY_TIMEOUT_SECONDS);

    const recognizer = new VoiceRecognizer({
      onStart: () => {
        setIsListening(true);
        setMicError(null);
      },
      onResult: (text, isFinal) => {
        setQuestionInput(text);
        resetInactivityTimer();
        if (isFinal && text.trim().length > 2) {
          submitQuestionRef.current(text);
        }
      },
      onError: (err) => {
        setIsListening(false);
        setMicError(err);
      },
      onEnd: () => {
        setIsListening(false);
      }
    });
    recognizerRef.current = recognizer;

    if (aiInitialQuestion && aiInitialQuestion.trim()) {
      const q = aiInitialQuestion.trim();
      clearAiInitialQuestion();
      submitQuestionRef.current(q);
    } else if (aiAutoStartVoice) {
      clearAiInitialQuestion();
      setTimeout(() => {
        recognizer.start();
      }, 120);
    } else if (accessibility.autoReadAloud) {
      const dialectCfg = getDialectConfig(selectedWard.dialectProfile);
      const welcomeGreeting = dialectCfg.aiWelcomeGreeting(selectedWard.name);
      speakAI(welcomeGreeting, 'welcome');
    }

    return () => {
      recognizer.stop();
      stopAllSpeech();
    };
  }, [isOpen]);

  // Escape key exits maximize or closes
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isMinimized) {
          setIsMinimized(false);
        } else if (isMaximized) {
          setIsMaximized(false);
        } else {
          stopAllSpeech();
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isMaximized, isMinimized, onClose, stopAllSpeech]);

  // Inactivity timeout: pauses while speaking, loading, or minimized
  useEffect(() => {
    if (!isOpen) return;

    countdownTimerRef.current = setInterval(() => {
      if (isSpeakingStateRef.current || isLoadingRef.current || isMinimized) {
        setSecondsRemaining(INACTIVITY_TIMEOUT_SECONDS);
        return;
      }

      setSecondsRemaining(prev => {
        if (prev <= 1) {
          if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
          stopAllSpeech();
          onClose();
          setCurrentScreen('standby');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, [isOpen, onClose, setCurrentScreen, stopAllSpeech]);

  const toggleListening = () => {
    resetInactivityTimer();
    primeAudioPlayback();
    if (!recognizerRef.current) return;
    if (isListening) {
      recognizerRef.current.stop();
      setIsListening(false);
    } else {
      stopAllSpeech();
      setMicError(null);
      setAudioNotice(null);
      recognizerRef.current.start();
    }
  };

  const handleConfirmUnderstood = () => {
    resetInactivityTimer();
    setIsConfirmedGoodbye(true);
    const dialectCfg = getDialectConfig(selectedWard.dialectProfile);
    const goodbyeText = dialectCfg.aiGoodbyeMessage(selectedWard.name);
    speakAI(goodbyeText, 'goodbye', () => {
      goodbyeTimerRef.current = setTimeout(() => {
        stopAllSpeech();
        onClose();
        setCurrentScreen('standby');
      }, 1500);
    });
  };

  const handleStartNewTopic = () => {
    resetInactivityTimer();
    stopAllSpeech();
    setTurns([]);
    setApiError(null);
    setMicError(null);
    setQuestionInput('');
    setIsConfirmedGoodbye(false);
    inputRef.current?.focus();
  };

  const handleOpenServiceDetail = (service: PublicService, counter?: Counter | null) => {
    stopAllSpeech();
    selectService(service);
    if (counter) {
      selectCounter(counter);
    }
    onClose();
    setCurrentScreen('service_detail');
  };

  const handleOpenCounterMap = (counter?: Counter | null) => {
    stopAllSpeech();
    if (counter) {
      selectCounter(counter);
    }
    onClose();
    setCurrentScreen('mindmap_view');
  };

  if (!isOpen) return null;

  if (isMinimized) {
    const latestTurn = turns[turns.length - 1];
    return (
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 max-w-[340px] w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border-2 border-[#163a5f] overflow-hidden print:hidden">
        <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#152c44] to-[#1c3d5e] text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AIAssistantIcon className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-xs font-black tracking-tight truncate">
              TRỢ LÝ AI MỘT CỬA
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsMinimized(false)}
              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] flex items-center gap-1 cursor-pointer"
              title="Mở lại hộp thoại Trợ lý AI"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Mở lại</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopAllSpeech();
                onClose();
              }}
              className="p-1 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              aria-label="Đóng Trợ lý AI"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div
          onClick={() => setIsMinimized(false)}
          className="p-3 bg-slate-50 hover:bg-white transition-colors cursor-pointer flex items-center justify-between gap-2"
        >
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">
              {latestTurn?.matchedService?.name ||
                latestTurn?.question ||
                'Đang thu nhỏ — chạm để mở lại Trợ lý AI'}
            </p>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {turns.length > 0
                ? `${turns.length} lượt hỏi đáp · Chạm để xem lại`
                : 'Chạm để tiếp tục hỏi đáp bằng giọng nói'}
            </p>
          </div>
          {isSpeakingState && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                stopAllSpeech();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>Dừng đọc</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const textSizeClass =
    accessibility.textScale === 'xlarge'
      ? 'text-lg sm:text-xl'
      : accessibility.textScale === 'large'
        ? 'text-base sm:text-lg'
        : 'text-sm sm:text-base';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm transition-all ${
        isMaximized ? 'p-0' : 'p-2 sm:p-4'
      }`}
      onClick={resetInactivityTimer}
      onTouchStart={resetInactivityTimer}
    >
      <div
        className={`bg-[#f8fafc] shadow-2xl overflow-hidden flex flex-col transition-all ${
          isMaximized
            ? 'w-screen h-screen max-w-none max-h-none rounded-none border-0'
            : 'w-[96vw] max-w-6xl h-[94vh] max-h-[94vh] rounded-2xl sm:rounded-3xl border border-slate-200'
        }`}
        onClick={e => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-2.5 bg-gradient-to-r from-[#152c44] via-[#1c3d5e] to-[#152c44] text-white shrink-0 border-b-2 border-amber-400">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center border border-white/25 text-white shrink-0">
              <AIAssistantIcon className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white leading-tight">
                HỎI ĐÁP THỦ TỤC HÀNH CHÍNH CÔNG
              </h2>
              <p className="text-xs text-amber-100">
                UBND {selectedWard.name} · Trả lời theo dữ liệu một cửa & quy định Nhà nước
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Font Size Controls for Seniors */}
            <div className="flex items-center bg-black/20 rounded-xl p-1 border border-white/15">
              <button
                type="button"
                onClick={() => setTextScale('normal')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  accessibility.textScale === 'normal' ? 'bg-white text-slate-900' : 'text-amber-100 hover:bg-white/10'
                }`}
                title="Cỡ chữ vừa"
              >
                A
              </button>
              <button
                type="button"
                onClick={() => setTextScale('large')}
                className={`px-2.5 py-1.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                  accessibility.textScale === 'large' ? 'bg-white text-[#163a5f]' : 'text-amber-100 hover:bg-white/10'
                }`}
                title="Cỡ chữ to"
              >
                A+
              </button>
              <button
                type="button"
                onClick={() => setTextScale('xlarge')}
                className={`px-2.5 py-1.5 rounded-lg text-base font-black transition-colors cursor-pointer ${
                  accessibility.textScale === 'xlarge' ? 'bg-amber-300 text-slate-950' : 'text-amber-100 hover:bg-white/10'
                }`}
                title="Cỡ chữ rất to cho người lớn tuổi"
              >
                A++
              </button>
            </div>

            {/* Auto Read Aloud Toggle */}
            <button
              type="button"
              onClick={() => {
                const nextVal = !accessibility.autoReadAloud;
                setAutoReadAloud(nextVal);
                if (!nextVal) stopAllSpeech();
              }}
              className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                accessibility.autoReadAloud
                  ? 'bg-emerald-600 border-emerald-400 text-white'
                  : 'bg-white/10 border-white/20 text-amber-100 hover:bg-white/20'
              }`}
              title="Tự động đọc to câu trả lời cho Bác nghe"
            >
              {accessibility.autoReadAloud ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span className="md:hidden">{accessibility.autoReadAloud ? 'Đọc: Bật' : 'Đọc: Tắt'}</span>
              <span className="hidden md:inline">{accessibility.autoReadAloud ? 'Tự động đọc: Bật' : 'Tự động đọc: Tắt'}</span>
            </button>

            {/* Minimize to Corner Dock so citizen can view underlying space */}
            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
              title="Thu nhỏ hộp thoại xuống góc để xem không gian màn hình"
            >
              <Minus className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">Thu nhỏ góc</span>
            </button>

            {/* Maximize / Restore */}
            <button
              type="button"
              onClick={() => setIsMaximized(prev => !prev)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition-colors cursor-pointer whitespace-nowrap"
              title={isMaximized ? 'Thu gọn khung cửa sổ' : 'Phóng to toàn màn hình'}
            >
              {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span className="hidden sm:inline">{isMaximized ? 'Thu vừa' : 'Phóng to'}</span>
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={() => {
                stopAllSpeech();
                onClose();
              }}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold"
              aria-label="Đóng cửa sổ hỏi đáp"
            >
              <X className="w-5 h-5" />
              <span className="hidden sm:inline">Đóng</span>
            </button>
          </div>
        </div>

        {/* Scrollable Conversation & Guidance Area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-3.5">
          {isConfirmedGoodbye ? (
            <div className="py-10 px-6 text-center space-y-4 max-w-xl mx-auto bg-white rounded-3xl border border-emerald-200 shadow-sm">
              <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <Check className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Cảm ơn Bác đã sử dụng dịch vụ!
              </h3>
              <p className="text-base sm:text-lg text-slate-700 leading-relaxed">
                Kính chúc Bác luôn dồi dào sức khỏe, hồ sơ hoàn tất nhanh chóng tại UBND {selectedWard.name}.
              </p>
              <p className="text-sm font-semibold text-slate-500">
                Đang chuyển về màn hình chờ Kiosk...
              </p>
            </div>
          ) : (
            <>
              {/* Welcome & One-Tap Questions (shown before first question or alongside empty state) */}
              {turns.length === 0 && !isLoading && (
                <div className="space-y-3.5 max-w-7xl mx-auto">
                  {/* 1-Tap Voice Hero & Friendly Greeting Banner */}
                  <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                        Kính chào Bác! Bác bấm 1 chạm để nói điều mình cần ạ
                      </h3>
                      <p className={`text-slate-700 leading-snug ${textSizeClass}`}>
                        Bác nói tự nhiên bằng tiếng địa phương (ví dụ: khai sinh, trợ cấp người cao tuổi, chứng thực...). Trợ lý sẽ kiểm tra trước giấy tờ cần mang và in phiếu chữ to cho Bác.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={toggleListening}
                        className={`min-h-[56px] px-6 py-3 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-md cursor-pointer transition-all ${
                          isListening
                            ? 'bg-red-600 text-white ring-4 ring-red-200'
                            : 'bg-[#163a5f] hover:bg-[#102c48] text-white'
                        }`}
                      >
                        {isListening ? (
                          <>
                            <Mic className="w-6 h-6 text-amber-300" />
                            <span>Đang nghe Bác nói... (Bấm dừng)</span>
                          </>
                        ) : (
                          <>
                            <Mic className="w-6 h-6 text-amber-300" />
                            <span>Chạm 1 lần để Nói ngay</span>
                          </>
                        )}
                      </button>
                      {isSpeakingState && (
                        <button
                          type="button"
                          onClick={stopAllSpeech}
                          className="min-h-[56px] px-4 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center gap-2 cursor-pointer"
                        >
                          <VolumeX className="w-5 h-5" />
                          <span>Dừng đọc</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Full Procedure Suggestion Cards */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-wide">
                        Danh sách gợi ý đầy đủ các thủ tục ({currentWardServices.length} thủ tục):
                      </h4>
                      <button
                        type="button"
                        onClick={() => submitQuestion('Tôi mắt kém chưa biết viết tờ khai và chưa photo giấy tờ thì ra quầy nào hỗ trợ?')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold transition-colors cursor-pointer"
                      >
                        Hỗ trợ viết hộ đơn &amp; Photo miễn phí
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {currentWardServices.map((srv, idx) => (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() =>
                            submitQuestion(
                              `Hướng dẫn chi tiết thủ tục ${srv.name}, cần giấy tờ mẫu tờ khai gì, nộp ở ô nào, thời gian và lệ phí bao nhiêu?`
                            )
                          }
                          className="p-3 sm:p-3.5 rounded-2xl bg-white hover:bg-sky-50/70 border border-slate-200 hover:border-[#163a5f] text-left transition-all flex flex-col justify-between gap-1.5 shadow-xs hover:shadow-md cursor-pointer group"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs sm:text-sm font-extrabold text-slate-900 group-hover:text-[#163a5f] leading-snug">
                              <span className="text-[#163a5f] mr-1.5">{String(idx + 1).padStart(2, '0')}.</span>
                              {srv.name}
                            </span>
                            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#163a5f] shrink-0 mt-0.5" />
                          </div>
                          <p className="text-xs text-slate-600 font-semibold leading-snug">
                            {srv.processingDuration} · {srv.fee}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* External Questions Using Gemini AI */}
                  <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
                    <span className="text-xs font-black text-amber-950 uppercase tracking-wide block">
                      Hỏi thông tin ngoài danh mục &amp; quy định hệ thống (Kích hoạt Gemini AI):
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {getDialectConfig(selectedWard.dialectProfile).externalSampleQuestions.map((extQ, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => submitQuestion(extQ)}
                          className="px-3.5 py-2 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs sm:text-sm font-bold transition-colors cursor-pointer text-left"
                        >
                          {extQ}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Conversation History Turns */}
              {turns.map((turn) => {
                const data = turn.geminiData;
                const isThisTurnSpeaking = isSpeakingState && activeSpokenId === turn.id;

                return (
                  <div key={turn.id} className="space-y-4">
                    {/* Citizen Question Bubble */}
                    <div className="flex justify-end">
                      <div className="max-w-3xl bg-[#163a5f] text-white px-5 py-3.5 rounded-2xl rounded-br-sm shadow-xs">
                        <span className="text-xs font-bold text-amber-200 block mb-0.5">
                          Câu hỏi của Bác:
                        </span>
                        <p className={`font-semibold leading-relaxed ${textSizeClass}`}>
                          {turn.question}
                        </p>
                      </div>
                    </div>

                    {/* Assistant Answer Card */}
                    {data && (
                      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
                        {/* Answer Header & Listen Button */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                          <div className="space-y-0.5">
                            <span className={`inline-block text-xs font-extrabold uppercase tracking-wide px-2.5 py-0.5 rounded-lg mb-1 ${
                              turn.source === 'gemini'
                                ? 'bg-sky-50 text-[#163a5f] border border-sky-200'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            }`}>
                              {turn.source === 'gemini'
                                ? 'Trợ lý Gemini AI · Tra cứu mở rộng ngoài dữ liệu hệ thống'
                                : 'Truy vấn từ dữ liệu hệ thống'}
                            </span>
                            {turn.matchedService && (
                              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                                {turn.matchedService.name}
                              </h3>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (isThisTurnSpeaking) {
                                stopAllSpeech();
                              } else {
                                speakAI(data.answer, turn.id);
                              }
                            }}
                            className={`min-h-[48px] px-4 py-2.5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 ${
                              isThisTurnSpeaking
                                ? 'bg-amber-600 text-white'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                            }`}
                          >
                            {isThisTurnSpeaking ? (
                              <>
                                <VolumeX className="w-5 h-5" />
                                <span>Dừng đọc</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-5 h-5" />
                                <span>Nghe đọc câu trả lời</span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* Main Plain-Language Answer */}
                        <div className={`text-slate-900 leading-relaxed whitespace-pre-line ${textSizeClass}`}>
                          {data.answer}
                        </div>

                        {/* Structured Key Details Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Counter / Where to go */}
                          {data.counterInfo && (
                            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs sm:text-sm font-black text-amber-950 uppercase flex items-center gap-2">
                                  <Building2 className="w-4 h-4 text-amber-700" />
                                  Đến đâu & Gặp ai
                                </span>
                                {turn.matchedCounter && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenCounterMap(turn.matchedCounter)}
                                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
                                  >
                                    <MapPin className="w-3.5 h-3.5" />
                                    <span>Xem sơ đồ</span>
                                  </button>
                                )}
                              </div>
                              <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
                                {data.counterInfo}
                              </p>
                              {turn.matchedOfficer && (
                                <p className="text-xs sm:text-sm text-slate-700">
                                  Số điện thoại bàn: <strong className="font-mono text-slate-900">{turn.matchedOfficer.phone}</strong>
                                </p>
                              )}
                            </div>
                          )}

                          {/* Fee & Duration */}
                          {data.feeAndDuration && (
                            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                              <span className="text-xs sm:text-sm font-black text-emerald-950 uppercase flex items-center gap-2">
                                <CreditCard className="w-4 h-4 text-emerald-700" />
                                Lệ phí & Thời hạn giải quyết
                              </span>
                              <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
                                {data.feeAndDuration}
                              </p>
                              <p className="text-xs sm:text-sm text-emerald-900 flex items-center gap-1.5">
                                <Clock className="w-4 h-4 shrink-0" />
                                <span>Giờ làm việc: {selectedWard.workingHours}</span>
                              </p>
                            </div>
                          )}

                          {/* Required Forms & Documents */}
                          {data.requiredFormsAndDocs.length > 0 && (
                            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                              <span className="text-xs sm:text-sm font-black text-slate-900 uppercase flex items-center gap-2">
                                <FileText className="w-4 h-4 text-[#163a5f]" />
                                Giấy tờ & Mẫu tờ khai (Form) quy định
                              </span>
                              <ul className="space-y-2 text-sm sm:text-base text-slate-800">
                                {data.requiredFormsAndDocs.map((doc, i) => (
                                  <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                                    <span className="w-6 h-6 rounded-full bg-sky-100 text-[#163a5f] font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                                      {i + 1}
                                    </span>
                                    <span>{doc}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Step-by-step guide */}
                          {data.stepByStepGuide.length > 0 && (
                            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                              <span className="text-xs sm:text-sm font-black text-slate-900 uppercase flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-blue-700" />
                                Cách thức thực hiện từng bước
                              </span>
                              <ul className="space-y-2 text-sm sm:text-base text-slate-800">
                                {data.stepByStepGuide.map((step, i) => (
                                  <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                                    <span className="w-6 h-6 rounded-full bg-blue-700 text-white font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                                      {i + 1}
                                    </span>
                                    <span>{step}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        {/* State Legal Basis */}
                        {data.legalRegulations.length > 0 && (
                          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-600">
                            <Scale className="w-4 h-4 text-slate-500 shrink-0" />
                            <span className="font-bold text-slate-700">Căn cứ quy định Nhà nước:</span>
                            <span>{data.legalRegulations.join(' · ')}</span>
                          </div>
                        )}

                        {/* Interactive Document Pre-Check & Senior-First Actions */}
                        {turn.matchedService && (() => {
                          const srv = turn.matchedService;
                          const turnChecks = checkedDocsByTurn[turn.id] || {};
                          const requiredList = srv.requiredDocuments.filter(d => d.isRequired);
                          const missingDocs = requiredList.filter(d => !turnChecks[d.id]);
                          const checkedReqCount = requiredList.length - missingDocs.length;

                          return (
                            <div className="pt-4 border-t border-slate-200 space-y-4">
                              {/* Interactive Pre-Check inside Assistant */}
                              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-300 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <span className="text-xs sm:text-sm font-black uppercase text-amber-950 block">
                                      Kiểm tra trước giấy tờ ở nhà (Chạm để đánh dấu đã có)
                                    </span>
                                    <span className="text-xs font-bold text-slate-700">
                                      Đã đánh dấu {checkedReqCount}/{requiredList.length} giấy tờ bắt buộc
                                      {missingDocs.length === 0 && requiredList.length > 0
                                        ? ' · Đã đủ giấy tờ để đi nộp!'
                                        : ''}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const speech =
                                        missingDocs.length === 0
                                          ? `Chúc mừng Bác! Bác đã đánh dấu đủ giấy tờ cho thủ tục ${srv.name}. Bác hãy in phiếu hướng dẫn chữ to để mang tới ${turn.matchedCounter?.code || 'Quầy một cửa'} nhé.`
                                          : `Bác hiện còn ${missingDocs.length} giấy tờ chưa đánh dấu là: ${missingDocs
                                              .map(m => m.name)
                                              .join(', ')}. Nếu thiếu hoặc khó chuẩn bị, Bác có thể bấm nút nhờ Tổ trưởng tổ dân phố hỗ trợ ngay bên dưới.`;
                                      speakAI(speech, `${turn.id}-check`);
                                    }}
                                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Volume2 className="w-4 h-4 text-amber-800" />
                                    <span>Nghe kiểm tra giấy tờ</span>
                                  </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {srv.requiredDocuments.map(doc => {
                                    const isChecked = Boolean(turnChecks[doc.id]);
                                    return (
                                      <button
                                        key={doc.id}
                                        type="button"
                                        onClick={() =>
                                          setCheckedDocsByTurn(prev => ({
                                            ...prev,
                                            [turn.id]: {
                                              ...(prev[turn.id] || {}),
                                              [doc.id]: !isChecked
                                            }
                                          }))
                                        }
                                        className={`min-h-[52px] p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                                          isChecked
                                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                                            : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-900'
                                        }`}
                                      >
                                        {isChecked ? (
                                          <CheckSquare className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                                        ) : (
                                          <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                                        )}
                                        <span className="text-xs sm:text-sm font-bold leading-snug">
                                          {doc.name}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Senior-First Action Bar: Large-Print Receipt + TDP Zalo/SMS (No forced portal steps) */}
                              <div className="flex flex-wrap items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    stopAllSpeech();
                                    openPrintableGuideModal(srv, turnChecks, true);
                                  }}
                                  className="min-h-[54px] px-5 py-3 rounded-2xl bg-[#163a5f] hover:bg-[#102c48] text-white font-black text-sm sm:text-base flex items-center gap-2 shadow-md cursor-pointer"
                                >
                                  <Printer className="w-5 h-5 text-amber-300" />
                                  <span>In Phiếu hướng dẫn chữ to</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    openTdpConnectWithContext(
                                      srv,
                                      missingDocs.map(m => m.name)
                                    )
                                  }
                                  className="min-h-[54px] px-5 py-3 rounded-2xl bg-[#0068ff] hover:bg-[#0055d4] text-white font-black text-sm sm:text-base flex items-center gap-2 shadow-md cursor-pointer"
                                >
                                  <Users className="w-5 h-5" />
                                  <span>Nhờ Tổ trưởng TDP / Tổ CNSCĐ hỗ trợ</span>
                                </button>

                                {SAMPLE_FORMS_BY_SERVICE[srv.templateServiceId || srv.id] && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      stopAllSpeech();
                                      openSampleFormModal(srv, 'blank');
                                    }}
                                    className="min-h-[54px] px-4 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center gap-2 shadow-xs cursor-pointer"
                                  >
                                    <FilePenLine className="w-4 h-4" />
                                    <span>In mẫu tờ khai chuẩn</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleOpenServiceDetail(srv, turn.matchedCounter)}
                                  className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
                                >
                                  <span>Xem trang chi tiết thủ tục</span>
                                  <ArrowRight className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Follow-up One-Tap Suggestions */}
                        {(data.followUpSuggestions.length > 0 || turn.source === 'local') && (
                          <div className="pt-3 border-t border-slate-100 space-y-2">
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
                              Bác có thể bấm hỏi tiếp:
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {data.followUpSuggestions.map((sug, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  disabled={isLoading}
                                  onClick={() => submitQuestion(sug)}
                                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-800 hover:text-[#163a5f] border border-slate-200 hover:border-sky-300 text-xs sm:text-sm font-bold transition-colors cursor-pointer text-left"
                                >
                                  {sug}
                                </button>
                              ))}
                              {turn.source === 'local' && (
                                <button
                                  type="button"
                                  disabled={isLoading}
                                  onClick={() => {
                                    const prefix = turn.matchedService
                                      ? `Hỏi thêm tình huống ngoài quy định về ${turn.matchedService.name}: `
                                      : 'Hỏi thêm thông tin ngoài danh mục: ';
                                    setQuestionInput(prefix);
                                    inputRef.current?.focus();
                                  }}
                                  className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs sm:text-sm font-bold transition-colors cursor-pointer text-left"
                                >
                                  Hỏi thêm thông tin ngoài quy định (Gemini AI)...
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Loading State */}
              {isLoading && (
                <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#163a5f] flex items-center justify-center shrink-0">
                    <Loader2 className="w-7 h-7 animate-spin" />
                  </div>
                  <div>
                    <h4 className="text-base sm:text-lg font-black text-slate-900">
                      Cháu đang tra cứu cơ sở dữ liệu và quy định Nhà nước cho Bác...
                    </h4>
                    <p className="text-sm text-slate-600 mt-0.5">
                      Bác vui lòng đợi vài giây nhé ạ.
                    </p>
                  </div>
                </div>
              )}

              {/* API Error State (Never masked silently) */}
              {apiError && !isLoading && (
                <div className="bg-red-50 rounded-3xl p-5 sm:p-6 border border-red-200 space-y-3">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-6 h-6 text-[#be111a] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h4 className="text-base sm:text-lg font-black text-red-950">
                        Chưa thể nhận câu trả lời từ Trợ lý Gemini
                      </h4>
                      <p className="text-sm sm:text-base text-red-900 leading-relaxed">
                        {apiError.message}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => submitQuestion(apiError.pendingQuestion)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#163a5f] hover:bg-[#102c48] text-white font-bold text-sm cursor-pointer"
                    >
                      Thử hỏi lại
                    </button>
                    <button
                      type="button"
                      onClick={() => runLocalCatalogLookup(apiError.pendingQuestion)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 font-bold text-sm cursor-pointer"
                    >
                      Tra cứu nhanh từ danh mục tại chỗ
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom Confirmation Actions once an answer exists */}
              {turns.length > 0 && !isLoading && (
                <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <p className="text-sm sm:text-base font-bold text-slate-800 text-center sm:text-left">
                    Bác đã nắm rõ hướng dẫn trên chưa ạ?
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={handleStartNewTopic}
                      className="min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Hỏi thủ tục mới</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmUnderstood}
                      className="min-h-[48px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm flex items-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Tôi đã hiểu rõ, cảm ơn cháu!</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          <div ref={bottomAnchorRef} />
        </div>

        {/* Sticky Accessible Prompt Input + Giant Voice Mic Bar */}
        {!isConfirmedGoodbye && (
          <div className="px-4 sm:px-6 py-3.5 bg-white border-t border-slate-200 space-y-2.5 shrink-0">
            {micError && (
              <p className="text-xs sm:text-sm text-red-700 bg-red-50 px-3 py-1.5 rounded-xl border border-red-200">
                {micError}
              </p>
            )}
            {audioNotice && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-amber-950 bg-amber-50 px-3 py-2 rounded-xl border border-amber-300">
                <span>{audioNotice.message}</span>
                <button
                  type="button"
                  onClick={() => speakAI(audioNotice.text, audioNotice.turnId)}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Nghe lại</span>
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuestion(questionInput);
              }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
            >
              {/* Huge Accessible Voice Button */}
              <button
                type="button"
                onClick={toggleListening}
                disabled={isLoading}
                  className={`min-h-[54px] px-5 py-3 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all cursor-pointer shrink-0 ${
                  isListening
                    ? 'bg-red-600 text-white ring-4 ring-red-200'
                    : 'bg-slate-900 hover:bg-[#163a5f] text-white'
                }`}
              >
                {isListening ? (
                  <>
                    <Mic className="w-5 h-5 text-amber-300" />
                    <span>Đang nghe... (Bấm dừng)</span>
                  </>
                ) : (
                  <>
                    <MicOff className="w-5 h-5 text-amber-300" />
                    <span>Bấm để nói</span>
                  </>
                )}
              </button>

              {/* Big Text Input */}
              <div className="relative flex-1 flex items-center">
                <MessageSquareText className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
                <input
                  ref={inputRef}
                  type="text"
                  value={questionInput}
                  onChange={(e) => {
                    setQuestionInput(e.target.value);
                    resetInactivityTimer();
                  }}
                  placeholder="Gõ câu hỏi của Bác (ví dụ: Làm giấy khai sinh cần mẫu đơn gì?)"
                  className="w-full min-h-[54px] pl-12 pr-4 py-3 text-base sm:text-lg bg-slate-50 border-2 border-slate-300 focus:border-[#163a5f] focus:bg-white rounded-2xl text-slate-900 placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              {/* Big Submit Button */}
              <button
                type="submit"
                disabled={!questionInput.trim() || isLoading}
                className="min-h-[54px] px-6 py-3 rounded-2xl bg-[#163a5f] hover:bg-[#102c48] disabled:opacity-45 text-white font-black text-base flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer shrink-0"
              >
                <Send className="w-5 h-5" />
                <span>Gửi câu hỏi</span>
              </button>
            </form>

            {/* Footer Status & Timeout Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-0.5">
              <div>
                {isSpeakingState ? (
                  <span className="font-bold text-[#163a5f]">
                    Đang đọc to hướng dẫn cho Bác (Tạm dừng đếm ngược tự động)
                  </span>
                ) : isLoading ? (
                  <span className="font-bold text-slate-700">
                    Đang tra cứu thông tin...
                  </span>
                ) : (
                  <span>
                    Tự động quay về màn hình chờ sau <strong className="font-mono text-slate-900 tabular-nums">{secondsRemaining}s</strong> nếu không thao tác
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    stopAllSpeech();
                    onClose();
                    setCurrentScreen('standby');
                  }}
                  className="font-semibold text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                >
                  Về màn hình chờ
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
