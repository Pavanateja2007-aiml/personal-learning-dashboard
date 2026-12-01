import type {
  CompletionStatus,
  DifficultyLevel,
  ExternalResourceLink,
} from '../types';

export const ALLOWED_ATTACHMENT_MIME_PREFIXES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/markdown',
  'text/csv',
  'text/x-python',
  'application/json',
  'application/javascript',
  'text/javascript',
  'text/x-sql',
];

export const ALLOWED_ATTACHMENT_EXTENSIONS = [
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.md',
  '.txt',
  '.py',
  '.ipynb',
  '.ts',
  '.tsx',
  '.js',
  '.sql',
  '.json',
  '.csv',
  '.r',
  '.yaml',
  '.yml',
];

export const MAX_ATTACHMENT_BYTES = 500 * 1024; // 500 KB safely under Firestore 1 MB document ceiling

export function generateSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'id';
  return `${cleanPrefix}_${rand}`;
}

export function isValidSafeUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true; // optional URLs allowed empty
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return isValidSafeUrl(trimmed) ? trimmed : '';
}

export function isValidIsoDateString(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export interface LearningRecordFormInput {
  title: string;
  subjectName: string;
  subcategoryName: string;
  dateStudied: string;
  durationMinutes: number;
  difficultyLevel: DifficultyLevel;
  understandingLevel: number;
  completionStatus: CompletionStatus;
  resourceUrls: ExternalResourceLink[];
}

export function validateLearningRecordInput(
  input: LearningRecordFormInput
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.title.trim()) {
    errors.title = 'Topic title is required.';
  } else if (input.title.trim().length > 200) {
    errors.title = 'Topic title must be 200 characters or fewer.';
  }

  if (!input.subjectName.trim()) {
    errors.subjectName = 'Main subject is required.';
  } else if (input.subjectName.trim().length > 100) {
    errors.subjectName = 'Main subject must be 100 characters or fewer.';
  }

  if (!isValidIsoDateString(input.dateStudied)) {
    errors.dateStudied = 'Enter a valid date (YYYY-MM-DD).';
  }

  if (!Number.isFinite(input.durationMinutes) || input.durationMinutes < 1 || input.durationMinutes > 1440) {
    errors.durationMinutes = 'Time spent must be between 1 and 1440 minutes.';
  }

  if (!Number.isInteger(input.understandingLevel) || input.understandingLevel < 1 || input.understandingLevel > 5) {
    errors.understandingLevel = 'Understanding level must be between 1 and 5.';
  }

  for (const link of input.resourceUrls) {
    if (link.url.trim() && !isValidSafeUrl(link.url)) {
      errors.resourceUrls = 'All resource URLs must start with http:// or https://.';
      break;
    }
  }

  if (input.resourceUrls.length > 20) {
    errors.resourceUrls = 'Maximum 20 resource links per learning record.';
  }

  return errors;
}

export function validateAttachmentFile(file: {
  name: string;
  size: number;
  type: string;
}): string | null {
  if (file.size <= 0) {
    return `"${file.name}" is empty.`;
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return `"${file.name}" exceeds the 500 KB direct upload limit. Use an external URL link for larger files.`;
  }
  const lower = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_ATTACHMENT_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const hasAllowedMime =
    file.type && ALLOWED_ATTACHMENT_MIME_PREFIXES.some((prefix) => file.type.startsWith(prefix));
  if (!hasAllowedExt && !hasAllowedMime) {
    return `"${file.name}" is not a supported PDF, image, document, or code file type.`;
  }
  return null;
}

export function clampStr(val: string, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}
