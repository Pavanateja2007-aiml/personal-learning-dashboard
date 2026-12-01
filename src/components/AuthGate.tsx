import React, { useState } from 'react';
import { ArrowRight, BookOpen, Cpu, LineChart, ShieldCheck } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

const LOGO_URL = '/src/assets/images/aiml_mastery_logo_1796106791326.jpg';
const BACKDROP_URL = '/src/assets/images/command_center_backdrop_1796106792728.jpg';

export const AuthGate: React.FC = () => {
  const { signInWithGoogle } = useWorkspace();
  const [signingIn, setSigningIn] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5] grid grid-cols-1 lg:grid-cols-12">
      {/* Left: Command Center Identity & Sign-In */}
      <main className="lg:col-span-5 flex flex-col justify-between p-8 sm:p-12 lg:p-16 border-b lg:border-b-0 lg:border-r border-[#1F1F1F]">
        <div className="flex items-center gap-3.5">
          {!logoFailed ? (
            <img
              src={LOGO_URL}
              alt="AI/ML Mastery Journey emblem"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="w-11 h-11 rounded-full object-cover border border-[#2B2B2B]"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-[#151515] border border-[#76FF03]/40 flex items-center justify-center">
              <Cpu className="w-5 h-5 text-[#76FF03]" />
            </div>
          )}
          <div className="min-w-0">
            <span className="block font-display text-base font-bold tracking-tight text-[#F5F5F5] whitespace-nowrap">
              AI/ML Mastery Journey
            </span>
            <span className="block text-xs text-[#A0A0A0]">From Fundamentals to Frontier</span>
          </div>
        </div>

        <div className="my-12 lg:my-0 space-y-8 max-w-md">
          <div className="space-y-4">
            <p className="font-mono text-xs tracking-wider text-[#76FF03]">
              LEARN · PRACTICE · BUILD · MASTER
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F5F5] leading-[1.15]">
              Your Personal AI/ML Learning Command Center
            </h1>
            <p className="text-[15px] text-[#A0A0A0] leading-relaxed">
              Document every concept, derivation, PyTorch experiment, and research paper in one
              persistent engineering operating system designed to track your trajectory to mastery.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="w-full flex items-center justify-center gap-3 px-6 py-3.5 rounded-lg bg-[#76FF03] hover:bg-[#A3FF12] text-[#050505] font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <span>{signingIn ? 'Connecting to Google...' : 'Sign in with Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-xs text-[#A0A0A0] leading-relaxed">
              Every study record, roadmap stage, project, and attachment syncs privately to your
              authenticated cloud workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[#1E1E1E]">
            <div className="space-y-1">
              <BookOpen className="w-4 h-4 text-[#76FF03]" />
              <div className="text-sm font-medium text-[#F5F5F5]">Structured Notes</div>
              <div className="text-xs text-[#A0A0A0]">Markdown, code, formulas & files</div>
            </div>
            <div className="space-y-1">
              <LineChart className="w-4 h-4 text-[#76FF03]" />
              <div className="text-sm font-medium text-[#F5F5F5]">Live Telemetry</div>
              <div className="text-xs text-[#A0A0A0]">Heatmaps & real study analytics</div>
            </div>
            <div className="space-y-1">
              <ShieldCheck className="w-4 h-4 text-[#76FF03]" />
              <div className="text-sm font-medium text-[#F5F5F5]">Private Sync</div>
              <div className="text-xs text-[#A0A0A0]">Owner-isolated cloud database</div>
            </div>
          </div>
        </div>

        <footer className="text-xs text-[#737373] flex items-center justify-between gap-4">
          <span>AI/ML Mastery Journey</span>
          <span>Personal Engineering Knowledge OS</span>
        </footer>
      </main>

      {/* Right: Architectural Hardware Visual Panel */}
      <section className="lg:col-span-7 relative min-h-[320px] lg:min-h-screen bg-[#101010] overflow-hidden flex items-end p-8 sm:p-12 lg:p-16">
        {!backdropFailed ? (
          <img
            src={BACKDROP_URL}
            alt="Precision AI tensor compute architecture"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-85"
          />
        ) : (
          <div className="absolute inset-0 bg-[#101010]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/60 to-transparent" />

        <div className="relative z-10 max-w-xl space-y-5">
          <div className="flex items-center gap-4">
            {!logoFailed && (
              <img
                src={LOGO_URL}
                alt="AI/ML Mastery Journey circular mark"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border border-[#76FF03]/40"
              />
            )}
            <div>
              <h2 className="font-display text-2xl font-bold text-[#F5F5F5]">
                Built for Deep Technical Mastery
              </h2>
              <p className="text-sm text-[#A0A0A0]">
                From Linear Algebra and PyTorch to Transformers, RAG, and MLOps.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#262626]">
            {[
              { label: 'Knowledge Library', detail: 'Custom hierarchy' },
              { label: 'Career Roadmap', detail: 'Explicit mastery' },
              { label: 'Project Portfolio', detail: 'Code & datasets' },
              { label: 'AI Mentor Drawer', detail: 'On-demand review' },
            ].map((item) => (
              <div key={item.label} className="bg-[#151515]/90 border border-[#262626] rounded-lg p-3">
                <div className="text-xs font-semibold text-[#F5F5F5]">{item.label}</div>
                <div className="text-[11px] text-[#A0A0A0] mt-0.5">{item.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
