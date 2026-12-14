import React from 'react';
import {
  Brain,
  CheckCircle2,
  Cpu,
  FileCode2,
  Play,
  RefreshCw,
  SearchCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { AgentStageId, AgentWorkflowRun } from '../quantum/types';

interface AgentLoopPipelineProps {
  workflow: AgentWorkflowRun;
  activeStage: AgentStageId;
  onSelectStage: (stage: AgentStageId) => void;
  isAutoWalking: boolean;
  onToggleAutoWalk: () => void;
}

const STAGE_META: {
  id: AgentStageId;
  num: string;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
  accentText: string;
  accentBg: string;
  accentBorder: string;
}[] = [
  {
    id: 'plan',
    num: '01',
    label: 'Plan',
    shortDesc: 'Parse NL prompt & QPU graph',
    icon: Brain,
    accentText: 'text-cyan-300',
    accentBg: 'bg-cyan-500/15',
    accentBorder: 'border-cyan-400/50',
  },
  {
    id: 'generate',
    num: '02',
    label: 'Generate Circuit',
    shortDesc: 'Synthesize textbook draft',
    icon: FileCode2,
    accentText: 'text-rose-300',
    accentBg: 'bg-rose-500/15',
    accentBorder: 'border-rose-400/50',
  },
  {
    id: 'simulate',
    num: '03',
    label: 'Simulate / Execute',
    shortDesc: 'SWAP route & Kraus noise',
    icon: Cpu,
    accentText: 'text-amber-300',
    accentBg: 'bg-amber-500/15',
    accentBorder: 'border-amber-400/50',
  },
  {
    id: 'analyze',
    num: '04',
    label: 'Analyze Noise / Depth',
    shortDesc: 'Spot SWAP & T₁/T₂ loss',
    icon: SearchCheck,
    accentText: 'text-violet-300',
    accentBg: 'bg-violet-500/15',
    accentBorder: 'border-violet-400/50',
  },
  {
    id: 'refine',
    num: '05',
    label: 'Refine & Mitigate',
    shortDesc: 'Zero-SWAP rewrite + ZNE',
    icon: Sparkles,
    accentText: 'text-emerald-300',
    accentBg: 'bg-emerald-500/15',
    accentBorder: 'border-emerald-400/50',
  },
];

export const AgentLoopPipeline: React.FC<AgentLoopPipelineProps> = ({
  workflow,
  activeStage,
  onSelectStage,
  isAutoWalking,
  onToggleAutoWalk,
}) => {
  const currentTrace =
    workflow.trace.find((t) => t.stage === activeStage) ?? workflow.trace[4]!;

  const cnotBefore = workflow.routedSim.cnotEquivalentCount;
  const cnotAfter = workflow.refinedSim.cnotEquivalentCount;
  const cnotReductionPct =
    cnotBefore > 0 ? Math.round(((cnotBefore - cnotAfter) / cnotBefore) * 100) : 0;

  const fidBefore = workflow.routedSim.noisyFidelity * 100;
  const fidAfter =
    (workflow.enableZne
      ? workflow.refinedSim.zneMitigatedFidelity
      : workflow.refinedSim.noisyFidelity) * 100;

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5">
      {/* Top Loop Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-fuchsia-300 uppercase">
              Autonomous Agentic Loop
            </span>
            <span className="font-mono text-xs text-slate-400">
              {workflow.goalFormula}
            </span>
          </div>
          <h2 className="font-display mt-1 text-base font-bold text-white sm:text-lg">
            Plan → Generate Circuit → Simulate/Execute → Analyze Noise/Depth → Refine
          </h2>
        </div>

        <button
          type="button"
          onClick={onToggleAutoWalk}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
            isAutoWalking
              ? 'border-fuchsia-400/60 bg-fuchsia-500/20 text-fuchsia-100 shadow-[0_0_20px_rgba(232,121,249,0.3)]'
              : 'border-cyan-400/40 bg-cyan-400/15 text-cyan-100 hover:bg-cyan-400/25'
          }`}
        >
          {isAutoWalking ? (
            <>
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              Auto-Walking Loop…
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" />
              Animate Full 5-Stage Loop
            </>
          )}
        </button>
      </div>

      {/* 5 Interactive Stage Nodes Connected in Closed Feedback Loop */}
      <div className="relative mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-5">
        {STAGE_META.map((s, idx) => {
          const Icon = s.icon;
          const isActive = activeStage === s.id;
          const traceItem = workflow.trace.find((t) => t.stage === s.id);

          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectStage(s.id)}
              className={`group relative flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                isActive
                  ? `${s.accentBorder} ${s.accentBg} shadow-[0_0_24px_rgba(34,211,238,0.14)] ring-1 ring-white/15`
                  : 'border-white/10 bg-slate-950/55 hover:border-white/25 hover:bg-slate-900/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold tracking-wider text-slate-400">
                  STAGE {s.num}
                </span>
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 ${
                    isActive ? s.accentBg : 'bg-white/5'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${s.accentText}`} />
                </div>
              </div>

              <div className="mt-2">
                <div className="font-display text-sm font-semibold text-white">
                  {s.label}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">{s.shortDesc}</div>
              </div>

              {traceItem && (
                <div className="mt-2.5 inline-flex w-fit items-center rounded-md border border-white/10 bg-black/35 px-2 py-0.5 font-mono text-[10px] text-slate-200">
                  {traceItem.badge}
                </div>
              )}

              {/* Connector arrow between stages on desktop */}
              {idx < 4 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-2.5 top-1/2 z-10 hidden -translate-y-1/2 font-mono text-xs text-cyan-400/70 sm:block"
                >
                  →
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Closed-loop feedback indicator bar */}
      <div className="mt-2 flex items-center justify-center gap-2 text-[11px] text-slate-400">
        <span className="font-mono text-fuchsia-300">↺ Closed Feedback Loop:</span>
        <span>
          Stage 04 diagnostics feed back into Stage 05 compiler search until{' '}
          <code className="text-cyan-300">F_ideal = 100%</code> and hardware CNOT cost is minimized.
        </span>
      </div>

      {/* Active Stage Reasoning Trace + Before/After Telemetry Cards */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left 8 cols: Chain-of-Thought Reasoning Trace */}
        <div className="rounded-xl border border-white/10 bg-slate-950/75 p-3.5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-sm font-semibold text-cyan-200">
              {currentTrace.title}
            </span>
            <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-[10px] text-cyan-200">
              {currentTrace.badge}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
            {currentTrace.summary}
          </p>
          <ul className="mt-2.5 space-y-1.5 border-t border-white/10 pt-2.5">
            {currentTrace.details.map((line, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-xs leading-relaxed text-slate-300"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right 4 cols: Executive Optimization Delta Scoreboard */}
        <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-emerald-400/25 bg-gradient-to-br from-emerald-950/35 via-slate-950/80 to-cyan-950/30 p-3.5 lg:col-span-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
            <TrendingUp className="h-4 w-4" />
            Agent Transpilation Impact
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-white/10 bg-black/35 p-2.5">
              <div className="text-[10px] tracking-wider text-slate-400 uppercase">
                Physical CNOTs
              </div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono">
                <span className="text-xs text-slate-500 line-through">{cnotBefore}</span>
                <span className="text-lg font-bold text-emerald-300">{cnotAfter}</span>
              </div>
              <div className="font-mono text-[10px] text-emerald-400">
                {cnotReductionPct > 0 ? `−${cnotReductionPct}% gate overhead` : 'Hardware minimum'}
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-black/35 p-2.5">
              <div className="text-[10px] tracking-wider text-slate-400 uppercase">
                QPU State Fidelity
              </div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono">
                <span className="text-xs text-slate-500">{fidBefore.toFixed(1)}%</span>
                <span className="text-lg font-bold text-cyan-300">
                  {fidAfter.toFixed(1)}%
                </span>
              </div>
              <div className="font-mono text-[10px] text-cyan-400">
                +{(fidAfter - fidBefore).toFixed(1)}% coherence gain
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] leading-snug text-slate-300">
            <strong className="text-cyan-300">Beginner Takeaway:</strong>{' '}
            {workflow.beginnerAnalogy}
          </div>
        </div>
      </div>
    </div>
  );
};
