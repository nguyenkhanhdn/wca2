import { db,statusNames } from '../context/wardSync';
import React, { useState, useRef, useEffect, useCallback } from 'react';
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
  HelpCircle,
  Camera,
  ImagePlus,
  Search,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CivicIssueReport,
  CivicIssueCategory,
  CivicIssueRoute,
  CivicIssueLocationMode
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
import {
  compressImageFileToDataUrl,
  geocodeAddressInWard,
  mapLatLngToWardPin
} from '../utils/civicLocationAndMedia';

const QUICK_SCENARIO_SAMPLES = [
  'Kiệt 14 trước nhà văn hóa tổ dân phố bị tắt 2 bóng đèn đường tối om mấy ngày nay.',
  'Đầu kiệt gần chợ còn tồn đọng mấy bao rác chưa thu gom, trời nắng bốc mùi hôi.',
  'Ngã ba đường chính bị sụp nắp hố ga cống thoát nước, xe chạy qua rất nguy hiểm.',
  'Cành cây gãy sà xuống dây điện hạ thế ngoài đường lớn, sợ chập cháy.'
];

const LOCATION_MODE_LABELS: Record<CivicIssueLocationMode, string> = {
  current_gps: 'Vị trí đang đứng (GPS)',
  address_lookup: 'Dò theo địa chỉ nhập',
  map_pin: 'Chọn trên bản đồ'
};

