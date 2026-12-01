import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCategoryProgress,
  computeDashboardSummary,
  computeEffectiveRevisionStatus,
  computeRoadmapProgress,
  computeStreaks,
  computeSubjectDistribution,
  computeWeeklyBars,
  computeYearlyHeatmap,
  recordsToCsv,
} from './analytics';
import {
  isValidSafeUrl,
  validateAttachmentFile,
  validateLearningRecordInput,
} from './validation';
import type { Category, LearningRecord, Project, RevisionItem, RoadmapStage, RoadmapTopic } from '../types';

const makeRecord = (overrides: Partial<LearningRecord>): LearningRecord => ({
  id: 'rec_1',
  uid: 'u1',
  title: 'Scaled Dot-Product Attention',
  categoryId: 'cat_dl',
  subcategoryId: 'sub_tf',
  subjectName: 'Deep Learning',
  subcategoryName: 'Transformers',
  dateStudied: '2026-11-30',
  durationMinutes: 90,
  conceptsLearned: 'Q, K, V projections and softmax scaling',
  detailedNotes: '### Attention\nDividing by sqrt(d_k) keeps variance stable.',
  practicalExercises: 'Implemented multi-head attention in PyTorch',
  codeSnippets: 'attn = (q @ k.transpose(-2, -1)) / math.sqrt(d_k)',
  importantFormulas: 'Attention(Q,K,V) = softmax(QK^T / sqrt(d_k))V',
  resourceUrls: [{ label: 'Attention Is All You Need', url: 'https://arxiv.org/abs/1706.03762' }],
  difficultyLevel: 'Advanced',
  understandingLevel: 4,
  completionStatus: 'Completed',
  personalObservations: 'Clear intuition after matrix shape check',
  nextTopics: 'RoPE positional embeddings',
  ...overrides,
});

test('computeStreaks calculates consecutive days accurately', () => {
  const { currentStreak, longestStreak } = computeStreaks(
    ['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-11-29', '2026-11-30'],
    '2026-11-30'
  );
  assert.equal(currentStreak, 2);
  assert.equal(longestStreak, 4);
});

test('computeDashboardSummary aggregates KPIs from real records only', () => {
  const records: LearningRecord[] = [
    makeRecord({ id: 'r1', dateStudied: '2026-11-30', durationMinutes: 90, completionStatus: 'Completed', subjectName: 'Deep Learning' }),
    makeRecord({ id: 'r2', dateStudied: '2026-11-29', durationMinutes: 60, completionStatus: 'In Progress', subjectName: 'Mathematics' }),
  ];
  const projects: Project[] = [
    {
      id: 'p1',
      uid: 'u1',
      name: 'MiniGPT',
      description: 'Decoder-only transformer',
      techStack: 'PyTorch',
      algorithmsUsed: 'Transformer',
      dataset: 'TinyStories',
      githubUrl: 'https://github.com/example/minigpt',
      liveUrl: '',
      documentation: '',
      startDate: '2026-11-01',
      completionDate: '2026-11-28',
      status: 'Completed',
    },
  ];
  const summary = computeDashboardSummary(records, projects, '2026-11-30');
  assert.equal(summary.totalHours, 2.5);
  assert.equal(summary.topicsStudied, 2);
  assert.equal(summary.topicsCompleted, 1);
  assert.equal(summary.activeLearningDays, 2);
  assert.equal(summary.subjectsInProgress, 1);
  assert.equal(summary.projectsCompleted, 1);
  assert.equal(summary.currentStreakDays, 2);
  assert.equal(summary.todayMinutes, 90);
});

test('empty records produce clean zeroed dashboard summary and empty distribution', () => {
  const summary = computeDashboardSummary([], [], '2026-11-30');
  assert.equal(summary.totalHours, 0);
  assert.equal(summary.topicsStudied, 0);
  assert.equal(summary.activeLearningDays, 0);
  assert.equal(computeSubjectDistribution([]).length, 0);
});

