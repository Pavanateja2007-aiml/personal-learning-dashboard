import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import {
  batchCreateCategories,
  batchCreateRoadmap,
  createAttachmentDoc,
  deleteSubcollectionDoc,
  ensureUserProfile,
  subscribeUserSubcollection,
  updateUserProfileDoc,
  upsertCategoryDoc,
  upsertGoalDoc,
  upsertLearningRecordDoc,
  upsertMilestoneDoc,
  upsertProjectDoc,
  upsertResourceDoc,
  upsertRevisionDoc,
  upsertRoadmapStageDoc,
  upsertRoadmapTopicDoc,
} from '../lib/firestore';
import type {
  Category,
  Goal,
  LearningRecord,
  Milestone,
  NavSection,
  Project,
  RecordAttachment,
  ResourceItem,
  RevisionItem,
  RoadmapStage,
  RoadmapTopic,
  RoadmapTopicStatus,
  UserProfile,
} from '../types';
import { formatIsoDateLocal } from '../utils/analytics';
import { RECOMMENDED_CATEGORIES, RECOMMENDED_ROADMAP_STAGES } from '../utils/templates';
import { generateSafeId } from '../utils/validation';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface WorkspaceContextValue {
  user: User | null;
  authReady: boolean;
  isPreviewMode: boolean;
  profile: UserProfile | null;
  loadingData: boolean;
  dataError: string | null;
  todayIso: string;

  // Navigation & shell UI
  activeSection: NavSection;
  setActiveSection: (sec: NavSection) => void;
  editingRecord: LearningRecord | null;
  setEditingRecord: (rec: LearningRecord | null) => void;
  aiDrawerOpen: boolean;
  setAiDrawerOpen: (open: boolean) => void;
  aiContextRecord: LearningRecord | null;
  setAiContextRecord: (rec: LearningRecord | null) => void;
  openMentorWithRecord: (rec: LearningRecord | null) => void;

  // Collections
  categories: Category[];
  records: LearningRecord[];
  attachments: RecordAttachment[];
  roadmapStages: RoadmapStage[];
  roadmapTopics: RoadmapTopic[];
  projects: Project[];
  goals: Goal[];
  milestones: Milestone[];
  resources: ResourceItem[];
  revisions: RevisionItem[];

  // Auth actions
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;

  // Mutations
  saveProfile: (updates: Pick<UserProfile, 'displayName' | 'email' | 'dailyGoalMinutes' | 'weeklyGoalHours'>) => Promise<void>;
  saveCategory: (cat: Omit<Category, 'uid'>, isNew: boolean) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  importRecommendedCategories: () => Promise<void>;

  saveLearningRecord: (
    rec: Omit<LearningRecord, 'uid'>,
    isNew: boolean,
    newAttachments?: Omit<RecordAttachment, 'uid' | 'recordId'>[]
  ) => Promise<void>;
  deleteLearningRecord: (id: string) => Promise<void>;
  deleteAttachment: (id: string) => Promise<void>;

  saveRoadmapStage: (stage: Omit<RoadmapStage, 'uid'>, isNew: boolean) => Promise<void>;
  deleteRoadmapStage: (id: string) => Promise<void>;
  saveRoadmapTopic: (topic: Omit<RoadmapTopic, 'uid'>, isNew: boolean) => Promise<void>;
  updateRoadmapTopicStatus: (topic: RoadmapTopic, status: RoadmapTopicStatus) => Promise<void>;
  deleteRoadmapTopic: (id: string) => Promise<void>;
  importRecommendedRoadmap: () => Promise<void>;

  saveProject: (project: Omit<Project, 'uid'>, isNew: boolean) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  saveGoal: (goal: Omit<Goal, 'uid'>, isNew: boolean) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;

  saveMilestone: (milestone: Omit<Milestone, 'uid'>, isNew: boolean) => Promise<void>;
  deleteMilestone: (id: string) => Promise<void>;

  saveResource: (resource: Omit<ResourceItem, 'uid'>, isNew: boolean) => Promise<void>;
  deleteResource: (id: string) => Promise<void>;

  saveRevision: (revision: Omit<RevisionItem, 'uid'>, isNew: boolean) => Promise<void>;
  deleteRevision: (id: string) => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function isAutostartPreview(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isPreviewMode] = useState<boolean>(() => isAutostartPreview());
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [editingRecord, setEditingRecord] = useState<LearningRecord | null>(null);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiContextRecord, setAiContextRecord] = useState<LearningRecord | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [categories, setCategories] = useState<Category[]>([]);
  const [records, setRecords] = useState<LearningRecord[]>([]);
  const [attachments, setAttachments] = useState<RecordAttachment[]>([]);
  const [roadmapStages, setRoadmapStages] = useState<RoadmapStage[]>([]);
  const [roadmapTopics, setRoadmapTopics] = useState<RoadmapTopic[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);

  const todayIso = useMemo(() => formatIsoDateLocal(new Date()), []);

  const pushToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = generateSafeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const openMentorWithRecord = useCallback((rec: LearningRecord | null) => {
    setAiContextRecord(rec);
    setAiDrawerOpen(true);
  }, []);

  // Auth listener
  useEffect(() => {
    if (isPreviewMode) {
      setProfile({
        uid: 'preview_user',
        email: 'learner@aiml-journey.local',
        displayName: 'AI/ML Engineer',
        dailyGoalMinutes: 60,
        weeklyGoalHours: 7,
      });
      setAuthReady(true);
      return;
    }

    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setCategories([]);
        setRecords([]);
        setAttachments([]);
        setRoadmapStages([]);
        setRoadmapTopics([]);
        setProjects([]);
        setGoals([]);
        setMilestones([]);
        setResources([]);
        setRevisions([]);
      }
    });
    return () => unsub();
  }, [isPreviewMode]);

  // Firestore real-time subscriptions once authenticated
  useEffect(() => {
    if (isPreviewMode || !authReady || !user) return;

    let cancelled = false;
    const unsubs: (() => void)[] = [];
    setLoadingData(true);
    setDataError(null);

    const onSubError = (err: Error) => {
      if (!cancelled) {
        setDataError('Unable to sync workspace data from Firestore. Please refresh or check permissions.');
        console.error(err);
      }
    };

    ensureUserProfile(user.uid, user.email || '', user.displayName || '')
      .then((prof) => {
        if (cancelled) return;
        setProfile(prof);
        unsubs.push(
          subscribeUserSubcollection<Category>(user.uid, 'categories', setCategories, onSubError),
          subscribeUserSubcollection<LearningRecord>(user.uid, 'learningRecords', setRecords, onSubError),
          subscribeUserSubcollection<RecordAttachment>(user.uid, 'recordAttachments', setAttachments, onSubError),
          subscribeUserSubcollection<RoadmapStage>(user.uid, 'roadmapStages', setRoadmapStages, onSubError),
          subscribeUserSubcollection<RoadmapTopic>(user.uid, 'roadmapTopics', setRoadmapTopics, onSubError),
          subscribeUserSubcollection<Project>(user.uid, 'projects', setProjects, onSubError),
          subscribeUserSubcollection<Goal>(user.uid, 'goals', setGoals, onSubError),
          subscribeUserSubcollection<Milestone>(user.uid, 'milestones', setMilestones, onSubError),
          subscribeUserSubcollection<ResourceItem>(user.uid, 'resources', setResources, onSubError),
          subscribeUserSubcollection<RevisionItem>(user.uid, 'revisions', setRevisions, onSubError)
        );
        setLoadingData(false);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadingData(false);
          setDataError(err instanceof Error ? err.message : 'Failed to initialize profile.');
        }
      });

    return () => {
      cancelled = true;
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, isPreviewMode, user]);

  const activeUid = user?.uid ?? (isPreviewMode ? 'preview_user' : null);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
      pushToast('success', 'Signed in to your AI/ML Mastery workspace.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google Sign-In failed.';
      pushToast('error', msg);
    }
  }, [pushToast]);

  const logout = useCallback(async () => {
    if (isPreviewMode) {
      window.location.href = '/';
      return;
    }
    await signOut(auth);
    pushToast('info', 'Signed out cleanly.');
  }, [isPreviewMode, pushToast]);

  const saveProfile = useCallback(
    async (updates: Pick<UserProfile, 'displayName' | 'email' | 'dailyGoalMinutes' | 'weeklyGoalHours'>) => {
      if (!activeUid) return;
      if (isPreviewMode) {
        setProfile((prev) => (prev ? { ...prev, ...updates } : null));
        pushToast('success', 'Profile and study targets updated.');
        return;
      }
      await updateUserProfileDoc(activeUid, updates);
      setProfile((prev) => (prev ? { ...prev, ...updates } : null));
      pushToast('success', 'Profile and study targets saved.');
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const saveCategory = useCallback(
    async (cat: Omit<Category, 'uid'>, isNew: boolean) => {
      if (!activeUid) return;
      const full: Category = { ...cat, uid: activeUid };
      if (isPreviewMode) {
        setCategories((prev) => (isNew ? [...prev, full] : prev.map((c) => (c.id === full.id ? full : c))));
        pushToast('success', isNew ? `Category "${full.name}" added.` : `Category "${full.name}" updated.`);
        return;
      }
      await upsertCategoryDoc(activeUid, full, isNew);
      pushToast('success', isNew ? `Category "${full.name}" created.` : `Category "${full.name}" updated.`);
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      if (!activeUid) return;
      const childIds = categories.filter((c) => c.parentId === id).map((c) => c.id);
      if (isPreviewMode) {
        setCategories((prev) => prev.filter((c) => c.id !== id && c.parentId !== id));
        pushToast('info', 'Category removed.');
        return;
      }
      for (const childId of childIds) {
        await deleteSubcollectionDoc(activeUid, 'categories', childId);
      }
      await deleteSubcollectionDoc(activeUid, 'categories', id);
      pushToast('info', 'Category removed.');
    },
    [activeUid, categories, isPreviewMode, pushToast]
  );

  const importRecommendedCategories = useCallback(async () => {
    if (!activeUid) return;
    const toCreate: Category[] = [];
    RECOMMENDED_CATEGORIES.forEach((tmpl, idx) => {
      const parentId = generateSafeId('cat');
      toCreate.push({ id: parentId, uid: activeUid, name: tmpl.name, parentId: '', sortOrder: idx });
      tmpl.subcategories.forEach((sub, sIdx) => {
        toCreate.push({ id: generateSafeId('sub'), uid: activeUid, name: sub, parentId, sortOrder: sIdx });
      });
    });
    if (isPreviewMode) {
      setCategories((prev) => [...prev, ...toCreate]);
      pushToast('success', 'Imported 7 core AI/ML domains into your Knowledge Library.');
      return;
    }
    await batchCreateCategories(activeUid, toCreate);
    pushToast('success', 'Imported 7 core AI/ML domains into your Knowledge Library.');
  }, [activeUid, isPreviewMode, pushToast]);

  const saveLearningRecord = useCallback(
    async (
      rec: Omit<LearningRecord, 'uid'>,
      isNew: boolean,
      newAttachments: Omit<RecordAttachment, 'uid' | 'recordId'>[] = []
    ) => {
      if (!activeUid) return;
      const full: LearningRecord = { ...rec, uid: activeUid };
      if (isPreviewMode) {
        setRecords((prev) => (isNew ? [full, ...prev] : prev.map((r) => (r.id === full.id ? full : r))));
        if (newAttachments.length > 0) {
          const fullAtts: RecordAttachment[] = newAttachments.map((a) => ({
            ...a,
            uid: activeUid,
            recordId: full.id,
          }));
          setAttachments((prev) => [...fullAtts, ...prev]);
        }
        pushToast('success', isNew ? `Learning record "${full.title}" saved.` : `Learning record "${full.title}" updated.`);
        return;
      }
      await upsertLearningRecordDoc(activeUid, full, isNew);
      for (const att of newAttachments) {
        await createAttachmentDoc(activeUid, { ...att, uid: activeUid, recordId: full.id });
      }
      pushToast('success', isNew ? `Learning record "${full.title}" saved.` : `Learning record "${full.title}" updated.`);
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const deleteLearningRecord = useCallback(
    async (id: string) => {
      if (!activeUid) return;
      const linkedAtts = attachments.filter((a) => a.recordId === id);
      if (isPreviewMode) {
        setRecords((prev) => prev.filter((r) => r.id !== id));
        setAttachments((prev) => prev.filter((a) => a.recordId !== id));
        pushToast('info', 'Learning record deleted.');
        return;
      }
      for (const att of linkedAtts) {
        await deleteSubcollectionDoc(activeUid, 'recordAttachments', att.id);
      }
      await deleteSubcollectionDoc(activeUid, 'learningRecords', id);
      pushToast('info', 'Learning record deleted.');
    },
    [activeUid, attachments, isPreviewMode, pushToast]
  );

  const deleteAttachment = useCallback(
    async (id: string) => {
      if (!activeUid) return;
      if (isPreviewMode) {
        setAttachments((prev) => prev.filter((a) => a.id !== id));
        pushToast('info', 'Attachment deleted.');
        return;
      }
      await deleteSubcollectionDoc(activeUid, 'recordAttachments', id);
      pushToast('info', 'Attachment deleted.');
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const saveRoadmapStage = useCallback(
    async (stage: Omit<RoadmapStage, 'uid'>, isNew: boolean) => {
      if (!activeUid) return;
      const full: RoadmapStage = { ...stage, uid: activeUid };
      if (isPreviewMode) {
        setRoadmapStages((prev) => (isNew ? [...prev, full] : prev.map((s) => (s.id === full.id ? full : s))));
        pushToast('success', `Stage ${full.stageNumber} saved.`);
        return;
      }
      await upsertRoadmapStageDoc(activeUid, full, isNew);
      pushToast('success', `Stage ${full.stageNumber} saved.`);
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const deleteRoadmapStage = useCallback(
    async (id: string) => {
      if (!activeUid) return;
      const stageTopics = roadmapTopics.filter((t) => t.stageId === id);
      if (isPreviewMode) {
        setRoadmapTopics((prev) => prev.filter((t) => t.stageId !== id));
        setRoadmapStages((prev) => prev.filter((s) => s.id !== id));
        pushToast('info', 'Roadmap stage deleted.');
        return;
      }
      for (const t of stageTopics) {
        await deleteSubcollectionDoc(activeUid, 'roadmapTopics', t.id);
      }
      await deleteSubcollectionDoc(activeUid, 'roadmapStages', id);
      pushToast('info', 'Roadmap stage deleted.');
    },
    [activeUid, isPreviewMode, pushToast, roadmapTopics]
  );

  const saveRoadmapTopic = useCallback(
    async (topic: Omit<RoadmapTopic, 'uid'>, isNew: boolean) => {
      if (!activeUid) return;
      const full: RoadmapTopic = { ...topic, uid: activeUid };
      if (isPreviewMode) {
        setRoadmapTopics((prev) => (isNew ? [...prev, full] : prev.map((t) => (t.id === full.id ? full : t))));
        pushToast('success', isNew ? `Topic "${full.title}" added to roadmap.` : `Topic "${full.title}" updated.`);
        return;
      }
      await upsertRoadmapTopicDoc(activeUid, full, isNew);
      pushToast('success', isNew ? `Topic "${full.title}" added.` : `Topic "${full.title}" updated.`);
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const updateRoadmapTopicStatus = useCallback(
    async (topic: RoadmapTopic, status: RoadmapTopicStatus) => {
      await saveRoadmapTopic({ ...topic, status }, false);
    },
    [saveRoadmapTopic]
  );

  const deleteRoadmapTopic = useCallback(
    async (id: string) => {
      if (!activeUid) return;
      if (isPreviewMode) {
        setRoadmapTopics((prev) => prev.filter((t) => t.id !== id));
        pushToast('info', 'Roadmap topic deleted.');
        return;
      }
      await deleteSubcollectionDoc(activeUid, 'roadmapTopics', id);
      pushToast('info', 'Roadmap topic deleted.');
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const importRecommendedRoadmap = useCallback(async () => {
    if (!activeUid) return;
    const stages: RoadmapStage[] = [];
    const topics: RoadmapTopic[] = [];
    RECOMMENDED_ROADMAP_STAGES.forEach((tmpl) => {
      const stageId = generateSafeId('stage');
      stages.push({
        id: stageId,
        uid: activeUid,
        stageNumber: tmpl.stageNumber,
        title: tmpl.title,
        description: tmpl.description,
      });
      tmpl.topics.forEach((tTitle, tIdx) => {
        topics.push({
          id: generateSafeId('topic'),
          uid: activeUid,
          stageId,
          title: tTitle,
          status: 'Not Started',
          notes: '',
          sortOrder: tIdx,
        });
      });
    });
    if (isPreviewMode) {
      setRoadmapStages((prev) => [...prev, ...stages]);
      setRoadmapTopics((prev) => [...prev, ...topics]);
      pushToast('success', 'Imported the 12-stage AI/ML Career Roadmap.');
      return;
    }
    await batchCreateRoadmap(activeUid, stages, topics);
    pushToast('success', 'Imported the 12-stage AI/ML Career Roadmap.');
  }, [activeUid, isPreviewMode, pushToast]);

  const saveProject = useCallback(
    async (project: Omit<Project, 'uid'>, isNew: boolean) => {
      if (!activeUid) return;
      const full: Project = { ...project, uid: activeUid };
      if (isPreviewMode) {
        setProjects((prev) => (isNew ? [full, ...prev] : prev.map((p) => (p.id === full.id ? full : p))));
        pushToast('success', isNew ? `Project "${full.name}" created.` : `Project "${full.name}" updated.`);
        return;
      }
      await upsertProjectDoc(activeUid, full, isNew);
      pushToast('success', isNew ? `Project "${full.name}" created.` : `Project "${full.name}" updated.`);
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const deleteProject = useCallback(
    async (id: string) => {
      if (!activeUid) return;
      if (isPreviewMode) {
        setProjects((prev) => prev.filter((p) => p.id !== id));
        pushToast('info', 'Project removed.');
        return;
      }
      await deleteSubcollectionDoc(activeUid, 'projects', id);
      pushToast('info', 'Project removed.');
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const saveGoal = useCallback(
    async (goal: Omit<Goal, 'uid'>, isNew: boolean) => {
      if (!activeUid) return;
      const full: Goal = { ...goal, uid: activeUid };
      if (isPreviewMode) {
        setGoals((prev) => (isNew ? [full, ...prev] : prev.map((g) => (g.id === full.id ? full : g))));
        pushToast('success', isNew ? `Goal "${full.title}" added.` : `Goal "${full.title}" updated.`);
        return;
      }
      await upsertGoalDoc(activeUid, full, isNew);
      pushToast('success', isNew ? `Goal "${full.title}" saved.` : `Goal "${full.title}" updated.`);
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      if (!activeUid) return;
      if (isPreviewMode) {
        setGoals((prev) => prev.filter((g) => g.id !== id));
        pushToast('info', 'Goal removed.');
        return;
      }
      await deleteSubcollectionDoc(activeUid, 'goals', id);
      pushToast('info', 'Goal removed.');
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const saveMilestone = useCallback(
    async (milestone: Omit<Milestone, 'uid'>, isNew: boolean) => {
      if (!activeUid) return;
      const full: Milestone = { ...milestone, uid: activeUid };
      if (isPreviewMode) {
        setMilestones((prev) => (isNew ? [full, ...prev] : prev.map((m) => (m.id === full.id ? full : m))));
        pushToast('success', isNew ? `Milestone "${full.title}" added.` : `Milestone "${full.title}" updated.`);
        return;
      }
      await upsertMilestoneDoc(activeUid, full, isNew);
      pushToast('success', isNew ? `Milestone "${full.title}" saved.` : `Milestone "${full.title}" updated.`);
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const deleteMilestone = useCallback(
    async (id: string) => {
      if (!activeUid) return;
      if (isPreviewMode) {
        setMilestones((prev) => prev.filter((m) => m.id !== id));
        pushToast('info', 'Milestone removed.');
        return;
      }
      await deleteSubcollectionDoc(activeUid, 'milestones', id);
      pushToast('info', 'Milestone removed.');
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const saveResource = useCallback(
    async (resource: Omit<ResourceItem, 'uid'>, isNew: boolean) => {
      if (!activeUid) return;
      const full: ResourceItem = { ...resource, uid: activeUid };
      if (isPreviewMode) {
        setResources((prev) => (isNew ? [full, ...prev] : prev.map((r) => (r.id === full.id ? full : r))));
        pushToast('success', isNew ? `Resource "${full.title}" saved.` : `Resource "${full.title}" updated.`);
        return;
      }
      await upsertResourceDoc(activeUid, full, isNew);
      pushToast('success', isNew ? `Resource "${full.title}" saved.` : `Resource "${full.title}" updated.`);
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const deleteResource = useCallback(
    async (id: string) => {
      if (!activeUid) return;
      if (isPreviewMode) {
        setResources((prev) => prev.filter((r) => r.id !== id));
        pushToast('info', 'Resource deleted.');
        return;
      }
      await deleteSubcollectionDoc(activeUid, 'resources', id);
      pushToast('info', 'Resource deleted.');
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const saveRevision = useCallback(
    async (revision: Omit<RevisionItem, 'uid'>, isNew: boolean) => {
      if (!activeUid) return;
      const full: RevisionItem = { ...revision, uid: activeUid };
      if (isPreviewMode) {
        setRevisions((prev) => (isNew ? [full, ...prev] : prev.map((r) => (r.id === full.id ? full : r))));
        pushToast('success', isNew ? `Revision scheduled for ${full.scheduledDate}.` : 'Revision updated.');
        return;
      }
      await upsertRevisionDoc(activeUid, full, isNew);
      pushToast('success', isNew ? `Revision scheduled for ${full.scheduledDate}.` : 'Revision updated.');
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const deleteRevision = useCallback(
    async (id: string) => {
      if (!activeUid) return;
      if (isPreviewMode) {
        setRevisions((prev) => prev.filter((r) => r.id !== id));
        pushToast('info', 'Revision item removed.');
        return;
      }
      await deleteSubcollectionDoc(activeUid, 'revisions', id);
      pushToast('info', 'Revision item removed.');
    },
    [activeUid, isPreviewMode, pushToast]
  );

  const value: WorkspaceContextValue = {
    user,
    authReady,
    isPreviewMode,
    profile,
    loadingData,
    dataError,
    todayIso,
    activeSection,
    setActiveSection,
    editingRecord,
    setEditingRecord,
    aiDrawerOpen,
    setAiDrawerOpen,
    aiContextRecord,
    setAiContextRecord,
    openMentorWithRecord,
    categories,
    records,
    attachments,
    roadmapStages,
    roadmapTopics,
    projects,
    goals,
    milestones,
    resources,
    revisions,
    signInWithGoogle,
    logout,
    saveProfile,
    saveCategory,
    deleteCategory,
    importRecommendedCategories,
    saveLearningRecord,
    deleteLearningRecord,
    deleteAttachment,
    saveRoadmapStage,
    deleteRoadmapStage,
    saveRoadmapTopic,
    updateRoadmapTopicStatus,
    deleteRoadmapTopic,
    importRecommendedRoadmap,
    saveProject,
    deleteProject,
    saveGoal,
    deleteGoal,
    saveMilestone,
    deleteMilestone,
    saveResource,
    deleteResource,
    saveRevision,
    deleteRevision,
    toasts,
    pushToast,
    dismissToast,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
