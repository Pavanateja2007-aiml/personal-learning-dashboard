import React, { useState } from 'react';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FolderGit2,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  PlusCircle,
  Settings,
  Target,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { NavSection } from '../types';

const LOGO_SRC = '/src/assets/images/aiml_mastery_logo_1796106791326.jpg';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'add-learning', label: 'Add Learning', icon: PlusCircle },
  { id: 'my-learning', label: 'My Learning', icon: BookOpen },
  { id: 'knowledge-library', label: 'Knowledge Library', icon: FolderTree },
  { id: 'roadmap', label: 'AI/ML Roadmap', icon: Map },
  { id: 'projects', label: 'Projects', icon: FolderGit2 },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'goals', label: 'Goals & Milestones', icon: Target },
  { id: 'resources', label: 'Resources', icon: BookMarked },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeSection,
    setActiveSection,
    setEditingRecord,
    profile,
    user,
    isPreviewMode,
    logout,
    aiDrawerOpen,
    setAiDrawerOpen,
    toasts,
    dismissToast,
    dataError,
  } = useWorkspace();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];

  const handleNavClick = (section: NavSection) => {
    if (section === 'add-learning') {
      setEditingRecord(null);
    }
    setActiveSection(section);
    setMobileOpen(false);
  };

  const renderSidebarContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-[#101010] border-r border-[#242424]">
      {/* Brand header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#242424] shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('overview')}
          className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
        >
          {!logoError ? (
            <img
              src={LOGO_SRC}
              alt="AI/ML Mastery Journey logo"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="w-8 h-8 rounded-full object-cover border border-[#2E2E2E] shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[#151515] border border-[#76FF03]/40 flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4 text-[#76FF03]" />
            </div>
          )}
          {(!collapsed || isMobile) && (
            <span className="font-display font-bold text-sm tracking-tight text-[#F5F5F5] truncate">
              AI/ML Mastery
            </span>
          )}
        </button>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-2 text-[#A0A0A0] hover:text-[#F5F5F5] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 text-[#A0A0A0] hover:text-[#F5F5F5] hover:bg-[#1A1A1A] rounded-md transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Navigation items */}
      <nav aria-label="Primary workspace navigation" className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              title={collapsed && !isMobile ? item.label : undefined}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#181818] text-[#76FF03] border border-[#76FF03]/30'
                  : 'text-[#A0A0A0] hover:text-[#F5F5F5] hover:bg-[#161616] border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#76FF03]' : 'text-[#888888]'}`} />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* User profile footer */}
      <div className="p-3 border-t border-[#242424] shrink-0">
        {(!collapsed || isMobile) ? (
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#F5F5F5] truncate">
                {profile?.displayName || user?.displayName || 'AI/ML Engineer'}
              </p>
              <p className="text-[11px] text-[#A0A0A0] truncate">
                {profile?.email || user?.email || (isPreviewMode ? 'Local preview session' : '')}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              title="Sign out"
              className="p-2 text-[#A0A0A0] hover:text-[#F5F5F5] hover:bg-[#1A1A1A] rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            title="Sign out"
            className="w-full flex items-center justify-center p-2 text-[#A0A0A0] hover:text-[#F5F5F5] hover:bg-[#1A1A1A] rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5] flex">
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main viewport column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Clean single-row Top Bar Contract */}
        <header className="sticky top-0 z-30 h-14 bg-[#101010]/95 backdrop-blur-sm border-b border-[#242424] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 text-[#A0A0A0] hover:text-[#F5F5F5] rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#A0A0A0] hidden sm:inline whitespace-nowrap">Command Center</span>
              <span className="text-[#444444] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-[#F5F5F5] truncate">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setAiDrawerOpen(!aiDrawerOpen)}
              aria-expanded={aiDrawerOpen}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                aiDrawerOpen
                  ? 'bg-[#1A1A1A] text-[#76FF03] border-[#76FF03]/50'
                  : 'bg-[#151515] text-[#F5F5F5] border-[#282828] hover:border-[#76FF03]/40'
              }`}
            >
              <Bot className="w-3.5 h-3.5 text-[#76FF03]" />
              <span>AI Mentor</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('add-learning')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Record Learning</span>
              <span className="sm:hidden">Record</span>
            </button>
          </div>
        </header>

        {/* Localized error banner if Firestore sync fails */}
        {dataError && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 rounded-lg bg-[#1C1212] border border-red-500/40 text-xs text-red-200 flex items-center justify-between gap-3">
            <span>{dataError}</span>
          </div>
        )}

        {/* Main workspace content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Non-blocking Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-xs font-medium shadow-lg ${
              t.type === 'success'
                ? 'bg-[#151515] border-[#76FF03]/50 text-[#F5F5F5]'
                : t.type === 'error'
                  ? 'bg-[#1A1010] border-red-500/50 text-red-200'
                  : 'bg-[#151515] border-[#333333] text-[#E5E5E5]'
            }`}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-[#A0A0A0] hover:text-[#F5F5F5] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
