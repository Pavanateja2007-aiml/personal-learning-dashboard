import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Workspace ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#050505] text-[#F5F5F5] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#151515] border border-[#262626] rounded-xl p-6 space-y-4">
            <h1 className="text-xl font-semibold text-[#F5F5F5]">Workspace Encountered an Issue</h1>
            <p className="text-sm text-[#A0A0A0] leading-relaxed">
              Something went wrong while syncing or rendering this view. Your saved learning records remain intact.
            </p>
            <div className="text-xs font-mono text-[#A0A0A0] bg-[#101010] border border-[#242424] rounded-lg p-3 overflow-auto max-h-36">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#76FF03] text-[#050505] rounded-lg hover:bg-[#A3FF12] transition-colors cursor-pointer"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
