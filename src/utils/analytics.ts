import type {
  Category,
  LearningRecord,
  Project,
  RevisionItem,
  RoadmapStage,
  RoadmapTopic,
} from '../types';

export interface DashboardSummary {
  totalHours: number;
  topicsStudied: number;
  topicsCompleted: number;
  activeLearningDays: number;
  subjectsInProgress: number;
  projectsCompleted: number;
  currentStreakDays: number;
  longestStreakDays: number;
  todayMinutes: number;
  thisWeekHours: number;
}

export interface HeatmapDay {
  date: string;
  minutes: number;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface WeeklyBarPoint {
  date: string;
  dayLabel: string;
  hours: number;
  minutes: number;
}

export interface DistributionSlice {
  name: string;
  hours: number;
  minutes: number;
  count: number;
  percentage: number;
}

export interface CategoryProgress {
  categoryId: string;
  name: string;
  studiedCount: number;
  completedCount: number;
  hours: number;
  progressPercent: number;
}

export interface StageProgress {
  stageId: string;
  stageNumber: number;
  title: string;
  totalTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  needsRevisionTopics: number;
  progressPercent: number;
}

export function formatIsoDateLocal(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseIsoDateLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysIso(iso: string, delta: number): string {
  const dt = parseIsoDateLocal(iso);
  dt.setDate(dt.getDate() + delta);
  return formatIsoDateLocal(dt);
}

export function roundHours(minutes: number): number {
  return Math.round((minutes / 60) * 10) / 10;
}

export function computeStreaks(uniqueDatesAsc: string[], todayIso: string): {
  currentStreak: number;
  longestStreak: number;
} {
  if (uniqueDatesAsc.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const sorted = [...new Set(uniqueDatesAsc)].sort();
  let longest = 1;
  let run = 1;

  for (let i = 1; i < sorted.length; i++) {
    const expectedNext = addDaysIso(sorted[i - 1], 1);
    if (sorted[i] === expectedNext) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  const dateSet = new Set(sorted);
  let cursor = dateSet.has(todayIso) ? todayIso : addDaysIso(todayIso, -1);
  let current = 0;
  while (dateSet.has(cursor)) {
    current += 1;
    cursor = addDaysIso(cursor, -1);
  }

  return { currentStreak: current, longestStreak: longest };
}

export function computeDashboardSummary(
  records: LearningRecord[],
  projects: Project[],
  todayIso: string
): DashboardSummary {
  const totalMinutes = records.reduce((sum, r) => sum + (Number(r.durationMinutes) || 0), 0);
  const topicsStudied = records.length;
  const topicsCompleted = records.filter((r) => r.completionStatus === 'Completed').length;

  const uniqueDates = [...new Set(records.map((r) => r.dateStudied).filter(Boolean))];
  const activeLearningDays = uniqueDates.length;

  const inProgressSubjects = new Set(
    records
      .filter((r) => r.completionStatus !== 'Completed')
      .map((r) => r.subjectName.trim())
      .filter(Boolean)
  );

  const projectsCompleted = projects.filter((p) => p.status === 'Completed').length;
  const { currentStreak, longestStreak } = computeStreaks(uniqueDates, todayIso);

  const todayMinutes = records
    .filter((r) => r.dateStudied === todayIso)
    .reduce((sum, r) => sum + (Number(r.durationMinutes) || 0), 0);

  const weekStartIso = addDaysIso(todayIso, -6);
  const thisWeekMinutes = records
    .filter((r) => r.dateStudied >= weekStartIso && r.dateStudied <= todayIso)
    .reduce((sum, r) => sum + (Number(r.durationMinutes) || 0), 0);

  return {
    totalHours: roundHours(totalMinutes),
    topicsStudied,
    topicsCompleted,
    activeLearningDays,
    subjectsInProgress: inProgressSubjects.size,
    projectsCompleted,
    currentStreakDays: currentStreak,
    longestStreakDays: longestStreak,
    todayMinutes,
    thisWeekHours: roundHours(thisWeekMinutes),
  };
}

export function computeYearlyHeatmap(
  records: LearningRecord[],
  todayIso: string,
  totalDays = 364
): HeatmapDay[] {
  const byDate = new Map<string, { minutes: number; count: number }>();
  for (const r of records) {
    if (!r.dateStudied) continue;
    const prev = byDate.get(r.dateStudied) ?? { minutes: 0, count: 0 };
    byDate.set(r.dateStudied, {
      minutes: prev.minutes + (Number(r.durationMinutes) || 0),
      count: prev.count + 1,
    });
  }

  const days: HeatmapDay[] = [];
  for (let i = totalDays - 1; i >= 0; i--) {
    const date = addDaysIso(todayIso, -i);
    const entry = byDate.get(date);
    const minutes = entry?.minutes ?? 0;
    const count = entry?.count ?? 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (minutes > 0 && minutes < 45) level = 1;
    else if (minutes >= 45 && minutes < 90) level = 2;
    else if (minutes >= 90 && minutes < 180) level = 3;
    else if (minutes >= 180) level = 4;

    days.push({ date, minutes, count, level });
  }
  return days;
}

export function computeWeeklyBars(records: LearningRecord[], todayIso: string): WeeklyBarPoint[] {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const points: WeeklyBarPoint[] = [];

  for (let i = 6; i >= 0; i--) {
    const date = addDaysIso(todayIso, -i);
    const minutes = records
      .filter((r) => r.dateStudied === date)
      .reduce((sum, r) => sum + (Number(r.durationMinutes) || 0), 0);
    const dt = parseIsoDateLocal(date);
    points.push({
      date,
      dayLabel: dayNames[dt.getDay()],
      minutes,
      hours: roundHours(minutes),
    });
  }
  return points;
}

export function computeMonthlyTrend(
  records: LearningRecord[],
  todayIso: string,
  monthsBack = 6
): { month: string; hours: number; topics: number }[] {
  const anchor = parseIsoDateLocal(todayIso);
  const buckets: { key: string; month: string; minutes: number; topics: number }[] = [];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(anchor.getFullYear(), anchor.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    buckets.push({
      key,
      month: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
      minutes: 0,
      topics: 0,
    });
  }

  const bucketMap = new Map(buckets.map((b) => [b.key, b]));
  for (const r of records) {
    const key = r.dateStudied.slice(0, 7);
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.minutes += Number(r.durationMinutes) || 0;
      bucket.topics += 1;
    }
  }

  return buckets.map((b) => ({
    month: b.month,
    hours: roundHours(b.minutes),
    topics: b.topics,
  }));
}

export function computeSubjectDistribution(records: LearningRecord[]): DistributionSlice[] {
  if (records.length === 0) return [];
  const bySubject = new Map<string, { minutes: number; count: number }>();

  for (const r of records) {
    const key = r.subjectName.trim() || 'Uncategorized';
    const prev = bySubject.get(key) ?? { minutes: 0, count: 0 };
    bySubject.set(key, {
      minutes: prev.minutes + (Number(r.durationMinutes) || 0),
      count: prev.count + 1,
    });
  }

  const totalMinutes = Array.from(bySubject.values()).reduce((s, v) => s + v.minutes, 0);
  return Array.from(bySubject.entries())
    .map(([name, stat]) => ({
      name,
      minutes: stat.minutes,
      hours: roundHours(stat.minutes),
      count: stat.count,
      percentage: totalMinutes > 0 ? Math.round((stat.minutes / totalMinutes) * 100) : 0,
    }))
    .sort((a, b) => b.minutes - a.minutes);
}

export function computeCategoryProgress(
  categories: Category[],
  records: LearningRecord[]
): CategoryProgress[] {
  const roots = categories.filter((c) => !c.parentId).sort((a, b) => a.sortOrder - b.sortOrder);

  return roots.map((root) => {
    const childIds = new Set(categories.filter((c) => c.parentId === root.id).map((c) => c.id));
    const matched = records.filter(
      (r) =>
        r.categoryId === root.id ||
        (r.subcategoryId && childIds.has(r.subcategoryId)) ||
        r.subjectName.toLowerCase() === root.name.toLowerCase()
    );
    const studiedCount = matched.length;
    const completedCount = matched.filter((r) => r.completionStatus === 'Completed').length;
    const minutes = matched.reduce((s, r) => s + (Number(r.durationMinutes) || 0), 0);
    const progressPercent = studiedCount > 0 ? Math.round((completedCount / studiedCount) * 100) : 0;

    return {
      categoryId: root.id,
      name: root.name,
      studiedCount,
      completedCount,
      hours: roundHours(minutes),
      progressPercent,
    };
  });
}

export function computeRoadmapProgress(
  stages: RoadmapStage[],
  topics: RoadmapTopic[]
): {
  overallPercent: number;
  totalTopics: number;
  completedTopics: number;
  stages: StageProgress[];
} {
  const sortedStages = [...stages].sort((a, b) => a.stageNumber - b.stageNumber);
  const stageStats: StageProgress[] = sortedStages.map((stage) => {
    const stageTopics = topics.filter((t) => t.stageId === stage.id);
    const total = stageTopics.length;
    const completed = stageTopics.filter((t) => t.status === 'Completed').length;
    const inProgress = stageTopics.filter(
      (t) => t.status === 'Learning' || t.status === 'Practiced'
    ).length;
    const needsRevision = stageTopics.filter((t) => t.status === 'Needs Revision').length;
    return {
      stageId: stage.id,
      stageNumber: stage.stageNumber,
      title: stage.title,
      totalTopics: total,
      completedTopics: completed,
      inProgressTopics: inProgress,
      needsRevisionTopics: needsRevision,
      progressPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });

  const totalTopics = topics.length;
  const completedTopics = topics.filter((t) => t.status === 'Completed').length;
  const overallPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return {
    overallPercent,
    totalTopics,
    completedTopics,
    stages: stageStats,
  };
}

export function computeEffectiveRevisionStatus(
  rev: RevisionItem,
  todayIso: string
): 'Scheduled' | 'Completed' | 'Overdue' {
  if (rev.status === 'Completed') return 'Completed';
  if (rev.scheduledDate < todayIso) return 'Overdue';
  return 'Scheduled';
}

export function recordsToCsv(records: LearningRecord[]): string {
  const headers = [
    'Date Studied',
    'Topic Title',
    'Main Subject',
    'Subcategory',
    'Duration (min)',
    'Difficulty',
    'Understanding (1-5)',
    'Status',
    'Concepts Learned',
    'Next Topics',
  ];
  const escapeCsv = (val: string | number): string => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const rows = records.map((r) =>
    [
      r.dateStudied,
      r.title,
      r.subjectName,
      r.subcategoryName,
      r.durationMinutes,
      r.difficultyLevel,
      r.understandingLevel,
      r.completionStatus,
      r.conceptsLearned,
      r.nextTopics,
    ]
      .map(escapeCsv)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}
