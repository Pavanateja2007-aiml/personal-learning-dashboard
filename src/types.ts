export type NavSection =
  | 'overview'
  | 'add-learning'
  | 'my-learning'
  | 'knowledge-library'
  | 'roadmap'
  | 'projects'
  | 'analytics'
  | 'goals'
  | 'resources'
  | 'settings';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Frontier';
export type CompletionStatus = 'In Progress' | 'Completed' | 'Needs Revision';
export type RoadmapTopicStatus =
  | 'Not Started'
  | 'Learning'
  | 'Practiced'
  | 'Completed'
  | 'Needs Revision';
export type ProjectStatus = 'Planning' | 'In Progress' | 'Completed' | 'Archived';
export type GoalCadence = 'Daily' | 'Weekly' | 'Monthly' | 'Yearly';
export type MilestoneType = 'Project' | 'Research' | 'Career';
export type ResourceType =
  | 'Documentation'
  | 'Research Paper'
  | 'YouTube'
  | 'Online Course'
  | 'GitHub'
  | 'Article'
  | 'Book';
export type RevisionStatus = 'Scheduled' | 'Completed' | 'Overdue';

export interface ExternalResourceLink {
  label: string;
  url: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  dailyGoalMinutes: number;
  weeklyGoalHours: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  uid: string;
  name: string;
  parentId: string;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LearningRecord {
  id: string;
  uid: string;
  title: string;
  categoryId: string;
  subcategoryId: string;
  subjectName: string;
  subcategoryName: string;
  dateStudied: string; // YYYY-MM-DD
  durationMinutes: number;
  conceptsLearned: string;
  detailedNotes: string;
  practicalExercises: string;
  codeSnippets: string;
  importantFormulas: string;
  resourceUrls: ExternalResourceLink[];
  difficultyLevel: DifficultyLevel;
  understandingLevel: number; // 1-5
  completionStatus: CompletionStatus;
  personalObservations: string;
  nextTopics: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RecordAttachment {
  id: string;
  uid: string;
  recordId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  contentBase64: string;
  createdAt?: unknown;
}

export interface RoadmapStage {
  id: string;
  uid: string;
  stageNumber: number;
  title: string;
  description: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoadmapTopic {
  id: string;
  uid: string;
  stageId: string;
  title: string;
  status: RoadmapTopicStatus;
  notes: string;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Project {
  id: string;
  uid: string;
  name: string;
  description: string;
  techStack: string;
  algorithmsUsed: string;
  dataset: string;
  githubUrl: string;
  liveUrl: string;
  documentation: string;
  startDate: string;
  completionDate: string;
  status: ProjectStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Goal {
  id: string;
  uid: string;
  cadence: GoalCadence;
  title: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  subjectFilter: string;
  deadline: string;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Milestone {
  id: string;
  uid: string;
  type: MilestoneType;
  title: string;
  description: string;
  targetDate: string;
  achieved: boolean;
  achievedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ResourceItem {
  id: string;
  uid: string;
  title: string;
  resourceType: ResourceType;
  url: string;
  notes: string;
  linkedRecordId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RevisionItem {
  id: string;
  uid: string;
  recordId: string;
  topicTitle: string;
  scheduledDate: string;
  status: RevisionStatus;
  notes: string;
  completedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type MentorAction =
  | 'summarize'
  | 'quiz'
  | 'revision_questions'
  | 'explain'
  | 'knowledge_gaps'
  | 'next_topics'
  | 'weekly_summary'
  | 'personalized_plan';
