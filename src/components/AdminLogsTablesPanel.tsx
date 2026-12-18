import {ReportPerformance,timing} from './ReportPerformance';
import {db} from '../context/wardSync';
import React, { useState, useMemo, useEffect } from 'react';
import {
  Trash2,
  Clock,
  MapPin,
  ExternalLink,
  Filter,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Volume2,
  History,
  X,
  Phone,
  MessageCircle,
  MessageSquare
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CivicIssueStatus, TdpSupportRequest } from '../types';
import { CATEGORY_LABELS, ROUTE_LABELS, URGENCY_LABELS } from '../data/residentialData';

const PAGE_SIZE = 10;

function formatTimestamp(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return iso;
  }
}

export const AdminLogsTablesPanel: React.FC = () => {
  const {
    selectedWard, publicTickets,
    currentWardCivicReports,
    currentWardTdpRequests,
    updateCivicReportStatus,
    deleteCivicReport,
    updateTdpRequestStatus,
    deleteTdpRequest
  } = useApp();

  const [media,setMedia]=useState<{id:string;audioDataUrl?:string;photoDataUrls?:string[]} | null>(null);
  const loadMedia=async (id:string)=>{
    if(!db) return;
    const {data,error}=await db.rpc('wca_media',{code:id});
    if(error || !data) return window.alert('Không tải được tệp đính kèm.');
    let item=data;
    if(data.path){
      const {data:file}=await db.storage.from('wca3-files').download(data.path)
      if(!file)return alert('Không tải được tệp bảo mật.')
      const content=await new Promise<string>((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(String(reader.result).split(',')[1]);reader.onerror=fail;reader.readAsDataURL(file)})
      const res=await db.rpc('wca3_open_file',{content})
      if(!res.data)return alert('Chưa mở được tệp.')
      item=res.data
    }
    setMedia({id,audioDataUrl:item.audioDataUrl,photoDataUrls:item.photoDataUrls});
  };
  // Table 1 state: Civic Reports
  const [hideDoneReports, setHideDoneReports] = useState<boolean>(true);
  const [reportSearch, setReportSearch] = useState<string>('');
  const [reportPage, setReportPage] = useState<number>(1);
  const [expandedReportLogsId, setExpandedReportLogsId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Table 2 state: TDP Support Requests
  const [hideDoneTdp, setHideDoneTdp] = useState<boolean>(true);
  const [tdpSearch, setTdpSearch] = useState<string>('');
  const [tdpPage, setTdpPage] = useState<number>(1);
  const [expandedTdpLogsId, setExpandedTdpLogsId] = useState<string | null>(null);

  useEffect(() => {
    setMedia(null);
    setLightboxImage(null);
    setReportPage(1);
    setTdpPage(1);
  }, [selectedWard.id]);

  useEffect(() => {
    setReportPage(1);
  }, [hideDoneReports, reportSearch, currentWardCivicReports[0]?.id]);

  useEffect(() => {
    setTdpPage(1);
  }, [hideDoneTdp, tdpSearch]);

  const filteredReports = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return [...currentWardCivicReports]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((rep) => {
        if (hideDoneReports && rep.status === 'da_hoan_thanh') return false;
        if (!q) return true;
        return (
          rep.id.includes(q) || rep.title.toLowerCase().includes(q) ||
          rep.transcript.toLowerCase().includes(q) ||
          rep.locationLabel.toLowerCase().includes(q) ||
          (rep.groupName || '').toLowerCase().includes(q)
        );
      });
  }, [currentWardCivicReports, hideDoneReports, reportSearch]);

  const totalReportPages = Math.max(1, Math.ceil(filteredReports.length / PAGE_SIZE));
  const safeReportPage = Math.min(reportPage, totalReportPages);
  const pagedReports = filteredReports.slice(
    (safeReportPage - 1) * PAGE_SIZE,
    safeReportPage * PAGE_SIZE
  );

  const filteredTdpRequests = useMemo(() => {
    const q = tdpSearch.trim().toLowerCase();
    return [...currentWardTdpRequests]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((req) => {
        if (hideDoneTdp && req.status === 'hoan_thanh') return false;
        if (!q) return true;
        return (
          req.groupName.toLowerCase().includes(q) ||
          req.supportType.toLowerCase().includes(q) ||
          req.citizenNote.toLowerCase().includes(q) ||
          (req.serviceName || '').toLowerCase().includes(q) ||
          (req.recipientName || '').toLowerCase().includes(q)
        );
      });
  }, [currentWardTdpRequests, hideDoneTdp, tdpSearch]);

  const totalTdpPages = Math.max(1, Math.ceil(filteredTdpRequests.length / PAGE_SIZE));
  const safeTdpPage = Math.min(tdpPage, totalTdpPages);
  const pagedTdpRequests = filteredTdpRequests.slice(
    (safeTdpPage - 1) * PAGE_SIZE,
    safeTdpPage * PAGE_SIZE
  );

  const pendingReportsCount = currentWardCivicReports.filter((r) => r.status !== 'da_hoan_thanh').length;
  const pendingTdpCount = currentWardTdpRequests.filter((r) => r.status !== 'hoan_thanh').length;

  return (
    <div className="space-y-6">
      <ReportPerformance key={selectedWard.id} reports={currentWardCivicReports} ward={selectedWard.name}/>
      {/* TABLE 1: CIVIC ISSUE REPORTS WITH TIMESTAMP LOGS & PAGINATION */}
      <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Bảng Nhật ký Phản ánh khu dân cư (Ghi âm &amp; Bản đồ số) tại {selectedWard.name}
            </h2>
            <p className="text-xs text-slate-500">
              {pendingReportsCount} phản ánh chưa hoàn thành / {currentWardCivicReports.length} tổng số · Chọn “Nhận xử lý” trước khi cập nhật trạng thái.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={reportSearch}
              onChange={(e) => setReportSearch(e.target.value)}
              placeholder="Tìm nội dung, địa điểm, Tổ..."
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs text-slate-800 w-48 sm:w-56"
            />
            <button
              type="button"
              onClick={() => setHideDoneReports((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                hideDoneReports
                  ? 'bg-amber-50 text-amber-950 border-amber-300'
                  : 'bg-slate-900 text-white border-slate-900'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>
                {hideDoneReports ? 'Bỏ bộ lọc (Hiện cả đã xử lý)' : 'Đang hiện tất cả (Ẩn đã xử lý)'}
              </span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-600 border-b border-slate-200">
                <th className="py-3 px-3.5">Ngày giờ &amp; Nhật ký</th>
                <th className="py-3 px-3.5">Phân loại &amp; Tuyến</th>
                <th className="py-3 px-3.5">Nội dung đầy đủ, Ảnh &amp; Ghi âm</th>
                <th className="py-3 px-3.5">Vị trí &amp; Tổ dân phố</th>
                <th className="py-3 px-3.5 text-right">Trạng thái &amp; Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedReports.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Không có phản ánh chưa xử lý nào khớp bộ lọc.
                    {hideDoneReports && currentWardCivicReports.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setHideDoneReports(false)}
                        className="ml-2 font-bold text-[#163a5f] underline cursor-pointer"
                      >
                        Bỏ bộ lọc để xem cả mục đã hoàn thành
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                pagedReports.map((row) => {
                  const rep=media?.id===row.id ? {...row,...media} : row;
                  const { lat, lng } = rep;
                  const {start,contact,done}=timing(rep);
                  const hasCoordinates = typeof lat === 'number' && Math.abs(lat) <= 90 &&
                    typeof lng === 'number' && Math.abs(lng) <= 180 && (lat !== 0 || lng !== 0);
                  const mapQuery = hasCoordinates
                    ? `${lat},${lng}`
                    : [rep.locationLabel?.trim() || rep.groupName, selectedWard.name].filter(Boolean).join(', ');
                  const logs =
                    rep.statusLogs && rep.statusLogs.length > 0
                      ? rep.statusLogs
                      : [
                          {
                            status: rep.status,
                            label: 'Tiếp nhận phản ánh',
                            timestamp: rep.createdAt,
                            note: rep.routingReason
                          }
                        ];
                  const isExpanded = expandedReportLogsId === rep.id;

                  return (
                    <tr key={rep.id} className="hover:bg-slate-50/80 align-top">
                      <td className="py-3 px-3.5 whitespace-nowrap space-y-1">
                        <div className="font-mono font-bold text-slate-800 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#163a5f]" />
                          <span>{formatTimestamp(rep.createdAt)}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          Nhận xử lý · {formatTimestamp(start?.timestamp)}
                          <br/>Liên hệ · {formatTimestamp(contact?.timestamp)}
                          <br/>Hoàn thành · {formatTimestamp(done?.timestamp)}
                        </div>
                        {rep.status!=='da_hoan_thanh' && !contact && <button type="button"
                            className="bg-gov-navy text-white rounded-lg px-3 py-2 text-xs"
                            onClick={()=>{
                              if(!start) updateCivicReportStatus(rep.id,'start');
                              else if(window.confirm('Xác nhận đã liên hệ với người dân về phản ánh này?')) updateCivicReportStatus(rep.id,'contact');
                            }}>{start?'Đã liên hệ người dân':'Nhận xử lý'}</button>}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedReportLogsId(isExpanded ? null : rep.id)
                          }
                          className="text-[11px] font-bold text-blue-700 hover:underline flex items-center gap-1 cursor-pointer pt-0.5"
                        >
                          <History className="w-3 h-3" />
                          <span>{isExpanded ? 'Ẩn nhật ký' : `Xem nhật ký (${logs.length})`}</span>
                        </button>
                        <button className="block text-xs text-gov-navy underline" onClick={async()=>{
                          if(!db) return;
                          const body=window.prompt('Tóm tắt công khai trên Kiosk (tối đa 160 ký tự). Bỏ tên, địa chỉ, số điện thoại và thông tin riêng tư. Để trống để dùng mô tả tự động.',publicTickets.find(t=>t.id===rep.id)?.summary || '');
                          if(body===null) return;
                          if(body.trim().length>160) return window.alert('Vui lòng rút gọn còn 160 ký tự.');
                          if(body.trim() && !window.confirm('Xác nhận nội dung đã loại bỏ thông tin cá nhân và có thể công khai?')) return;
                          const {error}=await db.rpc('wca_publish_summary',{code:rep.id,body});
                          window.alert(error?'Không thể lưu. Kiểm tra nội dung và quyền quản trị.':'Đã cập nhật bản tin công khai.');
                        }}>Sửa tin công khai</button>
                        {isExpanded && (
                          <div className="mt-1.5 p-2 rounded-xl bg-slate-100 border border-slate-200 space-y-1 max-w-[230px] whitespace-normal">
                            {logs.map((entry, idx) => (
                              <div key={idx} className="text-[10px] text-slate-700 leading-snug">
                                <span className="font-mono text-slate-500 block">
                                  {formatTimestamp(entry.timestamp)}
                                </span>
                                <strong>{entry.label}</strong> {entry.actor}
                                {entry.note ? ` · ${entry.note}` : ''}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3.5 whitespace-nowrap space-y-1">
                        <div className="font-black text-slate-900">
                          {CATEGORY_LABELS[rep.category]}
                        </div>
                        <span
                          className={`inline-block px-2 py-0.5 rounded font-bold text-[11px] ${
                            rep.urgency === 'khan_cap'
                              ? 'bg-red-100 text-red-900'
                              : rep.urgency === 'uu_tien'
                                ? 'bg-amber-100 text-amber-950'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {URGENCY_LABELS[rep.urgency]}
                        </span>
                        <div
                          className={`text-[11px] font-bold ${
                            rep.routeTarget === 'chuyen_phuong'
                              ? 'text-[#163a5f]'
                              : 'text-emerald-800'
                          }`}
                        >
                          {ROUTE_LABELS[rep.routeTarget]}
                        </div>
                      </td>

                      <td className="py-3 px-3.5 max-w-md space-y-1.5">
                        <div className="font-black text-slate-950">{rep.title}</div>
                        <code className="text-xs break-all">{rep.id}</code>
                        {rep.hasMedia && media?.id!==rep.id && <button type="button" className="block text-sky-800 underline" onClick={()=>loadMedia(rep.id)}>Xem ảnh và ghi âm</button>}
                        <p className="text-slate-700 leading-relaxed">{rep.transcript}</p>
                        {rep.suggestedAction && (
                          <p className="text-[11px] text-emerald-900 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200">
                            Đề xuất: {rep.suggestedAction}
                          </p>
                        )}
                        {rep.audioDataUrl && (
                          <div className="flex items-center gap-2 pt-0.5">
                            <Volume2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <audio controls src={rep.audioDataUrl} className="h-7 max-w-[220px]" />
                          </div>
                        )}
                        {rep.photoDataUrls && rep.photoDataUrls.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {rep.photoDataUrls.map((src, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setLightboxImage(src)}
                                className="group relative rounded-lg overflow-hidden border border-slate-300 cursor-pointer"
                                title="Bấm để phóng to ảnh"
                              >
                                <img
                                  src={src}
                                  alt={`Ảnh hiện trường ${idx + 1}`}
                                  className="w-16 h-12 object-cover"
                                />
                                <span className="absolute bottom-0.5 right-0.5 p-0.5 rounded bg-black/60 text-white">
                                  <ImageIcon className="w-2.5 h-2.5" />
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3.5 max-w-[210px] space-y-1">
                        <div className="font-semibold text-slate-800 flex items-start gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#163a5f] shrink-0 mt-0.5" />
                          <span>{rep.locationLabel}</span>
                        </div>
                        {rep.groupName && (
                          <div className="text-[11px] font-bold text-emerald-800">
                            {rep.groupName}
                          </div>
                        )}
                        {hasCoordinates && (
                          <div className="font-mono text-[11px] text-slate-500">
                            ({lat}, {lng})
                          </div>
                        )}
                        {(hasCoordinates || rep.locationLabel?.trim() || rep.groupName) && (
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={hasCoordinates ? 'Xem tọa độ đã ghi nhận trên Google Maps' : 'Tìm khu vực gần đúng trên Google Maps'}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-2 py-2 text-xs font-bold text-sky-900 hover:bg-sky-100 focus-visible:ring-2 focus-visible:ring-sky-600"
                          >
                            {hasCoordinates ? 'Mở Google Maps' : 'Tìm theo địa chỉ'}
                            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                          </a>
                        )}
                      </td>

                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <select
                            aria-label="Trạng thái phản ánh"
                            disabled={!start && rep.status!=='da_hoan_thanh'}
                            value={rep.status}
                            onChange={(e) =>
                              updateCivicReportStatus(
                                rep.id,
                                e.target.value as CivicIssueStatus
                              )
                            }
                            className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900"
                          >
                            <option disabled value="moi_tiep_nhan">Mới tiếp nhận</option>
                            <option value="tdp_dang_xu_ly">Tổ dân phố đang xử lý</option>
                            <option value="da_chuyen_phuong">Đã chuyển phường</option>
                            <option value="da_hoan_thanh">Đã hoàn thành</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => deleteCivicReport(rep.id)}
                            className="p-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                            title="Xóa phản ánh"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar for Table 1 */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            {filteredReports.length === 0
              ? '0 kết quả'
              : `Hiển thị ${(safeReportPage - 1) * PAGE_SIZE + 1}–${Math.min(
                  safeReportPage * PAGE_SIZE,
                  filteredReports.length
                )} / ${filteredReports.length} phản ánh`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeReportPage <= 1}
              onClick={() => setReportPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white disabled:opacity-40 font-bold flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>
            <span className="font-bold px-2">
              Trang {safeReportPage}/{totalReportPages}
            </span>
            <button
              type="button"
              disabled={safeReportPage >= totalReportPages}
              onClick={() => setReportPage((p) => Math.min(totalReportPages, p + 1))}
              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white disabled:opacity-40 font-bold flex items-center gap-1 cursor-pointer"
            >
              <span>Sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* TABLE 2: ZALO / SMS / CALL TDP CONNECTION REQUESTS WITH TIMESTAMP LOGS & PAGINATION */}
      <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Bảng Nhật ký Yêu cầu kết nối Zalo / SMS / Gọi Tổ dân phố tại {selectedWard.name}
            </h2>
            <p className="text-xs text-slate-500">
              {pendingTdpCount} yêu cầu đang chờ/đang hỗ trợ / {currentWardTdpRequests.length} tổng số · Mặc định ẩn mục đã hoàn thành và phân trang 10 dòng
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={tdpSearch}
              onChange={(e) => setTdpSearch(e.target.value)}
              placeholder="Tìm Tổ, người dân, thủ tục..."
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs text-slate-800 w-48 sm:w-56"
            />
            <button
              type="button"
              onClick={() => setHideDoneTdp((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                hideDoneTdp
                  ? 'bg-amber-50 text-amber-950 border-amber-300'
                  : 'bg-slate-900 text-white border-slate-900'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>
                {hideDoneTdp ? 'Bỏ bộ lọc (Hiện cả đã hoàn thành)' : 'Đang hiện tất cả (Ẩn đã xử lý)'}
              </span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-600 border-b border-slate-200">
                <th className="py-3 px-3.5">Ngày giờ kết nối &amp; Nhật ký</th>
                <th className="py-3 px-3.5">Kênh &amp; Người tiếp nhận</th>
                <th className="py-3 px-3.5">Loại hỗ trợ &amp; Thủ tục</th>
                <th className="py-3 px-3.5">Thông tin công dân &amp; Ghi chú</th>
                <th className="py-3 px-3.5 text-right">Trạng thái &amp; Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedTdpRequests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Chưa có yêu cầu kết nối chưa xử lý nào khớp bộ lọc tại {selectedWard.name}.
                    {hideDoneTdp && currentWardTdpRequests.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setHideDoneTdp(false)}
                        className="ml-2 font-bold text-[#163a5f] underline cursor-pointer"
                      >
                        Bỏ bộ lọc để xem cả yêu cầu đã hoàn thành
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                pagedTdpRequests.map((req) => {
                  const logs =
                    req.statusLogs && req.statusLogs.length > 0
                      ? req.statusLogs
                      : [
                          {
                            status: req.status,
                            label: `Kết nối ${req.channel.toUpperCase()} tới ${req.groupName}`,
                            timestamp: req.createdAt
                          }
                        ];
                  const isExpanded = expandedTdpLogsId === req.id;

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/80 align-top">
                      <td className="py-3 px-3.5 whitespace-nowrap space-y-1">
                        <div className="font-mono font-bold text-slate-800 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#0068ff]" />
                          <span>{formatTimestamp(req.createdAt)}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          Cập nhật: {formatTimestamp(req.updatedAt || req.createdAt)}
                        </div>
                        <button
                          type="button"
                          onClick={() => setExpandedTdpLogsId(isExpanded ? null : req.id)}
                          className="text-[11px] font-bold text-blue-700 hover:underline flex items-center gap-1 cursor-pointer pt-0.5"
                        >
                          <History className="w-3 h-3" />
                          <span>{isExpanded ? 'Ẩn nhật ký' : `Xem nhật ký (${logs.length})`}</span>
                        </button>
                        {isExpanded && (
                          <div className="mt-1.5 p-2 rounded-xl bg-slate-100 border border-slate-200 space-y-1 max-w-[230px] whitespace-normal">
                            {logs.map((entry, idx) => (
                              <div key={idx} className="text-[10px] text-slate-700 leading-snug">
                                <span className="font-mono text-slate-500 block">
                                  {formatTimestamp(entry.timestamp)}
                                </span>
                                <strong>{entry.label}</strong>
                                {entry.note ? ` · ${entry.note}` : ''}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3.5 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded font-black uppercase text-[10px] inline-flex items-center gap-1 ${
                              req.channel === 'zalo'
                                ? 'bg-[#0068ff] text-white'
                                : req.channel === 'sms'
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-[#163a5f] text-white'
                            }`}
                          >
                            {req.channel === 'zalo' ? (
                              <MessageCircle className="w-3 h-3" />
                            ) : req.channel === 'sms' ? (
                              <MessageSquare className="w-3 h-3" />
                            ) : (
                              <Phone className="w-3 h-3" />
                            )}
                            <span>{req.channel}</span>
                          </span>
                          <span className="font-black text-slate-900">{req.groupName}</span>
                        </div>
                        {(req.recipientName || req.recipientPhone) && (
                          <div className="text-[11px] text-slate-700">
                            Người nhận:{' '}
                            <strong>
                              {req.recipientRole === 'digital' ? 'Tổ CNSCĐ ' : 'Tổ trưởng '}
                              {req.recipientName || ''}
                            </strong>
                            {req.recipientPhone ? ` (${req.recipientPhone})` : ''}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3.5 max-w-xs space-y-1">
                        <div className="font-bold text-slate-900">{req.supportType}</div>
                        {req.serviceName && (
                          <div className="text-[11px] text-blue-800 font-semibold">
                            Thủ tục: {req.serviceName}
                          </div>
                        )}
                        {req.missingDocsSummary && (
                          <div className="text-[11px] text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            Thiếu: {req.missingDocsSummary}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3.5 max-w-xs text-slate-700">
                        {req.citizenNote}
                      </td>

                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <select
                            value={req.status}
                            onChange={(e) =>
                              updateTdpRequestStatus(
                                req.id,
                                e.target.value as TdpSupportRequest['status']
                              )
                            }
                            className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-800 text-xs"
                          >
                            <option value="da_gui">Đã gửi</option>
                            <option value="dang_ho_tro">Đang hỗ trợ</option>
                            <option value="hoan_thanh">Hoàn thành</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => deleteTdpRequest(req.id)}
                            className="p-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                            title="Xóa yêu cầu"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar for Table 2 */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            {filteredTdpRequests.length === 0
              ? '0 kết quả'
              : `Hiển thị ${(safeTdpPage - 1) * PAGE_SIZE + 1}–${Math.min(
                  safeTdpPage * PAGE_SIZE,
                  filteredTdpRequests.length
                )} / ${filteredTdpRequests.length} yêu cầu`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeTdpPage <= 1}
              onClick={() => setTdpPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white disabled:opacity-40 font-bold flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>
            <span className="font-bold px-2">
              Trang {safeTdpPage}/{totalTdpPages}
            </span>
            <button
              type="button"
              disabled={safeTdpPage >= totalTdpPages}
              onClick={() => setTdpPage((p) => Math.min(totalTdpPages, p + 1))}
              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white disabled:opacity-40 font-bold flex items-center gap-1 cursor-pointer"
            >
              <span>Sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Photo Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-3xl max-h-[85vh]">
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-10 right-0 p-2 rounded-full bg-white text-slate-900 cursor-pointer"
              aria-label="Đóng ảnh"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxImage}
              alt="Ảnh phóng to"
              className="max-h-[80vh] rounded-2xl border-2 border-white shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
