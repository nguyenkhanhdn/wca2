import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Square,
  Volume2,
  VolumeX,
  MapPin,
  LocateFixed,
  Send,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
  Building2,
  MessageCircle,
  RotateCcw,
  Trash2,
  Zap,
  Construction,
  ShieldAlert,
  HelpCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CivicIssueReport,
  CivicIssueCategory,
  CivicIssueRoute
} from '../types';
import {
  CATEGORY_LABELS,
  URGENCY_LABELS,
  ROUTE_LABELS,
  classifyCivicIssueLocally,
  findNearestGroup,
  getWardMapConfig
} from '../data/residentialData';
import { WardDigitalMap } from './WardDigitalMap';
import { VoiceRecognizer } from '../utils/speech';

const QUICK_SCENARIO_SAMPLES = [
  'Kiệt 14 trước nhà văn hóa tổ dân phố bị tắt 2 bóng đèn đường tối om mấy ngày nay.',
  'Đầu kiệt gần chợ còn tồn đọng mấy bao rác chưa thu gom, trời nắng bốc mùi hôi.',
  'Ngã ba đường chính bị sụp nắp hố ga cống thoát nước, xe chạy qua rất nguy hiểm.',
  'Cành cây gãy sà xuống dây điện hạ thế ngoài đường lớn, sợ chập cháy.'
];

function getCategoryIcon(category: CivicIssueCategory) {
  switch (category) {
    case 'dien':
      return <Zap className="w-4 h-4 text-amber-700" />;
    case 'duong':
      return <Construction className="w-4 h-4 text-[#be111a]" />;
    case 'rac':
      return <Trash2 className="w-4 h-4 text-emerald-700" />;
    case 'an_ninh':
      return <ShieldAlert className="w-4 h-4 text-blue-700" />;
    default:
      return <HelpCircle className="w-4 h-4 text-slate-700" />;
  }
}

function buildZaloReportLink(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return `https://zalo.me/${digits}`;
}

