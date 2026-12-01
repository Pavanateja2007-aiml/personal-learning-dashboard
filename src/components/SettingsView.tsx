import React, { useEffect, useState } from 'react';
import { Download, LogOut, Save } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

export const SettingsView: React.FC = () => {
  const {
    profile,
    user,
    saveProfile,
    logout,
    categories,
    records,
    roadmapStages,
    roadmapTopics,
    projects,
    goals,
    milestones,
    resources,
    revisions,
    todayIso,
    pushToast,
  } = useWorkspace();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(String(profile?.dailyGoalMinutes ?? 60));
  const [weeklyGoalHours, setWeeklyGoalHours] = useState(String(profile?.weeklyGoalHours ?? 7));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setDailyGoalMinutes(String(profile.dailyGoalMinutes ?? 60));
      setWeeklyGoalHours(String(profile.weeklyGoalHours ?? 7));
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const daily = Number(dailyGoalMinutes);
    const weekly = Number(weeklyGoalHours);
    if (!Number.isFinite(daily) || daily < 0 || daily > 1440) {
      pushToast('error', 'Daily target must be between 0 and 1440 minutes.');
      return;
    }
    if (!Number.isFinite(weekly) || weekly < 0 || weekly > 168) {
      pushToast('error', 'Weekly target must be between 0 and 168 hours.');
      return;
    }
    setSaving(true);
    try {
      await saveProfile({
        displayName: displayName.trim() || 'AI/ML Engineer',
        email: profile?.email || user?.email || 'learner@aiml.local',
        dailyGoalMinutes: Math.round(daily),
        weeklyGoalHours: Math.round(weekly * 10) / 10,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportJsonBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      categories,
      records,
      roadmapStages,
      roadmapTopics,
      projects,
      goals,
      milestones,
      resources,
      revisions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aiml-mastery-backup-${todayIso}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('success', 'Downloaded complete workspace JSON backup.');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="pb-4 border-b border-[#202020]">
        <h1 className="text-2xl font-bold text-[#F5F5F5]">Settings</h1>
        <p className="text-sm text-[#A0A0A0] mt-1">
          Configure your profile, daily and weekly study targets, and portable workspace backups.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#151515] border border-[#242424] rounded-xl p-6 space-y-5"
      >
        <h2 className="text-base font-semibold text-[#F5F5F5]">Profile & Study Targets</h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="set-name" className="text-xs font-medium text-[#E5E5E5]">
              Display Name
            </label>
            <input
              id="set-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            />
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <span className="text-xs font-medium text-[#A0A0A0] block">Account Email</span>
            <p className="text-sm font-mono text-[#E5E5E5] px-3.5 py-2.5 rounded-lg bg-[#101010] border border-[#222222]">
              {profile?.email || user?.email || 'Not signed in'}
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-daily" className="text-xs font-medium text-[#E5E5E5]">
              Daily Study Target (minutes)
            </label>
            <input
              id="set-daily"
              type="number"
              min={0}
              max={1440}
              value={dailyGoalMinutes}
              onChange={(e) => setDailyGoalMinutes(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-weekly" className="text-xs font-medium text-[#E5E5E5]">
              Weekly Study Target (hours)
            </label>
            <input
              id="set-weekly"
              type="number"
              min={0}
              max={168}
              step="0.5"
              value={weeklyGoalHours}
              onChange={(e) => setWeeklyGoalHours(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
          </button>
        </div>
      </form>

      <section className="bg-[#151515] border border-[#242424] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#F5F5F5]">Portable Data Backup</h2>
          <p className="text-xs text-[#A0A0A0] mt-1">
            Export all learning records, categories, roadmap stages, projects, goals, resources, and revisions as JSON.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportJsonBackup}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[#1E1E1E] border border-[#303030] text-[#F5F5F5] hover:border-[#76FF03]/50 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-[#76FF03]" />
          <span>Download JSON Backup</span>
        </button>
      </section>

      <section className="bg-[#151515] border border-[#242424] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#F5F5F5]">Session</h2>
          <p className="text-xs text-[#A0A0A0] mt-1">
            Sign out of your current authenticated workspace session.
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[#1C1212] border border-red-500/40 text-red-200 hover:bg-red-950/50 cursor-pointer shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </section>
    </div>
  );
};
