import React, { useEffect, useRef } from 'react';
import { animate, createSpring, stagger, svg } from 'animejs';
import { GitBranch, CheckCircle2, XCircle, AlertTriangle, Search } from 'lucide-react';
import type { AgentWorkflowRun } from '../quantum/types';

interface AgentSearchTreeVisualizerProps {
  workflow: AgentWorkflowRun;
  onSelectCircuitTab: (tab: 'logical' | 'routed' | 'refined') => void;
}

export const AgentSearchTreeVisualizer: React.FC<AgentSearchTreeVisualizerProps> = ({
  workflow,
  onSelectCircuitTab,
}) => {
  const treeSvgRef = useRef<SVGSVGElement | null>(null);
  const cardsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (treeSvgRef.current) {
      const paths = treeSvgRef.current.querySelectorAll('.tree-branch-wire');
      if (paths.length > 0) {
        const drawable = svg.createDrawable(paths);
        animate(drawable, {
          draw: ['0 0', '0 1'],
          delay: stagger(95),
          duration: 620,
          ease: 'outCubic',
        });
      }
    }
    if (cardsRef.current) {
      const items = cardsRef.current.querySelectorAll('.tree-leaf-card');
      if (items.length > 0) {
        animate(items, {
          translateY: [14, 0],
          opacity: [0, 1],
          delay: stagger(75),
          ease: createSpring({ stiffness: 220, damping: 15 }),
        });
      }
    }
  }, [workflow.goalId, workflow.topologyId, workflow.prompt]);

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/20 text-violet-300 ring-1 ring-violet-400/30">
            <GitBranch className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-white">
              Inside the AI Agent’s Brain · Live Search & Pruning Tree
            </h3>
            <p className="text-[11px] text-slate-400">
              Watch how Q-PILOT branches across candidate circuits, prunes illegal wires, and locks
              onto the lowest-noise mathematical match (click any branch to inspect it!).
            </p>
          </div>
        </div>
        <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
          100% Unitary Verified Search
        </span>
      </div>

      {/* Animated SVG Root -> 4 Candidate Branches Connector */}
      <div className="mt-3 hidden sm:block">
        <svg
          ref={treeSvgRef}
          viewBox="0 0 800 68"
          className="h-14 w-full overflow-visible"
        >
          {/* Root Pill */}
          <rect
            x="315"
            y="2"
            width="170"
            height="24"
            rx="7"
            fill="#0c1222"
            stroke="#00f0ff"
            strokeWidth="1.5"
          />
          <text
            x="400"
            y="17"
            textAnchor="middle"
            className="fill-cyan-200 font-mono text-[10px] font-bold"
          >
            GOAL: {workflow.goalTitle.slice(0, 22)}
          </text>

          {/* 4 Branching Bezier Curves */}
          <path
            className="tree-branch-wire"
            d="M 400 26 C 400 46, 100 32, 100 64"
            fill="none"
            stroke="#ff4b4b"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <path
            className="tree-branch-wire"
            d="M 400 26 C 400 46, 300 32, 300 64"
            fill="none"
            stroke="#ffb800"
            strokeWidth="2"
          />
          <path
            className="tree-branch-wire"
            d="M 400 26 C 400 46, 500 32, 500 64"
            fill="none"
            stroke="#b366ff"
            strokeWidth="2"
          />
          <path
            className="tree-branch-wire"
            d="M 400 26 C 400 46, 700 32, 700 64"
            fill="none"
            stroke="#00e676"
            strokeWidth="3"
          />
        </svg>
      </div>

      {/* 4 Candidate Leaf Cards */}
      <div ref={cardsRef} className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {workflow.searchTreeBranches.map((b) => {
          const isPruned = b.status === 'pruned-illegal';
          const isSub = b.status === 'suboptimal';
          const isWinner = b.status === 'winner';

          const borderCls = isWinner
            ? 'border-emerald-400/70 bg-emerald-950/30 shadow-[0_0_24px_rgba(0,230,118,0.16)]'
            : isPruned
            ? 'border-rose-400/40 bg-rose-950/20'
            : isSub
            ? 'border-amber-400/40 bg-amber-950/20'
            : 'border-violet-400/40 bg-violet-950/20';

          const handleCardClick = () => {
            if (isPruned) onSelectCircuitTab('logical');
            else if (isSub) onSelectCircuitTab('routed');
            else onSelectCircuitTab('refined');
          };

          return (
            <button
              key={b.id}
              type="button"
              onClick={handleCardClick}
              className={`tree-leaf-card flex flex-col justify-between rounded-xl border p-3 text-left transition hover:scale-[1.015] ${borderCls}`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[10px] font-bold text-slate-300">
                    {b.label}
                  </span>
                  {isWinner && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00e676]" />}
                  {isPruned && <XCircle className="h-4 w-4 shrink-0 text-[#ff4b4b]" />}
                  {isSub && <AlertTriangle className="h-4 w-4 shrink-0 text-[#ffb800]" />}
                  {b.status === 'screened' && <Search className="h-4 w-4 shrink-0 text-violet-300" />}
                </div>
                <div className="mt-1 font-display text-xs font-bold text-white">
                  {b.strategy}
                </div>
              </div>

              <div className="mt-2.5 space-y-1.5 border-t border-white/10 pt-2">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-slate-400">Pulses (CNOTs):</span>
                  <span className="font-bold text-white">
                    {b.cnotCount} ({b.swapCount} SWAP)
                  </span>
                </div>
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-slate-400">Signal Clarity:</span>
                  <span
                    className={`font-bold ${
                      isWinner
                        ? 'text-emerald-300'
                        : isPruned
                        ? 'text-rose-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {isPruned ? 'CRASH (0%)' : `${b.noisyFidelityPct}%`}
                  </span>
                </div>
                <div className="rounded bg-black/40 px-2 py-1 font-mono text-[10px] text-slate-200">
                  {b.reason}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
