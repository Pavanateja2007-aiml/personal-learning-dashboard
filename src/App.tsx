import React from 'react';
import { AddLearningView } from './components/AddLearningView';
import { AiMentorDrawer } from './components/AiMentorDrawer';
import { AnalyticsView } from './components/AnalyticsView';
import { AppShell } from './components/AppShell';
import { DashboardOverview } from './components/DashboardOverview';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoalsView } from './components/GoalsView';
import { KnowledgeLibraryView } from './components/KnowledgeLibraryView';
import { MyLearningView } from './components/MyLearningView';
import { ProjectsView } from './components/ProjectsView';
import { ResourcesView } from './components/ResourcesView';
import { RoadmapView } from './components/RoadmapView';
import { SettingsView } from './components/SettingsView';
import { SignInScreen } from './components/SignInScreen';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';

const WorkspaceRouter: React.FC = () => {
  const { authReady, user, isPreviewMode, activeSection } = useWorkspace();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="space-y-3 text-center">
          <div className="w-8 h-8 border-2 border-[#76FF03] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-[#A0A0A0]">Initializing workspace...</p>
        </div>
      </div>
    );
  }

  if (!user && !isPreviewMode) {
    return <SignInScreen />;
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'overview':
        return <DashboardOverview />;
      case 'add-learning':
        return <AddLearningView />;
      case 'my-learning':
        return <MyLearningView />;
      case 'knowledge-library':
        return <KnowledgeLibraryView />;
      case 'roadmap':
        return <RoadmapView />;
      case 'projects':
        return <ProjectsView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'goals':
        return <GoalsView />;
      case 'resources':
        return <ResourcesView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardOverview />;
    }
  };

  return (
    <AppShell>
      {renderSection()}
      <AiMentorDrawer />
    </AppShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <WorkspaceRouter />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
