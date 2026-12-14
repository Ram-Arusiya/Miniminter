import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate, createSpring, stagger } from 'animejs';
import {
  Award,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  Trophy,
} from 'lucide-react';
import { applyGateOnStateVector, createZeroStateVector, simulateQuantumCircuit } from '../quantum/engine';
import { getTopologyById } from '../quantum/topologies';
import type { GateName, QuantumGate } from '../quantum/types';
import { CircuitCompareVisualizer } from './CircuitCompareVisualizer';

interface PuzzleChallenge {
  id: string;
  title: string;
  topologyId: string;
  goalFormula: string;
  description: string;
  hint: string;
  naiveSwapCnots: number;
  agentOptimalCnots: number;
  targetBuilderGates: QuantumGate[];
  agentSolutionGates: QuantumGate[];
}

const PUZZLE_CHALLENGES: PuzzleChallenge[] = [
  {
    id: 'puz-ghz3',
    title: 'Level 1 · Zero-SWAP Linear GHZ₃',
    topologyId: 'linear-4',
    goalFormula: '|GHZ₃⟩ = (|0000⟩ + |1110⟩) / √2',
    description:
      'Entangle Q0, Q1, and Q2 on the Linear 4Q chip (Q0—Q1—Q2—Q3). Standard SWAP routing wastes 5 CNOTs. Can you match the AI agent in just 2 CNOTs with ZERO SWAPs?',
    hint: 'Put Q0 into superposition with H(Q0), entangle Q0→Q1 with CNOT(Q0, Q1), then pass the baton from Q1→Q2 with CNOT(Q1, Q2)!',
    naiveSwapCnots: 5,
    agentOptimalCnots: 2,
    targetBuilderGates: [
      { id: 't1', gate: 'H', targets: [0] },
      { id: 't2', gate: 'CNOT', targets: [0, 1] },
      { id: 't3', gate: 'CNOT', targets: [0, 2] },
    ],
    agentSolutionGates: [
      { id: 'sol1', gate: 'H', targets: [0], annotation: 'optimized', note: 'Superposition seed on Q0' },
      { id: 'sol2', gate: 'CNOT', targets: [0, 1], annotation: 'optimized', note: 'Entangle Q0 → Q1' },
      { id: 'sol3', gate: 'CNOT', targets: [1, 2], annotation: 'optimized', note: 'Daisy-chain relay Q1 → Q2 (0 SWAPs!)' },
    ],
  },
  {
    id: 'puz-tshape4',
    title: 'Level 2 · T-Junction 4Q Hub Mastery',
    topologyId: 't-shape-5',
    goalFormula: '|GHZ₄⟩ on Q0, Q1, Q2, Q3 = (|00000⟩ + |11110⟩) / √2',
    description:
      'On IBM Lima T-Shape 5Q, Q1 sits at the center of Q0, Q2, and Q3! Start your Hadamard on the smart hub qubit so all 3 CNOTs radiate directly along physical couplers.',
    hint: 'Apply H(Q1) on the central T-junction hub first! Then fire CNOT(Q1, Q0), CNOT(Q1, Q2), and CNOT(Q1, Q3).',
    naiveSwapCnots: 9,
    agentOptimalCnots: 3,
    targetBuilderGates: [
      { id: 't1', gate: 'H', targets: [0] },
      { id: 't2', gate: 'CNOT', targets: [0, 1] },
      { id: 't3', gate: 'CNOT', targets: [0, 2] },
      { id: 't4', gate: 'CNOT', targets: [0, 3] },
    ],
    agentSolutionGates: [
      { id: 'sol1', gate: 'H', targets: [1], annotation: 'optimized', note: 'Start superposition on central T-hub Q1!' },
      { id: 'sol2', gate: 'CNOT', targets: [1, 0], annotation: 'optimized', note: 'Hub radiate Q1 → Q0' },
      { id: 'sol3', gate: 'CNOT', targets: [1, 2], annotation: 'optimized', note: 'Hub radiate Q1 → Q2' },
      { id: 'sol4', gate: 'CNOT', targets: [1, 3], annotation: 'optimized', note: 'Hub radiate Q1 → Q3' },
    ],
  },
  {
    id: 'puz-bridge',
    title: 'Level 3 · Boundary Bell Parity Bridge (Q0 ↔ Q3)',
    topologyId: 'linear-4',
    goalFormula: '(|0000⟩ + |1001⟩) / √2  [Q1 & Q2 returned to |0⟩!]',
    description:
      'Boss Challenge: Entangle extreme ends Q0 and Q3 on Linear 4Q while leaving middle qubits Q1 and Q2 cleanly in |0⟩! Naive shuttle-and-return SWAPs take 13 CNOTs. Beat it using a 5-CNOT Parity Bridge!',
    hint: 'H(Q0) → CNOT(Q0,Q1) → CNOT(Q1,Q2) → CNOT(Q2,Q3) creates 4Q GHZ; now uncompute Q2 and Q1 with CNOT(Q1,Q2) → CNOT(Q0,Q1)!',
    naiveSwapCnots: 13,
    agentOptimalCnots: 5,
    targetBuilderGates: [
      { id: 't1', gate: 'H', targets: [0] },
      { id: 't2', gate: 'CNOT', targets: [0, 3] },
    ],
    agentSolutionGates: [
      { id: 'sol1', gate: 'H', targets: [0], annotation: 'optimized', note: 'Seed superposition on Q0' },
      { id: 'sol2', gate: 'CNOT', targets: [0, 1], annotation: 'optimized', note: 'Forward cascade Q0 → Q1' },
      { id: 'sol3', gate: 'CNOT', targets: [1, 2], annotation: 'optimized', note: 'Forward cascade Q1 → Q2' },
      { id: 'sol4', gate: 'CNOT', targets: [2, 3], annotation: 'optimized', note: 'Forward cascade Q2 → Q3' },
      { id: 'sol5', gate: 'CNOT', targets: [1, 2], annotation: 'optimized', note: 'Uncompute Q2 back to |0⟩!' },
      { id: 'sol6', gate: 'CNOT', targets: [0, 1], annotation: 'optimized', note: 'Uncompute Q1 back to |0⟩!' },
    ],
  },
];

