import React, { useState } from 'react';
import {
  X,
  Printer,
  CheckSquare,
  Square,
  Clock,
  MapPin,
  AlertCircle,
  Maximize2,
  Minimize2,
  Users,
  Type
} from 'lucide-react';
import { PublicService, Counter, Officer, Ward, ResidentialGroup } from '../types';
import { sanitizeServiceNationalPortalUrl } from '../context/AppContext';

interface PrintableGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  service: PublicService;
  counter?: Counter;
  officer?: Officer;
  ward: Ward;
  allCounters?: Counter[];
  residentialGroups?: ResidentialGroup[];
  checkedDocs?: Record<string, boolean>;
  largePrintDefault?: boolean;
}

export const PrintableGuideModal: React.FC<PrintableGuideModalProps> = ({
  isOpen,
  onClose,
  service,
  counter,
  officer,
  ward,
  allCounters = [],
  residentialGroups = [],
  checkedDocs = {},
  largePrintDefault = true
}) => {
  const [isMaximized, setIsMaximized] = useState(true);
  const [isLargePrint, setIsLargePrint] = useState(largePrintDefault);

  if (!isOpen) return null;

  const officialProcedureUrl = sanitizeServiceNationalPortalUrl(service);
  const guideCounter = allCounters.find((c) => c.id.endsWith('guide'));
  const facilityCounter = allCounters.find((c) => c.id.endsWith('facility'));
  const sampleGroup = residentialGroups[0];
  const hasAnyChecked = Object.values(checkedDocs).some(Boolean);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm overflow-y-auto print:static print:bg-white print:p-0 print:block ${
        isMaximized ? 'p-0' : 'p-4'
      }`}
      onClick={onClose}
    >
      <div
        className={`relative bg-white shadow-2xl overflow-hidden flex flex-col print:my-0 print:max-w-none print:rounded-none print:border-none print:shadow-none ${
          isMaximized
            ? 'w-screen h-screen max-w-none max-h-none rounded-none border-0'
            : 'w-[96vw] max-w-4xl max-h-[92vh] rounded-3xl border border-slate-300'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Controls (Not printed) */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 bg-slate-900 text-white shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-amber-400" />
            <span className="font-semibold text-sm">
              Phiếu Hướng Dẫn Cầm Tay (Chữ to cho người cao tuổi)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsLargePrint((prev) => !prev)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                isLargePrint
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-700 hover:bg-slate-600 text-slate-100'
              }`}
            >
              <Type className="w-4 h-4" />
              <span>{isLargePrint ? 'Cỡ chữ: Siêu to (Đang bật)' : 'Cỡ chữ: Chuẩn'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-[#163a5f] hover:bg-[#102c48] text-white rounded-xl text-xs sm:text-sm font-semibold shadow transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>In phiếu ngay</span>
            </button>
            <button
              type="button"
              onClick={() => setIsMaximized((prev) => !prev)}
              className="flex items-center gap-1.5 px-3 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-extrabold transition-colors cursor-pointer"
            >
              {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span className="hidden sm:inline">{isMaximized ? 'Thu nhỏ' : 'Phóng to'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 hover:bg-slate-800 rounded-xl transition-colors text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 text-slate-900 font-sans print:p-0 print:overflow-visible">
          <div className="max-w-5xl mx-auto">
            {/* Header Quốc hiệu (hiển thị khi in) */}
            <div className="hidden print:grid grid-cols-2 text-center pb-5 border-b-2 border-slate-900 mb-5">
              <div>
                <p className="text-xs uppercase font-medium tracking-wide">
                  {ward.city.toUpperCase()}
                </p>
                <p className="text-sm uppercase font-bold tracking-tight text-[#163a5f]">
                  UBND {ward.name.toUpperCase()}
                </p>
                <p className="text-[11px] text-slate-600">Trung tâm Phục vụ Hành chính công</p>
              </div>
              <div>
                <p className="text-xs uppercase font-bold tracking-wide">
                  CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                </p>
                <p className="text-xs font-semibold tracking-wide border-b border-slate-700 inline-block pb-0.5 mb-1">
                  Độc lập - Tự do - Hạnh phúc
                </p>
                <p className="text-[11px] italic text-slate-500">
                  Ngày {new Date().getDate()} tháng {new Date().getMonth() + 1} năm{' '}
                  {new Date().getFullYear()}
                </p>
              </div>
            </div>

            {/* Title */}
            <div className="text-center my-5">
              <h1
                className={`font-black uppercase tracking-tight text-[#152c44] ${
                  isLargePrint ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                }`}
              >
                PHIẾU HƯỚNG DẪN CHUẨN BỊ HỒ SƠ
              </h1>
              <p
                className={`font-extrabold text-slate-900 mt-1.5 ${
                  isLargePrint ? 'text-lg sm:text-xl' : 'text-sm sm:text-base'
                }`}
              >
                Thủ tục: {service.name}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Đơn vị tiếp nhận: <strong>UBND {ward.name}</strong> · Mã TTHC:{' '}
                <span className="font-mono font-bold text-slate-900">{service.code}</span>
              </p>
            </div>

            {/* Location & Officer Banner */}
            <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 sm:p-5 mb-6">
              <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-amber-950 mb-2 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-amber-700" />
                Khi đủ giấy tờ, Bác đến thẳng quầy sau để nộp:
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <p className="text-slate-600 text-xs font-semibold">Vị trí ô tiếp nhận:</p>
                  <p
                    className={`font-black text-[#163a5f] ${
                      isLargePrint ? 'text-lg sm:text-xl' : 'text-base'
                    }`}
                  >
                    {counter ? `${counter.code} - ${counter.name}` : 'Quầy Một cửa'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-600 text-xs font-semibold">Cán bộ tiếp nhận:</p>
                  <p
                    className={`font-black text-slate-950 ${
                      isLargePrint ? 'text-lg sm:text-xl' : 'text-base'
                    }`}
                  >
                    {officer ? officer.name : counter?.officerName || 'Chuyên viên tiếp nhận'}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600">{officer?.title || ''}</p>
                </div>
              </div>
            </div>

            {/* Required Documents Checklist */}
            <div className="mb-6">
              <h3
                className={`font-black uppercase tracking-wider text-slate-900 border-b-2 border-slate-300 pb-2 mb-3 flex items-center gap-2 ${
                  isLargePrint ? 'text-base sm:text-lg' : 'text-sm'
                }`}
              >
                <CheckSquare className="w-5 h-5 text-[#163a5f]" />
                1. Các giấy tờ Bác cần kiểm tra mang theo:
              </h3>
              <div className="space-y-3">
                {service.requiredDocuments.map((doc, idx) => {
                  const isChecked = Boolean(checkedDocs[doc.id]);
                  return (
                    <div
                      key={doc.id}
                      className={`flex items-start gap-3.5 p-3.5 rounded-xl border-2 ${
                        isChecked
                          ? 'bg-emerald-50 border-emerald-400'
                          : 'bg-slate-50 border-slate-300'
                      }`}
                    >
                      <div className="shrink-0 mt-0.5">
                        {isChecked ? (
                          <CheckSquare className="w-6 h-6 text-emerald-700" />
                        ) : (
                          <Square className="w-6 h-6 text-slate-500" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p
                          className={`font-black text-slate-950 leading-snug ${
                            isLargePrint ? 'text-base sm:text-lg' : 'text-sm'
                          }`}
                        >
                          {idx + 1}. {doc.name}{' '}
                          {hasAnyChecked ? (
                            <span
                              className={`text-xs sm:text-sm font-extrabold ml-1 ${
                                isChecked ? 'text-emerald-800' : 'text-amber-800'
                              }`}
                            >
                              ({isChecked ? 'Bác đã đánh dấu có' : 'Chưa đánh dấu · Cần mang'})
                            </span>
                          ) : (
                            doc.isRequired && (
                              <span className="text-xs sm:text-sm font-bold text-[#163a5f] ml-1">
                                (Bắt buộc)
                              </span>
                            )
                          )}
                        </p>
                        {doc.note && (
                          <p
                            className={`text-slate-700 mt-1 ${
                              isLargePrint ? 'text-sm sm:text-base' : 'text-xs'
                            }`}
                          >
                            Ghi chú: {doc.note}
                          </p>
                        )}
                        <p className="text-xs sm:text-sm text-slate-600 font-semibold mt-1">
                          Loại giấy tờ: {doc.isOriginal ? 'Mang Bản chính đối chiếu' : 'Bản chụp / Photo'}
                          {doc.isCopyOrCertified ? ' · Bản sao có chứng thực' : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Fee & Duration */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 p-4 rounded-2xl bg-slate-100 border border-slate-300">
              <div>
                <span className="text-xs sm:text-sm font-semibold text-slate-600 block">
                  Thời hạn giải quyết:
                </span>
                <span
                  className={`font-black text-slate-900 flex items-center gap-1.5 mt-0.5 ${
                    isLargePrint ? 'text-base sm:text-lg' : 'text-sm'
                  }`}
                >
                  <Clock className="w-5 h-5 text-emerald-700" />
                  {service.processingDuration}
                </span>
              </div>
              <div>
                <span className="text-xs sm:text-sm font-semibold text-slate-600 block">
                  Lệ phí nhà nước:
                </span>
                <span
                  className={`font-black text-[#163a5f] mt-0.5 block ${
                    isLargePrint ? 'text-base sm:text-lg' : 'text-sm'
                  }`}
                >
                  {service.fee}
                </span>
              </div>
            </div>

            {/* Procedure Steps */}
            <div className="mb-6">
              <h3
                className={`font-black uppercase tracking-wider text-slate-900 border-b-2 border-slate-300 pb-2 mb-3 ${
                  isLargePrint ? 'text-base sm:text-lg' : 'text-sm'
                }`}
              >
                2. Trình tự thực hiện (Bác chỉ cần mang giấy tờ tới quầy):
              </h3>
              <ol
                className={`space-y-2.5 text-slate-900 ${
                  isLargePrint ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                }`}
              >
                {service.steps.map((step) => (
                  <li key={step.stepNumber} className="flex gap-2.5 leading-relaxed">
                    <span className="font-black text-[#163a5f] shrink-0">
                      Bước {step.stepNumber}:
                    </span>
                    <div>
                      <span className="font-bold text-slate-950">{step.title}</span> —{' '}
                      {step.description}
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Senior & TDP Support Box */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div className={isLargePrint ? 'text-sm text-blue-950' : 'text-xs text-blue-950'}>
                  <p className="font-black">Hỗ trợ viết đơn &amp; photo miễn phí tại phường:</p>
                  <p className="mt-1 leading-relaxed">
                    Nếu Bác mắt kém hoặc chưa photo giấy tờ, cứ ghé{' '}
                    <strong>Quầy Hướng dẫn ({guideCounter?.officerName || ward.supportOfficer})</strong>{' '}
                    hoặc <strong>{facilityCounter ? `${facilityCounter.name} (${facilityCounter.officerName})` : 'Khu Tiện ích'}</strong>{' '}
                    để được giúp miễn phí, không cần tự làm trên máy.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3">
                <Users className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className={isLargePrint ? 'text-sm text-emerald-950' : 'text-xs text-emerald-950'}>
                  <p className="font-black">Hỗ trợ ngay tại Tổ dân phố / Tổ Công nghệ số:</p>
                  <p className="mt-1 leading-relaxed">
                    {sampleGroup
                      ? `Ví dụ ${sampleGroup.name}: Tổ trưởng ${sampleGroup.leaderName} (${sampleGroup.leaderPhone}) hoặc Tổ CNSCĐ ${sampleGroup.digitalTeamLeader} (${sampleGroup.digitalTeamPhone}) sẵn sàng kiểm tra giúp trước tại nhà.`
                      : `Liên hệ Tổ trưởng Tổ dân phố nơi Bác ở hoặc Hotline UBND ${ward.name} (${ward.hotline}) để được hướng dẫn tại nhà.`}
                  </p>
                </div>
              </div>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-2 text-center text-xs sm:text-sm mt-6 pt-4 border-t border-slate-300">
              <div>
                <p className="font-bold text-slate-700">CÔNG DÂN MANG PHIẾU</p>
                <p className="text-xs italic text-slate-500 mt-1">
                  (Cầm phiếu này khi đến nộp tại {counter?.code || 'Quầy Một cửa'})
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900 uppercase">UBND {ward.name}</p>
                <p className="text-xs italic text-slate-500 mt-1">
                  Hotline: {ward.hotline} · {ward.workingHours}
                </p>
              </div>
            </div>

            {/* Subtle Reference Footer for Relatives / Staff */}
            <div className="mt-5 pt-3 border-t border-dashed border-slate-300 text-center text-[11px] text-slate-500 space-y-1">
              <p>Địa chỉ: {ward.address}</p>
              <p className="break-all">
                (Dành cho người thân / cán bộ tra cứu trực tuyến nếu cần: {officialProcedureUrl})
              </p>
            </div>
          </div>
        </div>

        {/* Modal Bottom (Not printed) */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <p className="text-xs sm:text-sm text-slate-600 font-medium">
            Bác in phiếu chữ to này ra giấy để đối chiếu hồ sơ ở nhà hoặc đưa cho cán bộ khi vào quầy.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[44px] px-5 py-2 bg-[#163a5f] hover:bg-[#102c48] text-white rounded-xl text-sm font-black transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>In phiếu chữ to</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-sm font-bold transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
