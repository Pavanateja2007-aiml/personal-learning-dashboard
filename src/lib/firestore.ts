import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import type {
  Category,
  Goal,
  LearningRecord,
  Milestone,
  Project,
  RecordAttachment,
  ResourceItem,
  RevisionItem,
  RoadmapStage,
  RoadmapTopic,
  UserProfile,
} from '../types';
import { clampStr, sanitizeExternalUrl } from '../utils/validation';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName: string
): Promise<UserProfile> {
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profile: UserProfile = {
      uid,
      email: clampStr(email || 'learner@aiml.local', 254),
      displayName: clampStr(displayName || 'AI/ML Engineer', 120),
      dailyGoalMinutes: 60,
      weeklyGoalHours: 7,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function updateUserProfileDoc(
  uid: string,
  updates: Pick<UserProfile, 'displayName' | 'email' | 'dailyGoalMinutes' | 'weeklyGoalHours'>
): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clampStr(updates.displayName, 120),
      email: clampStr(updates.email, 254),
      dailyGoalMinutes: Math.max(0, Math.min(1440, Number(updates.dailyGoalMinutes) || 0)),
      weeklyGoalHours: Math.max(0, Math.min(168, Number(updates.weeklyGoalHours) || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export function subscribeUserSubcollection<T>(
  uid: string,
  subcollection: string,
  onData: (items: T[]) => void,
  onErr?: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/${subcollection}`;
  const q = query(collection(db, 'users', uid, subcollection), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as T);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onErr && wrapped instanceof Error) {
          onErr(wrapped);
        }
      }
    }
  );
}

export async function upsertCategoryDoc(uid: string, cat: Category, isNew: boolean): Promise<void> {
  const path = `users/${uid}/categories/${cat.id}`;
  const ref = doc(db, 'users', uid, 'categories', cat.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        id: cat.id,
        uid,
        name: clampStr(cat.name, 100),
        parentId: clampStr(cat.parentId, 128),
        sortOrder: Math.max(0, Math.min(10000, Number(cat.sortOrder) || 0)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: clampStr(cat.name, 100),
        parentId: clampStr(cat.parentId, 128),
        sortOrder: Math.max(0, Math.min(10000, Number(cat.sortOrder) || 0)),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSubcollectionDoc(
  uid: string,
  subcollection: string,
  id: string
): Promise<void> {
  const path = `users/${uid}/${subcollection}/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, subcollection, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertLearningRecordDoc(
  uid: string,
  rec: LearningRecord,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/learningRecords/${rec.id}`;
  const ref = doc(db, 'users', uid, 'learningRecords', rec.id);
  const cleanLinks = (rec.resourceUrls || [])
    .slice(0, 20)
    .map((l) => ({
      label: clampStr(l.label || l.url, 120),
      url: sanitizeExternalUrl(l.url).slice(0, 500),
    }))
    .filter((l) => Boolean(l.url));

  const mutableFields = {
    title: clampStr(rec.title, 200),
    categoryId: clampStr(rec.categoryId, 128),
    subcategoryId: clampStr(rec.subcategoryId, 128),
    subjectName: clampStr(rec.subjectName, 100),
    subcategoryName: clampStr(rec.subcategoryName, 100),
    dateStudied: clampStr(rec.dateStudied, 10),
    durationMinutes: Math.max(1, Math.min(1440, Math.round(Number(rec.durationMinutes) || 30))),
    conceptsLearned: clampStr(rec.conceptsLearned, 4000),
    detailedNotes: clampStr(rec.detailedNotes, 40000),
    practicalExercises: clampStr(rec.practicalExercises, 10000),
    codeSnippets: clampStr(rec.codeSnippets, 20000),
    importantFormulas: clampStr(rec.importantFormulas, 10000),
    resourceUrls: cleanLinks,
    difficultyLevel: rec.difficultyLevel,
    understandingLevel: Math.max(1, Math.min(5, Math.round(Number(rec.understandingLevel) || 3))),
    completionStatus: rec.completionStatus,
    personalObservations: clampStr(rec.personalObservations, 4000),
    nextTopics: clampStr(rec.nextTopics, 2000),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(ref, {
        id: rec.id,
        uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, mutableFields);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function createAttachmentDoc(
  uid: string,
  attachment: RecordAttachment
): Promise<void> {
  const path = `users/${uid}/recordAttachments/${attachment.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'recordAttachments', attachment.id), {
      id: attachment.id,
      uid,
      recordId: attachment.recordId,
      fileName: clampStr(attachment.fileName, 200),
      mimeType: clampStr(attachment.mimeType || 'application/octet-stream', 120),
      fileSize: Math.max(1, Math.min(524288, attachment.fileSize)),
      contentBase64: attachment.contentBase64.slice(0, 750000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function upsertRoadmapStageDoc(
  uid: string,
  stage: RoadmapStage,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/roadmapStages/${stage.id}`;
  const ref = doc(db, 'users', uid, 'roadmapStages', stage.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        id: stage.id,
        uid,
        stageNumber: Math.max(1, Math.min(100, Math.round(stage.stageNumber))),
        title: clampStr(stage.title, 160),
        description: clampStr(stage.description, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        stageNumber: Math.max(1, Math.min(100, Math.round(stage.stageNumber))),
        title: clampStr(stage.title, 160),
        description: clampStr(stage.description, 1000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function upsertRoadmapTopicDoc(
  uid: string,
  topic: RoadmapTopic,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/roadmapTopics/${topic.id}`;
  const ref = doc(db, 'users', uid, 'roadmapTopics', topic.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        id: topic.id,
        uid,
        stageId: topic.stageId,
        title: clampStr(topic.title, 160),
        status: topic.status,
        notes: clampStr(topic.notes, 2000),
        sortOrder: Math.max(0, Math.min(10000, topic.sortOrder)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: clampStr(topic.title, 160),
        status: topic.status,
        notes: clampStr(topic.notes, 2000),
        sortOrder: Math.max(0, Math.min(10000, topic.sortOrder)),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function upsertProjectDoc(
  uid: string,
  project: Project,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/projects/${project.id}`;
  const ref = doc(db, 'users', uid, 'projects', project.id);
  const mutableFields = {
    name: clampStr(project.name, 160),
    description: clampStr(project.description, 4000),
    techStack: clampStr(project.techStack, 600),
    algorithmsUsed: clampStr(project.algorithmsUsed, 600),
    dataset: clampStr(project.dataset, 300),
    githubUrl: sanitizeExternalUrl(project.githubUrl).slice(0, 500),
    liveUrl: sanitizeExternalUrl(project.liveUrl).slice(0, 500),
    documentation: clampStr(project.documentation, 20000),
    startDate: clampStr(project.startDate, 10),
    completionDate: clampStr(project.completionDate, 10),
    status: project.status,
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(ref, { id: project.id, uid, ...mutableFields, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, mutableFields);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function upsertGoalDoc(uid: string, goal: Goal, isNew: boolean): Promise<void> {
  const path = `users/${uid}/goals/${goal.id}`;
  const ref = doc(db, 'users', uid, 'goals', goal.id);
  const mutableFields = {
    cadence: goal.cadence,
    title: clampStr(goal.title, 160),
    targetValue: Math.max(1, Math.min(100000, Number(goal.targetValue) || 1)),
    currentValue: Math.max(0, Math.min(100000, Number(goal.currentValue) || 0)),
    unit: clampStr(goal.unit || 'hours', 40),
    subjectFilter: clampStr(goal.subjectFilter, 100),
    deadline: clampStr(goal.deadline, 10),
    completed: Boolean(goal.completed),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(ref, { id: goal.id, uid, ...mutableFields, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, mutableFields);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function upsertMilestoneDoc(
  uid: string,
  milestone: Milestone,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/milestones/${milestone.id}`;
  const ref = doc(db, 'users', uid, 'milestones', milestone.id);
  const mutableFields = {
    type: milestone.type,
    title: clampStr(milestone.title, 160),
    description: clampStr(milestone.description, 1500),
    targetDate: clampStr(milestone.targetDate, 10),
    achieved: Boolean(milestone.achieved),
    achievedAt: clampStr(milestone.achievedAt, 30),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(ref, { id: milestone.id, uid, ...mutableFields, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, mutableFields);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function upsertResourceDoc(
  uid: string,
  resource: ResourceItem,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/resources/${resource.id}`;
  const ref = doc(db, 'users', uid, 'resources', resource.id);
  const mutableFields = {
    title: clampStr(resource.title, 200),
    resourceType: resource.resourceType,
    url: sanitizeExternalUrl(resource.url).slice(0, 1000),
    notes: clampStr(resource.notes, 3000),
    linkedRecordId: clampStr(resource.linkedRecordId, 128),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(ref, { id: resource.id, uid, ...mutableFields, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, mutableFields);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function upsertRevisionDoc(
  uid: string,
  revision: RevisionItem,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/revisions/${revision.id}`;
  const ref = doc(db, 'users', uid, 'revisions', revision.id);
  const mutableFields = {
    recordId: clampStr(revision.recordId, 128),
    topicTitle: clampStr(revision.topicTitle, 200),
    scheduledDate: clampStr(revision.scheduledDate, 10),
    status: revision.status,
    notes: clampStr(revision.notes, 2000),
    completedAt: clampStr(revision.completedAt, 30),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(ref, { id: revision.id, uid, ...mutableFields, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, mutableFields);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function batchCreateCategories(uid: string, categories: Category[]): Promise<void> {
  const path = `users/${uid}/categories`;
  try {
    const batch = writeBatch(db);
    for (const cat of categories) {
      batch.set(doc(db, 'users', uid, 'categories', cat.id), {
        id: cat.id,
        uid,
        name: clampStr(cat.name, 100),
        parentId: clampStr(cat.parentId, 128),
        sortOrder: cat.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function batchCreateRoadmap(
  uid: string,
  stages: RoadmapStage[],
  topics: RoadmapTopic[]
): Promise<void> {
  const stagesPath = `users/${uid}/roadmapStages`;
  const topicsPath = `users/${uid}/roadmapTopics`;
  try {
    // Commit stages first so Firestore rules `exists(roadmapStages/{stageId})` passes on topics
    const stageBatch = writeBatch(db);
    for (const s of stages) {
      stageBatch.set(doc(db, 'users', uid, 'roadmapStages', s.id), {
        id: s.id,
        uid,
        stageNumber: s.stageNumber,
        title: clampStr(s.title, 160),
        description: clampStr(s.description, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await stageBatch.commit();

    const topicBatch = writeBatch(db);
    for (const t of topics) {
      topicBatch.set(doc(db, 'users', uid, 'roadmapTopics', t.id), {
        id: t.id,
        uid,
        stageId: t.stageId,
        title: clampStr(t.title, 160),
        status: t.status,
        notes: clampStr(t.notes, 2000),
        sortOrder: t.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await topicBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${stagesPath} | ${topicsPath}`);
  }
}