let userGateCounter = 1;

export const BeatTheAgentArena: React.FC = () => {
  const [challengeIdx, setChallengeIdx] = useState(0);
  const challenge = PUZZLE_CHALLENGES[challengeIdx]!;
  const topology = useMemo(() => getTopologyById(challenge.topologyId), [challenge.topologyId]);

  const [userGates, setUserGates] = useState<QuantumGate[]>([]);
  const [selected1QGate, setSelected1QGate] = useState<GateName>('H');
  const [selected2QGate, setSelected2QGate] = useState<'CNOT' | 'SWAP'>('CNOT');
  const [ctrlQubit, setCtrlQubit] = useState(0);
  const [targQubit, setTargQubit] = useState(1);
  const [showHint, setShowHint] = useState(false);

  const targetState = useMemo(() => {
    const sv = createZeroStateVector(topology.numQubits);
    for (const g of challenge.targetBuilderGates) {
      applyGateOnStateVector(sv, topology.numQubits, g);
    }
    return sv;
  }, [challenge, topology.numQubits]);

  const annotatedUserGates = useMemo(() => {
    return userGates.map((g) => {
      if (g.targets.length >= 2) {
        const [u, v] = g.targets;
        const ok = topology.couplers.some(
          (c) => c.active && ((c.u === u && c.v === v) || (c.u === v && c.v === u))
        );
        return {
          ...g,
          annotation: ok
            ? g.gate === 'SWAP'
              ? ('swap-inserted' as const)
              : ('normal' as const)
            : ('violation' as const),
        };
      }
      return g;
    });
  }, [userGates, topology]);

  const sim = useMemo(
    () =>
      simulateQuantumCircuit({
        gates: annotatedUserGates,
        topology,
        targetLogicalState: targetState,
        noiseMultiplier: 1.0,
      }),
    [annotatedUserGates, topology, targetState]
  );

  const solvedExact = sim.isHardwareValid && sim.idealFidelity >= 0.999;
  const stars = !solvedExact
    ? 0
    : sim.cnotEquivalentCount <= challenge.agentOptimalCnots
    ? 3
    : sim.cnotEquivalentCount < challenge.naiveSwapCnots
    ? 2
    : 1;

  const victoryBannerRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (solvedExact && victoryBannerRef.current) {
      animate(victoryBannerRef.current, {
        scale: [0.92, 1.03, 1],
        opacity: [0, 1],
        ease: createSpring({ stiffness: 230, damping: 14 }),
      });
      const starEls = document.querySelectorAll('.arena-star-icon');
      if (starEls.length > 0) {
        animate(starEls, {
          scale: [0.5, 1.35, 1],
          rotate: [-20, 0],
          delay: stagger(90),
          ease: createSpring({ stiffness: 260, damping: 12 }),
        });
      }
    }
  }, [solvedExact, stars]);

  const selectChallenge = (idx: number) => {
    setChallengeIdx(idx);
    setUserGates([]);
    setShowHint(false);
    setCtrlQubit(0);
    setTargQubit(1);
  };

  const add1Q = (q: number) => {
    setUserGates((prev) => [
      ...prev,
      {
        id: `ug_${userGateCounter++}`,
        gate: selected1QGate,
        targets: [q],
        note: `User added ${selected1QGate}(Q${q})`,
      },
    ]);
  };

  const add2Q = (u: number, v: number) => {
    if (u === v) return;
    setUserGates((prev) => [
      ...prev,
      {
        id: `ug_${userGateCounter++}`,
        gate: selected2QGate,
        targets: [u, v],
        note: `User added ${selected2QGate}(Q${u}, Q${v})`,
      },
    ]);
  };

  return (
    <div className="space-y-5">
      {/* Level Selector Header */}
      <div className="glass-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-0.5 font-mono text-xs text-amber-200">
              <Trophy className="h-3.5 w-3.5" />
              Interactive Hands-On Challenge Arena
            </span>
            <h2 className="font-display mt-2 text-xl font-bold text-white sm:text-2xl">
              Can You Match <span className="text-gradient-quantum">Q-PILOT’s</span> Zero-SWAP Transpilation?
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {PUZZLE_CHALLENGES.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => selectChallenge(idx)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  challengeIdx === idx
                    ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {c.title}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-slate-950/70 p-4 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="font-mono text-xs text-cyan-300">
              Target State: {challenge.goalFormula} · Hardware: {topology.name}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {challenge.description}
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-slate-400">
              Active Physical Couplers:{' '}
              {topology.couplers.map((c) => `Q${c.u}↔Q${c.v}`).join('  ·  ')}
            </p>
          </div>

          <div className="flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-black/40 p-3 lg:col-span-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-slate-300">Live Score:</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`arena-star-icon h-4 w-4 ${
                      s <= stars ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-center font-mono text-[11px]">
              <div className="rounded bg-white/5 p-1.5">
                <div className="text-[9px] text-slate-400">Your CNOTs</div>
                <div className="font-bold text-white">{sim.cnotEquivalentCount}</div>
              </div>
              <div className="rounded bg-white/5 p-1.5">
                <div className="text-[9px] text-slate-400">Agent Target</div>
                <div className="font-bold text-emerald-300">{challenge.agentOptimalCnots}</div>
              </div>
              <div className="rounded bg-white/5 p-1.5">
                <div className="text-[9px] text-slate-400">QPU Fidelity</div>
                <div className="font-bold text-cyan-300">
                  {(sim.noisyFidelity * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Gate Palette + Action Toolbar */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Single-Qubit Gate Launcher */}
          <div className="rounded-xl border border-white/10 bg-slate-950/65 p-3.5 lg:col-span-5">
            <div className="font-mono text-[11px] font-semibold text-cyan-300 uppercase">
              1. Spin or Flip a Coin (H = Spin Coin · X = Flip 0↔1)
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(['H', 'X', 'Y', 'Z', 'S'] as GateName[]).map((gName) => (
                <button
                  key={gName}
                  type="button"
                  onClick={() => setSelected1QGate(gName)}
                  className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold transition ${
                    selected1QGate === gName
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {gName}
                </button>
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {topology.qubits.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => add1Q(q.id)}
                  className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 font-mono text-xs text-cyan-200 transition hover:bg-cyan-500/25"
                >
                  + {selected1QGate}({q.label})
                </button>
              ))}
            </div>
          </div>

          {/* Two-Qubit Coupler Gate Launcher */}
          <div className="rounded-xl border border-white/10 bg-slate-950/65 p-3.5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-violet-300 uppercase">
                2. Link Neighboring Coins (Green Buttons = Connected Chip Wires!)
              </span>
              <div className="flex gap-1.5">
                {(['CNOT', 'SWAP'] as const).map((g2) => (
                  <button
                    key={g2}
                    type="button"
                    onClick={() => setSelected2QGate(g2)}
                    className={`rounded-lg border px-2.5 py-0.5 font-mono text-xs font-bold transition ${
                      selected2QGate === g2
                        ? 'border-violet-400 bg-violet-500/25 text-violet-100'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    {g2} {g2 === 'SWAP' ? '(3×CX)' : '(1×CX)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Valid Hardware Coupler Buttons */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {topology.couplers.map((c) => (
                <React.Fragment key={`${c.u}-${c.v}`}>
                  <button
                    type="button"
                    onClick={() => add2Q(c.u, c.v)}
                    className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs text-emerald-200 transition hover:bg-emerald-500/25"
                  >
                    + {selected2QGate}(Q{c.u}→Q{c.v})
                  </button>
                  {selected2QGate === 'CNOT' && (
                    <button
                      type="button"
                      onClick={() => add2Q(c.v, c.u)}
                      className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs text-emerald-200 transition hover:bg-emerald-500/25"
                    >
                      + CNOT(Q{c.v}→Q{c.u})
                    </button>
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Custom Arbitrary Pair (lets learners test what happens when violating coupling!) */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-2 text-xs">
              <span className="text-slate-400">Test any pair:</span>
              <select
                value={ctrlQubit}
                onChange={(e) => setCtrlQubit(Number(e.target.value))}
                className="rounded border border-white/15 bg-slate-900 px-2 py-0.5 font-mono text-xs text-white"
              >
                {topology.qubits.map((q) => (
                  <option key={q.id} value={q.id}>
                    Control {q.label}
                  </option>
                ))}
              </select>
              <select
                value={targQubit}
                onChange={(e) => setTargQubit(Number(e.target.value))}
                className="rounded border border-white/15 bg-slate-900 px-2 py-0.5 font-mono text-xs text-white"
              >
                {topology.qubits.map((q) => (
                  <option key={q.id} value={q.id}>
                    Target {q.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => add2Q(ctrlQubit, targQubit)}
                disabled={ctrlQubit === targQubit}
                className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-xs text-white transition hover:bg-white/20 disabled:opacity-40"
              >
                Add {selected2QGate}(Q{ctrlQubit}, Q{targQubit})
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Controls + Hint / Solution */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setUserGates((prev) => prev.slice(0, -1))}
              disabled={userGates.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/10 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" /> Undo Last Gate
            </button>
            <button
              type="button"
              onClick={() => setUserGates([])}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Clear Circuit
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {showHint ? 'Hide Hint' : 'Need a Hint?'}
            </button>
            <button
              type="button"
              onClick={() => setUserGates(challenge.agentSolutionGates)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Load Q-PILOT 3-Star Solution
            </button>
          </div>
        </div>

        {showHint && (
          <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-100">
            <strong>Hint:</strong> {challenge.hint}
          </div>
        )}

        {solvedExact && (
          <div
            ref={victoryBannerRef}
            className="mt-3 flex items-center gap-3 rounded-xl border border-emerald-400/40 bg-emerald-950/35 px-4 py-3 text-xs text-emerald-100"
          >
            <Award className="h-6 w-6 shrink-0 text-amber-300" />
            <div>
              <div className="font-display text-sm font-bold text-emerald-200">
                {stars === 3
                  ? '3-STAR QUANTUM ARCHITECT! You matched Q-PILOT’s exact zero-SWAP optimum!'
                  : `Target State Verified (${stars}/3 Stars)! Try trimming CNOT count down to ${challenge.agentOptimalCnots} for 3 stars!`}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-emerald-300/90">
                Ideal Fidelity = {(sim.idealFidelity * 100).toFixed(1)}% · Physical Noisy QPU Fidelity ={' '}
                {(sim.noisyFidelity * 100).toFixed(1)}% · Physical CNOTs = {sim.cnotEquivalentCount} (vs{' '}
                {challenge.naiveSwapCnots} Naive SWAP CNOTs)
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Live Circuit Renderer */}
      <CircuitCompareVisualizer
        title="Your Sandbox Hardware Circuit"
        subtitle="Build using nearest-neighbor couplers to achieve 100% ideal state match with minimal CNOT noise."
        numQubits={topology.numQubits}
        gates={annotatedUserGates}
        simulation={sim}
        stepIndex={annotatedUserGates.length}
        onStepChange={() => {}}
        isPlayingSteps={false}
        onTogglePlaySteps={() => {}}
      />
    </div>
  );
};
