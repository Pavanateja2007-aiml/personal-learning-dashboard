import React, { useState } from 'react';
import { Edit3, ExternalLink, Github, Plus, Trash2, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { Project, ProjectStatus } from '../types';
import { generateSafeId, isValidSafeUrl, sanitizeExternalUrl } from '../utils/validation';
import { MarkdownRenderer } from './MarkdownRenderer';

const PROJECT_STATUSES: ProjectStatus[] = ['Planning', 'In Progress', 'Completed', 'Archived'];

export const ProjectsView: React.FC = () => {
  const { projects, saveProject, deleteProject, todayIso, pushToast } = useWorkspace();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [viewing, setViewing] = useState<Project | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [techStack, setTechStack] = useState('');
  const [algorithmsUsed, setAlgorithmsUsed] = useState('');
  const [dataset, setDataset] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [documentation, setDocumentation] = useState('');
  const [startDate, setStartDate] = useState(todayIso);
  const [completionDate, setCompletionDate] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('In Progress');
  const [formError, setFormError] = useState('');

  const openNewForm = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setTechStack('');
    setAlgorithmsUsed('');
    setDataset('');
    setGithubUrl('');
    setLiveUrl('');
    setDocumentation('');
    setStartDate(todayIso);
    setCompletionDate('');
    setStatus('In Progress');
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (proj: Project) => {
    setEditing(proj);
    setName(proj.name);
    setDescription(proj.description);
    setTechStack(proj.techStack);
    setAlgorithmsUsed(proj.algorithmsUsed);
    setDataset(proj.dataset);
    setGithubUrl(proj.githubUrl);
    setLiveUrl(proj.liveUrl);
    setDocumentation(proj.documentation);
    setStartDate(proj.startDate);
    setCompletionDate(proj.completionDate);
    setStatus(proj.status);
    setFormError('');
    setViewing(null);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Project name is required.');
      return;
    }
    if ((githubUrl.trim() && !isValidSafeUrl(githubUrl)) || (liveUrl.trim() && !isValidSafeUrl(liveUrl))) {
      setFormError('GitHub and Live URLs must start with http:// or https://.');
      return;
    }

    await saveProject(
      {
        id: editing?.id ?? generateSafeId('proj'),
        name: name.trim(),
        description: description.trim(),
        techStack: techStack.trim(),
        algorithmsUsed: algorithmsUsed.trim(),
        dataset: dataset.trim(),
        githubUrl: githubUrl.trim(),
        liveUrl: liveUrl.trim(),
        documentation,
        startDate,
        completionDate,
        status,
      },
      !editing
    );
    setShowForm(false);
    setEditing(null);
  };

  const handleDelete = async (id: string) => {
    await deleteProject(id);
    if (viewing?.id === id) setViewing(null);
    pushToast('info', 'Project deleted.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#202020]">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">Projects Portfolio</h1>
          <p className="text-sm text-[#A0A0A0] mt-1">
            Document real-world AI/ML implementations, architectures, datasets, repositories, and technical write-ups.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-[#151515] border border-[#2A2A2A] rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#F5F5F5]">
              {editing ? 'Edit Project' : 'Document New AI/ML Project'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Close project form"
              className="p-1.5 text-[#A0A0A0] hover:text-[#F5F5F5] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-3 rounded-lg bg-[#1C1212] border border-red-500/40 text-xs text-red-200">
              {formError}
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="proj-name" className="text-xs font-medium text-[#E5E5E5]">
                Project Name <span className="text-[#76FF03]">*</span>
              </label>
              <input
                id="proj-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Hybrid RAG Evaluation Engine"
                className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-status" className="text-xs font-medium text-[#E5E5E5]">
                Current Status
              </label>
              <select
                id="proj-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="proj-desc" className="text-xs font-medium text-[#E5E5E5]">
                Description
              </label>
              <textarea
                id="proj-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Problem statement, architecture overview, and measurable evaluation metrics..."
                className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-stack" className="text-xs font-medium text-[#E5E5E5]">
                Technology Stack
              </label>
              <input
                id="proj-stack"
                type="text"
                value={techStack}
                onChange={(e) => setTechStack(e.target.value)}
                placeholder="PyTorch, CUDA, FastAPI, Docker, FAISS"
                className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-algos" className="text-xs font-medium text-[#E5E5E5]">
                Algorithms Used
              </label>
              <input
                id="proj-algos"
                type="text"
                value={algorithmsUsed}
                onChange={(e) => setAlgorithmsUsed(e.target.value)}
                placeholder="Transformer Decoder, LoRA, BM25 + Dense Retrieval"
                className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-dataset" className="text-xs font-medium text-[#E5E5E5]">
                Dataset
              </label>
              <input
                id="proj-dataset"
                type="text"
                value={dataset}
                onChange={(e) => setDataset(e.target.value)}
                placeholder="e.g., ImageNet-1K, FineWeb-Edu, Custom Benchmark"
                className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="proj-start" className="text-xs font-medium text-[#E5E5E5]">
                  Start Date
                </label>
                <input
                  id="proj-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="proj-end" className="text-xs font-medium text-[#E5E5E5]">
                  Completion Date
                </label>
                <input
                  id="proj-end"
                  type="date"
                  value={completionDate}
                  onChange={(e) => setCompletionDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-github" className="text-xs font-medium text-[#E5E5E5]">
                GitHub Repository URL
              </label>
              <input
                id="proj-github"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username/repo"
                className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-live" className="text-xs font-medium text-[#E5E5E5]">
                Live Demonstration URL
              </label>
              <input
                id="proj-live"
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://demo.example.com"
                className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="proj-doc" className="text-xs font-medium text-[#E5E5E5]">
                Project Documentation (Markdown)
              </label>
              <textarea
                id="proj-doc"
                rows={4}
                value={documentation}
                onChange={(e) => setDocumentation(e.target.value)}
                placeholder="## Architecture\nDetail training setup, ablation benchmarks, latency figures, and lessons learned..."
                className="w-full px-3.5 py-2 text-xs font-mono rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg text-xs text-[#A0A0A0] bg-[#101010] border border-[#262626] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer"
            >
              {editing ? 'Update Project' : 'Save Project'}
            </button>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <div className="bg-[#151515] border border-[#242424] rounded-xl p-12 text-center space-y-3">
          <h2 className="text-base font-semibold text-[#F5F5F5]">No AI/ML projects documented yet</h2>
          <p className="text-sm text-[#A0A0A0] max-w-md mx-auto">
            Turn theory into engineering proof. Log your notebooks, model implementations, datasets, and benchmarks here.
          </p>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer mt-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Project</span>
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {projects.map((proj) => {
            const safeGithub = sanitizeExternalUrl(proj.githubUrl);
            const safeLive = sanitizeExternalUrl(proj.liveUrl);
            return (
              <article
                key={proj.id}
                className="bg-[#151515] border border-[#242424] hover:border-[#76FF03]/40 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-[#A0A0A0]">
                        <span
                          className={
                            proj.status === 'Completed'
                              ? 'text-[#76FF03]'
                              : proj.status === 'In Progress'
                                ? 'text-[#A3FF12]'
                                : 'text-[#A0A0A0]'
                          }
                        >
                          {proj.status}
                        </span>
                        {proj.startDate && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {proj.startDate}
                              {proj.completionDate ? ` -> ${proj.completionDate}` : ''}
                            </span>
                          </>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => setViewing(proj)}
                        className="text-left mt-1 cursor-pointer group"
                      >
                        <h3 className="text-lg font-semibold text-[#F5F5F5] group-hover:text-[#76FF03] transition-colors">
                          {proj.name}
                        </h3>
                      </button>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(proj)}
                        aria-label={`Edit project ${proj.name}`}
                        className="p-1.5 text-[#A0A0A0] hover:text-[#76FF03] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(proj.id)}
                        aria-label={`Delete project ${proj.name}`}
                        className="p-1.5 text-[#A0A0A0] hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {proj.description && (
                    <p className="text-xs text-[#D4D4D4] leading-relaxed line-clamp-3">
                      {proj.description}
                    </p>
                  )}

                  <dl className="grid grid-cols-1 gap-1.5 text-xs pt-2 border-t border-[#222222]">
                    {proj.techStack && (
                      <div className="flex gap-2">
                        <dt className="text-[#888888] shrink-0">Stack:</dt>
                        <dd className="text-[#E5E5E5] truncate">{proj.techStack}</dd>
                      </div>
                    )}
                    {proj.algorithmsUsed && (
                      <div className="flex gap-2">
                        <dt className="text-[#888888] shrink-0">Algorithms:</dt>
                        <dd className="text-[#E5E5E5] truncate">{proj.algorithmsUsed}</dd>
                      </div>
                    )}
                    {proj.dataset && (
                      <div className="flex gap-2">
                        <dt className="text-[#888888] shrink-0">Dataset:</dt>
                        <dd className="text-[#E5E5E5] truncate">{proj.dataset}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="pt-3 border-t border-[#222222] flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-4">
                    {safeGithub && (
                      <a
                        href={safeGithub}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#A0A0A0] hover:text-[#76FF03]"
                      >
                        <Github className="w-3.5 h-3.5" />
                        <span>Repository</span>
                      </a>
                    )}
                    {safeLive && (
                      <a
                        href={safeLive}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#A0A0A0] hover:text-[#76FF03]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Live Demo</span>
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewing(proj)}
                    className="text-[#76FF03] hover:text-[#A3FF12] font-medium cursor-pointer"
                  >
                    Read Docs
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Project Documentation Modal */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75" role="dialog" aria-label={`Project documentation: ${viewing.name}`}>
          <div className="bg-[#121212] border border-[#2A2A2A] rounded-xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#242424] flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-[#76FF03]">{viewing.status}</p>
                <h2 className="text-lg font-bold text-[#F5F5F5] mt-0.5">{viewing.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setViewing(null)}
                aria-label="Close project documentation"
                className="p-1.5 text-[#A0A0A0] hover:text-[#F5F5F5] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {viewing.description && <p className="text-sm text-[#D4D4D4]">{viewing.description}</p>}
              <div className="grid sm:grid-cols-3 gap-3 text-xs border-y border-[#222222] py-3">
                <div>
                  <p className="text-[#888888]">Tech Stack</p>
                  <p className="text-[#F5F5F5] mt-0.5">{viewing.techStack || '—'}</p>
                </div>
                <div>
                  <p className="text-[#888888]">Algorithms</p>
                  <p className="text-[#F5F5F5] mt-0.5">{viewing.algorithmsUsed || '—'}</p>
                </div>
                <div>
                  <p className="text-[#888888]">Dataset</p>
                  <p className="text-[#F5F5F5] mt-0.5">{viewing.dataset || '—'}</p>
                </div>
              </div>
              <MarkdownRenderer content={viewing.documentation || 'No technical documentation added yet.'} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
