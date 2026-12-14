import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Zap,
} from 'lucide-react';
import type { QuantumGate, SimulationResult } from '../quantum/types';

interface CircuitCompareVisualizerProps {
  title: string;
  subtitle: string;
  numQubits: number;
  gates: QuantumGate[];
  simulation: SimulationResult;
  initialLayout?: number[];
  stepIndex: number; // 0..gates.length (number of executed gates)
  onStepChange: (step: number) => void;
  isPlayingSteps: boolean;
  onTogglePlaySteps: () => void;
}

/**
 * Expands SWAP(a, b) into 3 physical alternating CNOTs when X-Ray Hardware Basis is toggled!
 */
function expandSwapsToNativeCnots(gates: QuantumGate[]): QuantumGate[] {
  const expanded: QuantumGate[] = [];
  for (const g of gates) {
    if (g.gate === 'SWAP' && g.targets.length >= 2) {
      const [a, b] = g.targets;
      expanded.push(
        {
          id: `${g.id}_cx1`,
          gate: 'CNOT',
          targets: [a!, b!],
          annotation: 'swap-inserted',
          note: `SWAP decomposition (1/3): CNOT(Q${a}, Q${b})`,
        },
        {
          id: `${g.id}_cx2`,
          gate: 'CNOT',
          targets: [b!, a!],
          annotation: 'swap-inserted',
          note: `SWAP decomposition (2/3): CNOT(Q${b}, Q${a})`,
        },
        {
          id: `${g.id}_cx3`,
          gate: 'CNOT',
          targets: [a!, b!],
          annotation: 'swap-inserted',
          note: `SWAP decomposition (3/3): CNOT(Q${a}, Q${b})`,
        }
      );
    } else {
      expanded.push(g);
    }
  }
  return expanded;
}

