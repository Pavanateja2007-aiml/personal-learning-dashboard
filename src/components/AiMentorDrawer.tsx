import React, { useEffect, useState } from 'react';
import { AlertCircle, Bot, Loader2, Send, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { MentorAction } from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';

const MENTOR_MODES: { id: MentorAction; label: string; description: string }[] = [
  { id: 'summarize', label: 'Summarize Notes', description: 'Distill a learning record into key takeaways' },
  { id: 'quiz', label: 'Generate Quiz', description: '5 technical questions with an answer key' },
  { id: 'revision_questions', label: 'Revision Questions', description: 'Active-recall spaced-repetition prompts' },
  { id: 'explain', label: 'Explain Concept', description: 'First-principles intuition, math, and code' },
  { id: 'knowledge_gaps', label: 'Knowledge Gaps', description: 'Spot weak scores and missing prerequisites' },
  { id: 'next_topics', label: 'What to Study Next', description: '4 high-leverage next topics in order' },
  { id: 'weekly_summary', label: 'Weekly Summary', description: 'Brief synthesizing recent study records' },
  { id: 'personalized_plan', label: '7-Day Study Plan', description: 'Tailored LEARN -> PRACTICE -> BUILD plan' },
];

export const AiMentorDrawer: React.FC = () => {
  const {
    aiDrawerOpen,
    setAiDrawerOpen,
    aiContextRecord,
    setAiContextRecord,
    records,
    roadmapTopics,
    projects,
  } = useWorkspace();

  const [configured, setConfigured] = useState<boolean | null>(null);
  const [selectedAction, setSelectedAction] = useState<MentorAction>('summarize');
  const [selectedRecordId, setSelectedRecordId] = useState<string>('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!aiDrawerOpen) return;
    fetch('/api/ai/status')
      .then((res) => res.json())
      .then((data) => setConfigured(Boolean(data?.configured)))
      .catch(() => setConfigured(false));
  }, [aiDrawerOpen]);

  useEffect(() => {
    if (aiContextRecord) {
      setSelectedRecordId(aiContextRecord.id);
      setSelectedAction('summarize');
    }
  }, [aiContextRecord]);

  if (!aiDrawerOpen) return null;

  const activeRecord = records.find((r) => r.id === selectedRecordId) || null;
  const needsRecord =
    selectedAction === 'summarize' ||
    selectedAction === 'quiz' ||
    selectedAction === 'revision_questions';

  const handleRunMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult('');

    if (needsRecord && !activeRecord && !customPrompt.trim()) {
      setError('Select a saved learning record or enter topic notes to analyze.');
      return;
    }
    if (selectedAction === 'explain' && !customPrompt.trim() && !activeRecord) {
      setError('Enter the AI/ML concept you want explained.');
      return;
    }

    setLoading(true);
    try {
      const contextPayload = needsRecord && activeRecord
        ? {
            record: {
              title: activeRecord.title,
              subject: activeRecord.subjectName,
              subcategory: activeRecord.subcategoryName,
              difficulty: activeRecord.difficultyLevel,
              understandingLevel: activeRecord.understandingLevel,
              conceptsLearned: activeRecord.conceptsLearned,
              detailedNotes: activeRecord.detailedNotes,
              codeSnippets: activeRecord.codeSnippets,
              importantFormulas: activeRecord.importantFormulas,
            },
          }
        : {
            totalRecords: records.length,
            recentRecords: records.slice(0, 12).map((r) => ({
              date: r.dateStudied,
              title: r.title,
              subject: r.subjectName,
              durationMinutes: r.durationMinutes,
              understanding: r.understandingLevel,
              status: r.completionStatus,
            })),
            roadmapSample: roadmapTopics.slice(0, 20).map((t) => ({
              title: t.title,
              status: t.status,
            })),
            activeProjects: projects.slice(0, 5).map((p) => ({
              name: p.name,
              status: p.status,
              algorithms: p.algorithmsUsed,
            })),
          };

      const res = await fetch('/api/ai/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: selectedAction,
          prompt: customPrompt.trim(),
          context: contextPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'AI Mentor request could not be completed.');
        if (data?.configured === false) setConfigured(false);
        return;
      }
      setResult(data.output || '');
    } catch {
      setError('Network error communicating with the AI Mentor endpoint.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-label="AI Mentor Drawer">
      <div
        className="fixed inset-0 bg-black/60"
        onClick={() => setAiDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-lg h-full bg-[#101010] border-l border-[#262626] flex flex-col">
        {/* Drawer header */}
        <div className="h-14 px-5 flex items-center justify-between border-b border-[#242424] shrink-0">
          <div className="flex items-center gap-2.5">
            <Bot className="w-4 h-4 text-[#76FF03]" />
            <h2 className="font-display font-semibold text-sm text-[#F5F5F5]">AI Study Mentor</h2>
          </div>
          <button
            type="button"
            onClick={() => setAiDrawerOpen(false)}
            aria-label="Close AI Mentor drawer"
            className="p-1.5 text-[#A0A0A0] hover:text-[#F5F5F5] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {configured === false && (
            <div className="p-4 rounded-lg bg-[#151515] border border-amber-500/40 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>AI Service Not Configured</span>
              </div>
              <p className="text-xs text-[#A0A0A0] leading-relaxed">
                No server-side AI service key is currently connected. Configure <code className="font-mono text-[#F5F5F5]">GEMINI_API_KEY</code> in your environment secrets to enable live AI summaries, quizzes, and gap analysis. No simulated responses are ever shown.
              </p>
            </div>
          )}

          {/* Mode selector grid */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#A0A0A0]">Select Capability</label>
            <div className="grid grid-cols-2 gap-2">
              {MENTOR_MODES.map((mode) => {
                const active = selectedAction === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      setSelectedAction(mode.id);
                      setError('');
                    }}
                    className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#181818] border-[#76FF03]/60 text-[#F5F5F5]'
                        : 'bg-[#151515] border-[#242424] text-[#A0A0A0] hover:text-[#F5F5F5] hover:border-[#333333]'
                    }`}
                  >
                    <p className={`text-xs font-semibold ${active ? 'text-[#76FF03]' : 'text-[#F5F5F5]'}`}>
                      {mode.label}
                    </p>
                    <p className="text-[11px] text-[#A0A0A0] mt-0.5 line-clamp-1">{mode.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleRunMentor} className="space-y-4">
            {/* Context record picker */}
            <div className="space-y-1.5">
              <label htmlFor="mentor-record-select" className="text-xs font-medium text-[#A0A0A0]">
                Focus Learning Record {needsRecord ? '(Recommended)' : '(Optional)'}
              </label>
              <select
                id="mentor-record-select"
                value={selectedRecordId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedRecordId(id);
                  setAiContextRecord(records.find((r) => r.id === id) || null);
                }}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[#151515] border border-[#282828] text-[#F5F5F5] focus:border-[#76FF03]"
              >
                <option value="">All Workspace History ({records.length} records)</option>
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} · {r.subjectName} ({r.dateStudied})
                  </option>
                ))}
              </select>
            </div>

            {/* Prompt input */}
            <div className="space-y-1.5">
              <label htmlFor="mentor-prompt" className="text-xs font-medium text-[#A0A0A0]">
                {selectedAction === 'explain'
                  ? 'Concept or Formula to Explain'
                  : 'Additional Instructions or Focus Area (Optional)'}
              </label>
              <textarea
                id="mentor-prompt"
                rows={3}
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder={
                  selectedAction === 'explain'
                    ? 'e.g. Derive why KL divergence is asymmetric in VAE loss...'
                    : 'e.g. Focus on PyTorch implementation edge cases and matrix dimensions...'
                }
                className="w-full px-3 py-2 text-xs rounded-lg bg-[#151515] border border-[#282828] text-[#F5F5F5] placeholder:text-[#666666] focus:border-[#76FF03]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || configured === false}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#76FF03] text-[#050505] text-xs font-semibold hover:bg-[#A3FF12] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{loading ? 'Analyzing...' : 'Run AI Analysis'}</span>
            </button>
          </form>

          {error && (
            <div className="p-3 rounded-lg bg-[#1C1212] border border-red-500/40 text-xs text-red-200">
              {error}
            </div>
          )}

          {result && (
            <div className="p-4 rounded-lg bg-[#151515] border border-[#262626] space-y-2">
              <p className="text-xs font-mono text-[#76FF03]">AI Mentor Output</p>
              <MarkdownRenderer content={result} />
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
