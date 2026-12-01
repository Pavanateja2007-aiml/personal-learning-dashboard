import React, { useMemo, useState } from 'react';
import {
  Bot,
  CalendarClock,
  Download,
  Edit3,
  ExternalLink,
  LayoutGrid,
  List,
  PlusCircle,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { LearningRecord, RecordAttachment } from '../types';
import { addDaysIso } from '../utils/analytics';
import { generateSafeId, sanitizeExternalUrl } from '../utils/validation';
import { MarkdownRenderer } from './MarkdownRenderer';

function downloadAttachment(att: RecordAttachment) {
  const bytes = Uint8Array.from(atob(att.contentBase64), (c) => c.charCodeAt(0));
  const blob = new Blob([bytes], { type: att.mimeType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = att.fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export const MyLearningView: React.FC = () => {
  const {
    records,
    attachments,
    setActiveSection,
    setEditingRecord,
    deleteLearningRecord,
    saveRevision,
    openMentorWithRecord,
    todayIso,
  } = useWorkspace();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [understandingFilter, setUnderstandingFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [selectedRecord, setSelectedRecord] = useState<LearningRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const uniqueSubjects = useMemo(
    () => [...new Set(records.map((r) => r.subjectName).filter(Boolean))].sort(),
    [records]
  );

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...records]
      .filter((r) => {
        if (subjectFilter && r.subjectName !== subjectFilter) return false;
        if (difficultyFilter && r.difficultyLevel !== difficultyFilter) return false;
        if (statusFilter && r.completionStatus !== statusFilter) return false;
        if (understandingFilter && String(r.understandingLevel) !== understandingFilter) return false;
        if (dateFilter && r.dateStudied !== dateFilter) return false;
        if (q) {
          const hay = `${r.title} ${r.subjectName} ${r.subcategoryName} ${r.conceptsLearned} ${r.detailedNotes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.dateStudied.localeCompare(a.dateStudied));
  }, [records, searchQuery, subjectFilter, difficultyFilter, statusFilter, understandingFilter, dateFilter]);

  const selectedAttachments = useMemo(
    () => (selectedRecord ? attachments.filter((a) => a.recordId === selectedRecord.id) : []),
    [attachments, selectedRecord]
  );

  const handleEdit = (rec: LearningRecord) => {
    setSelectedRecord(null);
    setEditingRecord(rec);
    setActiveSection('add-learning');
  };

  const handleDelete = async (id: string) => {
    await deleteLearningRecord(id);
    setConfirmDeleteId(null);
    if (selectedRecord?.id === id) setSelectedRecord(null);
  };

  const handleScheduleRevision = async (rec: LearningRecord) => {
    await saveRevision(
      {
        id: generateSafeId('rev'),
        recordId: rec.id,
        topicTitle: rec.title,
        scheduledDate: addDaysIso(todayIso, 3),
        status: 'Scheduled',
        notes: `Review key concepts & formulas from ${rec.subjectName}.`,
        completedAt: '',
      },
      true
    );
  };

  const hasFilters = Boolean(
    searchQuery || subjectFilter || difficultyFilter || statusFilter || understandingFilter || dateFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#202020]">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">My Learning</h1>
          <p className="text-sm text-[#A0A0A0] mt-1">
            Search, filter, revisit, edit, and revise all {records.length} recorded study sessions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-[#151515] border border-[#242424]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`px-2.5 py-1.5 rounded-md text-xs flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'grid' ? 'bg-[#222222] text-[#76FF03]' : 'text-[#A0A0A0] hover:text-[#F5F5F5]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`px-2.5 py-1.5 rounded-md text-xs flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'list' ? 'bg-[#222222] text-[#76FF03]' : 'text-[#A0A0A0] hover:text-[#F5F5F5]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <section aria-label="Search and filter learning records" className="bg-[#151515] border border-[#242424] rounded-xl p-4 space-y-3">
        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search topics and notes"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic, concept, or notes..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] placeholder:text-[#666666]"
            />
          </div>

          <select
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
          >
            <option value="">All Subjects</option>
            {uniqueSubjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
          >
            <option value="">All Difficulties</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
            <option value="Frontier">Frontier</option>
          </select>

          <select
            aria-label="Filter by completion status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
          >
            <option value="">All Statuses</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Needs Revision">Needs Revision</option>
          </select>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by understanding level"
              value={understandingFilter}
              onChange={(e) => setUnderstandingFilter(e.target.value)}
              className="flex-1 px-2.5 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            >
              <option value="">Level</option>
              {[1, 2, 3, 4, 5].map((l) => (
                <option key={l} value={String(l)}>
                  L{l}/5
                </option>
              ))}
            </select>
            <input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-32 px-2 py-2 text-xs font-mono rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            />
          </div>
        </div>

        {hasFilters && (
          <div className="flex items-center justify-between text-xs text-[#A0A0A0] pt-1">
            <span>
              Showing <strong className="font-mono text-[#F5F5F5]">{filteredRecords.length}</strong> of{' '}
              <strong className="font-mono text-[#F5F5F5]">{records.length}</strong> records
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSubjectFilter('');
                setDifficultyFilter('');
                setStatusFilter('');
                setUnderstandingFilter('');
                setDateFilter('');
              }}
              className="text-[#76FF03] hover:text-[#A3FF12] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </section>

      {/* Empty state */}
      {filteredRecords.length === 0 ? (
        <div className="bg-[#151515] border border-[#242424] rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-[#F5F5F5]">
            {records.length === 0 ? 'No learning records yet' : 'No records match your filters'}
          </p>
          <p className="text-sm text-[#A0A0A0] max-w-md mx-auto">
            {records.length === 0
              ? 'Start documenting your AI/ML concepts, code implementations, and derivations to build your searchable personal archive.'
              : 'Try broadening your search terms or clearing one of the active filters.'}
          </p>
          {records.length === 0 && (
            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setActiveSection('add-learning');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer mt-2"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Record Your First Topic</span>
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredRecords.map((rec) => {
            const attCount = attachments.filter((a) => a.recordId === rec.id).length;
            return (
              <article
                key={rec.id}
                className="bg-[#151515] border border-[#242424] hover:border-[#76FF03]/40 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#A0A0A0]">
                    <span className="truncate">
                      {rec.subjectName}
                      {rec.subcategoryName ? ` / ${rec.subcategoryName}` : ''}
                    </span>
                    <span className="font-mono tabular-nums shrink-0">{rec.dateStudied}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedRecord(rec)}
                    className="text-left block w-full cursor-pointer group"
                  >
                    <h3 className="text-base font-semibold text-[#F5F5F5] group-hover:text-[#76FF03] transition-colors line-clamp-2">
                      {rec.title}
                    </h3>
                  </button>

                  {rec.conceptsLearned && (
                    <p className="text-xs text-[#A0A0A0] line-clamp-2 leading-relaxed">
                      {rec.conceptsLearned}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#222222] flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-mono tabular-nums text-[#A0A0A0]">
                    <span className="text-[#F5F5F5]">{rec.durationMinutes}m</span>
                    <span aria-hidden="true">·</span>
                    <span>{rec.difficultyLevel}</span>
                    <span aria-hidden="true">·</span>
                    <span>L{rec.understandingLevel}/5</span>
                    {attCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{attCount} file{attCount > 1 ? 's' : ''}</span>
                      </>
                    )}
                  </div>
                  <span
                    className={`font-medium shrink-0 ${
                      rec.completionStatus === 'Completed'
                        ? 'text-[#76FF03]'
                        : rec.completionStatus === 'Needs Revision'
                          ? 'text-amber-400'
                          : 'text-[#A0A0A0]'
                    }`}
                  >
                    {rec.completionStatus}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#151515] border border-[#242424] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#242424] text-xs text-[#A0A0A0]">
                <th className="py-3 px-4 font-medium">Topic</th>
                <th className="py-3 px-4 font-medium">Subject</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium text-right">Duration</th>
                <th className="py-3 px-4 font-medium">Difficulty</th>
                <th className="py-3 px-4 font-medium text-right">Level</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202020] text-sm">
              {filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-[#1A1A1A] transition-colors">
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => setSelectedRecord(rec)}
                      className="font-medium text-[#F5F5F5] hover:text-[#76FF03] text-left cursor-pointer"
                    >
                      {rec.title}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#A0A0A0]">
                    {rec.subjectName}
                    {rec.subcategoryName ? ` · ${rec.subcategoryName}` : ''}
                  </td>
                  <td className="py-3 px-4 text-xs font-mono tabular-nums text-[#A0A0A0]">
                    {rec.dateStudied}
                  </td>
                  <td className="py-3 px-4 text-xs font-mono tabular-nums text-right text-[#F5F5F5]">
                    {rec.durationMinutes}m
                  </td>
                  <td className="py-3 px-4 text-xs text-[#A0A0A0]">{rec.difficultyLevel}</td>
                  <td className="py-3 px-4 text-xs font-mono tabular-nums text-right text-[#F5F5F5]">
                    {rec.understandingLevel}/5
                  </td>
                  <td className="py-3 px-4 text-xs">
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
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEdit(rec)}
                        aria-label={`Edit ${rec.title}`}
                        className="p-1.5 text-[#A0A0A0] hover:text-[#76FF03] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(rec.id)}
                        aria-label={`Delete ${rec.title}`}
                        className="p-1.5 text-[#A0A0A0] hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Full Record Detail Sheet */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          role="dialog"
          aria-label={`Learning record details: ${selectedRecord.title}`}
        >
          <div className="bg-[#121212] border border-[#2A2A2A] rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#242424] flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <p className="text-xs text-[#A0A0A0] flex flex-wrap items-center gap-x-2">
                  <span className="text-[#76FF03] font-medium">{selectedRecord.subjectName}</span>
                  {selectedRecord.subcategoryName && (
                    <>
                      <span aria-hidden="true">/</span>
                      <span>{selectedRecord.subcategoryName}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{selectedRecord.dateStudied}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{selectedRecord.durationMinutes} min</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedRecord.difficultyLevel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">Understanding {selectedRecord.understandingLevel}/5</span>
                </p>
                <h2 className="text-xl font-bold text-[#F5F5F5]">{selectedRecord.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close record details"
                className="p-1.5 text-[#A0A0A0] hover:text-[#F5F5F5] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {selectedRecord.conceptsLearned && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-mono text-[#76FF03]">Concepts Learned</h3>
                  <p className="text-sm text-[#E5E5E5] leading-relaxed whitespace-pre-wrap">
                    {selectedRecord.conceptsLearned}
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <h3 className="text-xs font-mono text-[#76FF03]">Detailed Personal Notes</h3>
                <div className="p-4 rounded-lg bg-[#171717] border border-[#242424]">
                  <MarkdownRenderer content={selectedRecord.detailedNotes} />
                </div>
              </div>

              {selectedRecord.practicalExercises && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-mono text-[#76FF03]">Practical Exercises</h3>
                  <p className="text-sm text-[#D4D4D4] whitespace-pre-wrap leading-relaxed">
                    {selectedRecord.practicalExercises}
                  </p>
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-4">
                {selectedRecord.codeSnippets && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-mono text-[#76FF03]">Code Snippets</h3>
                    <pre className="p-4 rounded-lg bg-[#0A0A0A] border border-[#242424] text-xs font-mono text-[#A3FF12] overflow-x-auto leading-relaxed">
                      <code>{selectedRecord.codeSnippets}</code>
                    </pre>
                  </div>
                )}

                {selectedRecord.importantFormulas && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-mono text-[#76FF03]">Important Formulas</h3>
                    <pre className="p-4 rounded-lg bg-[#0A0A0A] border border-[#242424] text-xs font-mono text-[#F5F5F5] overflow-x-auto leading-relaxed">
                      <code>{selectedRecord.importantFormulas}</code>
                    </pre>
                  </div>
                )}
              </div>

              {(selectedRecord.resourceUrls.length > 0 || selectedAttachments.length > 0) && (
                <div className="space-y-3 pt-2 border-t border-[#222222]">
                  <h3 className="text-xs font-mono text-[#76FF03]">Resources & Attachments</h3>
                  {selectedRecord.resourceUrls.length > 0 && (
                    <div className="space-y-1.5">
                      {selectedRecord.resourceUrls.map((link, idx) => {
                        const safeHref = sanitizeExternalUrl(link.url);
                        if (!safeHref) return null;
                        return (
                          <a
                            key={`${safeHref}-${idx}`}
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#171717] border border-[#242424] hover:border-[#76FF03]/40 text-xs text-[#F5F5F5]"
                          >
                            <span className="truncate">{link.label || safeHref}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-[#76FF03] shrink-0" />
                          </a>
                        );
                      })}
                    </div>
                  )}
                  {selectedAttachments.length > 0 && (
                    <div className="space-y-1.5">
                      {selectedAttachments.map((att) => (
                        <button
                          key={att.id}
                          type="button"
                          onClick={() => downloadAttachment(att)}
                          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#171717] border border-[#242424] hover:border-[#76FF03]/40 text-xs text-[#F5F5F5] cursor-pointer"
                        >
                          <span className="truncate">
                            {att.fileName}{' '}
                            <span className="text-[#A0A0A0] font-mono">
                              ({Math.ceil(att.fileSize / 1024)} KB)
                            </span>
                          </span>
                          <Download className="w-3.5 h-3.5 text-[#76FF03] shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {(selectedRecord.personalObservations || selectedRecord.nextTopics) && (
                <div className="grid md:grid-cols-2 gap-4 pt-2 border-t border-[#222222]">
                  {selectedRecord.personalObservations && (
                    <div className="space-y-1">
                      <h3 className="text-xs font-mono text-[#A0A0A0]">Personal Observations</h3>
                      <p className="text-sm text-[#D4D4D4] whitespace-pre-wrap">
                        {selectedRecord.personalObservations}
                      </p>
                    </div>
                  )}
                  {selectedRecord.nextTopics && (
                    <div className="space-y-1">
                      <h3 className="text-xs font-mono text-[#A0A0A0]">Next Topics to Study</h3>
                      <p className="text-sm text-[#D4D4D4] whitespace-pre-wrap">
                        {selectedRecord.nextTopics}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#242424] bg-[#101010] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const rec = selectedRecord;
                    setSelectedRecord(null);
                    openMentorWithRecord(rec);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#181818] border border-[#2C2C2C] text-[#F5F5F5] hover:border-[#76FF03]/50 cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5 text-[#76FF03]" />
                  <span>Ask AI Mentor</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleScheduleRevision(selectedRecord)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#181818] border border-[#2C2C2C] text-[#F5F5F5] hover:border-[#76FF03]/50 cursor-pointer"
                >
                  <CalendarClock className="w-3.5 h-3.5 text-[#76FF03]" />
                  <span>Schedule Revision (+3d)</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleEdit(selectedRecord)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Record</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selectedRecord.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#1C1212] border border-red-500/40 text-red-300 hover:bg-red-950/50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75" role="dialog" aria-label="Confirm record deletion">
          <div className="bg-[#151515] border border-[#2A2A2A] rounded-xl max-w-sm w-full p-5 space-y-4">
            <h3 className="text-base font-semibold text-[#F5F5F5]">Delete Learning Record?</h3>
            <p className="text-xs text-[#A0A0A0] leading-relaxed">
              This will permanently remove the learning record and its uploaded file attachments from your workspace.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-3.5 py-2 rounded-lg text-xs text-[#A0A0A0] hover:text-[#F5F5F5] bg-[#101010] border border-[#262626] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDeleteId)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-500 cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
