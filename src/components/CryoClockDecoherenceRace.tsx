import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Flame, Pause, Play, RotateCcw, ShieldCheck, Timer, Zap } from 'lucide-react';
import {
  applyGateOnStateVector,
  createZeroStateVector,
  simulateQuantumCircuit,
} from '../quantum/engine';
import type { AgentWorkflowRun, HardwareTopology, QuantumGate } from '../quantum/types';
import { quantumSound } from '../utils/quantumAudio';

interface CryoClockDecoherenceRaceProps {
  workflow: AgentWorkflowRun;
  topology: HardwareTopology;
  noiseMultiplier: number;
  enableZne: boolean;
  onTriggerCosmicRay: () => void;
}

function gateDurationUs(g: QuantumGate): number {
  if (g.gate === 'SWAP') return 1.05; // 3 physical cross-resonance CNOT pulses (~350 ns each)
  if (g.gate === 'CNOT' || g.gate === 'CZ') return 0.35;
  return 0.045; // Single-qubit microwave DRAG pulse (~45 ns)
}

function buildTimedTimeline(gates: QuantumGate[]) {
  const times: number[] = [0];
  let acc = 0;
  for (const g of gates) {
    acc += gateDurationUs(g);
    times.push(Number(acc.toFixed(3)));
  }
  return { times, totalUs: Math.max(0.05, acc) };
}