export const CircuitCompareVisualizer: React.FC<CircuitCompareVisualizerProps> = ({
  title,
  subtitle,
  numQubits,
  gates,
  simulation,
  initialLayout,
  stepIndex,
  onStepChange,
  isPlayingSteps,
  onTogglePlaySteps,
}) => {
  const [xraySwapBasis, setXraySwapBasis] = useState(false);
  const [hoveredGate, setHoveredGate] = useState<QuantumGate | null>(null);

  const displayedGates = useMemo(
    () => (xraySwapBasis ? expandSwapsToNativeCnots(gates) : gates),
    [gates, xraySwapBasis]
  );

  const rowHeight = 46;
  const topPad = 28;
  const leftLabelWidth = 86;
  const rightLabelWidth = 90;
  const colWidth = 54;
  const svgWidth = Math.max(
    460,
    leftLabelWidth + rightLabelWidth + Math.max(displayedGates.length, 4) * colWidth + 24
  );
  const svgHeight = topPad * 2 + (numQubits - 1) * rowHeight + 16;

  // Map stepIndex from unexpanded gates if xray is enabled
  const effectiveActiveCols = useMemo(() => {
    if (!xraySwapBasis) return stepIndex;
    let count = 0;
    for (let i = 0; i < Math.min(stepIndex, gates.length); i++) {
      count += gates[i]!.gate === 'SWAP' ? 3 : 1;
    }
    return count;
  }, [xraySwapBasis, stepIndex, gates]);

  const hasSwaps = gates.some((g) => g.gate === 'SWAP');

  return (
    <div className="glass-panel flex flex-col rounded-2xl p-4">
      {/* Header + Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-sm font-semibold text-white">{title}</h3>
            {simulation.isHardwareValid ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                Hardware Valid
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-300">
                <AlertTriangle className="h-3 w-3" />
                {simulation.violations.length} Coupling Violation
                {simulation.violations.length > 1 ? 's' : ''}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasSwaps && (
            <button
              type="button"
              onClick={() => setXraySwapBasis((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                xraySwapBasis
                  ? 'border-amber-400/50 bg-amber-400/20 text-amber-200 shadow-[0_0_15px_rgba(251,191,36,0.25)]'
                  : 'border-amber-400/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              {xraySwapBasis ? 'Showing 1 SWAP = 3 CNOTs' : 'X-Ray: Decompose SWAP → 3 CNOTs'}
            </button>
          )}

          {/* Metric badges */}
          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-slate-950/70 px-2.5 py-1 font-mono text-[11px]">
            <span className="text-slate-400">CNOTs:</span>
            <span className="font-bold text-cyan-300">{simulation.cnotEquivalentCount}</span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-400">SWAPs:</span>
            <span className={simulation.swapCount > 0 ? 'font-bold text-amber-300' : 'font-bold text-emerald-300'}>
              {simulation.swapCount}
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-400">Depth:</span>
            <span className="font-bold text-violet-300">{simulation.depth}</span>
          </div>
        </div>
      </div>

      {/* Scrollable Interactive SVG Quantum Circuit */}
      <div className="mt-3 overflow-x-auto rounded-xl border border-white/5 bg-[#060919] p-2">
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="mx-auto block select-none"
        >
          {/* Horizontal Qubit Wires */}
          {Array.from({ length: numQubits }, (_, q) => {
            const y = topPad + q * rowHeight;
            const initLogical = initialLayout ? initialLayout.indexOf(q) : q;
            const finalLogical = simulation.logicalToPhysical.indexOf(q);

            return (
              <g key={`wire_${q}`}>
                {/* Left Physical Qubit + Initial Logical Tag */}
                <text
                  x={12}
                  y={y - 5}
                  className="fill-slate-200 font-mono text-[12px] font-bold"
                >
                  Q{q}{' '}
                  <tspan className="fill-slate-500 font-normal text-[10px]">|0⟩</tspan>
                </text>
                <text
                  x={12}
                  y={y + 10}
                  className="fill-cyan-400/80 font-mono text-[9.5px]"
                >
                  {initLogical !== -1 ? `in: q${initLogical}` : 'ancilla'}
                </text>

                {/* Quantum Wire */}
                <line
                  x1={leftLabelWidth}
                  y1={y}
                  x2={svgWidth - rightLabelWidth}
                  y2={y}
                  stroke="rgba(148, 163, 184, 0.28)"
                  strokeWidth={1.6}
                />

                {/* Right Readout Mapping */}
                <text
                  x={svgWidth - rightLabelWidth + 10}
                  y={y + 4}
                  className="fill-violet-300 font-mono text-[10.5px]"
                >
                  {finalLogical !== -1 ? `→ out q${finalLogical}` : '→ |0⟩'}
                </text>
              </g>
            );
          })}

          {/* Gate Columns */}
          {displayedGates.map((g, colIdx) => {
            const x = leftLabelWidth + 28 + colIdx * colWidth;
            const isExecuted = colIdx < effectiveActiveCols;
            const isCurrentStep = colIdx === effectiveActiveCols - 1;
            const opacity = isExecuted ? 1 : 0.32;

            const strokeColor =
              g.annotation === 'violation'
                ? '#fb7185'
                : g.annotation === 'swap-inserted'
                ? '#fbbf24'
                : g.annotation === 'optimized'
                ? '#22d3ee'
                : '#a78bfa';

            const fillColor =
              g.annotation === 'violation'
                ? 'rgba(159, 18, 57, 0.85)'
                : g.annotation === 'swap-inserted'
                ? 'rgba(120, 53, 15, 0.85)'
                : g.annotation === 'optimized'
                ? 'rgba(8, 51, 68, 0.9)'
                : 'rgba(30, 27, 75, 0.9)';

            if (g.targets.length === 1) {
              const q = g.targets[0]!;
              const y = topPad + q * rowHeight;
              const angleLabel =
                g.theta !== undefined ? `${(g.theta / Math.PI).toFixed(2)}π` : null;

              return (
                <g
                  key={g.id}
                  opacity={opacity}
                  onMouseEnter={() => setHoveredGate(g)}
                  onMouseLeave={() => setHoveredGate(null)}
                  className="cursor-pointer transition-opacity"
                >
                  {isCurrentStep && (
                    <rect
                      x={x - 21}
                      y={y - 21}
                      width={42}
                      height={42}
                      rx={10}
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth={1.5}
                      strokeDasharray="3 3"
                    />
                  )}
                  <rect
                    x={x - 17}
                    y={y - 17}
                    width={34}
                    height={34}
                    rx={7}
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={1.8}
                  />
                  <text
                    x={x}
                    y={angleLabel ? y - 2 : y + 4}
                    textAnchor="middle"
                    className="fill-white font-mono text-[11.5px] font-bold"
                  >
                    {g.gate}
                  </text>
                  {angleLabel && (
                    <text
                      x={x}
                      y={y + 10}
                      textAnchor="middle"
                      className="fill-cyan-200 font-mono text-[8.5px]"
                    >
                      {angleLabel}
                    </text>
                  )}
                </g>
              );
            }

            // Two-Qubit Gates: CNOT, CZ, SWAP
            const [qA, qB] = g.targets;
            const yA = topPad + qA! * rowHeight;
            const yB = topPad + qB! * rowHeight;

            return (
              <g
                key={g.id}
                opacity={opacity}
                onMouseEnter={() => setHoveredGate(g)}
                onMouseLeave={() => setHoveredGate(null)}
                className="cursor-pointer transition-opacity"
              >
                {isCurrentStep && (
                  <rect
                    x={x - 18}
                    y={Math.min(yA, yB) - 18}
                    width={36}
                    height={Math.abs(yB - yA) + 36}
                    rx={10}
                    fill="rgba(34, 211, 238, 0.07)"
                    stroke="#22d3ee"
                    strokeWidth={1.2}
                    strokeDasharray="3 3"
                  />
                )}

                {/* Vertical Connector Line */}
                <line
                  x1={x}
                  y1={yA}
                  x2={x}
                  y2={yB}
                  stroke={strokeColor}
                  strokeWidth={2.4}
                  strokeDasharray={g.annotation === 'violation' ? '5 3' : undefined}
                />

                {g.gate === 'CNOT' && (
                  <>
                    {/* Control Dot */}
                    <circle cx={x} cy={yA} r={5.5} fill={strokeColor} />
                    {/* Target XOR Plus Circle */}
                    <circle
                      cx={x}
                      cy={yB}
                      r={12}
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth={2}
                    />
                    <line
                      x1={x - 7}
                      y1={yB}
                      x2={x + 7}
                      y2={yB}
                      stroke="#ffffff"
                      strokeWidth={1.8}
                    />
                    <line
                      x1={x}
                      y1={yB - 7}
                      x2={x}
                      y2={yB + 7}
                      stroke="#ffffff"
                      strokeWidth={1.8}
                    />
                  </>
                )}

                {g.gate === 'CZ' && (
                  <>
                    <circle cx={x} cy={yA} r={6} fill={strokeColor} />
                    <circle cx={x} cy={yB} r={6} fill={strokeColor} />
                  </>
                )}

                {g.gate === 'SWAP' && (
                  <>
                    {[yA, yB].map((yy, idx) => (
                      <g key={idx}>
                        <line
                          x1={x - 7}
                          y1={yy - 7}
                          x2={x + 7}
                          y2={yy + 7}
                          stroke={strokeColor}
                          strokeWidth={2.4}
                        />
                        <line
                          x1={x + 7}
                          y1={yy - 7}
                          x2={x - 7}
                          y2={yy + 7}
                          stroke={strokeColor}
                          strokeWidth={2.4}
                        />
                      </g>
                    ))}
                    <rect
                      x={x - 19}
                      y={(yA + yB) / 2 - 9}
                      width={38}
                      height={18}
                      rx={5}
                      fill="rgba(120, 53, 15, 0.95)"
                      stroke="#fbbf24"
                      strokeWidth={1}
                    />
                    <text
                      x={x}
                      y={(yA + yB) / 2 + 3}
                      textAnchor="middle"
                      className="fill-amber-200 font-mono text-[8.5px] font-bold"
                    >
                      3×CX
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Gate Time-Scrubber & Hover Tooltip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onStepChange(0)}
            title="Reset to |000...⟩"
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onTogglePlaySteps}
            className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-400/15 px-2.5 py-1 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/25"
          >
            {isPlayingSteps ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlayingSteps ? 'Pause' : 'Step Gates'}
          </button>
          <button
            type="button"
            onClick={() => onStepChange(Math.min(gates.length, stepIndex + 1))}
            title="Step forward 1 gate"
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <input
            type="range"
            min={0}
            max={gates.length}
            value={stepIndex}
            onChange={(e) => onStepChange(Number(e.target.value))}
            className="h-1.5 w-28 accent-cyan-400 sm:w-40"
          />
          <span className="font-mono text-xs text-slate-300">
            Gate {stepIndex}/{gates.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-300">
          <Zap className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
          <span className="truncate">
            {hoveredGate?.note
              ? hoveredGate.note
              : stepIndex > 0 && gates[stepIndex - 1]?.note
              ? gates[stepIndex - 1]!.note
              : 'Hover any quantum gate or drag the time slider to watch entanglement evolve live.'}
          </span>
        </div>
      </div>
    </div>
  );
};
