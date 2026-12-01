import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, PlusCircle } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  computeDashboardSummary,
  computeSubjectDistribution,
  computeWeeklyBars,
  computeYearlyHeatmap,
} from '../utils/analytics';

const DONUT_COLORS = ['#76FF03', '#A3FF12', '#52B700', '#D4FF7A', '#3B8200', '#8C8C8C', '#525252'];

const HEATMAP_LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-[#171717] border-[#222222]',
  1: 'bg-[#76FF03]/20 border-[#76FF03]/30',
  2: 'bg-[#76FF03]/45 border-[#76FF03]/50',
  3: 'bg-[#76FF03]/75 border-[#76FF03]/80',
  4: 'bg-[#76FF03] border-[#A3FF12]',
};

export const DashboardOverview: React.FC = () => {
  const {
    records,
    projects,
    profile,
    todayIso,
    loadingData,
    setActiveSection,
    setEditingRecord,
  } = useWorkspace();

  const summary = useMemo(
    () => computeDashboardSummary(records, projects, todayIso),
    [records, projects, todayIso]
  );

  const heatmapDays = useMemo(
    () => computeYearlyHeatmap(records, todayIso, 364),
    [records, todayIso]
  );

  const heatmapWeeks = useMemo(() => {
    const weeks: typeof heatmapDays[] = [];
    for (let i = 0; i < heatmapDays.length; i += 7) {
      weeks.push(heatmapDays.slice(i, i + 7));
    }
    return weeks;
  }, [heatmapDays]);

  const weeklyBars = useMemo(() => computeWeeklyBars(records, todayIso), [records, todayIso]);
  const distribution = useMemo(() => computeSubjectDistribution(records), [records]);

  const recentRecords = useMemo(
    () => [...records].sort((a, b) => b.dateStudied.localeCompare(a.dateStudied)).slice(0, 6),
    [records]
  );

  const currentFocusSubjects = useMemo(() => {
    const map = new Map<string, { studied: number; completed: number; minutes: number }>();
    for (const r of records) {
      const key = r.subjectName.trim() || 'General';
      const cur = map.get(key) ?? { studied: 0, completed: 0, minutes: 0 };
      cur.studied += 1;
      if (r.completionStatus === 'Completed') cur.completed += 1;
      cur.minutes += Number(r.durationMinutes) || 0;
      map.set(key, cur);
    }
    return Array.from(map.entries())
      .map(([subject, s]) => ({
        subject,
        studied: s.studied,
        completed: s.completed,
        hours: Math.round((s.minutes / 60) * 10) / 10,
        percent: s.studied > 0 ? Math.round((s.completed / s.studied) * 100) : 0,
      }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 5);
  }, [records]);

  const dailyTarget = profile?.dailyGoalMinutes ?? 60;
  const weeklyTarget = profile?.weeklyGoalHours ?? 7;
  const dailyPct = dailyTarget > 0 ? Math.min(100, Math.round((summary.todayMinutes / dailyTarget) * 100)) : 0;
  const weeklyPct = weeklyTarget > 0 ? Math.min(100, Math.round((summary.thisWeekHours / weeklyTarget) * 100)) : 0;

  const statCards = [
    { label: 'Total Learning Hours', value: `${summary.totalHours}h`, highlight: true },
    { label: 'Topics Studied', value: String(summary.topicsStudied), highlight: false },
    { label: 'Topics Completed', value: String(summary.topicsCompleted), highlight: false },
    { label: 'Active Learning Days', value: String(summary.activeLearningDays), highlight: false },
    { label: 'Subjects in Progress', value: String(summary.subjectsInProgress), highlight: false },
    { label: 'Projects Completed', value: String(summary.projectsCompleted), highlight: false },
  ];

  if (loadingData) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-16 bg-[#151515] rounded-xl border border-[#242424]" />
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-24 bg-[#151515] rounded-xl border border-[#242424]" />
          ))}
        </div>
        <div className="h-52 bg-[#151515] rounded-xl border border-[#242424]" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#202020]">
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-[#76FF03]">LEARN · PRACTICE · BUILD · MASTER</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F5F5F5]">
            Welcome to Your AI/ML Mastery Journey
          </h1>
          <p className="text-sm text-[#A0A0A0]">
            Every concept you learn brings you closer to mastery.
          </p>
        </div>

        <div className="flex items-center gap-6 text-xs text-[#A0A0A0] shrink-0">
          <div>
            <p className="text-[#A0A0A0]">Current Streak</p>
            <p className="font-mono tabular-nums text-base font-semibold text-[#76FF03] mt-0.5">
              {summary.currentStreakDays} {summary.currentStreakDays === 1 ? 'day' : 'days'}
            </p>
          </div>
          <div className="h-8 w-px bg-[#242424]" aria-hidden="true" />
          <div>
            <p className="text-[#A0A0A0]">Longest Streak</p>
            <p className="font-mono tabular-nums text-base font-semibold text-[#F5F5F5] mt-0.5">
              {summary.longestStreakDays} {summary.longestStreakDays === 1 ? 'day' : 'days'}
            </p>
          </div>
        </div>
      </section>

      {/* 6 Summary Statistic Cards */}
      <section aria-label="Learning summary statistics" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="bg-[#151515] border border-[#242424] rounded-xl p-4 flex flex-col justify-between min-h-[100px]"
          >
            <p className="text-xs text-[#A0A0A0] leading-snug">{card.label}</p>
            <p
              className={`font-mono tabular-nums text-2xl font-semibold mt-3 ${
                card.highlight ? 'text-[#76FF03]' : 'text-[#F5F5F5]'
              }`}
            >
              {card.value}
            </p>
          </div>
        ))}
      </section>

      {/* A. Learning Activity Graph (GitHub-style 52-week Heatmap) */}
      <section className="bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#F5F5F5]">Learning Activity Graph</h2>
            <p className="text-xs text-[#A0A0A0] mt-0.5">
              Daily recorded study intensity across the past 52 weeks ({summary.activeLearningDays} active days)
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#A0A0A0]">
            <span>Less</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className={`w-3 h-3 rounded-[3px] border inline-block ${HEATMAP_LEVEL_CLASSES[lvl]}`}
                aria-hidden="true"
              />
            ))}
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-1 min-w-max" data-testid="activity-heatmap">
            {heatmapWeeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1">
                {week.map((day) => (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.minutes} min (${day.count} ${day.count === 1 ? 'session' : 'sessions'})`}
                    className={`w-3 h-3 rounded-[2px] border ${HEATMAP_LEVEL_CLASSES[day.level]}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* B. Weekly Learning Analytics + C. Knowledge Distribution */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#F5F5F5]">Weekly Learning Analytics</h2>
              <p className="text-xs text-[#A0A0A0] mt-0.5">Hours studied per day over the last 7 days</p>
            </div>
            <span className="font-mono tabular-nums text-xs text-[#76FF03]">
              {summary.thisWeekHours}h this week
            </span>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyBars} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="dayLabel"
                  stroke="#666666"
                  tick={{ fill: '#A0A0A0', fontSize: 12, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#242424' }}
                  tickLine={false}
                />
                <YAxis
                  stroke="#666666"
                  tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={true}
                />
                <Tooltip
                  cursor={{ fill: '#1E1E1E' }}
                  contentStyle={{
                    backgroundColor: '#101010',
                    borderColor: '#2E2E2E',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F5F5F5',
                  }}
                  formatter={(value: unknown) => [`${value} hrs`, 'Study Time']}
                />
                <Bar dataKey="hours" fill="#76FF03" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#151515] border border-[#242424] rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#F5F5F5]">Knowledge Distribution</h2>
            <p className="text-xs text-[#A0A0A0] mt-0.5">Share of study hours across subjects</p>
          </div>

          {distribution.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 space-y-3">
              <p className="text-sm text-[#A0A0A0]">No study sessions logged yet.</p>
              <button
                type="button"
                onClick={() => {
                  setEditingRecord(null);
                  setActiveSection('add-learning');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] transition-colors cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Log First Study Session</span>
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4 items-center">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distribution}
                      dataKey="hours"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={2}
                      stroke="#151515"
                      strokeWidth={2}
                    >
                      {distribution.map((slice, idx) => (
                        <Cell key={slice.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#101010',
                        borderColor: '#2E2E2E',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#F5F5F5',
                      }}
                      formatter={(value: unknown) => [`${value}h`, 'Hours']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5">
                {distribution.slice(0, 6).map((slice, idx) => (
                  <div key={slice.name} className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                        aria-hidden="true"
                      />
                      <span className="text-[#E5E5E5] truncate">{slice.name}</span>
                    </div>
                    <span className="font-mono tabular-nums text-[#A0A0A0] shrink-0">
                      {slice.hours}h · {slice.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* D. Recent Learning Activities + E. Current Focus + F. Learning Goals */}
      <section className="grid lg:grid-cols-12 gap-6">
        {/* D. Recent Learning Activities */}
        <div className="lg:col-span-7 bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#F5F5F5]">Recent Learning Activities</h2>
              <p className="text-xs text-[#A0A0A0] mt-0.5">Latest topics saved to your knowledge log</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('my-learning')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#76FF03] hover:text-[#A3FF12] cursor-pointer"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentRecords.length === 0 ? (
            <div className="py-10 text-center space-y-3 border-t border-[#202020]">
              <p className="text-sm text-[#A0A0A0]">
                Your timeline is empty. Record your first study topic to populate your dashboard.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingRecord(null);
                  setActiveSection('add-learning');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1E1E1E] text-[#F5F5F5] border border-[#2E2E2E] hover:border-[#76FF03]/50 transition-colors cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5 text-[#76FF03]" />
                <span>Record Your Learning</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#202020]">
              {recentRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F5F5F5] truncate">{rec.title}</p>
                    <p className="text-xs text-[#A0A0A0] mt-0.5 flex flex-wrap items-center gap-x-2">
                      <span>{rec.subjectName}</span>
                      {rec.subcategoryName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{rec.subcategoryName}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{rec.dateStudied}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs shrink-0 font-mono tabular-nums">
                    <span className="text-[#E5E5E5]">{rec.durationMinutes}m</span>
                    <span className="text-[#A0A0A0]">L{rec.understandingLevel}/5</span>
                    <span
                      className={
                        rec.completionStatus === 'Completed'
                          ? 'text-[#76FF03]'
                          : rec.completionStatus === 'Needs Revision'
                            ? 'text-amber-400'
                            : 'text-[#A0A0A0]'
                      }
                    >
                      {rec.completionStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* E. Current Learning Focus + F. Learning Goals */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F5F5F5]">Learning Goals</h2>
              <button
                type="button"
                onClick={() => setActiveSection('goals')}
                className="text-xs text-[#76FF03] hover:text-[#A3FF12] cursor-pointer"
              >
                Manage Targets
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#E5E5E5]">Daily Target</span>
                  <span className="font-mono tabular-nums text-[#A0A0A0]">
                    <span className="text-[#76FF03]">{summary.todayMinutes}m</span> / {dailyTarget}m ({dailyPct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#222222] overflow-hidden">
                  <div
                    className="h-full bg-[#76FF03] transition-all duration-300"
                    style={{ width: `${dailyPct}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#E5E5E5]">Weekly Target</span>
                  <span className="font-mono tabular-nums text-[#A0A0A0]">
                    <span className="text-[#A3FF12]">{summary.thisWeekHours}h</span> / {weeklyTarget}h ({weeklyPct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#222222] overflow-hidden">
                  <div
                    className="h-full bg-[#A3FF12] transition-all duration-300"
                    style={{ width: `${weeklyPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F5F5F5]">Current Learning Focus</h2>
              <button
                type="button"
                onClick={() => setActiveSection('knowledge-library')}
                className="text-xs text-[#76FF03] hover:text-[#A3FF12] cursor-pointer"
              >
                Library
              </button>
            </div>

            {currentFocusSubjects.length === 0 ? (
              <p className="text-xs text-[#A0A0A0]">
                Active subjects and completion ratios will appear automatically once you log study records.
              </p>
            ) : (
              <div className="space-y-3.5">
                {currentFocusSubjects.map((item) => (
                  <div key={item.subject} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-[#F5F5F5] truncate">{item.subject}</span>
                      <span className="font-mono tabular-nums text-[#A0A0A0] shrink-0">
                        {item.completed}/{item.studied} done · {item.hours}h
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#222222] overflow-hidden">
                      <div
                        className="h-full bg-[#76FF03]"
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