test('yearly heatmap returns 364 days with intensity buckets', () => {
  const heatmap = computeYearlyHeatmap(
    [makeRecord({ dateStudied: '2026-11-30', durationMinutes: 185 })],
    '2026-11-30'
  );
  assert.equal(heatmap.length, 364);
  assert.equal(heatmap[heatmap.length - 1].date, '2026-11-30');
  assert.equal(heatmap[heatmap.length - 1].level, 4);
});

test('weekly bars return 7 days ending on todayIso', () => {
  const bars = computeWeeklyBars(
    [makeRecord({ dateStudied: '2026-11-30', durationMinutes: 120 })],
    '2026-11-30'
  );
  assert.equal(bars.length, 7);
  assert.equal(bars[6].hours, 2);
});

test('category progress aggregates root + subcategory records', () => {
  const cats: Category[] = [
    { id: 'cat_dl', uid: 'u1', name: 'Deep Learning', parentId: '', sortOrder: 0 },
    { id: 'sub_tf', uid: 'u1', name: 'Transformers', parentId: 'cat_dl', sortOrder: 0 },
  ];
  const progress = computeCategoryProgress(cats, [makeRecord({})]);
  assert.equal(progress.length, 1);
  assert.equal(progress[0].studiedCount, 1);
  assert.equal(progress[0].completedCount, 1);
  assert.equal(progress[0].progressPercent, 100);
});

test('roadmap progress respects explicit statuses and does not auto-master', () => {
  const stages: RoadmapStage[] = [
    { id: 's1', uid: 'u1', stageNumber: 1, title: 'Foundations', description: '' },
  ];
  const topics: RoadmapTopic[] = [
    { id: 't1', uid: 'u1', stageId: 's1', title: 'Linear Algebra', status: 'Completed', notes: '', sortOrder: 0 },
    { id: 't2', uid: 'u1', stageId: 's1', title: 'Calculus', status: 'Learning', notes: '', sortOrder: 1 },
  ];
  const res = computeRoadmapProgress(stages, topics);
  assert.equal(res.overallPercent, 50);
  assert.equal(res.stages[0].completedTopics, 1);
  assert.equal(res.stages[0].inProgressTopics, 1);
});

test('revision overdue detection works against todayIso', () => {
  const rev: RevisionItem = {
    id: 'rev_1',
    uid: 'u1',
    recordId: 'r1',
    topicTitle: 'Backprop',
    scheduledDate: '2026-11-25',
    status: 'Scheduled',
    notes: '',
    completedAt: '',
  };
  assert.equal(computeEffectiveRevisionStatus(rev, '2026-11-30'), 'Overdue');
  assert.equal(computeEffectiveRevisionStatus({ ...rev, status: 'Completed' }, '2026-11-30'), 'Completed');
});

test('validation rejects empty required fields, javascript: URLs, and oversized files', () => {
  const errors = validateLearningRecordInput({
    title: '',
    subjectName: '',
    subcategoryName: '',
    dateStudied: 'invalid-date',
    durationMinutes: 0,
    difficultyLevel: 'Beginner',
    understandingLevel: 6,
    completionStatus: 'In Progress',
    resourceUrls: [{ label: 'Bad', url: 'javascript:alert(1)' }],
  });
  assert.ok(errors.title);
  assert.ok(errors.subjectName);
  assert.ok(errors.dateStudied);
  assert.ok(errors.durationMinutes);
  assert.ok(errors.understandingLevel);
  assert.ok(errors.resourceUrls);
  assert.equal(isValidSafeUrl('javascript:alert(1)'), false);
  assert.equal(isValidSafeUrl('https://pytorch.org/docs'), true);
  assert.ok(validateAttachmentFile({ name: 'huge.pdf', size: 600 * 1024, type: 'application/pdf' }));
  assert.equal(validateAttachmentFile({ name: 'notes.md', size: 2048, type: 'text/markdown' }), null);
});

test('CSV export properly escapes commas and quotes', () => {
  const csv = recordsToCsv([makeRecord({ title: 'CNN, "ResNet" Study' })]);
  assert.ok(csv.includes('"CNN, ""ResNet"" Study"'));
});
