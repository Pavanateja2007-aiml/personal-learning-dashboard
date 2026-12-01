import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, DownloadCloud, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { RoadmapTopicStatus } from '../types';
import { computeRoadmapProgress } from '../utils/analytics';
import { generateSafeId } from '../utils/validation';

const TOPIC_STATUSES: RoadmapTopicStatus[] = [
  'Not Started',
  'Learning',
  'Practiced',
  'Completed',
  'Needs Revision',
];

const STATUS_TEXT_COLOR: Record<RoadmapTopicStatus, string> = {
  'Not Started': 'text-[#888888]',
  Learning: 'text-sky-400',
  Practiced: 'text-[#A3FF12]',
  Completed: 'text-[#76FF03]',
  'Needs Revision': 'text-amber-400',
};

export const RoadmapView: React.FC = () => {
  const {
    roadmapStages,
    roadmapTopics,
    saveRoadmapStage,
    deleteRoadmapStage,
    saveRoadmapTopic,
    updateRoadmapTopicStatus,
    deleteRoadmapTopic,
    importRecommendedRoadmap,
    pushToast,
  } = useWorkspace();

  const [expandedStageIds, setExpandedStageIds] = useState<Record<string, boolean>>({});
  const [newStageTitle, setNewStageTitle] = useState('');
  const [newStageDesc, setNewStageDesc] = useState('');
  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});
  const [importing, setImporting] = useState(false);

  const progress = useMemo(
    () => computeRoadmapProgress(roadmapStages, roadmapTopics),
    [roadmapStages, roadmapTopics]
  );

  const sortedStages = useMemo(
    () => [...roadmapStages].sort((a, b) => a.stageNumber - b.stageNumber),
    [roadmapStages]
  );

  const toggleStage = (id: string) => {
    setExpandedStageIds((prev) => ({ ...prev, [id]: prev[id] === false ? true : false }));
  };

  const handleAddStage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStageTitle.trim();
    if (!trimmed) {
      pushToast('error', 'Enter a stage title first.');
      return;
    }
    const nextNum =
      sortedStages.length > 0 ? sortedStages[sortedStages.length - 1].stageNumber + 1 : 1;
    await saveRoadmapStage(
      {
        id: generateSafeId('stage'),
        stageNumber: nextNum,
        title: trimmed,
        description: newStageDesc.trim(),
      },
      true
    );
    setNewStageTitle('');
    setNewStageDesc('');
  };

  const handleAddTopic = async (stageId: string) => {
    const trimmed = (topicInputs[stageId] || '').trim();
    if (!trimmed) return;
    const siblingCount = roadmapTopics.filter((t) => t.stageId === stageId).length;
    await saveRoadmapTopic(
      {
        id: generateSafeId('topic'),
        stageId,
        title: trimmed,
        status: 'Not Started',
        notes: '',
        sortOrder: siblingCount,
      },
      true
    );
    setTopicInputs((prev) => ({ ...prev, [stageId]: '' }));
  };

  const handleImport12Stages = async () => {
    setImporting(true);
    try {
      await importRecommendedRoadmap();
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#202020]">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">AI/ML Career Roadmap</h1>
          <p className="text-sm text-[#A0A0A0] mt-1">
            Deliberate, stage-by-stage progression. Topics only change mastery status when you explicitly update them.
          </p>
        </div>

        <button
          type="button"
          onClick={handleImport12Stages}
          disabled={importing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[#151515] border border-[#2C2C2C] text-[#F5F5F5] hover:border-[#76FF03]/50 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <DownloadCloud className="w-4 h-4 text-[#76FF03]" />
          <span>{importing ? 'Importing...' : 'Import 12-Stage AI/ML Roadmap'}</span>
        </button>
      </div>

      {/* Overall roadmap completion */}
      <section className="bg-[#151515] border border-[#242424] rounded-xl p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs text-[#A0A0A0]">Overall Roadmap Mastery</p>
            <p className="text-sm text-[#E5E5E5] mt-0.5">
              <span className="font-mono tabular-nums text-[#76FF03] font-semibold">
                {progress.completedTopics}
              </span>{' '}
              of <span className="font-mono tabular-nums">{progress.totalTopics}</span> topics explicitly marked Completed across{' '}
              <span className="font-mono tabular-nums">{roadmapStages.length}</span> stages
            </p>
          </div>
          <span className="font-mono tabular-nums text-2xl font-bold text-[#76FF03]">
            {progress.overallPercent}%
          </span>
        </div>
        <div className="h-2 rounded-full bg-[#222222] overflow-hidden">
          <div
            className="h-full bg-[#76FF03] transition-all duration-300"
            style={{ width: `${progress.overallPercent}%` }}
          />
        </div>
      </section>

      {/* Add custom stage */}
      <form
        onSubmit={handleAddStage}
        className="bg-[#151515] border border-[#242424] rounded-xl p-4 grid sm:grid-cols-12 gap-3"
      >
        <input
          type="text"
          aria-label="New roadmap stage title"
          value={newStageTitle}
          onChange={(e) => setNewStageTitle(e.target.value)}
          placeholder="Add custom roadmap stage title..."
          className="sm:col-span-5 px-3.5 py-2 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
        />
        <input
          type="text"
          aria-label="New roadmap stage description"
          value={newStageDesc}
          onChange={(e) => setNewStageDesc(e.target.value)}
          placeholder="Stage focus description (optional)"
          className="sm:col-span-5 px-3.5 py-2 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
        />
        <button
          type="submit"
          className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Stage</span>
        </button>
      </form>

      {/* Stages list or empty state */}
      {sortedStages.length === 0 ? (
        <div className="bg-[#151515] border border-[#242424] rounded-xl p-12 text-center space-y-3">
          <h2 className="text-base font-semibold text-[#F5F5F5]">Your AI/ML Roadmap is blank</h2>
          <p className="text-sm text-[#A0A0A0] max-w-lg mx-auto">
            Design your own progressive milestones above, or load the full 12-stage curriculum from Mathematical Foundations through Professional AI/ML Engineering.
          </p>
          <button
            type="button"
            onClick={handleImport12Stages}
            disabled={importing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer mt-2"
          >
            <DownloadCloud className="w-4 h-4" />
            <span>Import 12-Stage AI/ML Roadmap</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedStages.map((stage) => {
            const stageTopics = roadmapTopics
              .filter((t) => t.stageId === stage.id)
              .sort((a, b) => a.sortOrder - b.sortOrder);
            const stat = progress.stages.find((s) => s.stageId === stage.id);
            const isExpanded = expandedStageIds[stage.id] !== false;

            return (
              <section
                key={stage.id}
                className="bg-[#151515] border border-[#242424] rounded-xl overflow-hidden"
              >
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleStage(stage.id)}
                    aria-expanded={isExpanded}
                    className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span className="mt-0.5 text-[#A0A0A0]">
                      {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-[#F5F5F5]">
                        Stage {stage.stageNumber}. {stage.title}
                      </h2>
                      {stage.description && (
                        <p className="text-xs text-[#A0A0A0] mt-0.5">{stage.description}</p>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-4 shrink-0 pl-7 sm:pl-0">
                    <div className="text-right">
                      <p className="text-xs font-mono tabular-nums text-[#F5F5F5]">
                        {stat?.completedTopics ?? 0}/{stat?.totalTopics ?? 0} completed
                      </p>
                      <div className="w-28 h-1.5 rounded-full bg-[#222222] overflow-hidden mt-1">
                        <div
                          className="h-full bg-[#76FF03]"
                          style={{ width: `${stat?.progressPercent ?? 0}%` }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteRoadmapStage(stage.id)}
                      aria-label={`Delete Stage ${stage.stageNumber}`}
                      className="p-1.5 text-[#666666] hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[#222222] px-4 sm:px-5 py-3 space-y-2 bg-[#121212]">
                    {stageTopics.length === 0 ? (
                      <p className="text-xs text-[#777777] py-2">No topics in this stage yet.</p>
                    ) : (
                      <div className="divide-y divide-[#202020]">
                        {stageTopics.map((topic) => (
                          <div
                            key={topic.id}
                            className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <span className="text-sm text-[#E5E5E5]">{topic.title}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              <select
                                aria-label={`Mastery status for ${topic.title}`}
                                value={topic.status}
                                onChange={(e) =>
                                  updateRoadmapTopicStatus(
                                    topic,
                                    e.target.value as RoadmapTopicStatus
                                  )
                                }
                                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#181818] border border-[#2C2C2C] cursor-pointer ${STATUS_TEXT_COLOR[topic.status]}`}
                              >
                                {TOPIC_STATUSES.map((st) => (
                                  <option key={st} value={st} className="bg-[#151515] text-[#F5F5F5]">
                                    {st}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => deleteRoadmapTopic(topic.id)}
                                aria-label={`Delete topic ${topic.title}`}
                                className="p-1.5 text-[#666666] hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="text"
                        aria-label={`Add topic to Stage ${stage.stageNumber}`}
                        value={topicInputs[stage.id] || ''}
                        onChange={(e) =>
                          setTopicInputs((prev) => ({ ...prev, [stage.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleAddTopic(stage.id);
                          }
                        }}
                        placeholder="Add topic to this stage..."
                        className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-[#101010] border border-[#262626] text-[#F5F5F5]"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddTopic(stage.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1C1C1C] border border-[#2E2E2E] text-[#F5F5F5] hover:border-[#76FF03]/50 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#76FF03]" />
                        <span>Add Topic</span>
                      </button>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