export const CryoClockDecoherenceRace: React.FC<CryoClockDecoherenceRaceProps> = ({
  workflow,
  topology,
  noiseMultiplier,
  enableZne,
  onTriggerCosmicRay,
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedUs, setElapsedUs] = useState(() =>
    Math.max(
      buildTimedTimeline(workflow.routedCircuit).totalUs,
      buildTimedTimeline(workflow.refinedCircuit).totalUs,
      0.4
    )
  );

  const naiveTimeline = useMemo(
    () => buildTimedTimeline(workflow.routedCircuit),
    [workflow.routedCircuit]
  );
  const aiTimeline = useMemo(
    () => buildTimedTimeline(workflow.refinedCircuit),
    [workflow.refinedCircuit]
  );

  const maxRaceUs = Math.max(naiveTimeline.totalUs, aiTimeline.totalUs, 0.4);

  useEffect(() => {
    if (!isRunning) return;
    const stepMs = 45;
    const simSpeedUsPerTick = maxRaceUs / 55; // ~2.5s full race duration
    const timer = window.setInterval(() => {
      setElapsedUs((prev) => {
        const next = prev + simSpeedUsPerTick;
        if (next >= maxRaceUs) {
          setIsRunning(false);
          quantumSound.playAiSuccessArpeggio();
          return maxRaceUs;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [isRunning, maxRaceUs]);

  const targetLogicalState = useMemo(() => {
    const sv = createZeroStateVector(topology.numQubits);
    for (const g of workflow.logicalCircuit) {
      applyGateOnStateVector(sv, topology.numQubits, g);
    }
    return sv;
  }, [workflow.logicalCircuit, topology.numQubits]);

  const countExecutedAt = (times: number[], tUs: number) => {
    let count = 0;
    for (let i = 1; i < times.length; i++) {
      if (tUs >= times[i]!) count = i;
      else break;
    }
    return count;
  };

  const naiveStep = countExecutedAt(naiveTimeline.times, elapsedUs);
  const aiStep = countExecutedAt(aiTimeline.times, elapsedUs);

  const naiveProgress = Math.min(1, elapsedUs / naiveTimeline.totalUs);
  const aiProgress = Math.min(1, elapsedUs / aiTimeline.totalUs);

  const naiveSim = useMemo(() => {
    if (naiveStep >= workflow.routedCircuit.length) return workflow.routedSim;
    return simulateQuantumCircuit({
      gates: workflow.routedCircuit,
      topology,
      targetLogicalState,
      logicalToPhysical: workflow.finalLayoutRouted,
      noiseMultiplier,
      maxGatesToRun: naiveStep,
    });
  }, [
    naiveStep,
    workflow.routedCircuit,
    workflow.routedSim,
    workflow.finalLayoutRouted,
    topology,
    targetLogicalState,
    noiseMultiplier,
  ]);

  const aiSim = useMemo(() => {
    if (aiStep >= workflow.refinedCircuit.length) return workflow.refinedSim;
    return simulateQuantumCircuit({
      gates: workflow.refinedCircuit,
      topology,
      targetLogicalState,
      logicalToPhysical: workflow.finalLayoutRefined,
      noiseMultiplier,
      maxGatesToRun: aiStep,
    });
  }, [
    aiStep,
    workflow.refinedCircuit,
    workflow.refinedSim,
    workflow.finalLayoutRefined,
    topology,
    targetLogicalState,
    noiseMultiplier,
  ]);

  const timeSavedPct =
    naiveTimeline.totalUs > 0
      ? Math.max(0, Math.round((1 - aiTimeline.totalUs / naiveTimeline.totalUs) * 100))
      : 0;

  const avgT2 =
    topology.qubits.reduce((acc, q) => acc + q.t2Us, 0) / Math.max(1, topology.qubits.length);

  // Coherence battery remaining under T2 thermal dephasing + cumulative 2Q pulse leakage
  const computeCoherencePct = (tUs: number, gatesExecuted: QuantumGate[], finished: boolean) => {
    const activeTime = Math.min(tUs, finished ? tUs : elapsedUs);
    const cnotEquiv = gatesExecuted.reduce(
      (s, g) => s + (g.gate === 'SWAP' ? 3 : g.gate === 'CNOT' || g.gate === 'CZ' ? 1 : 0.12),
      0
    );
    const t2Decay = Math.exp(-(activeTime * Math.max(0.5, noiseMultiplier)) / (avgT2 * 0.14));
    const gateDecay = Math.exp(-cnotEquiv * 0.045 * Math.max(0.4, noiseMultiplier));
    return Math.max(8, Math.min(100, Math.round(t2Decay * gateDecay * 100)));
  };

  const naiveCoherence = computeCoherencePct(
    Math.min(elapsedUs, naiveTimeline.totalUs),
    workflow.routedCircuit.slice(0, naiveStep),
    naiveProgress >= 1
  );
  const aiCoherence = computeCoherencePct(
    Math.min(elapsedUs, aiTimeline.totalUs),
    workflow.refinedCircuit.slice(0, aiStep),
    aiProgress >= 1
  );

  const handleStartRace = () => {
    if (elapsedUs >= maxRaceUs - 0.01) {
      setElapsedUs(0);
    }
    quantumSound.playSuperposition();
    setIsRunning((v) => !v);
  };

  const aiFinalScore = enableZne ? aiSim.zneMitigatedFidelity : aiSim.noisyFidelity;

  return (
    <section className="glass-panel relative overflow-hidden rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500/20 to-emerald-500/20 text-cyan-300 ring-1 ring-white/15">
            <Timer className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-sm font-bold text-white">
                Cryo-Clock Decoherence Race · Physics vs. Time (µs)
              </h3>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                {timeSavedPct}% Faster Microwave Execution
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Watch qubits fight T₁/T₂ thermal noise in real time: bloated SWAP chains bleed
              coherence while Q-PILOT finishes fast.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-lg border border-white/10 bg-slate-950/80 px-2.5 py-1 font-mono text-xs text-cyan-300">
            t = <strong>{elapsedUs.toFixed(2)} µs</strong> / {maxRaceUs.toFixed(2)} µs
          </div>

          <button
            type="button"
            onClick={handleStartRace}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#00f0ff] to-[#00e676] px-3 py-1.5 font-mono text-xs font-bold text-slate-950 transition hover:shadow-[0_0_20px_rgba(0,240,255,0.45)]"
          >
            {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isRunning
              ? 'Pause Race'
              : elapsedUs >= maxRaceUs - 0.01
              ? 'Replay Live Race'
              : 'Run Live Race'}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              setElapsedUs(0);
            }}
            title="Reset clock to 0 µs"
            className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              onTriggerCosmicRay();
              setElapsedUs(0);
              setIsRunning(true);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-400/45 bg-rose-500/15 px-2.5 py-1.5 font-mono text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/25"
          >
            <Zap className="h-3.5 w-3.5 text-rose-300" />
            Sabotage & Re-Race
          </button>
        </div>
      </div>

      {/* Scrubbable Microsecond Timeline Slider */}
      <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 font-mono text-[10px] text-slate-300">
        <span className="text-cyan-300">SCRUB CRYO-CLOCK:</span>
        <input
          type="range"
          min={0}
          max={maxRaceUs}
          step={maxRaceUs / 100}
          value={elapsedUs}
          onChange={(e) => {
            setIsRunning(false);
            setElapsedUs(Number(e.target.value));
          }}
          className="h-1.5 flex-1 accent-cyan-400"
        />
        <span className="text-slate-400">{Math.round((elapsedUs / maxRaceUs) * 100)}%</span>
      </div>

      {/* Side-by-Side Race Lanes */}
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Lane 1: Naive SWAP-Routed Baseline */}
        <div className="rounded-xl border border-amber-400/30 bg-amber-950/15 p-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              LANE A · NAIVE SWAP COMPILER
            </div>
            <span className="font-mono text-[11px] text-amber-200">
              {naiveStep}/{workflow.routedCircuit.length} gates ·{' '}
              {Math.min(elapsedUs, naiveTimeline.totalUs).toFixed(2)} /{' '}
              {naiveTimeline.totalUs.toFixed(2)} µs
            </span>
          </div>

          {/* Execution Progress Track */}
          <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-75"
              style={{ width: `${Math.round(naiveProgress * 100)}%` }}
            />
          </div>

          {/* Coherence Battery + Live Fidelity */}
          <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div className="rounded-lg border border-white/10 bg-slate-950/75 px-2.5 py-1.5">
              <div className="text-[10px] text-slate-400">Qubit Coherence Left</div>
              <div
                className={`mt-0.5 font-bold ${
                  naiveCoherence > 65
                    ? 'text-amber-300'
                    : naiveCoherence > 40
                    ? 'text-orange-400'
                    : 'text-rose-400'
                }`}
              >
                {naiveCoherence}% {naiveCoherence < 55 ? '⚠ Bleeding Noise' : ''}
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-slate-950/75 px-2.5 py-1.5">
              <div className="text-[10px] text-slate-400">Live Signal Clarity</div>
              <div className="mt-0.5 font-bold text-amber-200">
                {(naiveSim.noisyFidelity * 100).toFixed(1)}% · Purity {(naiveSim.purity * 100).toFixed(0)}%
              </div>
            </div>
          </div>
        </div>

        {/* Lane 2: Q-PILOT Agentic Winner */}
        <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/15 p-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              LANE B · Q-PILOT AGENTIC COMPILER
            </div>
            <span className="font-mono text-[11px] text-emerald-200">
              {aiStep}/{workflow.refinedCircuit.length} gates ·{' '}
              {Math.min(elapsedUs, aiTimeline.totalUs).toFixed(2)} /{' '}
              {aiTimeline.totalUs.toFixed(2)} µs
            </span>
          </div>

          {/* Execution Progress Track */}
          <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#00f0ff] to-[#00e676] transition-all duration-75"
              style={{ width: `${Math.round(aiProgress * 100)}%` }}
            />
          </div>

          {/* Coherence Battery + Live Fidelity */}
          <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div className="rounded-lg border border-white/10 bg-slate-950/75 px-2.5 py-1.5">
              <div className="text-[10px] text-slate-400">Qubit Coherence Left</div>
              <div className="mt-0.5 flex items-center gap-1 font-bold text-emerald-300">
                <Activity className="h-3 w-3" />
                {aiCoherence}% {aiProgress >= 1 ? '✓ Locked Early!' : ''}
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-slate-950/75 px-2.5 py-1.5">
              <div className="text-[10px] text-slate-400">
                Live Signal Clarity {enableZne ? '(+ZNE)' : ''}
              </div>
              <div className="mt-0.5 font-bold text-emerald-200">
                {(aiFinalScore * 100).toFixed(1)}% · Purity {(aiSim.purity * 100).toFixed(0)}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
