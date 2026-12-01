import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  addDaysIso,
  computeEffectiveRevisionStatus,
  computeMonthlyTrend,
  computeSubjectDistribution,
  recordsToCsv,
  roundHours,
} from '../utils/analytics';

const COLORS = ['#76FF03', '#A3FF12', '#52B700', '#D4FF7A', '#3B8200', '#8C8C8C'];

export const AnalyticsView: React.FC = () => {
  const { records, revisions, todayIso, pushToast } = useWorkspace();

  const [rangePreset, setRangePreset] = useState<'30d' | '90d' | '365d' | 'all'>('90d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const filteredRecords = useMemo(() => {
    let startIso = '';
    let endIso = customEnd || todayIso;

    if (customStart) {
      startIso = customStart;
    } else if (rangePreset === '30d') {
      startIso = addDaysIso(todayIso, -29);
    } else if (rangePreset === '90d') {
      startIso = addDaysIso(todayIso, -89);
    } else if (rangePreset === '365d') {
      startIso = addDaysIso(todayIso, -364);
    }

    return records.filter((r) => {
      if (startIso && r.dateStudied < startIso) return false;
      if (endIso && r.dateStudied > endIso) return false;
      return true;
    });
  }, [records, rangePreset, customStart, customEnd, todayIso]);

  const totalHours = useMemo(
    () => roundHours(filteredRecords.reduce((s, r) => s + (Number(r.durationMinutes) || 0), 0)),
    [filteredRecords]
  );

  const yearlyHours = useMemo(() => {
    const yearStart = `${todayIso.slice(0, 4)}-01-01`;
    const mins = records
      .filter((r) => r.dateStudied >= yearStart)
      .reduce((s, r) => s + (Number(r.durationMinutes) || 0), 0);
    return roundHours(mins);
  }, [records, todayIso]);

  const completedCount = filteredRecords.filter((r) => r.completionStatus === 'Completed').length;
  const pendingCount = filteredRecords.length - completedCount;

  const consistencyPercent = useMemo(() => {
    const windowDays = rangePreset === '30d' ? 30 : rangePreset === '90d' ? 90 : 365;
    const active = new Set(filteredRecords.map((r) => r.dateStudied)).size;
    return Math.min(100, Math.round((active / windowDays) * 100));
  }, [filteredRecords, rangePreset]);

  const revisionStats = useMemo(() => {
    let completed = 0;
    let scheduled = 0;
    let overdue = 0;
    for (const rev of revisions) {
      const eff = computeEffectiveRevisionStatus(rev, todayIso);
      if (eff === 'Completed') completed += 1;
      else if (eff === 'Overdue') overdue += 1;
      else scheduled += 1;
    }
    return { completed, scheduled, overdue, total: revisions.length };
  }, [revisions, todayIso]);

  const dailySeries = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of filteredRecords) {
      map.set(r.dateStudied, (map.get(r.dateStudied) ?? 0) + (Number(r.durationMinutes) || 0));
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-30)
      .map(([date, mins]) => ({
        date: date.slice(5),
        hours: roundHours(mins),
      }));
  }, [filteredRecords]);

  const monthlyTrend = useMemo(
    () => computeMonthlyTrend(records, todayIso, 6),
    [records, todayIso]
  );

  const subjectDist = useMemo(
    () => computeSubjectDistribution(filteredRecords),
    [filteredRecords]
  );

  const skillProgression = useMemo(() => {
    const byDate = new Map<string, { sum: number; count: number }>();
    for (const r of filteredRecords) {
      const cur = byDate.get(r.dateStudied) ?? { sum: 0, count: 0 };
      cur.sum += r.understandingLevel;
      cur.count += 1;
      byDate.set(r.dateStudied, cur);
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-20)
      .map(([date, v]) => ({
        date: date.slice(5),
        avgLevel: Math.round((v.sum / v.count) * 10) / 10,
      }));
  }, [filteredRecords]);

  const statusData = [
    { name: 'Completed', value: completedCount },
    { name: 'Pending / Revision', value: pendingCount },
  ];

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) {
      pushToast('info', 'No learning records in the selected date range to export.');
      return;
    }
    const csv = recordsToCsv(filteredRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aiml-mastery-report-${todayIso}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('success', `Exported ${filteredRecords.length} records to CSV.`);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#202020]">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">Analytics & Reports</h1>
          <p className="text-sm text-[#A0A0A0] mt-1">
            Quantitative breakdown of study hours, consistency, subject balance, revisions, and skill depth.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#151515] border border-[#2C2C2C] text-[#F5F5F5] hover:border-[#76FF03]/50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#76FF03]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Export PDF Report</span>
          </button>
        </div>
      </div>

      {/* Date range filter bar */}
      <section className="bg-[#151515] border border-[#242424] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#101010] border border-[#242424]">
          {(
            [
              { id: '30d', label: '30 Days' },
              { id: '90d', label: '90 Days' },
              { id: '365d', label: '1 Year' },
              { id: 'all', label: 'All Time' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setRangePreset(p.id);
                setCustomStart('');
                setCustomEnd('');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                rangePreset === p.id && !customStart && !customEnd
                  ? 'bg-[#222222] text-[#76FF03]'
                  : 'text-[#A0A0A0] hover:text-[#F5F5F5]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="text-[#A0A0A0]">
            From
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="ml-2 px-2.5 py-1.5 font-mono rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            />
          </label>
          <label className="text-[#A0A0A0]">
            To
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="ml-2 px-2.5 py-1.5 font-mono rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            />
          </label>
        </div>
      </section>

      {/* Top Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[#151515] border border-[#242424] rounded-xl p-4">
          <p className="text-xs text-[#A0A0A0]">Period Study Hours</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#76FF03] mt-2">
            {totalHours}h
          </p>
        </div>
        <div className="bg-[#151515] border border-[#242424] rounded-xl p-4">
          <p className="text-xs text-[#A0A0A0]">Yearly Hours ({todayIso.slice(0, 4)})</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#F5F5F5] mt-2">
            {yearlyHours}h
          </p>
        </div>
        <div className="bg-[#151515] border border-[#242424] rounded-xl p-4">
          <p className="text-xs text-[#A0A0A0]">Learning Consistency</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#F5F5F5] mt-2">
            {consistencyPercent}%
          </p>
        </div>
        <div className="bg-[#151515] border border-[#242424] rounded-xl p-4">
          <p className="text-xs text-[#A0A0A0]">Completed vs Pending</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#F5F5F5] mt-2">
            {completedCount} / {pendingCount}
          </p>
        </div>
        <div className="bg-[#151515] border border-[#242424] rounded-xl p-4">
          <p className="text-xs text-[#A0A0A0]">Revisions Completed</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#A3FF12] mt-2">
            {revisionStats.completed}/{revisionStats.total}
          </p>
        </div>
      </section>

      {filteredRecords.length === 0 ? (
        <div className="bg-[#151515] border border-[#242424] rounded-xl p-12 text-center space-y-2">
          <p className="text-base font-semibold text-[#F5F5F5]">No analytics data in this period</p>
          <p className="text-sm text-[#A0A0A0]">
            Log learning sessions to populate daily hours, monthly trends, skill progression, and subject share charts.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Daily Learning Hours */}
          <section className="lg:col-span-6 bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F5F5F5]">Daily Learning Hours</h2>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySeries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222222" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: '#242424' }} tickLine={false} />
                  <YAxis tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#101010', borderColor: '#2E2E2E', borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="hours" fill="#76FF03" radius={[3, 3, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Monthly Trend */}
          <section className="lg:col-span-6 bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F5F5F5]">Monthly Learning Trend (6 Months)</h2>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222222" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: '#242424' }} tickLine={false} />
                  <YAxis tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#101010', borderColor: '#2E2E2E', borderRadius: 8, fontSize: 12 }} />
                  <Area type="monotone" dataKey="hours" stroke="#76FF03" fill="#76FF03" fillOpacity={0.18} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Skill Development Over Time */}
          <section className="lg:col-span-6 bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F5F5F5]">Skill Depth Over Time (Avg Understanding 1–5)</h2>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={skillProgression} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222222" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: '#242424' }} tickLine={false} />
                  <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#101010', borderColor: '#2E2E2E', borderRadius: 8, fontSize: 12 }} />
                  <Line type="monotone" dataKey="avgLevel" stroke="#A3FF12" strokeWidth={2} dot={{ r: 3, fill: '#76FF03' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Subject-wise Distribution + Completion Ratio */}
          <section className="lg:col-span-6 bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F5F5F5]">Subject Distribution & Completion Split</h2>
            <div className="grid sm:grid-cols-2 gap-4 items-center">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={subjectDist} dataKey="hours" nameKey="name" innerRadius={42} outerRadius={72} stroke="#151515" strokeWidth={2}>
                      {subjectDist.map((s, i) => (
                        <Cell key={s.name} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#101010', borderColor: '#2E2E2E', borderRadius: 8, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  {subjectDist.slice(0, 5).map((s, i) => (
                    <div key={s.name} className="flex items-center justify-between text-xs gap-2">
                      <span className="flex items-center gap-2 truncate text-[#E5E5E5]">
                        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <span className="truncate">{s.name}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[#A0A0A0]">{s.hours}h</span>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-[#222222] text-xs space-y-1">
                  {statusData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <span className="text-[#A0A0A0]">{item.name}</span>
                      <span className="font-mono tabular-nums text-[#F5F5F5]">{item.value} topics</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
