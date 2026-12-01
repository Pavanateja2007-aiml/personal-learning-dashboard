import React, { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { ResourceType } from '../types';
import { computeEffectiveRevisionStatus } from '../utils/analytics';
import { generateSafeId, isValidSafeUrl, sanitizeExternalUrl } from '../utils/validation';

const RESOURCE_TYPES: ResourceType[] = [
  'Documentation',
  'Research Paper',
  'YouTube',
  'Online Course',
  'GitHub',
  'Article',
  'Book',
];

export const ResourcesView: React.FC = () => {
  const {
    records,
    resources,
    revisions,
    saveResource,
    deleteResource,
    saveRevision,
    deleteRevision,
    todayIso,
    pushToast,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<'resources' | 'revisions'>('resources');
  const [typeFilter, setTypeFilter] = useState('');

  // Resource form
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState<ResourceType>('Documentation');
  const [resUrl, setResUrl] = useState('');
  const [resNotes, setResNotes] = useState('');
  const [resLinkedRecordId, setResLinkedRecordId] = useState('');

  // Revision form
  const [revRecordId, setRevRecordId] = useState('');
  const [revTitle, setRevTitle] = useState('');
  const [revDate, setRevDate] = useState(todayIso);
  const [revNotes, setRevNotes] = useState('');

  const filteredResources = useMemo(
    () =>
      typeFilter ? resources.filter((r) => r.resourceType === typeFilter) : resources,
    [resources, typeFilter]
  );

  const sortedRevisions = useMemo(
    () =>
      [...revisions].sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate)),
    [revisions]
  );

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim()) {
      pushToast('error', 'Resource title is required.');
      return;
    }
    if (resUrl.trim() && !isValidSafeUrl(resUrl)) {
      pushToast('error', 'URL must start with http:// or https://.');
      return;
    }
    await saveResource(
      {
        id: generateSafeId('res'),
        title: resTitle.trim(),
        resourceType: resType,
        url: resUrl.trim(),
        notes: resNotes.trim(),
        linkedRecordId: resLinkedRecordId,
      },
      true
    );
    setResTitle('');
    setResUrl('');
    setResNotes('');
    setResLinkedRecordId('');
  };

  const handleAddRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    const linked = records.find((r) => r.id === revRecordId);
    const topicTitle = revTitle.trim() || linked?.title || '';
    if (!topicTitle) {
      pushToast('error', 'Select a learning record or enter a topic title to revise.');
      return;
    }
    await saveRevision(
      {
        id: generateSafeId('rev'),
        recordId: revRecordId,
        topicTitle,
        scheduledDate: revDate || todayIso,
        status: 'Scheduled',
        notes: revNotes.trim(),
        completedAt: '',
      },
      true
    );
    setRevRecordId('');
    setRevTitle('');
    setRevNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#202020]">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">Resources & Revision</h1>
          <p className="text-sm text-[#A0A0A0] mt-1">
            Curate papers, docs, courses, and repositories linked to your notes, and schedule spaced-repetition reviews.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#151515] border border-[#242424] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('resources')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              activeTab === 'resources' ? 'bg-[#222222] text-[#76FF03]' : 'text-[#A0A0A0] hover:text-[#F5F5F5]'
            }`}
          >
            Resources ({resources.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('revisions')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              activeTab === 'revisions' ? 'bg-[#222222] text-[#76FF03]' : 'text-[#A0A0A0] hover:text-[#F5F5F5]'
            }`}
          >
            Revision Queue ({revisions.length})
          </button>
        </div>
      </div>

      {activeTab === 'resources' ? (
        <div className="space-y-5">
          <form
            onSubmit={handleAddResource}
            className="bg-[#151515] border border-[#242424] rounded-xl p-5 grid sm:grid-cols-12 gap-3"
          >
            <input
              type="text"
              aria-label="Resource title"
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              placeholder="Resource title (e.g., PyTorch Autograd Documentation)"
              className="sm:col-span-4 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            />
            <select
              aria-label="Resource type"
              value={resType}
              onChange={(e) => setResType(e.target.value as ResourceType)}
              className="sm:col-span-2 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            >
              {RESOURCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="url"
              aria-label="Resource URL"
              value={resUrl}
              onChange={(e) => setResUrl(e.target.value)}
              placeholder="https://..."
              className="sm:col-span-3 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            />
            <select
              aria-label="Link to learning record"
              value={resLinkedRecordId}
              onChange={(e) => setResLinkedRecordId(e.target.value)}
              className="sm:col-span-3 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            >
              <option value="">Link to Record (Optional)</option>
              {records.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              aria-label="Resource notes"
              value={resNotes}
              onChange={(e) => setResNotes(e.target.value)}
              placeholder="Notes or key takeaways (optional)"
              className="sm:col-span-10 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save Resource</span>
            </button>
          </form>

          {/* Type filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTypeFilter('')}
              className={`px-3 py-1.5 rounded-lg text-xs cursor-pointer border ${
                typeFilter === ''
                  ? 'bg-[#1A1A1A] text-[#76FF03] border-[#76FF03]/40'
                  : 'bg-[#151515] text-[#A0A0A0] border-[#242424] hover:text-[#F5F5F5]'
              }`}
            >
              All
            </button>
            {RESOURCE_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-lg text-xs cursor-pointer border ${
                  typeFilter === t
                    ? 'bg-[#1A1A1A] text-[#76FF03] border-[#76FF03]/40'
                    : 'bg-[#151515] text-[#A0A0A0] border-[#242424] hover:text-[#F5F5F5]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {filteredResources.length === 0 ? (
            <div className="bg-[#151515] border border-[#242424] rounded-xl p-10 text-center text-sm text-[#A0A0A0]">
              No resources saved yet. Add papers, docs, GitHub repos, books, or courses above.
            </div>
          ) : (
            <div className="bg-[#151515] border border-[#242424] rounded-xl divide-y divide-[#202020]">
              {filteredResources.map((item) => {
                const safeHref = sanitizeExternalUrl(item.url);
                const linkedRec = records.find((r) => r.id === item.linkedRecordId);
                return (
                  <div
                    key={item.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-mono text-[#76FF03]">
                        {item.resourceType}
                        {linkedRec && (
                          <span className="text-[#A0A0A0]"> · Linked to: {linkedRec.title}</span>
                        )}
                      </p>
                      <p className="text-sm font-semibold text-[#F5F5F5]">{item.title}</p>
                      {item.notes && <p className="text-xs text-[#A0A0A0]">{item.notes}</p>}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {safeHref && (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-[#76FF03] hover:text-[#A3FF12]"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteResource(item.id)}
                        aria-label={`Delete resource ${item.title}`}
                        className="p-1.5 text-[#666666] hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <form
            onSubmit={handleAddRevision}
            className="bg-[#151515] border border-[#242424] rounded-xl p-5 grid sm:grid-cols-12 gap-3"
          >
            <select
              aria-label="Select learning record for revision"
              value={revRecordId}
              onChange={(e) => {
                setRevRecordId(e.target.value);
                const found = records.find((r) => r.id === e.target.value);
                if (found && !revTitle.trim()) setRevTitle(found.title);
              }}
              className="sm:col-span-3 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            >
              <option value="">Select Record (Optional)</option>
              {records.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              aria-label="Revision topic title"
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Topic to revise"
              className="sm:col-span-3 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            />
            <input
              type="date"
              aria-label="Scheduled revision date"
              value={revDate}
              onChange={(e) => setRevDate(e.target.value)}
              className="sm:col-span-2 px-3 py-2 text-xs font-mono rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            />
            <input
              type="text"
              aria-label="Revision notes"
              value={revNotes}
              onChange={(e) => setRevNotes(e.target.value)}
              placeholder="Focus areas (optional)"
              className="sm:col-span-2 px-3 py-2 text-xs rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>Schedule</span>
            </button>
          </form>

          {sortedRevisions.length === 0 ? (
            <div className="bg-[#151515] border border-[#242424] rounded-xl p-10 text-center text-sm text-[#A0A0A0]">
              No revisions scheduled. Mark challenging topics for spaced repetition above or from any Learning Record.
            </div>
          ) : (
            <div className="bg-[#151515] border border-[#242424] rounded-xl divide-y divide-[#202020]">
              {sortedRevisions.map((rev) => {
                const effStatus = computeEffectiveRevisionStatus(rev, todayIso);
                return (
                  <div
                    key={rev.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-mono tabular-nums">
                        <span
                          className={
                            effStatus === 'Completed'
                              ? 'text-[#76FF03]'
                              : effStatus === 'Overdue'
                                ? 'text-amber-400'
                                : 'text-[#A0A0A0]'
                          }
                        >
                          {effStatus}
                        </span>
                        <span className="text-[#666666] mx-1.5">·</span>
                        <span className="text-[#A0A0A0]">Scheduled {rev.scheduledDate}</span>
                      </p>
                      <p
                        className={`text-sm font-medium ${
                          effStatus === 'Completed' ? 'text-[#A0A0A0] line-through' : 'text-[#F5F5F5]'
                        }`}
                      >
                        {rev.topicTitle}
                      </p>
                      {rev.notes && <p className="text-xs text-[#A0A0A0]">{rev.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          saveRevision(
                            {
                              ...rev,
                              status: rev.status === 'Completed' ? 'Scheduled' : 'Completed',
                              completedAt: rev.status === 'Completed' ? '' : todayIso,
                            },
                            false
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1A1A1A] border border-[#2E2E2E] text-[#F5F5F5] hover:border-[#76FF03]/50 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#76FF03]" />
                        <span>{rev.status === 'Completed' ? 'Reopen' : 'Mark Revised'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteRevision(rev.id)}
                        aria-label={`Delete revision ${rev.topicTitle}`}
                        className="p-1.5 text-[#666666] hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