function getCategoryIcon(category: CivicIssueCategory) {
  switch (category) {
    case 'dien':
      return <Zap className="w-4 h-4 text-amber-700" />;
    case 'duong':
      return <Construction className="w-4 h-4 text-violet-700" />;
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
    publicTickets,
    currentWardCivicReports,
    addCivicReport,
    setCurrentScreen,
    readText,
    stopAudio,
    isSpeaking
  } = useApp();

  const activeGroups = currentWardGroups.filter((g) => g.isActive !== false);
  const wardGroups = activeGroups.filter(g=>g.hasPin!==false);
  const wardMapConfig = getWardMapConfig(selectedWard.id);

  const defaultPin = wardGroups[0]
    ? { x: wardGroups[0].mapX, y: wardGroups[0].mapY }
    : { x: 46, y: 46 };

  // Recording & text states
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string>('audio/webm');
  const [transcriptText, setTranscriptText] = useState('');

  // Photo upload states
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  // Location & GPS / Address Lookup / Map Pin states
  const [locationMode, setLocationMode] = useState<CivicIssueLocationMode>('current_gps');
  const [locationLabel, setLocationLabel] = useState('');
  const [addressQuery, setAddressQuery] = useState('');
  const [pinPos, setPinPos] = useState<{ x: number; y: number }>(defaultPin);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(
    wardGroups[0] ? { lat: wardGroups[0].lat, lng: wardGroups[0].lng } : null
  );
  const [gpsStatus, setGpsStatus] = useState<string | null>(
    'Đang tự động lấy vị trí hiện tại Bác đang đứng...'
  );
  const [isLocating, setIsLocating] = useState(false);
  const [isGeocodingAddress, setIsGeocodingAddress] = useState(false);

  // Submission & Feed states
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
  const filePickerRef = useRef<HTMLInputElement | null>(null);
  const cameraPickerRef = useRef<HTMLInputElement | null>(null);
  const locationModeRef = useRef<CivicIssueLocationMode>(locationMode);
  locationModeRef.current = locationMode;

  const nearestGroup = findNearestGroup(wardGroups, pinPos.x, pinPos.y);

  const acquireCurrentGpsPosition = useCallback(
    (isInitialAuto = false) => {
      const firstGroup = wardGroups[0];
      if (!navigator.geolocation) {
        if (firstGroup) {
          setPinPos({ x: firstGroup.mapX, y: firstGroup.mapY });
          setGpsCoords({ lat: firstGroup.lat, lng: firstGroup.lng });
        }
        setGpsStatus(
          'Thiết bị không hỗ trợ GPS tự động — đang đặt ghim tại trung tâm khu vực. Nếu ở vị trí khác, Bác nhập địa chỉ hoặc chạm lên bản đồ.'
        );
        setIsLocating(false);
        return;
      }

      setIsLocating(true);
      setGpsStatus(
        isInitialAuto
          ? 'Đang tự động xác định vị trí hiện tại Bác đang đứng...'
          : 'Đang cập nhật lại vị trí GPS hiện tại của Bác...'
      );

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          // Only overwrite if user hasn't switched to address/map mode while waiting
          if (isInitialAuto && locationModeRef.current !== 'current_gps') {
            setIsLocating(false);
            return;
          }

          const lat = Number(pos.coords.latitude.toFixed(5));
          const lng = Number(pos.coords.longitude.toFixed(5));
          const mapped = mapLatLngToWardPin(selectedWard.id, lat, lng);

          setLocationMode('current_gps');
          setPinPos({ x: mapped.x, y: mapped.y });
          setGpsCoords({ lat, lng });

          const matched = findNearestGroup(wardGroups, mapped.x, mapped.y);
          if (matched && !locationLabel.trim()) {
            setLocationLabel(`Vị trí hiện tại · Gần ${matched.name}`);
          }

          if (mapped.inWardBounds) {
            setGpsStatus(
              `Đã lấy mặc định vị trí hiện tại Bác đang đứng (GPS: ${lat}, ${lng}) · Tự động gắn gần ${
                matched?.name || selectedWard.name
              }.`
            );
          } else {
            setGpsStatus(
              `Đã ghi nhận tọa độ GPS thiết bị (${lat}, ${lng}). Nếu sự cố ở địa chỉ khác trong ${selectedWard.name}, Bác nhập địa chỉ để hệ thống tự dò hoặc chạm bản đồ.`
            );
          }
          setIsLocating(false);
        },
        () => {
          if (isInitialAuto && locationModeRef.current !== 'current_gps') {
            setIsLocating(false);
            return;
          }
          if (firstGroup) {
            setPinPos({ x: firstGroup.mapX, y: firstGroup.mapY });
            setGpsCoords({ lat: firstGroup.lat, lng: firstGroup.lng });
          }
          setGpsStatus(
            'Trình duyệt chưa cấp quyền vị trí GPS — đang đặt tạm tại khu vực trung tâm. Bác có thể nhập địa chỉ hoặc chạm trực tiếp lên bản đồ.'
          );
          setIsLocating(false);
        },
        { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 }
      );
    },
    [selectedWard.id, selectedWard.name, wardGroups, locationLabel]
  );

  // Sync on ward change & automatically acquire current GPS position as default
  useEffect(() => {
    const first = wardGroups[0];
    if (first) {
      setPinPos({ x: first.mapX, y: first.mapY });
      setGpsCoords({ lat: first.lat, lng: first.lng });
    }
    setLocationMode('current_gps');
    setLocationLabel('');
    setAddressQuery('');
    setSubmittedReport(null);
    setFocusedReportId(currentWardCivicReports[0]?.id || null);
    acquireCurrentGpsPosition(true);
  }, [selectedWard.id]);

  // Debounced auto-search when user switches to 'address_lookup' and types an address
  useEffect(() => {
    if (locationMode !== 'address_lookup') return;
    const trimmed = addressQuery.trim();
    if (trimmed.length < 4) return;

    const timer = setTimeout(async () => {
      setIsGeocodingAddress(true);
      const res = await geocodeAddressInWard(trimmed, selectedWard, wardGroups);
      setPinPos({ x: res.x, y: res.y });
      setGpsCoords({ lat: res.lat, lng: res.lng });
      setLocationLabel(trimmed);
      setGpsStatus(
        res.found
          ? `Đã tự dò tìm vị trí "${res.matchedLabel}" · Tự động gắn ghim về ${
              res.matchedGroup?.name || selectedWard.name
            } (${res.lat}, ${res.lng}).`
          : `Chưa khớp chính xác tên đường "${trimmed}" — tạm gắn tại ${
              res.matchedGroup?.name || selectedWard.name
            }. Bác có thể chạm lên bản đồ để chỉnh lại điểm ghim.`
      );
      setIsGeocodingAddress(false);
    }, 650);

    return () => clearTimeout(timer);
  }, [addressQuery, locationMode, selectedWard.id]);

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

  const handleManualAddressLookup = async (customQuery?: string) => {
    const q = (customQuery ?? addressQuery).trim();
    if (!q) {
      setGpsStatus('Bác vui lòng nhập tên đường, số kiệt hoặc địa điểm cụ thể để hệ thống dò tìm.');
      return;
    }
    setLocationMode('address_lookup');
    setAddressQuery(q);
    setIsGeocodingAddress(true);
    const res = await geocodeAddressInWard(q, selectedWard, wardGroups);
    setPinPos({ x: res.x, y: res.y });
    setGpsCoords({ lat: res.lat, lng: res.lng });
    setLocationLabel(q);
    setGpsStatus(
      res.found
        ? `Đã dò tìm xong vị trí "${res.matchedLabel}" · Gắn ghim tại ${
            res.matchedGroup?.name || selectedWard.name
          } (${res.lat}, ${res.lng}).`
        : `Tạm gắn ghim theo khu vực gần nhất (${res.matchedGroup?.name || selectedWard.name}). Bác có thể chạm trực tiếp lên bản đồ để chỉnh điểm ghim.`
    );
    setIsGeocodingAddress(false);
  };

  const handlePhotoFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPhotoError(null);
    const remainingSlots = 3 - uploadedPhotos.length;
    if (remainingSlots <= 0) {
      setPhotoError('Mỗi phản ánh đính kèm tối đa 3 ảnh chụp hiện trường.');
      return;
    }

    const picked = Array.from(files).slice(0, remainingSlots);
    setIsProcessingPhoto(true);
    try {
      const compressed = await Promise.all(
        picked.map((file) => compressImageFileToDataUrl(file, 960, 0.74))
      );
      setUploadedPhotos((prev) => [...prev, ...compressed].slice(0, 3));
    } catch {
      setPhotoError('Không đọc được ảnh đã chọn. Bác vui lòng chọn ảnh JPG/PNG khác.');
    } finally {
      setIsProcessingPhoto(false);
      if (filePickerRef.current) filePickerRef.current.value = '';
      if (cameraPickerRef.current) cameraPickerRef.current.value = '';
    }
  };

  const handleRemovePhoto = (index: number) => {
    setUploadedPhotos((prev) => prev.filter((_, idx) => idx !== index));
    setPhotoError(null);
  };

  const startRecording = async () => {
    stopAudio();
    setRecordError(null);
    setApiError(null);
    setSubmittedReport(null);
    setAudioDataUrl(null);
    setRecordSeconds(0);

    if (!navigator.mediaDevices?.getUserMedia) {
      setRecordError(
        'Trình duyệt trên máy này chưa hỗ trợ ghi âm trực tiếp. Bác có thể bấm nút câu mẫu, tải ảnh hoặc nhập mô tả ở ô bên dưới.'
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

      const recognizer = new VoiceRecognizer({
        onResult: (text) => {
          if (text.trim()) {
            setTranscriptText(text.trim());
          }
        },
        onError: () => {
          // Audio recording continues seamlessly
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
        'Chưa được cấp quyền micro. Bác hãy cho phép micro hoặc gõ / tải ảnh / chọn nhanh tình huống bên dưới để gửi phản ánh.'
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

  const saveReportObject = async (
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
      addressQuery.trim() ||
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
      locationMode,
      mapX: pinPos.x,
      mapY: pinPos.y,
      lat: gpsCoords?.lat,
      lng: gpsCoords?.lng,
      audioDataUrl: audioDataUrl || undefined,
      photoDataUrls: uploadedPhotos.length > 0 ? uploadedPhotos : undefined,
      status: data.routeTarget === 'chuyen_phuong' ? 'da_chuyen_phuong' : 'tdp_dang_xu_ly',
      source,
      createdAt: new Date().toISOString()
    };

    try {
      newReport.id=await addCivicReport(newReport);
    } catch {
      setApiError('Chưa xác nhận được phản ánh. Bác hãy kiểm tra mạng, giảm dung lượng tệp và thử lại.');
      return;
    }
    setFilterRoute('all');
    setSubmittedReport(newReport);
    setFocusedReportId(newReport.id);
    readText(data.spokenSummary);
  };

  const handleSubmitAIReport = async () => {
    if (!audioDataUrl && !transcriptText.trim() && uploadedPhotos.length === 0) {
      setApiError('Bác vui lòng ghi âm, chụp/tải ảnh hoặc nhập nội dung phản ánh trước khi gửi.');
      return;
    }

    setIsSubmitting(true);
    setApiError(null);

    try {
      const firstPhoto = uploadedPhotos[0];
      const photoMimeMatch = firstPhoto?.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);

      const response = await fetch('/api/gemini/transcribe-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: audioDataUrl || undefined,
          audioMimeType,
          photoBase64: firstPhoto || undefined,
          photoMimeType: photoMimeMatch?.[1] || 'image/jpeg',
          transcriptHint: transcriptText.trim() || undefined,
          locationLabel:
            locationLabel.trim() ||
            addressQuery.trim() ||
            (nearestGroup ? `Khu vực ${nearestGroup.name}` : selectedWard.name),
          ward: {
            id: selectedWard.id,
            name: selectedWard.name,
            address: selectedWard.address,
            hotline: selectedWard.hotline,
            workingHours: selectedWard.workingHours,
            dialectProfile: selectedWard.dialectProfile
          },
          residentialGroups: wardGroups.map((g) => ({
            id: g.id,
            name: g.name,
            leaderName: g.leaderName,
            areaDescription: g.areaDescription
          }))
        })
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        const message = response.status === 413
          ? 'Tệp đính kèm quá lớn. Bác hãy chọn ảnh nhỏ hơn hoặc ghi âm ngắn hơn.'
          : response.status === 404
            ? 'Máy chủ chưa có dịch vụ phân loại phản ánh. Bác có thể chọn phân loại tại chỗ.'
            : response.status === 504
              ? 'AI phản hồi quá lâu. Bác hãy thử lại hoặc chọn phân loại tại chỗ.'
              : `Dịch vụ AI gặp lỗi (HTTP ${response.status}). Bác có thể chọn phân loại tại chỗ.`;
        setApiError(typeof payload?.error === 'string' && payload.error.trim() ? payload.error : message);
        return;
      }

      if (!['transcript', 'title', 'category', 'urgency', 'routeTarget', 'routingReason',
            'suggestedAction', 'spokenSummary'].every(key => typeof payload?.[key] === 'string')) {
        setApiError('Dịch vụ AI trả về dữ liệu không hợp lệ. Bác hãy chọn phân loại tại chỗ.');
        return;
      }

      setTranscriptText(payload.transcript);
      try {
        await saveReportObject(payload, 'gemini');
      } catch {
        setApiError('Đã nhận kết quả AI nhưng gặp lỗi khi lưu hoặc đọc phản ánh. Bác hãy kiểm tra danh sách trước khi gửi lại.');
      }
    } catch {
      setApiError('Không kết nối được máy chủ. Bác hãy kiểm tra mạng hoặc chọn phân loại tại chỗ.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLocalFallbackSubmit = async () => {
    const raw =
      transcriptText.trim() ||
      (audioDataUrl
        ? 'Bản ghi âm phản ánh sự cố dân sinh tại khu dân cư'
        : uploadedPhotos.length > 0
          ? 'Phản ánh kèm ảnh chụp hiện trường tại khu dân cư'
          : '');
    if (!raw) {
      setApiError('Bác vui lòng ghi âm, chụp ảnh hoặc nhập vài dòng mô tả vấn đề trước khi gửi.');
      return;
    }
    setApiError(null);
    const classified = classifyCivicIssueLocally(raw, nearestGroup);
    setIsSubmitting(true);
    try { await saveReportObject(
      {
        transcript: raw,
        ...classified
      },
      'local'
    ); } finally {setIsSubmitting(false);}
  };

  const handleResetComposer = () => {
    stopRecording();
    stopAudio();
    setAudioDataUrl(null);
    setUploadedPhotos([]);
    setPhotoError(null);
    setTranscriptText('');
    setLocationLabel('');
    setAddressQuery('');
    setSubmittedReport(null);
    setApiError(null);
    setRecordError(null);
    setLocationMode('current_gps');
    acquireCurrentGpsPosition(true);
  };

  // Do not leave a sender's photos, GPS or recording on an unattended kiosk.
  useEffect(()=>{
    if(!db || !submittedReport) return;
    let timer:ReturnType<typeof setTimeout>;
    const reset=()=>{
      clearTimeout(timer);
      timer=setTimeout(()=>{setPreviewPhotoUrl(null);handleResetComposer();},120000);
    };
    reset();
    window.addEventListener('pointerdown',reset);
    window.addEventListener('keydown',reset);
    return ()=>{clearTimeout(timer);window.removeEventListener('pointerdown',reset);window.removeEventListener('keydown',reset);};
  },[submittedReport]);

  const handleCopyForZalo = (rep: CivicIssueReport) => {
    const text = `[PHẢN ÁNH KHU DÂN CƯ - ${selectedWard.name}]\nVấn đề: ${rep.title}\nNội dung: ${rep.transcript}\nVị trí: ${rep.locationLabel}${
      rep.lat && rep.lng ? ` (GPS: ${rep.lat}, ${rep.lng})` : ''
    }${rep.photoDataUrls?.length ? `\nẢnh hiện trường: Đã đính kèm ${rep.photoDataUrls.length} ảnh trên hệ thống` : ''}\nPhân loại: ${
      CATEGORY_LABELS[rep.category]
    } · ${ROUTE_LABELS[rep.routeTarget]}`;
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

  // Quick address chips for current ward (roads & landmarks)
  const quickAddressSuggestions = [
    ...wardMapConfig.roads.slice(0, 3).map((r) => r.label),
    ...wardMapConfig.landmarks.slice(0, 2).map((lm) => lm.label.split('(')[0].trim())
  ];

  return (
    <div className="min-h-screen bg-[#f4f6f9] pb-16">
      {/* Compact Page Header */}
      <div className="bg-gradient-to-r from-[#152c44] via-[#1c3d5e] to-[#152c44] text-white border-b-3 border-[#ca8a04] px-4 sm:px-6 py-4 shadow-sm">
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
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                PHẢN ÁNH KHU DÂN CƯ · ẢNH CHỤP &amp; BẢN ĐỒ SỐ
              </h1>
              <p className="text-xs sm:text-sm text-amber-100">
                UBND {selectedWard.name} · Ghi âm, tải ảnh hiện trường, tự lấy vị trí đang đứng hoặc dò tìm địa chỉ để gửi Tổ dân phố / Phường
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              isSpeaking
                ? stopAudio()
                : readText(
                    `Bác bấm nút Ghi âm phản ánh màu xanh để nói sự việc, có thể bấm thêm nút Tải ảnh chụp hiện trường nếu có. Vị trí mặc định lấy ngay chỗ Bác đang đứng; nếu phản ánh ở nơi khác, Bác chỉ cần nhập địa chỉ để hệ thống tự dò hoặc chạm thẳng vào bản đồ.`
                  )
            }
            className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${
              isSpeaking ? 'bg-amber-600 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{isSpeaking ? 'Dừng đọc' : 'Nghe hướng dẫn'}</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Two-column Workspace: Recorder + Photos (Left) + Location & Digital Map (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: 1-Tap Audio Recorder + Transcript + Photo Upload + Result */}
          <section className="lg:col-span-6 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Bước 1: Ghi âm / Mô tả &amp; Tải ảnh hiện trường
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Điện chiếu sáng, đường hỏng/ngập, rác tồn đọng hoặc an ninh kiệt hẻm
                </p>
              </div>
              {(audioDataUrl || transcriptText || uploadedPhotos.length > 0 || submittedReport) && (
                <button
                  type="button"
                  onClick={handleResetComposer}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Làm mới</span>
                </button>
              )}
            </div>

            {/* Huge 1-Tap Record / Stop Button */}
            <div className="flex flex-col items-center justify-center p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  className="w-full sm:w-auto min-w-[260px] min-h-[64px] px-7 py-3.5 rounded-2xl bg-[#163a5f] hover:bg-[#102c48] text-white font-black text-base sm:text-lg flex items-center justify-center gap-3 shadow-lg transition-transform active:scale-98 cursor-pointer"
                >
                  <Mic className="w-7 h-7 text-amber-300 shrink-0" />
                  <span>{audioDataUrl ? 'BẤM GHI ÂM LẠI' : 'BẤM 1 CHẠM ĐỂ GHI ÂM'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="w-full sm:w-auto min-w-[260px] min-h-[64px] px-7 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-base sm:text-lg flex items-center justify-center gap-3 shadow-lg ring-4 ring-red-400/50 cursor-pointer"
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
                <div className="w-full pt-1">
                  <audio controls src={audioDataUrl} className="w-full h-10" />
                </div>
              )}

              {recordError && (
                <div className="w-full text-left p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs sm:text-sm text-amber-950 font-semibold">
                  {recordError}
                </div>
              )}
            </div>

            {/* Optional Photo Upload Block */}
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-black text-slate-900 block">
                    Ảnh chụp hiện trường (nếu có · tối đa 3 ảnh)
                  </span>
                  <span className="text-xs text-slate-600">
                    Đính kèm ảnh giúp Tổ trưởng và UBND Phường kiểm tra nhanh hiện trạng thực tế
                  </span>
                </div>
                <span className="text-xs font-bold text-amber-900 bg-amber-100 px-2.5 py-1 rounded-lg">
                  {uploadedPhotos.length}/3 ảnh
                </span>
              </div>

              <input
                ref={cameraPickerRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handlePhotoFilesSelected(e.target.files)}
                className="hidden"
              />
              <input
                ref={filePickerRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handlePhotoFilesSelected(e.target.files)}
                className="hidden"
              />

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={isProcessingPhoto || uploadedPhotos.length >= 3}
                  onClick={() => cameraPickerRef.current?.click()}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Camera className="w-4 h-4" />
                  <span>Chụp ảnh ngay</span>
                </button>
                <button
                  type="button"
                  disabled={isProcessingPhoto || uploadedPhotos.length >= 3}
                  onClick={() => filePickerRef.current?.click()}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-900 border border-slate-300 font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-2xs"
                >
                  {isProcessingPhoto ? (
                    <Loader2 className="w-4 h-4 animate-spin text-amber-700" />
                  ) : (
                    <ImagePlus className="w-4 h-4 text-[#163a5f]" />
                  )}
                  <span>Tải ảnh từ máy / điện thoại</span>
                </button>
              </div>

              {photoError && (
                <p className="text-xs font-bold text-red-700">{photoError}</p>
              )}

              {uploadedPhotos.length > 0 && (
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  {uploadedPhotos.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative group rounded-xl overflow-hidden border border-slate-300 bg-white aspect-video"
                    >
                      <img
                        src={src}
                        alt={`Ảnh hiện trường ${idx + 1}`}
                        onClick={() => setPreviewPhotoUrl(src)}
                        className="w-full h-full object-cover cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        aria-label={`Xóa ảnh ${idx + 1}`}
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-900/80 hover:bg-red-700 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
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
                className="w-full p-3.5 rounded-2xl border-2 border-slate-300 focus:border-[#163a5f] bg-white text-slate-900 text-base leading-relaxed focus:outline-none"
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
                      className="p-2.5 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-left text-xs font-semibold text-slate-700 leading-snug cursor-pointer transition-colors"
                    >
                      “{sample}”
                    </button>
                  ))}
                </div>
              </div>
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
                    <span>AI đang phân tích &amp; chuyển gửi...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span>Gửi phản ánh lên Tổ trưởng / Phường</span>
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
                  disabled={isSubmitting} onClick={handleLocalFallbackSubmit}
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
                    <span className="text-xs font-black break-all tracking-wider text-emerald-800 block">
                      {db ? 'Đã tiếp nhận · Mã '+submittedReport.id : 'Đã lưu trên máy này'}
                    </span>
                    {db && <p className="text-sm">Bác hãy ghi lại mã phản ánh. Chi tiết sẽ ẩn sau 2 phút không thao tác.</p>}
                    <h3 className="text-base sm:text-lg font-black text-slate-900">
                      {submittedReport.title}
                    </h3>
                    <p className="text-sm text-slate-800 leading-relaxed">
                      “{submittedReport.transcript}”
                    </p>
                  </div>
                </div>

                {submittedReport.photoDataUrls && submittedReport.photoDataUrls.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {submittedReport.photoDataUrls.map((src, i) => (
                      <img
                        key={i}
                        src={src}
                        alt={`Ảnh báo cáo ${i + 1}`}
                        onClick={() => setPreviewPhotoUrl(src)}
                        className="w-full h-20 object-cover rounded-xl border border-emerald-300 cursor-pointer"
                      />
                    ))}
                  </div>
                )}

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
                        ? 'bg-sky-50 border-sky-300 text-sky-950'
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

          {/* Right: Step 2 Location Mode (Default Current GPS / Auto Address Lookup / Map Pin) */}
          <section className="lg:col-span-6 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="pb-3 border-b border-slate-100 space-y-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Bước 2: Xác định vị trí phản ánh trên Bản đồ số {selectedWard.name}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Mặc định lấy ngay chỗ Bác đang đứng. Nếu ở nơi khác, Bác nhập địa chỉ để tự dò hoặc chạm lên bản đồ.
                </p>
              </div>

              {/* 3-Mode Location Picker */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLocationMode('current_gps');
                    acquireCurrentGpsPosition(false);
                  }}
                  className={`min-h-[46px] px-3 py-2 rounded-xl border-2 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    locationMode === 'current_gps'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                  }`}
                >
                  {isLocating ? (
                    <Loader2 className="w-4 h-4 animate-spin text-amber-300 shrink-0" />
                  ) : (
                    <LocateFixed className="w-4 h-4 text-amber-400 shrink-0" />
                  )}
                  <span>Chỗ đang đứng (GPS)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLocationMode('address_lookup')}
                  className={`min-h-[46px] px-3 py-2 rounded-xl border-2 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    locationMode === 'address_lookup'
                      ? 'bg-[#163a5f] text-white border-[#163a5f]'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                  }`}
                >
                  <Search className="w-4 h-4 shrink-0" />
                  <span>Ở chỗ khác · Dò địa chỉ</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLocationMode('map_pin');
                    setGpsStatus(
                      'Chế độ chọn tay: Bác chạm trực tiếp vào điểm sự cố trên bản đồ bên dưới.'
                    );
                  }}
                  className={`min-h-[46px] px-3 py-2 rounded-xl border-2 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    locationMode === 'map_pin'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                  }`}
                >
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>Chọn trên bản đồ</span>
                </button>
              </div>

              {/* Address Auto-Lookup Panel */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <label
                  htmlFor="civic-address-lookup"
                  className="block text-xs font-black text-slate-800"
                >
                  {locationMode === 'address_lookup'
                    ? 'Nhập địa chỉ sự cố (hệ thống tự động dò tìm vị trí & Tổ dân phố):'
                    : 'Địa chỉ / Mô tả thêm vị trí (nếu ở chỗ khác, gõ địa chỉ rồi bấm Dò tìm):'}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="civic-address-lookup"
                    type="text"
                    value={addressQuery}
                    onChange={(e) => {
                      setAddressQuery(e.target.value);
                      setLocationLabel(e.target.value);
                      if (e.target.value.trim().length >= 4 && locationMode === 'current_gps') {
                        setLocationMode('address_lookup');
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleManualAddressLookup();
                      }
                    }}
                    placeholder={`Ví dụ: ${quickAddressSuggestions[0] || 'Kiệt 14 Nguyễn Phan Vinh'}...`}
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#163a5f]"
                  />
                  <button
                    type="button"
                    disabled={isGeocodingAddress}
                    onClick={() => handleManualAddressLookup()}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#163a5f] hover:bg-[#102c48] disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {isGeocodingAddress ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4" />
                    )}
                    <span>Dò tìm vị trí</span>
                  </button>
                </div>

                {/* Quick clickable street/landmark chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500">Gợi ý nhanh:</span>
                  {quickAddressSuggestions.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => handleManualAddressLookup(sug)}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {gpsStatus && (
              <p className="text-xs sm:text-sm font-semibold text-slate-800 bg-amber-50/70 px-3.5 py-2.5 rounded-xl border border-amber-200 leading-snug">
                {gpsStatus}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-600">
                Bản đồ thực tế OpenStreetMap — chạm trực tiếp để ghim vị trí sự cố
              </span>
              <button
                type="button"
                onClick={() => setCurrentScreen('gis_map')}
                className="font-bold text-[#163a5f] hover:underline cursor-pointer"
              >
                Mở Bản đồ GIS cụm tổ đầy đủ →
              </button>
            </div>

            <WardDigitalMap
              ward={selectedWard}
              groups={wardGroups}
              reports={visibleReports}
              selectedPin={pinPos}
              selectedGroupId={nearestGroup?.id}
              selectedClusterId={nearestGroup?.clusterId || null}
              focusedReportId={focusedReportId}
              interactivePinMode={true}
              onSelectMapPoint={(x, y, lat, lng) => {
                setLocationMode('map_pin');
                setPinPos({ x, y });
                setGpsCoords({ lat, lng });
                const matched = findNearestGroup(wardGroups, x, y);
                if (matched) {
                  if (!locationLabel.trim()) {
                    setLocationLabel(`Gần ${matched.name} (${matched.areaDescription.split(',')[0]})`);
                  }
                  setGpsStatus(
                    `Đã chọn vị trí trên bản đồ OpenStreetMap · Thuộc ${matched.name} (Tọa độ ${lat}, ${lng}).`
                  );
                }
              }}
              onSelectGroup={(grp) => {
                setLocationMode('map_pin');
                setPinPos({ x: grp.mapX, y: grp.mapY });
                setGpsCoords({ lat: grp.lat, lng: grp.lng });
                setLocationLabel(`Gần ${grp.meetingPoint}`);
                setAddressQuery(grp.meetingPoint);
                setGpsStatus(
                  `Đã gắn vị trí Nhà văn hóa ${grp.name} (${grp.lat}, ${grp.lng}).`
                );
              }}
              onSelectReport={(rep) => setFocusedReportId(rep.id)}
            />

            {/* Nearest TDP Auto-Routing Info */}
            {nearestGroup && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-emerald-800 uppercase flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    Tổ dân phố phụ trách ({LOCATION_MODE_LABELS[locationMode]})
                  </span>
                  <p className="text-sm sm:text-base font-black text-slate-900">
                    {nearestGroup.name} · {nearestGroup.leaderRole || 'Tổ trưởng'}: {nearestGroup.leaderName}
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
        {db ? (
          <section className="rounded-3xl bg-white border border-slate-200 p-5">
            <h2 className="text-base sm:text-lg font-bold">Bảng theo dõi phản ánh tại {selectedWard.name} ({publicTickets.length})</h2>
            <p className="text-sm text-slate-600">Hiển thị tối đa 500 phản ánh mới nhất. Bác hãy giữ mã để theo dõi.</p>
            <ul aria-live="polite" className="divide-y divide-slate-100">
              {publicTickets.map(ticket=><li key={ticket.id} className="py-3 flex flex-wrap gap-2 justify-between">
                <code className="text-sm break-all">{ticket.id}</code>
                <strong className="text-sm text-gov-navy">{statusNames[ticket.status]}</strong>
              </li>)}
            </ul>
          </section>
        ) : (
        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Bảng theo dõi phản ánh tại {selectedWard.name} ({visibleReports.length})
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Bấm vào từng phản ánh để xem ghim vị trí trên bản đồ số hoặc xem ảnh hiện trường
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
                    ? 'bg-[#163a5f] text-white border-[#163a5f]'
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
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600">
                      {getCategoryIcon(rep.category)}
                      <span>{CATEGORY_LABELS[rep.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          rep.routeTarget === 'chuyen_phuong'
                            ? 'text-[#163a5f] font-extrabold'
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

                  {rep.photoDataUrls && rep.photoDataUrls.length > 0 && (
                    <div
                      className="grid grid-cols-3 gap-2 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {rep.photoDataUrls.map((src, idx) => (
                        <img
                          key={idx}
                          src={src}
                          alt={`Ảnh hiện trường ${idx + 1}`}
                          onClick={() => setPreviewPhotoUrl(src)}
                          className="w-full h-20 object-cover rounded-xl border border-slate-300 hover:opacity-90 cursor-pointer"
                        />
                      ))}
                    </div>
                  )}

                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <MapPin className="w-3.5 h-3.5 text-[#163a5f]" />
                      {rep.locationLabel}
                    </span>
                    {rep.locationMode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-500">
                          {LOCATION_MODE_LABELS[rep.locationMode]}
                        </span>
                      </>
                    )}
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
        </section> )}

      </div>

      {/* Fullscreen Photo Preview Modal */}
      {previewPhotoUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewPhotoUrl(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-white rounded-2xl p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewPhotoUrl(null)}
              className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center shadow-lg cursor-pointer"
              aria-label="Đóng xem ảnh"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={previewPhotoUrl}
              alt="Ảnh hiện trường phóng to"
              className="max-h-[82vh] max-w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
