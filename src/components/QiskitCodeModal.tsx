import React, { useState } from 'react';
import { Check, Code2, Copy, Terminal, X } from 'lucide-react';
import { exportCircuitToQiskitPython } from '../quantum/agent';
import type { AgentWorkflowRun, HardwareTopology } from '../quantum/types';

interface QiskitCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  workflow: AgentWorkflowRun;
  topology: HardwareTopology;
  onRunSampleCodePrompt: (codePrompt: string) => void;
}

export const QiskitCodeModal: React.FC<QiskitCodeModalProps> = ({
  isOpen,
  onClose,
  workflow,
  topology,
  onRunSampleCodePrompt,
}) => {
  const [copiedWhich, setCopiedWhich] = useState<'naive' | 'opt' | null>(null);

  if (!isOpen) return null;

  const naivePy = exportCircuitToQiskitPython({
    title: `Baseline SWAP-Routed: ${workflow.goalTitle}`,
    topologyName: topology.name,
    numQubits: topology.numQubits,
    gates: workflow.routedCircuit,
    sim: workflow.routedSim,
  });

  const optimizedPy = exportCircuitToQiskitPython({
    title: `Q-PILOT Agent-Optimized: ${workflow.goalTitle}`,
    topologyName: topology.name,
    numQubits: topology.numQubits,
    gates: workflow.refinedCircuit,
    sim: workflow.refinedSim,
  });

  const copyCode = async (text: string, which: 'naive' | 'opt') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWhich(which);
      window.setTimeout(() => setCopiedWhich(null), 1800);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="anime-blueprint-card max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30">
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-white">
                IBM Qiskit 1.x Python Code Export & Custom Code Compiler
              </h3>
              <p className="text-xs text-slate-400">
                Ready-to-run Python code for IBM Quantum hardware—plus you can paste raw Qiskit or
                OpenQASM directly into Q-PILOT’s prompt bar!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Try Pasting Live Qiskit / OpenQASM Demo Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-400/30 bg-violet-950/25 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-violet-200">
            <Terminal className="h-4 w-4 shrink-0 text-violet-300" />
            <span>
              <strong>Live Judge Test:</strong> Click to inject raw Qiskit code with redundant gates
              & non-adjacent CNOTs into the prompt bar!
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onRunSampleCodePrompt(
                'qc.h(0); qc.x(2); qc.x(2); qc.cx(0, 3); qc.s(0); qc.s(0); qc.z(0)'
              );
              onClose();
            }}
            className="rounded-lg bg-violet-500 px-3 py-1.5 font-mono text-[11px] font-bold text-white transition hover:bg-violet-400"
          >
            Compile Sample Qiskit Code →
          </button>
        </div>

        {/* Side-by-Side Before vs After Qiskit Python */}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Baseline */}
          <div className="rounded-xl border border-amber-400/30 bg-[#05070e] p-3.5">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="font-mono text-xs font-bold text-amber-300">
                naive_swap_routed.py ({workflow.routedSim.cnotEquivalentCount} CNOTs)
              </span>
              <button
                type="button"
                onClick={() => copyCode(naivePy, 'naive')}
                className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-slate-300 hover:text-white"
              >
                {copiedWhich === 'naive' ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> Copy
                  </>
                )}
              </button>
            </div>
            <pre className="mt-2.5 overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-300">
              {naivePy}
            </pre>
          </div>

          {/* Q-PILOT Optimized */}
          <div className="rounded-xl border border-emerald-400/40 bg-[#050c0b] p-3.5">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="font-mono text-xs font-bold text-emerald-300">
                qpilot_optimized.py ({workflow.refinedSim.cnotEquivalentCount} CNOTs ★)
              </span>
              <button
                type="button"
                onClick={() => copyCode(optimizedPy, 'opt')}
                className="inline-flex items-center gap-1 rounded border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-200 hover:bg-emerald-500/25"
              >
                {copiedWhich === 'opt' ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-300" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> Copy
                  </>
                )}
              </button>
            </div>
            <pre className="mt-2.5 overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-100">
              {optimizedPy}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
