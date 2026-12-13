import React, { useEffect, useState } from 'react';
import type { CivicIssueReport, StatusLogEntry } from '../types';

const day = (ms: number) =>
  new Date(ms + 7 * 3600000).toISOString().slice(0, 10);
const duration = (ms: number) =>
  ms < 60000
    ? '< 1 phút'
    : ms < 3600000
      ? Math.floor(ms / 60000) + ' phút'
      : (ms / 3600000).toFixed(1) + ' giờ';
const median = (values: number[]) => {
  const a = values.sort((x, y) => x - y);
  return a.length
    ? duration(
        (a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) / 2,
      )
    : '—';
};
const ratio = (n: number, d: number) =>
  d ? n + '/' + d + ' (' + Math.round((n * 100) / d) + '%)' : '—';
export function timing(r: CivicIssueReport) {
  const logs = r.statusLogs || [];
  const start = logs.find((e) => e.action === 'start');
  const contact = logs.find((e) => e.action === 'contact');
  const done =
    r.status === 'da_hoan_thanh'
      ? logs
          .slice()
          .reverse()
          .find((e) => e.status === 'da_hoan_thanh')
      : undefined;
  const received = Date.parse(r.createdAt);
  const wait = start ? Date.parse(start.timestamp) - received : undefined;
  const work =
    start && done
      ? Date.parse(done.timestamp) - Date.parse(start.timestamp)
      : undefined;
  return {
    start,
    contact,
    done,
    received,
    wait,
    work,
    tracked: logs[0]?.action === 'received',
  };
}
type Item = ReturnType<typeof timing> & { report: CivicIssueReport };
function summary(name: string, items: Item[], now: number, limit: number) {
  const count = items.length;
  const closed = items.filter(
    (x) => x.report.status === 'da_hoan_thanh',
  ).length;
  const waits = items.flatMap((x) => (x.wait === undefined ? [] : [x.wait]));
  const work = items.flatMap((x) => (x.work === undefined ? [] : [x.work]));
  const late = items.filter(
    (x) =>
      x.tracked &&
      !x.start &&
      x.report.status !== 'da_hoan_thanh' &&
      now - x.received > limit,
  ).length;
  return [
    name,
    count,
    closed,
    count - closed,
    late,
    ratio(closed, count),
    ratio(items.filter((x) => x.contact).length, count),
    ratio(waits.filter((t) => t <= limit).length, waits.length + late),
    median(waits),
    median(work),
    work.length,
  ];
}
export function aggregate(items: Item[], now: number, limit: number) {
  const groups = new Map<string, Item[]>();
  const staff = new Map<
    string,
    { name: string; starts: number[]; contacts: number; closed: number }
  >();
  function officer(e: StatusLogEntry) {
    const key = e.actorId!;
    if (!staff.has(key))
      staff.set(key, {
        name: e.actor + ' · ' + key.slice(0, 6),
        starts: [],
        contacts: 0,
        closed: 0,
      });
    return staff.get(key)!;
  }
  for (const x of items) {
    const key = x.report.groupId || '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(x);
    if (x.start?.actorId) officer(x.start).starts.push(x.wait!);
    if (x.contact?.actorId) officer(x.contact).contacts++;
    if (x.done?.actorId) officer(x.done).closed++;
  }
  return [
    [
      [
        'Tổ dân phố',
        'Tổng',
        'Xong',
        'Còn mở',
        'Chờ quá hạn',
        'Hoàn thành',
        'Đã liên hệ',
        'Nhận đúng hạn',
        'Chờ nhận',
        'Xử lý',
        'Đủ hai mốc',
      ],
      summary('Tổng cộng', items, now, limit),
      ...Array.from(groups, ([id, list]) =>
        summary(
          id ? list[0].report.groupName || id : 'Chưa rõ tổ',
          list,
          now,
          limit,
        ),
      ),
    ],
    [
      [
        'Tài khoản · mã',
        'Nhận xử lý',
        'Nhận đúng hạn',
        'Chờ nhận',
        'Liên hệ',
        'Hoàn thành',
      ],
      ...Array.from(staff.values(), (s) => [
        s.name,
        s.starts.length,
        ratio(s.starts.filter((t) => t <= limit).length, s.starts.length),
        median(s.starts),
        s.contacts,
        s.closed,
      ]),
    ],
  ];
}

