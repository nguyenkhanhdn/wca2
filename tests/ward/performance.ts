import assert from 'node:assert/strict';
import { aggregate, timing } from '../../src/components/ReportPerformance';
import type { CivicIssueReport } from '../../src/types';
const at = (h: number) => new Date(h * 3600000).toISOString();
const event = (action: string, h: number, actorId = 'A') => ({
  action,
  actorId,
  actor: actorId,
  timestamp: at(h),
  label: action,
  status: action,
});
const initial = event('received', 0);
const start = event('start', 2);
const close = event('da_hoan_thanh', 5, 'B');
function item(
  statusLogs: CivicIssueReport['statusLogs'],
  status = 'moi_tiep_nhan',
) {
  const report = {
    statusLogs,
    status,
    createdAt: at(0),
    groupId: 'g',
  } as CivicIssueReport;
  return { report, ...timing(report) };
}
const reopened = item([initial, start, close, event('tdp_dang_xu_ly', 6)]);
assert.equal(reopened.work, undefined);
const finished = item(
  [...reopened.report.statusLogs!, event('da_hoan_thanh', 9, 'B')],
  'da_hoan_thanh',
);
assert.equal(finished.work, 7 * 3600000);
const [totals, staff] = aggregate(
  [finished, item([]), item([initial])],
  10 * 3600000,
  2 * 3600000,
);
assert.equal(totals[1][4], 1);
assert.equal(totals[1][7], '1/2 (50%)');
assert.equal(staff[1][1], 1);
assert.equal(staff[1][5], 0);
assert.equal(staff[2][5], 1);