export const CivicReportScreen: React.FC = () => {
  const {
    selectedWard,
    currentWardGroups,
    currentWardCivicReports,
    addCivicReport,
    setCurrentScreen,
    readText,
    stopAudio,
    isSpeaking
  } = useApp();

  const defaultPin = currentWardGroups[0]
    ? { x: currentWardGroups[0].mapX, y: currentWardGroups[0].mapY }
    : { x: 46, y: 46 };

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string>('audio/webm');
  const [transcriptText, setTranscriptText] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [pinPos, setPinPos] = useState<{ x: number; y: number }>(defaultPin);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(
    currentWardGroups[0]
      ? { lat: currentWardGroups[0].lat, lng: currentWardGroups[0].lng }
      : null
  );
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [submittedReport, setSubmittedReport] = useState<CivicIssueReport | null>(null);
  const [focusedReportId, setFocusedReportId] = useState<string | null>(
    currentWardCivicReports[0]?.id || null
  );
  const [filterRoute, setFilterRoute] = useState<'all' | CivicIssueRoute>('all');
  const [copiedReportId, setCopiedReportId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognizerRef = useRef<VoiceRecognizer | null>(null);

  const nearestGroup = findNearestGroup(currentWardGroups, pinPos.x, pinPos.y);

  // Sync pin when switching ward
  useEffect(() => {
    const first = currentWardGroups[0];
    if (first) {
      setPinPos({ x: first.mapX, y: first.mapY });
      setGpsCoords({ lat: first.lat, lng: first.lng });
    }
    setSubmittedReport(null);
    setFocusedReportId(currentWardCivicReports[0]?.id || null);
  }, [selectedWard.id]);

  // Cleanup microphone & intervals on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognizerRef.current) recognizerRef.current.stop();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startRecording = async () => {
    stopAudio();
    setRecordError(null);
    setApiError(null);
    setSubmittedReport(null);
    setAudioDataUrl(null);
    setRecordSeconds(0);

    if (!navigator.mediaDevices?.getUserMedia) {
      setRecordError(
        'Trình duyệt trên máy này chưa hỗ trợ ghi âm trực tiếp. Bác có thể bấm nút câu mẫu hoặc nhập mô tả ở ô bên dưới.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime =
        mimeCandidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) ||
        '';

      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      setAudioMimeType(recorder.mimeType || chosenMime || 'audio/webm');

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || chosenMime || 'audio/webm'
        });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            setAudioDataUrl(reader.result);
          }
        };
        reader.readAsDataURL(blob);

        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      recorder.start(300);
      setIsRecording(true);

      // Parallel speech-to-text preview if browser supports Web Speech API
      const recognizer = new VoiceRecognizer({
        onResult: (text) => {
          if (text.trim()) {
            setTranscriptText(text.trim());
          }
        },
        onError: () => {
          // Audio recording still continues seamlessly for server transcription
        }
      });
      recognizerRef.current = recognizer;
      recognizer.start();

      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => {
          if (s >= 59) {
            stopRecording();
            return 60;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setRecordError(
        'Chưa được cấp quyền micro. Bác hãy cho phép micro hoặc gõ / chọn nhanh tình huống bên dưới để gửi phản ánh.'
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognizerRef.current) {
      recognizerRef.current.stop();
      recognizerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleUseBrowserGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Thiết bị không hỗ trợ GPS. Bác vui lòng chạm trực tiếp lên bản đồ số.');
      return;
    }
    setIsLocating(true);
    setGpsStatus(null);
    const mapCfg = getWardMapConfig(selectedWard.id);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));

        const rawX = 50 + ((lng - mapCfg.centerLng) / mapCfg.lngSpan) * 100;
        const rawY = 50 - ((lat - mapCfg.centerLat) / mapCfg.latSpan) * 100;
        const clampedX = Math.max(8, Math.min(92, Math.round(rawX * 10) / 10));
        const clampedY = Math.max(10, Math.min(90, Math.round(rawY * 10) / 10));

        setPinPos({ x: clampedX, y: clampedY });
        setGpsCoords({ lat, lng });
        const matched = findNearestGroup(currentWardGroups, clampedX, clampedY);
        if (matched && !locationLabel.trim()) {
          setLocationLabel(`Gần ${matched.name} (${matched.areaDescription.split(',')[0]})`);
        }
        setGpsStatus(`Đã lấy tọa độ GPS (${lat}, ${lng}) và tự động gắn lên bản đồ số.`);
        setIsLocating(false);
      },
      () => {
        setGpsStatus('Không lấy được GPS lúc này. Bác chỉ cần chạm trực tiếp lên bản đồ để đặt ghim.');
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const saveReportObject = (
    data: {
      transcript: string;
      title: string;
      category: CivicIssueCategory;
      urgency: CivicIssueReport['urgency'];
      routeTarget: CivicIssueRoute;
      routingReason: string;
      suggestedAction: string;
      spokenSummary: string;
    },
    source: 'gemini' | 'local'
  ) => {
    const resolvedLocation =
      locationLabel.trim() ||
      (nearestGroup ? `Khu vực ${nearestGroup.name}` : `Tại ${selectedWard.name}`);

    const newReport: CivicIssueReport = {
      id: `rep-${Date.now()}`,
      wardId: selectedWard.id,
      groupId: nearestGroup?.id,
      groupName: nearestGroup?.name || 'Tổ dân phố khu vực',
      title: data.title,
      transcript: data.transcript,
      category: data.category,
      urgency: data.urgency,
      routeTarget: data.routeTarget,
      routingReason: data.routingReason,
      suggestedAction: data.suggestedAction,
      locationLabel: resolvedLocation,
      mapX: pinPos.x,
      mapY: pinPos.y,
      lat: gpsCoords?.lat,
      lng: gpsCoords?.lng,
      audioDataUrl: audioDataUrl || undefined,
      status: data.routeTarget === 'chuyen_phuong' ? 'da_chuyen_phuong' : 'tdp_dang_xu_ly',
      source,
      createdAt: new Date().toISOString()
    };

    addCivicReport(newReport);
    setSubmittedReport(newReport);
    setFocusedReportId(newReport.id);
    readText(data.spokenSummary);
  };

  const handleSubmitAIReport = async () => {
    if (!audioDataUrl && !transcriptText.trim()) {
      setApiError('Bác vui lòng bấm nút Ghi âm hoặc nhập nội dung phản ánh trước khi gửi.');
      return;
    }

    setIsSubmitting(true);
    setApiError(null);

    try {
      const response = await fetch('/api/gemini/transcribe-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: audioDataUrl || undefined,
          audioMimeType,
          transcriptHint: transcriptText.trim() || undefined,
          locationLabel:
            locationLabel.trim() ||
            (nearestGroup ? `Khu vực ${nearestGroup.name}` : selectedWard.name),
          ward: {
            id: selectedWard.id,
            name: selectedWard.name,
            address: selectedWard.address,
            hotline: selectedWard.hotline,
            workingHours: selectedWard.workingHours,
            dialectProfile: selectedWard.dialectProfile
          },
          residentialGroups: currentWardGroups.map((g) => ({
            id: g.id,
            name: g.name,
            leaderName: g.leaderName,
            areaDescription: g.areaDescription
          }))
        })
      });

      const payload = await response.json();
      if (!response.ok) {
        setApiError(
          payload?.error ||
            'Chưa kết nối được AI chép lời lúc này. Bác có thể bấm nút Phân loại nhanh tại chỗ ở dưới.'
        );
        return;
      }

      setTranscriptText(payload.transcript);
      saveReportObject(payload, 'gemini');
    } catch {
      setApiError(
        'Mất kết nối mạng tới máy chủ AI. Bác hãy bấm nút Phân loại nhanh tại chỗ ở bên dưới để gửi ngay.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLocalFallbackSubmit = () => {
    const raw = transcriptText.trim() || (audioDataUrl ? 'Bản ghi âm phản ánh sự cố dân sinh tại khu dân cư' : '');
    if (!raw) {
      setApiError('Bác vui lòng ghi âm hoặc nhập vài dòng mô tả vấn đề trước khi gửi.');
      return;
    }
    setApiError(null);
    const classified = classifyCivicIssueLocally(raw, nearestGroup);
    saveReportObject(
      {
        transcript: raw,
        ...classified
      },
      'local'
    );
  };

  const handleResetComposer = () => {
    stopRecording();
    stopAudio();
    setAudioDataUrl(null);
    setTranscriptText('');
    setLocationLabel('');
    setSubmittedReport(null);
    setApiError(null);
    setRecordError(null);
  };

  const handleCopyForZalo = (rep: CivicIssueReport) => {
    const text = `[PHẢN ÁNH KHU DÂN CƯ - ${selectedWard.name}]\nVấn đề: ${rep.title}\nNội dung: ${rep.transcript}\nVị trí: ${rep.locationLabel}${
      rep.lat && rep.lng ? ` (GPS: ${rep.lat}, ${rep.lng})` : ''
    }\nPhân loại: ${CATEGORY_LABELS[rep.category]} · ${ROUTE_LABELS[rep.routeTarget]}`;
    try {
      navigator.clipboard.writeText(text);
      setCopiedReportId(rep.id);
      setTimeout(() => setCopiedReportId(null), 4000);
    } catch {
      // ignore
    }
  };

  const visibleReports = currentWardCivicReports.filter((r) =>
    filterRoute === 'all' ? true : r.routeTarget === filterRoute
  );

  return (
    <div className="min-h-screen bg-[#f4f6f9] pb-16">
      {/* Compact Page Header */}
      <div className="bg-gradient-to-r from-[#861419] via-[#a9161d] to-[#861419] text-white border-b-3 border-[#ca8a04] px-4 sm:px-6 py-4 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentScreen('standby')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-black/25 hover:bg-black/35 text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300" />
              <span>Màn hình chờ</span>
            </button>
            <div>
              <h1 className="text-lg sm:text-2xl font-black tracking-tight text-white">
                GHI ÂM PHẢN ÁNH KHU DÂN CƯ · BẢN ĐỒ SỐ
              </h1>
              <p className="text-xs sm:text-sm text-amber-100">
                UBND {selectedWard.name} · Nói vào micro để AI tự chép chữ, gắn vị trí bản đồ và gửi Tổ dân phố hoặc Phường
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              isSpeaking
                ? stopAudio()
                : readText(
                    `Bác bấm nút Ghi âm phản ánh màu đỏ, nói rõ sự việc điện đường rác thải hay an ninh, rồi chạm vào bản đồ để gắn vị trí. Hệ thống sẽ tự chuyển chữ và gửi thẳng tới Tổ dân phố hoặc Ủy ban nhân dân Phường.`
                  )
            }
            className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${
              isSpeaking ? 'bg-red-700 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{isSpeaking ? 'Dừng đọc' : 'Nghe hướng dẫn'}</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Two-column Workspace: Recorder & AI Routing (Left) + Digital Map (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: 1-Tap Audio Recorder + Transcript + Result */}
          <section className="lg:col-span-6 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900">
                  Bước 1: Ghi âm hoặc nói vấn đề Bác gặp
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Điện chiếu sáng, đường hỏng/ngập, rác tồn đọng hoặc an ninh kiệt hẻm
                </p>
              </div>
              {(audioDataUrl || transcriptText || submittedReport) && (
                <button
                  type="button"
                  onClick={handleResetComposer}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Ghi lại</span>
                </button>
              )}
            </div>

            {/* Huge 1-Tap Record / Stop Button */}
            <div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  className="w-full sm:w-auto min-w-[260px] min-h-[68px] px-7 py-4 rounded-2xl bg-[#be111a] hover:bg-[#990e15] text-white font-black text-base sm:text-lg flex items-center justify-center gap-3 shadow-lg transition-transform active:scale-98 cursor-pointer"
                >
                  <Mic className="w-7 h-7 text-amber-300 shrink-0" />
                  <span>{audioDataUrl ? 'BẤM GHI ÂM LẠI' : 'BẤM 1 CHẠM ĐỂ GHI ÂM'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="w-full sm:w-auto min-w-[260px] min-h-[68px] px-7 py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-base sm:text-lg flex items-center justify-center gap-3 shadow-lg ring-4 ring-red-400/50 cursor-pointer"
                >
                  <Square className="w-6 h-6 text-red-400 fill-red-400 shrink-0" />
                  <span className="tabular-nums">ĐANG GHI ({recordSeconds}s) · BẤM DỪNG</span>
                </button>
              )}

              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                {isRecording
                  ? 'Bác cứ nói tự nhiên như nói chuyện hàng ngày, xong bấm nút Dừng.'
                  : 'Hệ thống ghi âm trực tiếp và dùng AI chuyển thành văn bản tiếng Việt rõ ràng.'}
              </p>

              {audioDataUrl && !isRecording && (
                <div className="w-full pt-2">
                  <audio controls src={audioDataUrl} className="w-full h-10" />
                </div>
              )}

              {recordError && (
                <div className="w-full text-left p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs sm:text-sm text-amber-950 font-semibold">
                  {recordError}
                </div>
              )}
            </div>

            {/* Transcript / Text Input & Quick Samples */}
            <div className="space-y-2.5">
              <label
                htmlFor="civic-report-transcript"
                className="block text-sm font-black text-slate-800"
              >
                Nội dung phản ánh (AI sẽ tự chép từ ghi âm, hoặc Bác có thể gõ/sửa thêm):
              </label>
              <textarea
                id="civic-report-transcript"
                rows={3}
                value={transcriptText}
                onChange={(e) => setTranscriptText(e.target.value)}
                placeholder="Ví dụ: Đèn đường kiệt 14 Nguyễn Phan Vinh bị tắt hai bóng tối quá..."
                className="w-full p-3.5 rounded-2xl border-2 border-slate-300 focus:border-[#be111a] bg-white text-slate-900 text-base leading-relaxed focus:outline-none"
              />

              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-500 block">
                  Hoặc chạm chọn nhanh tình huống mẫu để thử ngay:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {QUICK_SCENARIO_SAMPLES.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setTranscriptText(sample)}
                      className="p-2.5 rounded-xl bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-300 text-left text-xs font-semibold text-slate-700 leading-snug cursor-pointer transition-colors"
                    >
                      “{sample}”
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Location Text Note */}
            <div className="space-y-1.5">
              <label
                htmlFor="civic-report-location"
                className="block text-sm font-black text-slate-800"
              >
                Tên đường / kiệt / số nhà cụ thể (nếu nhớ):
              </label>
              <input
                id="civic-report-location"
                type="text"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                placeholder={
                  nearestGroup
                    ? `Gần ${nearestGroup.name} (${nearestGroup.areaDescription.split(',')[0]})`
                    : 'Ví dụ: Đầu kiệt 14 Nguyễn Phan Vinh'
                }
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border-2 border-slate-300 focus:border-[#be111a] text-base text-slate-900 focus:outline-none"
              />
            </div>

            {/* Submit Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                disabled={isSubmitting || isRecording}
                onClick={handleSubmitAIReport}
                className="flex-1 min-h-[56px] px-5 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-black text-base flex items-center justify-center gap-2.5 shadow-md cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>AI đang chép chữ &amp; phân tuyến...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span>Gửi phản ánh &amp; Tự động phân tuyến</span>
                  </>
                )}
              </button>
            </div>

            {/* Explicit API Error & Offline/No-Key Local Classifier Button */}
            {apiError && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 space-y-3">
                <div className="flex items-start gap-2.5 text-sm text-red-900 font-semibold">
                  <AlertCircle className="w-5 h-5 text-[#be111a] shrink-0 mt-0.5" />
                  <span>{apiError}</span>
                </div>
                <button
                  type="button"
                  onClick={handleLocalFallbackSubmit}
                  className="min-h-[48px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer"
                >
                  Phân loại nhanh tại chỗ &amp; Gửi ngay
                </button>
              </div>
            )}

            {/* Submitted Confirmation Card */}
            {submittedReport && (
              <div className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="text-xs font-black uppercase tracking-wider text-emerald-800 block">
                      Đã ghi nhận &amp; Gắn ghim lên bản đồ số
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-slate-900">
                      {submittedReport.title}
                    </h3>
                    <p className="text-sm text-slate-800 leading-relaxed">
                      “{submittedReport.transcript}”
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                  <div className="p-3 rounded-xl bg-white border border-emerald-200">
                    <span className="text-xs font-bold text-slate-500 block">Lĩnh vực &amp; Mức độ</span>
                    <span className="font-black text-slate-900">
                      {CATEGORY_LABELS[submittedReport.category]} · {URGENCY_LABELS[submittedReport.urgency]}
                    </span>
                  </div>
                  <div
                    className={`p-3 rounded-xl border ${
                      submittedReport.routeTarget === 'chuyen_phuong'
                        ? 'bg-red-50 border-red-300 text-red-950'
                        : 'bg-white border-emerald-300 text-emerald-950'
                    }`}
                  >
                    <span className="text-xs font-bold opacity-75 block">Luồng tiếp nhận tự động</span>
                    <span className="font-black">
                      {ROUTE_LABELS[submittedReport.routeTarget]}
                    </span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 bg-white/80 p-3 rounded-xl border border-emerald-200 leading-relaxed">
                  <strong>Lý do &amp; Hướng xử lý:</strong> {submittedReport.routingReason} {submittedReport.suggestedAction}
                </p>

                {nearestGroup && (
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <a
                      href={buildZaloReportLink(nearestGroup.leaderZaloPhone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleCopyForZalo(submittedReport)}
                      className="min-h-[48px] px-4 py-2 rounded-xl bg-[#0068ff] hover:bg-[#0055d4] text-white font-bold text-sm inline-flex items-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Gửi kèm Zalo cho {nearestGroup.leaderName}</span>
                    </a>
                    {copiedReportId === submittedReport.id && (
                      <span className="text-xs font-bold text-emerald-800">
                        Đã chép sẵn nội dung để Bác dán vào Zalo!
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Right: Interactive Digital Map + Nearest TDP Box */}
          <section className="lg:col-span-6 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900">
                  Bước 2: Gắn vị trí trên Bản đồ số {selectedWard.name}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Chạm lên bản đồ hoặc dùng GPS để xác định Tổ dân phố phụ trách
                </p>
              </div>

              <button
                type="button"
                disabled={isLocating}
                onClick={handleUseBrowserGps}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
              >
                {isLocating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4 text-amber-300" />}
                <span>Lấy vị trí GPS hiện tại</span>
              </button>
            </div>

            {gpsStatus && (
              <p className="text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 px-3.5 py-2 rounded-xl border border-slate-200">
                {gpsStatus}
              </p>
            )}

            <WardDigitalMap
              ward={selectedWard}
              groups={currentWardGroups}
              reports={visibleReports}
              selectedPin={pinPos}
              selectedGroupId={nearestGroup?.id}
              focusedReportId={focusedReportId}
              interactivePinMode={true}
              onSelectMapPoint={(x, y, lat, lng) => {
                setPinPos({ x, y });
                setGpsCoords({ lat, lng });
                const matched = findNearestGroup(currentWardGroups, x, y);
                if (matched) {
                  setGpsStatus(
                    `Đã ghim gần ${matched.name} (Tọa độ bản đồ ${lat}, ${lng})`
                  );
                }
              }}
              onSelectGroup={(grp) => {
                setPinPos({ x: grp.mapX, y: grp.mapY });
                setGpsCoords({ lat: grp.lat, lng: grp.lng });
                if (!locationLabel.trim()) {
                  setLocationLabel(`Gần ${grp.meetingPoint}`);
                }
              }}
              onSelectReport={(rep) => setFocusedReportId(rep.id)}
            />

            {/* Nearest TDP Auto-Routing Info */}
            {nearestGroup && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-emerald-800 uppercase flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    Tổ dân phố phụ trách vị trí vừa ghim
                  </span>
                  <p className="text-sm sm:text-base font-black text-slate-900">
                    {nearestGroup.name} · Tổ trưởng: {nearestGroup.leaderName}
                  </p>
                  <p className="text-xs text-slate-600">
                    {nearestGroup.areaDescription} · ĐT/Zalo: <strong className="font-mono">{nearestGroup.leaderPhone}</strong>
                  </p>
                </div>

                {gpsCoords && (
                  <span className="text-xs font-mono font-bold text-slate-600 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 shrink-0">
                    {gpsCoords.lat}, {gpsCoords.lng}
                  </span>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Bottom Feed: Community Reports & Route Triage */}
        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                Bảng theo dõi phản ánh tại {selectedWard.name} ({visibleReports.length})
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Bấm vào từng phản ánh để xem ghim vị trí trên bản đồ số hoặc nghe đọc lại
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterRoute('all')}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer border ${
                  filterRoute === 'all'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                Tất cả ({currentWardCivicReports.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterRoute('tdp_xu_ly')}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer border flex items-center gap-1.5 ${
                  filterRoute === 'tdp_xu_ly'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Tổ dân phố xử lý</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterRoute('chuyen_phuong')}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer border flex items-center gap-1.5 ${
                  filterRoute === 'chuyen_phuong'
                    ? 'bg-[#be111a] text-white border-[#be111a]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Chuyển UBND Phường</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleReports.map((rep) => {
              const isFocused = rep.id === focusedReportId;
              return (
                <article
                  key={rep.id}
                  onClick={() => setFocusedReportId(rep.id)}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                    isFocused
                      ? 'bg-amber-50/60 border-amber-400 shadow-sm'
                      : 'bg-slate-50/70 hover:bg-slate-100/70 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                      {getCategoryIcon(rep.category)}
                      <span>{CATEGORY_LABELS[rep.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          rep.routeTarget === 'chuyen_phuong'
                            ? 'text-[#be111a] font-extrabold'
                            : 'text-emerald-800 font-extrabold'
                        }
                      >
                        {ROUTE_LABELS[rep.routeTarget]}
                      </span>
                    </div>

                    <span className="text-xs font-mono text-slate-500 shrink-0">
                      {new Date(rep.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>

                  <h3 className="text-base font-black text-slate-900 leading-snug">
                    {rep.title}
                  </h3>

                  <p className="text-sm text-slate-700 leading-relaxed">
                    {rep.transcript}
                  </p>

                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <MapPin className="w-3.5 h-3.5 text-[#be111a]" />
                      {rep.locationLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-slate-800">
                      Trạng thái:{' '}
                      {rep.status === 'da_hoan_thanh'
                        ? 'Đã hoàn thành'
                        : rep.status === 'da_chuyen_phuong'
                          ? 'UBND Phường đã tiếp nhận'
                          : rep.status === 'tdp_dang_xu_ly'
                            ? 'Tổ dân phố đang xử lý'
                            : 'Mới tiếp nhận'}
                    </span>
                  </div>

                  {rep.audioDataUrl && (
                    <audio
                      controls
                      src={rep.audioDataUrl}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full h-9 mt-1"
                    />
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
