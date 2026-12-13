import React, { useRef, useState } from 'react';
import { Megaphone, Pause, Play, ChevronRight, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { statusNames, type Ticket } from '../context/wardSync';

const date = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
function Entry({ item }: { item: Ticket }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="font-semibold text-gov-navy break-words">
        {item.summary || 'Phản ánh dân sinh'}
      </span>
      <time className="text-slate-600 text-sm" dateTime={item.created}>
        {date.format(new Date(item.created))}
      </time>
      <span
        className={
          'rounded-full px-3 py-1 text-xs font-medium ' +
          (item.status === 'da_hoan_thanh'
            ? 'bg-emerald-50 text-emerald-800'
            : 'bg-sky-50 text-sky-900')
        }
      >
        {statusNames[item.status]}
      </span>
    </span>
  );
}
export function KioskNews() {
  const { selectedWard, publicTickets, syncMessage } = useApp();
  const items = publicTickets.filter(
    (t) => t.ward === selectedWard.id && Number.isFinite(Date.parse(t.created)),
  );
  const latest = items.slice(0, 10);
  const dialog = useRef<HTMLDialogElement>(null);
  const [paused, pause] = useState(false);
  const [count, show] = useState(20);
  if (!items.length)
    return (
      <div className="text-center py-2 text-gov-navy">
        <h2 className="text-lg font-semibold">
          Kính chào Bác! Bác muốn làm gì hôm nay?
        </h2>
        <p className="text-xs text-slate-600">
          {syncMessage || 'Chưa có phản ánh tại ' + selectedWard.name + '.'}
        </p>
      </div>
    );
  return (
    <section
      aria-label="Phản ánh mới nhất"
      className="flex items-center bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden"
    >
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="Xem thêm phản ánh của người dân"
        className="flex flex-1 min-w-0 items-center text-left focus-visible:outline-offset-[-3px]"
        onClick={() => {
          show(20);
          dialog.current?.showModal();
          dialog.current?.scrollTo(0,0);
        }}
      >
        <span className="bg-gov-navy text-white p-3 sm:px-5 self-stretch flex items-center gap-2 text-sm font-semibold">
          <Megaphone className="text-amber-400" size={21} />
          <span className="hidden sm:inline">Phản ánh mới</span>
        </span>
        <span
          className="news-window flex-1 overflow-hidden py-4 text-sm sm:text-base"
          aria-hidden="true"
        >
          <span
            className="news-track flex w-max min-w-[200%] whitespace-nowrap"
            style={{
              animationDuration:
                Math.max(
                  16,
                  latest.reduce(
                    (s, t) => s + 8 + (t.summary?.length || 0) / 7,
                    0,
                  ),
                ) + 's',
              animationPlayState: paused ? 'paused' : undefined,
            }}
          >
            {[0, 1].map((copy) => (
              <span key={copy} className="flex grow justify-start">
                {latest.map((t) => (
                  <span key={t.id} className="flex items-center px-5 gap-4">
                    <Entry item={t} />
                    <span className="text-amber-500">◆</span>
                  </span>
                ))}
              </span>
            ))}
          </span>
        </span>
        <span className="flex items-center text-gov-navy text-xs font-semibold px-2 shrink-0">
          Xem thêm
          <ChevronRight size={16} />
        </span>
      </button>
      <button
        type="button"
        className="motion-reduce:hidden p-3 text-gov-navy border-l border-slate-200"
        aria-label={paused ? 'Chạy tiếp' : 'Tạm dừng'}
        onClick={() => pause(!paused)}
      >
        {paused ? <Play size={17} /> : <Pause size={17} />}
      </button>
      <dialog
        ref={dialog}
        className="m-auto rounded-2xl w-[94vw] max-w-3xl max-h-[80dvh] backdrop:bg-slate-950/50 text-slate-800"
      >
        <div className="sticky top-0 flex justify-between items-center bg-gov-navy text-white px-5 py-3">
          <h2 className="font-semibold">Phản ánh · {selectedWard.name}</h2>
          <button
            aria-label="Đóng danh sách"
            onClick={() => dialog.current?.close()}
            className="p-2"
          >
            <X size={20} />
          </button>
        </div>
        {syncMessage && <p className="p-3 text-xs">{syncMessage}</p>}
        <ol className="divide-y divide-slate-100 px-5">
          {items.slice(0, count).map((t) => (
            <li className="py-3 text-sm" key={t.id}>
              <Entry item={t} />
              <small className="block break-all text-slate-500 mt-1">
                Mã {t.id}
              </small>
            </li>
          ))}
        </ol>
        {count < items.length && (
          <button
            className="block mx-auto my-3 rounded-xl bg-gov-navy text-white py-2 px-4"
            onClick={() => show(count + 20)}
          >
            Xem thêm phản ánh
          </button>
        )}
      </dialog>
    </section>
  );
}
