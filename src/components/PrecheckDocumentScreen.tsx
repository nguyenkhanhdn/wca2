import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Mic,
  MicOff,
  CheckSquare,
  Square,
  Printer,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertCircle,
  Users,
  MapPin,
  Search,
  ChevronRight,
  FilePenLine
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VoiceRecognizer } from '../utils/speech';
import { matchesDialectSearch } from '../data/regionalDialects';
import { SAMPLE_FORMS_BY_SERVICE } from '../data/sampleForms';

export const PrecheckDocumentScreen: React.FC = () => {
  const {
    selectedWard,
    currentWardServices,
    currentWardCounters,
    currentWardOfficers,
    precheckServiceId,
    setPrecheckServiceId,
    setCurrentScreen,
    openPrintableGuideModal,
    openSampleFormModal,
    openTdpConnectWithContext,
    readText,
    stopAudio,
    isSpeaking
  } = useApp();

  const [searchText, setSearchText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [checkedDocsByService, setCheckedDocsByService] = useState<
    Record<string, Record<string, boolean>>
  >({});

  const recognizerRef = useRef<VoiceRecognizer | null>(null);

  const selectedService =
    currentWardServices.find((s) => s.id === precheckServiceId) ||
    currentWardServices[0] ||
    null;

  useEffect(() => {
    if (!precheckServiceId && currentWardServices[0]) {
      setPrecheckServiceId(currentWardServices[0].id);
    }
  }, [currentWardServices, precheckServiceId, setPrecheckServiceId]);

  useEffect(() => {
    return () => {
      recognizerRef.current?.stop();
    };
  }, []);

  const filteredServices = searchText.trim()
    ? currentWardServices.filter((s) =>
        matchesDialectSearch(
          searchText,
          `${s.name} ${s.summary} ${s.searchKeywords.join(' ')}`
        )
      )
    : currentWardServices;

  const toggleVoiceSearch = () => {
    if (isListening) {
      recognizerRef.current?.stop();
      setIsListening(false);
      return;
    }
    stopAudio();
    setMicError(null);
    const rec = new VoiceRecognizer({
      onStart: () => setIsListening(true),
      onResult: (text, isFinal) => {
        setSearchText(text);
        if (isFinal) {
          const matched = currentWardServices.find((s) =>
            matchesDialectSearch(text, `${s.name} ${s.searchKeywords.join(' ')}`)
          );
          if (matched) {
            setPrecheckServiceId(matched.id);
            readText(
              `Đã tìm thấy thủ tục ${matched.name}. Bác hãy chạm đánh dấu những giấy tờ mình đã có ở bên dưới.`
            );
          }
        }
      },
      onError: (err) => {
        setIsListening(false);
        setMicError(err);
      },
      onEnd: () => setIsListening(false)
    });
    recognizerRef.current = rec;
    rec.start();
  };

  const currentCheckedMap = selectedService
    ? checkedDocsByService[selectedService.id] || {}
    : {};

  const toggleDoc = (docId: string) => {
    if (!selectedService) return;
    setCheckedDocsByService((prev) => ({
      ...prev,
      [selectedService.id]: {
        ...(prev[selectedService.id] || {}),
        [docId]: !(prev[selectedService.id] || {})[docId]
      }
    }));
  };

  const assignedCounter = selectedService
    ? currentWardCounters.find((c) => c.id === selectedService.counterId) ||
      currentWardCounters[0]
    : undefined;
  const assignedOfficer = assignedCounter
    ? currentWardOfficers.find((o) => o.counterId === assignedCounter.id) ||
      currentWardOfficers.find((o) => o.name === assignedCounter.officerName)
    : undefined;

  const requiredDocs = selectedService
    ? selectedService.requiredDocuments.filter((d) => d.isRequired)
    : [];
  const missingRequiredDocs = requiredDocs.filter((d) => !currentCheckedMap[d.id]);
  const isAllReady = requiredDocs.length > 0 && missingRequiredDocs.length === 0;
  const sampleForm = selectedService
    ? SAMPLE_FORMS_BY_SERVICE[selectedService.templateServiceId || selectedService.id]
    : undefined;

  const handleReadChecklist = () => {
    if (!selectedService) return;
    if (isSpeaking) {
      stopAudio();
      return;
    }
    const docList = selectedService.requiredDocuments
      .map((d, idx) => `Giấy tờ thứ ${idx + 1}: ${d.name}`)
      .join('. ');
    const statusText = isAllReady
      ? `Bác đã đánh dấu đủ giấy tờ, đến nộp tại ${assignedCounter?.code || 'Quầy một cửa'}.`
      : `Hiện còn ${missingRequiredDocs.length} giấy tờ bắt buộc chưa đánh dấu là ${missingRequiredDocs
          .map((m) => m.name)
          .join(', ')}.`;
    readText(`Thủ tục ${selectedService.name}. ${docList}. ${statusText}`);
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] pb-16">
      {/* Header */}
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
                KIỂM TRA TRƯỚC GIẤY TỜ &amp; IN PHIẾU CHỮ TO
              </h1>
              <p className="text-xs sm:text-sm text-amber-100">
                UBND {selectedWard.name} · Kiểm tra đủ giấy tờ trước ở nhà hoặc tại quầy để không phải đi lại nhiều lần
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReadChecklist}
            className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${
              isSpeaking ? 'bg-amber-600 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{isSpeaking ? 'Dừng đọc' : 'Nghe đọc giấy tờ'}</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Choose Procedure with 1-Tap Voice or Quick Buttons */}
        <section className="lg:col-span-5 bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-lg font-black text-slate-900">
            1. Bác cần làm giấy tờ gì?
          </h2>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Gõ tên thủ tục (VD: khai sinh, hưu trí...)"
                className="w-full min-h-[48px] pl-10 pr-3 py-2 rounded-xl border-2 border-slate-300 focus:border-[#163a5f] text-sm sm:text-base text-slate-900 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={toggleVoiceSearch}
              className={`min-h-[48px] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-1.5 cursor-pointer shrink-0 ${
                isListening
                  ? 'bg-red-600 text-white ring-3 ring-red-200'
                  : 'bg-[#163a5f] hover:bg-[#102c48] text-white'
              }`}
            >
              {isListening ? <Mic className="w-4 h-4 text-amber-300" /> : <MicOff className="w-4 h-4 text-amber-300" />}
              <span>{isListening ? 'Đang nghe' : 'Nói'}</span>
            </button>
          </div>

          {micError && (
            <p className="text-xs font-semibold text-red-700 bg-red-50 px-3 py-2 rounded-xl border border-red-200">
              {micError}
            </p>
          )}

          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {filteredServices.map((srv) => {
              const isActive = srv.id === selectedService?.id;
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => setPrecheckServiceId(srv.id)}
                  className={`w-full min-h-[56px] p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    isActive
                      ? 'bg-sky-50/90 border-[#163a5f] text-slate-950 shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                  }`}
                >
                  <div>
                    <span className="text-sm sm:text-base font-black block leading-snug">
                      {srv.name}
                    </span>
                    <span className="text-xs text-slate-600 font-medium">
                      {srv.requiredDocuments.length} giấy tờ · {srv.fee}
                    </span>
                  </div>
                  <ChevronRight
                    className={`w-5 h-5 shrink-0 ${
                      isActive ? 'text-[#163a5f]' : 'text-slate-400'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Huge Senior-Friendly Document Pre-Check + Print Receipt */}
        <section className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-5">
          {selectedService && (
            <>
              <div className="pb-4 border-b border-slate-200 space-y-1.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#163a5f] block">
                  2. Chạm đánh dấu từng giấy tờ Bác đã có
                </span>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                  {selectedService.name}
                </h2>
                <p className="text-sm text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                    <MapPin className="w-4 h-4 text-[#163a5f]" />
                    Nộp tại: {assignedCounter?.code || 'Quầy một cửa'} ({assignedOfficer?.name || assignedCounter?.officerName || 'Cán bộ tiếp nhận'})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Lệ phí: {selectedService.fee}</span>
                </p>
              </div>

              {/* Checklist Rows */}
              <div className="space-y-3">
                {selectedService.requiredDocuments.map((doc) => {
                  const checked = Boolean(currentCheckedMap[doc.id]);
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => toggleDoc(doc.id)}
                      className={`w-full min-h-[64px] p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3.5 ${
                        checked
                          ? 'bg-emerald-50 border-emerald-500'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-300'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-7 h-7 text-slate-400 shrink-0 mt-0.5" />
                      )}

                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`text-base sm:text-lg font-black leading-snug ${
                              checked ? 'text-emerald-950' : 'text-slate-900'
                            }`}
                          >
                            {doc.name}
                          </span>
                          <span
                            className={`text-xs font-extrabold ${
                              checked
                                ? 'text-emerald-800'
                                : doc.isRequired
                                  ? 'text-amber-800'
                                  : 'text-slate-500'
                            }`}
                          >
                            {checked
                              ? 'Đã có sẵn'
                              : doc.isRequired
                                ? 'Bắt buộc mang'
                                : 'Nếu có'}
                          </span>
                        </div>
                        {doc.note && (
                          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                            {doc.note}
                          </p>
                        )}
                        <p className="text-xs text-slate-500 font-semibold mt-1">
                          {doc.isOriginal ? 'Mang Bản chính để đối chiếu' : 'Bản photo'}
                          {doc.isCopyOrCertified ? ' · Có chứng thực' : ''}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Readiness Result Box */}
              {isAllReady ? (
                <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 flex items-start gap-3">
                  <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-emerald-950">
                      Bác đã kiểm tra đủ giấy tờ bắt buộc!
                    </h3>
                    <p className="text-sm text-emerald-900 mt-0.5 leading-relaxed">
                      Bác in phiếu chữ to bên dưới để mang theo lên{' '}
                      <strong>
                        {assignedCounter?.code || 'Quầy một cửa'} ({assignedOfficer?.name || assignedCounter?.officerName})
                      </strong>
                      , không cần tự thao tác trên cổng dịch vụ công trực tuyến.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-2">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-6 h-6 text-amber-800 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-base font-black text-amber-950">
                        Còn {missingRequiredDocs.length} giấy tờ bắt buộc Bác chưa đánh dấu:
                      </h3>
                      <p className="text-sm text-amber-900 mt-1 font-semibold">
                        {missingRequiredDocs.map((m) => m.name).join(' · ')}
                      </p>
                      <p className="text-xs sm:text-sm text-amber-900 mt-1.5 leading-relaxed">
                        Nếu thiếu đơn mẫu hoặc chưa biết chuẩn bị thế nào, Bác có thể in phiếu mang theo hoặc bấm nút <strong>Nhờ Tổ trưởng TDP / Tổ CNSCĐ hỗ trợ</strong> ngay dưới đây.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Primary Senior-First CTAs: Print Large Guide + Ask TDP Support */}
              <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    openPrintableGuideModal(selectedService, currentCheckedMap, true)
                  }
                  className="flex-1 min-h-[60px] px-5 py-3.5 rounded-2xl bg-[#163a5f] hover:bg-[#102c48] text-white font-black text-base flex items-center justify-center gap-2.5 shadow-md cursor-pointer"
                >
                  <Printer className="w-6 h-6 text-amber-300 shrink-0" />
                  <span>IN PHIẾU HƯỚNG DẪN CHỮ TO</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    openTdpConnectWithContext(
                      selectedService,
                      missingRequiredDocs.map((m) => m.name)
                    )
                  }
                  className="flex-1 min-h-[60px] px-5 py-3.5 rounded-2xl bg-[#0068ff] hover:bg-[#0055d4] text-white font-black text-base flex items-center justify-center gap-2.5 shadow-md cursor-pointer"
                >
                  <Users className="w-6 h-6 shrink-0" />
                  <span>NHỜ TỔ TRƯỞNG TDP / TỔ CNSCĐ</span>
                </button>
              </div>

              {sampleForm && (
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm border-t border-slate-100">
                  <span className="text-slate-600 font-medium">
                    Có sẵn tờ khai mẫu theo quy định cho thủ tục này:
                  </span>
                  <button
                    type="button"
                    onClick={() => openSampleFormModal(selectedService, 'blank')}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black flex items-center gap-2 cursor-pointer"
                  >
                    <FilePenLine className="w-4 h-4" />
                    <span>Xem &amp; In mẫu tờ khai trắng</span>
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};
