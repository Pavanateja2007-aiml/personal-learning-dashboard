import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Link2,
  Paperclip,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type {
  CompletionStatus,
  DifficultyLevel,
  ExternalResourceLink,
  RecordAttachment,
} from '../types';
import {
  generateSafeId,
  validateAttachmentFile,
  validateLearningRecordInput,
} from '../utils/validation';
import { MarkdownRenderer } from './MarkdownRenderer';

const DIFFICULTY_LEVELS: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'Frontier'];
const COMPLETION_STATUSES: CompletionStatus[] = ['In Progress', 'Completed', 'Needs Revision'];

export const AddLearningView: React.FC = () => {
  const {
    categories,
    editingRecord,
    setEditingRecord,
    attachments,
    saveLearningRecord,
    deleteAttachment,
    setActiveSection,
    todayIso,
    pushToast,
  } = useWorkspace();

  const rootCategories = useMemo(
    () => categories.filter((c) => !c.parentId).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [subcategoryName, setSubcategoryName] = useState('');
  const [dateStudied, setDateStudied] = useState(todayIso);
  const [durationMinutes, setDurationMinutes] = useState<string>('60');
  const [conceptsLearned, setConceptsLearned] = useState('');
  const [detailedNotes, setDetailedNotes] = useState('');
  const [notesTab, setNotesTab] = useState<'write' | 'preview'>('write');
  const [practicalExercises, setPracticalExercises] = useState('');
  const [codeSnippets, setCodeSnippets] = useState('');
  const [importantFormulas, setImportantFormulas] = useState('');
  const [resourceUrls, setResourceUrls] = useState<ExternalResourceLink[]>([]);
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [difficultyLevel, setDifficultyLevel] = useState<DifficultyLevel>('Intermediate');
  const [understandingLevel, setUnderstandingLevel] = useState<number>(3);
  const [completionStatus, setCompletionStatus] = useState<CompletionStatus>('In Progress');
  const [personalObservations, setPersonalObservations] = useState('');
  const [nextTopics, setNextTopics] = useState('');

  const [pendingAttachments, setPendingAttachments] = useState<
    Omit<RecordAttachment, 'uid' | 'recordId'>[]
  >([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const existingAttachments = useMemo(
    () => (editingRecord ? attachments.filter((a) => a.recordId === editingRecord.id) : []),
    [attachments, editingRecord]
  );

  const subCategories = useMemo(
    () =>
      categoryId
        ? categories.filter((c) => c.parentId === categoryId).sort((a, b) => a.sortOrder - b.sortOrder)
        : [],
    [categories, categoryId]
  );

  useEffect(() => {
    if (editingRecord) {
      setTitle(editingRecord.title);
      setCategoryId(editingRecord.categoryId || '');
      setSubcategoryId(editingRecord.subcategoryId || '');
      setSubjectName(editingRecord.subjectName);
      setSubcategoryName(editingRecord.subcategoryName || '');
      setDateStudied(editingRecord.dateStudied);
      setDurationMinutes(String(editingRecord.durationMinutes));
      setConceptsLearned(editingRecord.conceptsLearned || '');
      setDetailedNotes(editingRecord.detailedNotes || '');
      setPracticalExercises(editingRecord.practicalExercises || '');
      setCodeSnippets(editingRecord.codeSnippets || '');
      setImportantFormulas(editingRecord.importantFormulas || '');
      setResourceUrls(editingRecord.resourceUrls || []);
      setDifficultyLevel(editingRecord.difficultyLevel);
      setUnderstandingLevel(editingRecord.understandingLevel);
      setCompletionStatus(editingRecord.completionStatus);
      setPersonalObservations(editingRecord.personalObservations || '');
      setNextTopics(editingRecord.nextTopics || '');
      setPendingAttachments([]);
      setErrors({});
    }
  }, [editingRecord]);

  const handleCategorySelect = (selectedId: string) => {
    setCategoryId(selectedId);
    setSubcategoryId('');
    setSubcategoryName('');
    const found = rootCategories.find((c) => c.id === selectedId);
    if (found) {
      setSubjectName(found.name);
    }
  };

  const handleSubcategorySelect = (selectedId: string) => {
    setSubcategoryId(selectedId);
    const found = subCategories.find((c) => c.id === selectedId);
    if (found) {
      setSubcategoryName(found.name);
    }
  };

  const handleAddExternalLink = () => {
    const trimmedUrl = newLinkUrl.trim();
    if (!trimmedUrl) return;
    if (!/^https?:\/\//i.test(trimmedUrl)) {
      setErrors((prev) => ({
        ...prev,
        resourceUrls: 'External link must begin with http:// or https://.',
      }));
      return;
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next.resourceUrls;
      return next;
    });
    setResourceUrls((prev) => [
      ...prev,
      { label: newLinkLabel.trim() || trimmedUrl, url: trimmedUrl },
    ]);
    setNewLinkLabel('');
    setNewLinkUrl('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    for (const file of files) {
      const errMsg = validateAttachmentFile(file);
      if (errMsg) {
        pushToast('error', errMsg);
        continue;
      }
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const raw = String(reader.result || '');
          const idx = raw.indexOf(',');
          resolve(idx >= 0 ? raw.slice(idx + 1) : raw);
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
      setPendingAttachments((prev) => [
        ...prev,
        {
          id: generateSafeId('att'),
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileSize: file.size,
          contentBase64: base64,
        },
      ]);
    }
  };

  const handleResetForm = () => {
    setEditingRecord(null);
    setTitle('');
    setCategoryId('');
    setSubcategoryId('');
    setSubjectName('');
    setSubcategoryName('');
    setDateStudied(todayIso);
    setDurationMinutes('60');
    setConceptsLearned('');
    setDetailedNotes('');
    setPracticalExercises('');
    setCodeSnippets('');
    setImportantFormulas('');
    setResourceUrls([]);
    setDifficultyLevel('Intermediate');
    setUnderstandingLevel(3);
    setCompletionStatus('In Progress');
    setPersonalObservations('');
    setNextTopics('');
    setPendingAttachments([]);
    setErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMinutes = Number(durationMinutes);
    const validationErrors = validateLearningRecordInput({
      title,
      subjectName,
      subcategoryName,
      dateStudied,
      durationMinutes: parsedMinutes,
      difficultyLevel,
      understandingLevel,
      completionStatus,
      resourceUrls,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      pushToast('error', 'Please fix the highlighted fields before saving.');
      return;
    }

    setSubmitting(true);
    try {
      const isNew = !editingRecord;
      const recordId = editingRecord?.id ?? generateSafeId('rec');

      await saveLearningRecord(
        {
          id: recordId,
          title: title.trim(),
          categoryId,
          subcategoryId,
          subjectName: subjectName.trim(),
          subcategoryName: subcategoryName.trim(),
          dateStudied,
          durationMinutes: Math.round(parsedMinutes),
          conceptsLearned: conceptsLearned.trim(),
          detailedNotes,
          practicalExercises: practicalExercises.trim(),
          codeSnippets,
          importantFormulas,
          resourceUrls,
          difficultyLevel,
          understandingLevel,
          completionStatus,
          personalObservations: personalObservations.trim(),
          nextTopics: nextTopics.trim(),
        },
        isNew,
        pendingAttachments
      );

      handleResetForm();
      setActiveSection('overview');
    } catch {
      pushToast('error', 'Failed to save learning record. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#202020]">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">
            {editingRecord ? 'Edit Learning Record' : 'Record Your Learning'}
          </h1>
          <p className="text-sm text-[#A0A0A0] mt-1">
            Capture concepts, derivations, code, links, and attachments. Saving automatically updates your dashboard, charts, and library.
          </p>
        </div>
        {editingRecord && (
          <button
            type="button"
            onClick={handleResetForm}
            className="text-xs text-[#A0A0A0] hover:text-[#F5F5F5] cursor-pointer self-start sm:self-auto"
          >
            Cancel Editing
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Core metadata */}
        <section className="bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#F5F5F5]">Session Metadata</h2>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="rec-title" className="text-xs font-medium text-[#E5E5E5]">
                Topic Title <span className="text-[#76FF03]">*</span>
              </label>
              <input
                id="rec-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors((p) => ({ ...p, title: '' }));
                }}
                placeholder="e.g., Scaled Dot-Product Attention & Multi-Head Mechanics"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] placeholder:text-[#5C5C5C] focus:border-[#76FF03]"
              />
              {errors.title && <p className="text-xs text-red-400">{errors.title}</p>}
            </div>

            {/* Main Subject: Library picker + direct entry */}
            <div className="space-y-1.5">
              <label htmlFor="rec-subject" className="text-xs font-medium text-[#E5E5E5]">
                Main Subject <span className="text-[#76FF03]">*</span>
              </label>
              {rootCategories.length > 0 && (
                <select
                  aria-label="Choose from Knowledge Library categories"
                  value={categoryId}
                  onChange={(e) => handleCategorySelect(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] mb-1.5"
                >
                  <option value="">Select from Knowledge Library (or type below)</option>
                  {rootCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
              <input
                id="rec-subject"
                type="text"
                value={subjectName}
                onChange={(e) => {
                  setSubjectName(e.target.value);
                  if (errors.subjectName) setErrors((p) => ({ ...p, subjectName: '' }));
                }}
                placeholder="e.g., Deep Learning, Mathematics, Python"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] placeholder:text-[#5C5C5C] focus:border-[#76FF03]"
              />
              {errors.subjectName && <p className="text-xs text-red-400">{errors.subjectName}</p>}
            </div>

            {/* Subcategory */}
            <div className="space-y-1.5">
              <label htmlFor="rec-subcategory" className="text-xs font-medium text-[#E5E5E5]">
                Subcategory
              </label>
              {subCategories.length > 0 && (
                <select
                  aria-label="Choose subcategory"
                  value={subcategoryId}
                  onChange={(e) => handleSubcategorySelect(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] mb-1.5"
                >
                  <option value="">Select subcategory (or type below)</option>
                  {subCategories.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.name}
                    </option>
                  ))}
                </select>
              )}
              <input
                id="rec-subcategory"
                type="text"
                value={subcategoryName}
                onChange={(e) => setSubcategoryName(e.target.value)}
                placeholder="e.g., Transformers, Linear Algebra, PyTorch"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] placeholder:text-[#5C5C5C] focus:border-[#76FF03]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="rec-date" className="text-xs font-medium text-[#E5E5E5]">
                Date Studied <span className="text-[#76FF03]">*</span>
              </label>
              <input
                id="rec-date"
                type="date"
                value={dateStudied}
                onChange={(e) => setDateStudied(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] focus:border-[#76FF03]"
              />
              {errors.dateStudied && <p className="text-xs text-red-400">{errors.dateStudied}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="rec-duration" className="text-xs font-medium text-[#E5E5E5]">
                Time Spent (minutes) <span className="text-[#76FF03]">*</span>
              </label>
              <input
                id="rec-duration"
                type="number"
                min={1}
                max={1440}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] focus:border-[#76FF03]"
              />
              {errors.durationMinutes && <p className="text-xs text-red-400">{errors.durationMinutes}</p>}
            </div>
          </div>

          {/* Difficulty, Understanding, Status */}
          <div className="grid md:grid-cols-3 gap-4 pt-2">
            <div className="space-y-1.5">
              <label htmlFor="rec-difficulty" className="text-xs font-medium text-[#E5E5E5]">
                Difficulty Level
              </label>
              <select
                id="rec-difficulty"
                value={difficultyLevel}
                onChange={(e) => setDifficultyLevel(e.target.value as DifficultyLevel)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              >
                {DIFFICULTY_LEVELS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#E5E5E5] block">
                Understanding Level ({understandingLevel}/5)
              </span>
              <div className="flex items-center gap-1.5 p-1 bg-[#101010] border border-[#282828] rounded-lg">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setUnderstandingLevel(lvl)}
                    className={`flex-1 py-1.5 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                      understandingLevel === lvl
                        ? 'bg-[#76FF03] text-[#050505] font-semibold'
                        : 'text-[#A0A0A0] hover:text-[#F5F5F5]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="rec-status" className="text-xs font-medium text-[#E5E5E5]">
                Completion Status
              </label>
              <select
                id="rec-status"
                value={completionStatus}
                onChange={(e) => setCompletionStatus(e.target.value as CompletionStatus)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              >
                {COMPLETION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Detailed Notes (Markdown Editor with Live Preview) & Concepts */}
        <section className="bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="rec-concepts" className="text-xs font-medium text-[#E5E5E5]">
              Concepts Learned
            </label>
            <textarea
              id="rec-concepts"
              rows={2}
              value={conceptsLearned}
              onChange={(e) => setConceptsLearned(e.target.value)}
              placeholder="Key theoretical principles, theorems, or architectural patterns covered..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] placeholder:text-[#5C5C5C]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="rec-notes" className="text-xs font-medium text-[#E5E5E5]">
                Detailed Personal Notes (Markdown Supported)
              </label>
              <div className="flex items-center gap-1 p-0.5 bg-[#101010] border border-[#262626] rounded-lg">
                <button
                  type="button"
                  onClick={() => setNotesTab('write')}
                  className={`px-3 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                    notesTab === 'write' ? 'bg-[#222222] text-[#76FF03] font-medium' : 'text-[#A0A0A0]'
                  }`}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setNotesTab('preview')}
                  className={`px-3 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                    notesTab === 'preview' ? 'bg-[#222222] text-[#76FF03] font-medium' : 'text-[#A0A0A0]'
                  }`}
                >
                  Preview
                </button>
              </div>
            </div>

            {notesTab === 'write' ? (
              <textarea
                id="rec-notes"
                rows={7}
                value={detailedNotes}
                onChange={(e) => setDetailedNotes(e.target.value)}
                placeholder={'## Intuition\nWrite structured Markdown notes using headings, lists, **bold**, and `inline code`...'}
                className="w-full px-3.5 py-3 text-sm font-mono rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] placeholder:text-[#5C5C5C] leading-relaxed"
              />
            ) : (
              <div className="min-h-[176px] p-4 rounded-lg bg-[#101010] border border-[#282828]">
                <MarkdownRenderer content={detailedNotes} />
              </div>
            )}
          </div>
        </section>

        {/* Practical Exercises, Code Snippets & Formulas */}
        <section className="bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#F5F5F5]">Practice, Code & Mathematical Formulations</h2>

          <div className="space-y-1.5">
            <label htmlFor="rec-exercises" className="text-xs font-medium text-[#E5E5E5]">
              Practical Exercises
            </label>
            <textarea
              id="rec-exercises"
              rows={3}
              value={practicalExercises}
              onChange={(e) => setPracticalExercises(e.target.value)}
              placeholder="Notebooks built, derivations solved by hand, benchmarks run..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] placeholder:text-[#5C5C5C]"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="rec-code" className="text-xs font-medium text-[#E5E5E5]">
                Code Snippets
              </label>
              <textarea
                id="rec-code"
                rows={5}
                value={codeSnippets}
                onChange={(e) => setCodeSnippets(e.target.value)}
                placeholder="scores = (Q @ K.transpose(-2, -1)) / math.sqrt(d_k)"
                className="w-full px-3.5 py-2.5 text-xs font-mono rounded-lg bg-[#101010] border border-[#282828] text-[#A3FF12] placeholder:text-[#5C5C5C]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="rec-formulas" className="text-xs font-medium text-[#E5E5E5]">
                Important Formulas
              </label>
              <textarea
                id="rec-formulas"
                rows={5}
                value={importantFormulas}
                onChange={(e) => setImportantFormulas(e.target.value)}
                placeholder="Attention(Q, K, V) = softmax(Q K^T / sqrt(d_k)) V"
                className="w-full px-3.5 py-2.5 text-xs font-mono rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] placeholder:text-[#5C5C5C]"
              />
            </div>
          </div>
        </section>

        {/* Dual Attachments: External Resource URLs + Direct File Uploads */}
        <section className="bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-5">
          <h2 className="text-sm font-semibold text-[#F5F5F5]">Resources & Attachments</h2>

          {/* External Links */}
          <div className="space-y-2.5">
            <span className="text-xs font-medium text-[#E5E5E5] flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-[#76FF03]" />
              <span>External Resource URLs</span>
            </span>
            <div className="grid sm:grid-cols-12 gap-2">
              <input
                type="text"
                aria-label="Resource link label"
                value={newLinkLabel}
                onChange={(e) => setNewLinkLabel(e.target.value)}
                placeholder="Label (e.g., arXiv Paper)"
                className="sm:col-span-4 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              />
              <input
                type="url"
                aria-label="Resource URL"
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
                placeholder="https://arxiv.org/abs/1706.03762"
                className="sm:col-span-6 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              />
              <button
                type="button"
                onClick={handleAddExternalLink}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-medium bg-[#1E1E1E] border border-[#303030] text-[#F5F5F5] hover:border-[#76FF03]/50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Link</span>
              </button>
            </div>
            {errors.resourceUrls && <p className="text-xs text-red-400">{errors.resourceUrls}</p>}

            {resourceUrls.length > 0 && (
              <ul className="divide-y divide-[#222222] border border-[#242424] rounded-lg bg-[#101010]">
                {resourceUrls.map((link, idx) => (
                  <li key={`${link.url}-${idx}`} className="px-3 py-2 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="text-[#F5F5F5] truncate">{link.label}</p>
                      <p className="text-[#A0A0A0] font-mono text-[11px] truncate">{link.url}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setResourceUrls((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove link ${link.label}`}
                      className="p-1.5 text-[#A0A0A0] hover:text-red-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Direct File Uploads */}
          <div className="space-y-2.5 pt-2 border-t border-[#222222]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#E5E5E5] flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-[#76FF03]" />
                <span>Direct File Uploads (PDF, Images, Docs, Code · max 500 KB each)</span>
              </span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1E1E1E] border border-[#303030] text-[#F5F5F5] hover:border-[#76FF03]/50 cursor-pointer w-fit">
                <Upload className="w-3.5 h-3.5 text-[#76FF03]" />
                <span>Upload Files</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.md,.txt,.py,.ipynb,.ts,.tsx,.js,.sql,.json,.csv,.r,.yaml,.yml"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            {(existingAttachments.length > 0 || pendingAttachments.length > 0) && (
              <ul className="divide-y divide-[#222222] border border-[#242424] rounded-lg bg-[#101010]">
                {existingAttachments.map((att) => (
                  <li key={att.id} className="px-3 py-2 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-[#76FF03] shrink-0" />
                      <span className="text-[#F5F5F5] truncate">{att.fileName}</span>
                      <span className="text-[#A0A0A0] font-mono text-[11px] shrink-0">
                        {Math.ceil(att.fileSize / 1024)} KB · Saved
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteAttachment(att.id)}
                      aria-label={`Delete saved attachment ${att.fileName}`}
                      className="p-1.5 text-[#A0A0A0] hover:text-red-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
                {pendingAttachments.map((att) => (
                  <li key={att.id} className="px-3 py-2 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-[#A3FF12] shrink-0" />
                      <span className="text-[#F5F5F5] truncate">{att.fileName}</span>
                      <span className="text-[#A0A0A0] font-mono text-[11px] shrink-0">
                        {Math.ceil(att.fileSize / 1024)} KB · Ready to upload
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingAttachments((prev) => prev.filter((p) => p.id !== att.id))}
                      aria-label={`Remove pending attachment ${att.fileName}`}
                      className="p-1.5 text-[#A0A0A0] hover:text-red-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Reflections & Next Topics */}
        <section className="bg-[#151515] border border-[#242424] rounded-xl p-5 grid md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="rec-observations" className="text-xs font-medium text-[#E5E5E5]">
              Personal Observations
            </label>
            <textarea
              id="rec-observations"
              rows={3}
              value={personalObservations}
              onChange={(e) => setPersonalObservations(e.target.value)}
              placeholder="What clicked immediately? What still feels fuzzy and deserves revision?"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] placeholder:text-[#5C5C5C]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rec-next" className="text-xs font-medium text-[#E5E5E5]">
              Next Topics to Study
            </label>
            <textarea
              id="rec-next"
              rows={3}
              value={nextTopics}
              onChange={(e) => setNextTopics(e.target.value)}
              placeholder="Follow-up papers, modules, or implementations to tackle next..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] placeholder:text-[#5C5C5C]"
            />
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleResetForm}
            className="px-4 py-2.5 rounded-lg text-xs font-medium text-[#A0A0A0] hover:text-[#F5F5F5] bg-[#151515] border border-[#282828] cursor-pointer"
          >
            Clear Form
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>
              {submitting
                ? 'Saving...'
                : editingRecord
                  ? 'Update Learning Record'
                  : 'Save Learning Record'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
