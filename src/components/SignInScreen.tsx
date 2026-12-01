import React, { useState } from 'react';
import { ArrowRight, BookOpen, Cpu, GitBranch, LineChart } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

const LOGO_SRC = '/src/assets/images/aiml_mastery_logo_1796106791326.jpg';
const BACKDROP_SRC = '/src/assets/images/command_center_backdrop_1796106792728.jpg';

export const SignInScreen: React.FC = () => {
  const { signInWithGoogle } = useWorkspace();
  const [signingIn, setSigningIn] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [bgError, setBgError] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5] grid lg:grid-cols-12">
      {/* Left: Brand identity & Sign-in action */}
      <div className="lg:col-span-5 flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-[#050505] border-b lg:border-b-0 lg:border-r border-[#242424]">
        <div className="flex items-center gap-3.5">
          {!logoError ? (
            <img
              src={LOGO_SRC}
              alt="AI/ML Mastery Journey emblem"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="w-12 h-12 rounded-full object-cover border border-[#2E2E2E]"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#151515] border border-[#76FF03]/40 flex items-center justify-center">
              <Cpu className="w-5 h-5 text-[#76FF03]" />
            </div>
          )}
          <div>
            <p className="font-display font-bold text-base tracking-tight text-[#F5F5F5]">
              AI/ML Mastery Journey
            </p>
            <p className="text-xs text-[#A0A0A0]">From Fundamentals to Frontier</p>
          </div>
        </div>

        <div className="my-12 lg:my-0 space-y-6 max-w-md">
          <div className="space-y-3">
            <p className="text-xs font-mono text-[#76FF03] tracking-wider">
              LEARN · PRACTICE · BUILD · MASTER
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#F5F5F5] leading-[1.15]">
              Your Personal AI/ML Engineering Command Center
            </h1>
            <p className="text-sm sm:text-base text-[#A0A0A0] leading-relaxed">
              Document every concept, derivation, PyTorch snippet, project, and research milestone in a permanent personal learning operating system backed by cloud persistence.
            </p>
          </div>

          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-lg bg-[#76FF03] text-[#050505] font-semibold text-sm hover:bg-[#A3FF12] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-xs text-[#A0A0A0]">
              Private workspace scoped exclusively to your verified Google account. Starts completely blank with zero pre-filled metrics.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#1F1F1F] text-xs text-[#A0A0A0]">
          <div>
            <p className="font-mono text-[#F5F5F5] font-medium">10 Modules</p>
            <p className="mt-0.5">Unified OS</p>
          </div>
          <div>
            <p className="font-mono text-[#F5F5F5] font-medium">Live Sync</p>
            <p className="mt-0.5">Cloud Firestore</p>
          </div>
          <div>
            <p className="font-mono text-[#F5F5F5] font-medium">AI Mentor</p>
            <p className="mt-0.5">On-demand drawer</p>
          </div>
        </div>
      </div>

      {/* Right: Architectural visual showcase */}
      <div className="lg:col-span-7 relative min-h-[360px] lg:min-h-screen bg-[#101010] overflow-hidden flex flex-col justify-end p-8 sm:p-12 lg:p-16">
        {!bgError ? (
          <img
            src={BACKDROP_SRC}
            alt="AI Tensor Silicon Hardware Architecture"
            referrerPolicy="no-referrer"
            onError={() => setBgError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        ) : (
          <div className="absolute inset-0 bg-[#101010]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/60 to-[#050505]/25" />

        <div className="relative z-10 max-w-2xl space-y-6">
          <h2 className="text-xl sm:text-2xl font-semibold text-[#F5F5F5]">
            Built for Long-Term Technical Mastery
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-[#151515]/90 border border-[#262626] rounded-lg p-4 space-y-1.5">
              <BookOpen className="w-4 h-4 text-[#76FF03]" />
              <p className="text-sm font-semibold text-[#F5F5F5]">Structured Records</p>
              <p className="text-xs text-[#A0A0A0] leading-relaxed">
                Markdown notes, formulas, code snippets, external links, and direct file attachments.
              </p>
            </div>
            <div className="bg-[#151515]/90 border border-[#262626] rounded-lg p-4 space-y-1.5">
              <GitBranch className="w-4 h-4 text-[#76FF03]" />
              <p className="text-sm font-semibold text-[#F5F5F5]">Explicit Roadmap</p>
              <p className="text-xs text-[#A0A0A0] leading-relaxed">
                Track mastery deliberately across stages without auto-marking topics complete.
              </p>
            </div>
            <div className="bg-[#151515]/90 border border-[#262626] rounded-lg p-4 space-y-1.5">
              <LineChart className="w-4 h-4 text-[#76FF03]" />
              <p className="text-sm font-semibold text-[#F5F5F5]">Real Analytics</p>
              <p className="text-xs text-[#A0A0A0] leading-relaxed">
                Contribution heatmap, weekly hours, domain balance, streaks, and CSV/PDF reports.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