export function ReportPerformance({
  reports,
  ward,
}: {
  reports: CivicIssueReport[];
  ward: string;
}) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [hours, setHours] = useState(24);
  const [group, setGroup] = useState('');
  const groups = new Map(
    reports
      .filter((r) => r.groupId)
      .map((r) => [r.groupId, r.groupName || r.groupId]),
  );
  const items = reports
    .filter((r) => {
      const d = day(Date.parse(r.createdAt));
      return (
        (!from || d >= from) &&
        (!to || d <= to) &&
        (!group || group === r.groupId)
      );
    })
    .map((report) => ({ report, ...timing(report) }));
  const tables = aggregate(items, now, hours * 3600000);
  const titles = ['Theo tổ dân phố', 'Theo cán bộ thực hiện'];
  function download() {
    const rows = [
      [ward, from || 'Từ đầu', to || 'Hiện tại', hours + ' giờ'],
      ...tables.flatMap((table, i) => [[titles[i]], ...table, []]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map(
            (v) =>
              '"' +
              String(v)
                .replace(/^([\s]*[=+@-])/, "'$1")
                .replaceAll('"', '""') +
              '"',
          )
          .join(','),
      )
      .join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }),
    );
    a.download = 'phan-anh-' + day(now) + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <details className="rounded-2xl bg-white border border-slate-200 p-4 text-sm space-y-3">
      <summary className="cursor-pointer font-semibold text-gov-navy">
        Hiệu quả xử lý phản ánh · {ward}
      </summary>
      <div className="flex flex-wrap gap-3 items-end text-xs">
        <label>
          Từ ngày{' '}
          <input
            className="border rounded p-2"
            type="date"
            max={to}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          Đến ngày{' '}
          <input
            className="border rounded p-2"
            type="date"
            min={from}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <select
          aria-label="Lọc tổ dân phố"
          className="border rounded p-2 max-w-full"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        >
          <option value="">Tất cả tổ</option>
          {Array.from(groups, ([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <label>
          Hạn nhận{' '}
          <select
            className="border rounded p-2"
            value={hours}
            onChange={(e) => setHours(+e.target.value)}
          >
            {[1, 2, 4, 8, 12, 24, 48, 72].map((h) => (
              <option key={h} value={h}>
                {h} giờ
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={!items.length}
          className="bg-gov-navy text-white rounded-lg px-3 py-2 disabled:opacity-50"
          onClick={download}
        >
          Xuất báo cáo CSV
        </button>
      </div>
      {!items.length ? (
        <p>Không có phản ánh trong phạm vi đã chọn.</p>
      ) : (
        tables.map((table, i) => (
          <section key={i}>
            <h3 className="font-semibold mb-2">{titles[i]}</h3>
            {table.length === 1 ? (
              <p>Chưa có thao tác xác định được tài khoản.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs whitespace-nowrap text-right">
                  <thead className="bg-slate-100">
                    {table.slice(0, 1).map((row) => (
                      <tr key="head">
                        {row.map((v) => (
                          <th
                            key={v}
                            className="p-2 first:text-left font-medium"
                          >
                            {v}
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody>
                    {table.slice(1).map((row, j) => (
                      <tr key={j} className="border-b border-slate-100">
                        {row.map((v, k) => (
                          <td className="p-2 first:text-left" key={k}>
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))
      )}
      <p className="text-xs text-slate-600 leading-relaxed">
        Lọc theo ngày hệ thống nhận (giờ Việt Nam), tính liên tục cả ngoài giờ.
        Thời gian hiển thị là trung vị từ lúc gửi đến nhận xử lý và từ nhận đến
        hoàn thành, chỉ tính hồ sơ đủ mốc. Tỷ lệ nhận đúng hạn của tổ tính trên
        số đã nhận xử lý cộng số còn chờ quá hạn. Cán bộ chỉ tính trên lượt tự
        nhận. Mốc thiếu hiển thị “—”. Hồ sơ cũ chưa ghi nhận thao tác nhận không
        tính vào số chờ quá hạn. Nếu mở lại, tính từ lần nhận đầu đến lần hoàn
        thành cuối. Mỗi thao tác được ghi cho tài khoản thực hiện. Liên hệ do
        cán bộ xác nhận, chưa phản ánh mức hài lòng.
      </p>
    </details>
  );
}
