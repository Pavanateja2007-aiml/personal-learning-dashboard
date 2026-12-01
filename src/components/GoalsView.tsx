import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Circle, Flame, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { GoalCadence, MilestoneType } from '../types';
import { computeDashboardSummary } from '../utils/analytics';
import { generateSafeId } from '../utils/validation';

const CADENCES: GoalCadence[] = ['Daily', 'Weekly', 'Monthly', 'Yearly'];
const MILESTONE_TYPES: MilestoneType[] = ['Project', 'Research', 'Career'];

export const GoalsView: React.FC = () => {
  const {
    records,
    projects,
    goals,
    milestones,
    saveGoal,
    deleteGoal,
    saveMilestone,
    deleteMilestone,
    todayIso,
    pushToast,
  } = useWorkspace();

  const summary = useMemo(
    () => computeDashboardSummary(records, projects, todayIso),
    [records, projects, todayIso]
  );

  // Goal form
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCadence, setGoalCadence] = useState<GoalCadence>('Weekly');
  const [goalTarget, setGoalTarget] = useState('10');
  const [goalUnit, setGoalUnit] = useState('hours');
  const [goalSubject, setGoalSubject] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');

  // Milestone form
  const [msTitle, setMsTitle] = useState('');
  const [msType, setMsType] = useState<MilestoneType>('Research');
  const [msDesc, setMsDesc] = useState('');
  const [msDate, setMsDate] = useState('');

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetVal = Number(goalTarget);
    if (!goalTitle.trim() || !Number.isFinite(targetVal) || targetVal <= 0) {
      pushToast('error', 'Enter a valid goal title and positive target number.');
      return;
    }
    await saveGoal(
      {
        id: generateSafeId('goal'),
        cadence: goalCadence,
        title: goalTitle.trim(),
        targetValue: targetVal,
        currentValue: 0,
        unit: goalUnit.trim() || 'hours',
        subjectFilter: goalSubject.trim(),
        deadline: goalDeadline,
        completed: false,
      },
      true
    );
    setGoalTitle('');
    setGoalSubject('');
    setGoalDeadline('');
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) {
      pushToast('error', 'Enter a milestone title.');
      return;
    }
    await saveMilestone(
      {
        id: generateSafeId('ms'),
        type: msType,
        title: msTitle.trim(),
        description: msDesc.trim(),
        targetDate: msDate,
        achieved: false,
        achievedAt: '',
      },
      true
    );
    setMsTitle('');
    setMsDesc('');
    setMsDate('');
  };

  // Real earned achievements derived purely from actual saved database records
  const achievements = useMemo(
    () => [
      {
        id: 'first-record',
        title: 'First Signal',
        requirement: 'Log your first AI/ML learning record',
        unlocked: summary.topicsStudied >= 1,
      },
      {
        id: 'ten-hours',
        title: 'Deep Focus (10h)',
        requirement: 'Accumulate 10 total learning hours',
        unlocked: summary.totalHours >= 10,
      },
      {
        id: 'seven-streak',
        title: '7-Day Momentum',
        requirement: 'Maintain a 7-day learning streak',
        unlocked: summary.longestStreakDays >= 7,
      },
      {
        id: 'first-project',
        title: 'Builder Proof',
        requirement: 'Complete your first AI/ML portfolio project',
        unlocked: summary.projectsCompleted >= 1,
      },
      {
        id: 'fifty-hours',
        title: '50-Hour Practitioner',
        requirement: 'Accumulate 50 total learning hours',
        unlocked: summary.totalHours >= 50,
      },
      {
        id: 'milestone-unlocked',
        title: 'Frontier Milestone',
        requirement: 'Achieve a Project, Research, or Career milestone',
        unlocked: milestones.some((m) => m.achieved),
      },
    ],
    [summary, milestones]
  );

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-[#202020]">
        <h1 className="text-2xl font-bold text-[#F5F5F5]">Goals & Milestones</h1>
        <p className="text-sm text-[#A0A0A0] mt-1">
          Set daily, weekly, monthly, and yearly targets alongside project and research milestones.
        </p>
      </div>

      {/* Streak & Achievements overview */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-[#151515] border border-[#242424] rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center gap-2 text-[#76FF03]">
            <Flame className="w-4 h-4" />
            <h2 className="text-sm font-semibold text-[#F5F5F5]">Streak Tracker</h2>
          </div>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div>
              <p className="text-xs text-[#A0A0A0]">Current Streak</p>
              <p className="font-mono tabular-nums text-3xl font-bold text-[#76FF03] mt-1">
                {summary.currentStreakDays}d
              </p>
            </div>
            <div>
              <p className="text-xs text-[#A0A0A0]">Longest Streak</p>
              <p className="font-mono tabular-nums text-3xl font-bold text-[#F5F5F5] mt-1">
                {summary.longestStreakDays}d
              </p>
            </div>
          </div>
          <p className="text-xs text-[#A0A0A0]">
            Active learning days logged: <span className="font-mono text-[#F5F5F5]">{summary.activeLearningDays}</span>
          </p>
        </div>

        <div className="lg:col-span-8 bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#76FF03]" />
              <h2 className="text-sm font-semibold text-[#F5F5F5]">Mastery Achievements</h2>
            </div>
            <span className="font-mono tabular-nums text-xs text-[#A0A0A0]">
              {achievements.filter((a) => a.unlocked).length}/{achievements.length} unlocked
            </span>
          </div>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-3 rounded-lg border ${
                  ach.unlocked
                    ? 'bg-[#181818] border-[#76FF03]/45'
                    : 'bg-[#101010] border-[#222222] opacity-70'
                }`}
              >
                <p className={`text-xs font-semibold ${ach.unlocked ? 'text-[#76FF03]' : 'text-[#A0A0A0]'}`}>
                  {ach.title}
                </p>
                <p className="text-[11px] text-[#A0A0A0] mt-1 leading-snug">{ach.requirement}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Targets section */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#F5F5F5]">Learning Targets</h2>
        <form
          onSubmit={handleAddGoal}
          className="bg-[#151515] border border-[#242424] rounded-xl p-4 grid sm:grid-cols-12 gap-3"
        >
          <select
            aria-label="Goal cadence"
            value={goalCadence}
            onChange={(e) => setGoalCadence(e.target.value as GoalCadence)}
            className="sm:col-span-2 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
          >
            {CADENCES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            aria-label="Goal title"
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            placeholder="Target title (e.g., Complete 12h of Deep Learning)"
            className="sm:col-span-4 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
          />
          <input
            type="number"
            aria-label="Target numeric value"
            min={1}
            value={goalTarget}
            onChange={(e) => setGoalTarget(e.target.value)}
            placeholder="Target"
            className="sm:col-span-2 px-3 py-2 text-xs font-mono rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
          />
          <input
            type="text"
            aria-label="Target unit"
            value={goalUnit}
            onChange={(e) => setGoalUnit(e.target.value)}
            placeholder="Unit (hours/topics)"
            className="sm:col-span-2 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
          />
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Goal</span>
          </button>
        </form>

        {goals.length === 0 ? (
          <div className="bg-[#151515] border border-[#242424] rounded-xl p-8 text-center text-xs text-[#A0A0A0]">
            No custom goals yet. Add a daily, weekly, monthly, or yearly study target above.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {goals.map((g) => {
              const pct = Math.min(100, Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100));
              return (
                <div
                  key={g.id}
                  className="bg-[#151515] border border-[#242424] rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-[#76FF03]">{g.cadence}</p>
                      <p className="text-sm font-semibold text-[#F5F5F5] mt-0.5">{g.title}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteGoal(g.id)}
                      aria-label={`Delete goal ${g.title}`}
                      className="p-1 text-[#666666] hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-[#E5E5E5]">
                        {g.currentValue} / {g.targetValue} {g.unit}
                      </span>
                      <span className="text-[#76FF03]">{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#222222] overflow-hidden">
                      <div className="h-full bg-[#76FF03]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          saveGoal(
                            {
                              ...g,
                              currentValue: Math.max(0, g.currentValue - 1),
                              completed: Math.max(0, g.currentValue - 1) >= g.targetValue,
                            },
                            false
                          )
                        }
                        className="px-2.5 py-1 text-xs font-mono rounded bg-[#101010] border border-[#282828] text-[#A0A0A0] hover:text-[#F5F5F5] cursor-pointer"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          saveGoal(
                            {
                              ...g,
                              currentValue: g.currentValue + 1,
                              completed: g.currentValue + 1 >= g.targetValue,
                            },
                            false
                          )
                        }
                        className="px-2.5 py-1 text-xs font-mono rounded bg-[#101010] border border-[#282828] text-[#76FF03] hover:border-[#76FF03]/50 cursor-pointer"
                      >
                        +1
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        saveGoal(
                          {
                            ...g,
                            completed: !g.completed,
                            currentValue: !g.completed ? g.targetValue : g.currentValue,
                          },
                          false
                        )
                      }
                      className="text-xs text-[#A0A0A0] hover:text-[#76FF03] cursor-pointer"
                    >
                      {g.completed ? 'Completed' : 'Mark Complete'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Milestones section */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#F5F5F5]">Project, Research & Career Milestones</h2>
        <form
          onSubmit={handleAddMilestone}
          className="bg-[#151515] border border-[#242424] rounded-xl p-4 grid sm:grid-cols-12 gap-3"
        >
          <select
            aria-label="Milestone type"
            value={msType}
            onChange={(e) => setMsType(e.target.value as MilestoneType)}
            className="sm:col-span-2 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
          >
            {MILESTONE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            type="text"
            aria-label="Milestone title"
            value={msTitle}
            onChange={(e) => setMsTitle(e.target.value)}
            placeholder="Milestone (e.g., Reproduce LoRA paper & publish benchmarks)"
            className="sm:col-span-4 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
          />
          <input
            type="text"
            aria-label="Milestone description"
            value={msDesc}
            onChange={(e) => setMsDesc(e.target.value)}
            placeholder="Criteria / notes (optional)"
            className="sm:col-span-3 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
          />
          <input
            type="date"
            aria-label="Milestone target date"
            value={msDate}
            onChange={(e) => setMsDate(e.target.value)}
            className="sm:col-span-1 px-2 py-2 text-xs font-mono rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
          />
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Milestone</span>
          </button>
        </form>

        {milestones.length === 0 ? (
          <div className="bg-[#151515] border border-[#242424] rounded-xl p-8 text-center text-xs text-[#A0A0A0]">
            No milestones added yet. Define your career, project, or paper milestones above.
          </div>
        ) : (
          <div className="bg-[#151515] border border-[#242424] rounded-xl divide-y divide-[#202020]">
            {milestones.map((m) => (
              <div key={m.id} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      saveMilestone(
                        {
                          ...m,
                          achieved: !m.achieved,
                          achievedAt: !m.achieved ? todayIso : '',
                        },
                        false
                      )
                    }
                    aria-label={`Toggle milestone ${m.title}`}
                    className="mt-0.5 text-[#76FF03] cursor-pointer shrink-0"
                  >
                    {m.achieved ? (
                      <CheckCircle2 className="w-4 h-4 text-[#76FF03]" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#666666]" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        m.achieved ? 'text-[#A0A0A0] line-through' : 'text-[#F5F5F5]'
                      }`}
                    >
                      {m.title}
                    </p>
                    <p className="text-xs text-[#A0A0A0] mt-0.5">
                      <span>{m.type}</span>
                      {m.targetDate && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="font-mono">Target {m.targetDate}</span>
                        </>
                      )}
                      {m.description && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{m.description}</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteMilestone(m.id)}
                  aria-label={`Delete milestone ${m.title}`}
                  className="p-1.5 text-[#666666] hover:text-red-400 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
