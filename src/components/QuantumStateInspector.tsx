import React from 'react';
import { Activity, BarChart3, Compass, Info, ShieldCheck } from 'lucide-react';
import type { BlochVector, SimulationResult } from '../quantum/types';

interface QuantumStateInspectorProps {
  simulation: SimulationResult;
  baselineFidelity?: number;
  enableZne: boolean;
}

const MiniBlochSphere: React.FC<{
  bloch: BlochVector;
  logicalTag: string;
}> = ({ bloch, logicalTag }) => {
  // Project 3D Bloch vector (x, y, z) onto 2D oblique sphere diagram:
  // +Z = North (|0⟩), -Z = South (|1⟩), +Y = Right (|+i⟩), +X = Front-Left (|+⟩)
  const r = 34;
  const cx = 48;
  const cy = 48;

  // Oblique projection for textbook Bloch sphere perspective
  const px = cx + (bloch.y * 0.88 - bloch.x * 0.42) * r;
  const py = cy + (-bloch.z * 0.9 + bloch.x * 0.24) * r;

  const isEntangledMixed = bloch.length < 0.35;

  return (
    <div className="flex flex-col items-center rounded-xl border border-white/10 bg-slate-950/75 p-2.5">
      <div className="flex w-full items-center justify-between font-mono text-[10px]">
        <span className="font-bold text-white">Q{bloch.qubit}</span>
        <span className="text-cyan-300">{logicalTag}</span>
      </div>

      <svg width={96} height={96} viewBox="0 0 96 96" className="my-0.5 overflow-visible">
        {/* Outer Bloch Ball */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="rgba(15, 23, 42, 0.75)"
          stroke="rgba(148, 163, 184, 0.32)"
          strokeWidth={1.3}
        />
        {/* Equatorial Ellipse */}
        <ellipse
          cx={cx}
          cy={cy}
          rx={r}
          ry={10}
          fill="none"
          stroke="rgba(56, 189, 248, 0.25)"
          strokeDasharray="3 2"
          strokeWidth={1}
        />
        {/* Z-Axis |0⟩ to |1⟩ */}
        <line
          x1={cx}
          y1={cy - r}
          x2={cx}
          y2={cy + r}
          stroke="rgba(148, 163, 184, 0.22)"
          strokeWidth={1}
        />
        <text x={cx} y={cy - r - 3} textAnchor="middle" className="fill-slate-400 font-mono text-[8px]">
          |0⟩
        </text>
        <text x={cx} y={cy + r + 9} textAnchor="middle" className="fill-slate-400 font-mono text-[8px]">
          |1⟩
        </text>

        {/* Glowing Entangled Core when partial trace shrinks |r| -> 0 */}
        {isEntangledMixed && (
          <circle
            cx={cx}
            cy={cy}
            r={9}
            fill="rgba(232, 121, 249, 0.32)"
            stroke="#e879f9"
            strokeWidth={1.2}
          />
        )}

        {/* Bloch State Vector Arrow */}
        <line
          x1={cx}
          y1={cy}
          x2={px}
          y2={py}
          stroke={isEntangledMixed ? '#e879f9' : '#22d3ee'}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <circle
          cx={px}
          cy={py}
          r={3.8}
          fill={isEntangledMixed ? '#f0abfc' : '#67e8f9'}
        />
      </svg>

      <div className="w-full text-center font-mono text-[9.5px] text-slate-400">
        {isEntangledMixed ? (
          <span className="text-fuchsia-300">Entangled (|r|={bloch.length.toFixed(2)})</span>
        ) : (
          <span>
            z={bloch.z >= 0 ? '+' : ''}
            {bloch.z.toFixed(2)} · |r|={bloch.length.toFixed(2)}
          </span>
        )}
      </div>
    </div>
  );
};

export const QuantumStateInspector: React.FC<QuantumStateInspectorProps> = ({
  simulation,
  baselineFidelity,
  enableZne,
}) => {
  // Show top 8 basis bitstrings (or all 16 for 4Q, filtered/sorted if 5Q=32 so chart stays super readable)
  const displayedProbs =
    simulation.probabilities.length <= 16
      ? simulation.probabilities
      : [...simulation.probabilities]
          .sort((a, b) => Math.max(b.idealProb, b.noisyProb) - Math.max(a.idealProb, a.noisyProb))
          .slice(0, 12)
          .sort((a, b) => a.index - b.index);

  const z0 = simulation.zneMitigatedFidelity * 100;
  const z1 = (simulation.zneCurve[0]?.fidelity ?? simulation.noisyFidelity) * 100;
  const z2 = (simulation.zneCurve[1]?.fidelity ?? simulation.noisyFidelity) * 100;
  const z3 = (simulation.zneCurve[2]?.fidelity ?? simulation.noisyFidelity) * 100;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* 1. Synchronized 3D Reduced Bloch Spheres (5 cols) */}
      <div className="glass-panel flex flex-col justify-between rounded-2xl p-4 xl:col-span-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-cyan-400" />
              <h3 className="font-display text-sm font-semibold text-white">
                Reduced 3D Bloch Spheres
              </h3>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              Purity Tr(ρ²) = {(simulation.purity * 100).toFixed(1)}%
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
            {simulation.blochVectors.map((b) => {
              const logIdx = simulation.logicalToPhysical.indexOf(b.qubit);
              return (
                <MiniBlochSphere
                  key={b.qubit}
                  bloch={b}
                  logicalTag={logIdx !== -1 ? `q${logIdx}` : 'anc'}
                />
              );
            })}
          </div>
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-xl border border-fuchsia-400/20 bg-fuchsia-500/5 p-2.5 text-[11px] leading-relaxed text-slate-300">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-fuchsia-300" />
          <span>
            <strong className="text-fuchsia-200">Physics Insight:</strong> When two qubits become
            maximally entangled (like GHZ or Bell states), their information lives in their{' '}
            <em>joint</em> correlation—so each individual qubit’s Bloch vector shrinks to the glowing
            center (<code className="text-fuchsia-200">|r| = 0</code>)!
          </span>
        </div>
      </div>

      {/* 2. Measurement Probability Amplitude Distribution (4 cols) */}
      <div className="glass-panel flex flex-col justify-between rounded-2xl p-4 xl:col-span-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-violet-400" />
              <h3 className="font-display text-sm font-semibold text-white">
                Measurement Probabilities
              </h3>
            </div>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="inline-flex items-center gap-1 text-cyan-300">
                <span className="h-2 w-2 rounded-sm border border-cyan-300" /> Ideal
              </span>
              <span className="inline-flex items-center gap-1 text-violet-300">
                <span className="h-2 w-2 rounded-sm bg-violet-400" /> Noisy QPU
              </span>
            </div>
          </div>

          <div className="mt-3 space-y-1.5">
            {displayedProbs
              .filter((p) => p.idealProb > 0.005 || p.noisyProb > 0.012)
              .slice(0, 8)
              .map((p) => (
                <div key={p.bitstring} className="space-y-0.5">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-slate-200">|{p.bitstring}⟩</span>
                    <span className="text-slate-400">
                      <span className="text-violet-300">{(p.noisyProb * 100).toFixed(1)}%</span>
                      {' / '}
                      <span className="text-cyan-300/80">
                        {(p.idealProb * 100).toFixed(0)}% ideal
                      </span>
                    </span>
                  </div>
                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-900">
                    {/* Noisy solid bar */}
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all duration-300"
                      style={{ width: `${Math.min(100, p.noisyProb * 100)}%` }}
                    />
                    {/* Ideal reference marker */}
                    {p.idealProb > 0.005 && (
                      <div
                        className="absolute inset-y-0 w-0.5 bg-cyan-200 shadow-[0_0_6px_#22d3ee]"
                        style={{ left: `${Math.min(99.5, p.idealProb * 100)}%` }}
                      />
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-white/10 bg-slate-950/65 px-3 py-2 text-[11px] text-slate-400">
          Notice how hardware depolarizing noise leaks probability out of target peaks into unwanted
          bit-flip error states—cutting SWAPs suppresses this leakage!
        </div>
      </div>

      {/* 3. Zero-Noise Extrapolation (ZNE) Error Mitigation Panel (3 cols) */}
      <div className="glass-panel flex flex-col justify-between rounded-2xl p-4 xl:col-span-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <h3 className="font-display text-sm font-semibold text-white">
                ZNE Error Mitigation
              </h3>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                enableZne
                  ? 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                  : 'border border-white/10 bg-white/5 text-slate-400'
              }`}
            >
              {enableZne ? 'ACTIVE' : 'BYPASSED'}
            </span>
          </div>

          {/* SVG Richardson Extrapolation Curve (lambda = 0, 1, 2, 3) */}
          <div className="mt-3 rounded-xl border border-white/10 bg-[#060919] p-2.5">
            <svg viewBox="0 0 220 118" className="w-full overflow-visible">
              {/* Grid lines */}
              {[20, 50, 80].map((yy) => (
                <line
                  key={yy}
                  x1={26}
                  y1={yy}
                  x2={206}
                  y2={yy}
                  stroke="rgba(148, 163, 184, 0.13)"
                  strokeWidth={1}
                />
              ))}

              {/* Y-axis labels */}
              <text x={4} y={23} className="fill-slate-500 font-mono text-[8px]">
                100%
              </text>
              <text x={8} y={83} className="fill-slate-500 font-mono text-[8px]">
                50%
              </text>

              {(() => {
                const mapX = (scale: number) => 36 + scale * 52;
                const mapY = (pct: number) => 92 - Math.max(0, Math.min(100, pct - 40)) * 1.2;

                const p0 = { x: mapX(0), y: mapY(z0) };
                const p1 = { x: mapX(1), y: mapY(z1) };
                const p2 = { x: mapX(2), y: mapY(z2) };
                const p3 = { x: mapX(3), y: mapY(z3) };

                return (
                  <>
                    {/* Measured Noise-Folded Curve 1x -> 2x -> 3x */}
                    <polyline
                      fill="none"
                      stroke="#a78bfa"
                      strokeWidth={2}
                      points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`}
                    />
                    {/* Extrapolated dashed line 1x -> 0x */}
                    {enableZne && (
                      <line
                        x1={p1.x}
                        y1={p1.y}
                        x2={p0.x}
                        y2={p0.y}
                        stroke="#34d399"
                        strokeWidth={2}
                        strokeDasharray="4 3"
                      />
                    )}

                    {/* Points */}
                    {[
                      { pt: p1, label: '1×', val: z1, color: '#c4b5fd' },
                      { pt: p2, label: '2×', val: z2, color: '#a78bfa' },
                      { pt: p3, label: '3×', val: z3, color: '#8b5cf6' },
                    ].map((item) => (
                      <g key={item.label}>
                        <circle cx={item.pt.x} cy={item.pt.y} r={4} fill={item.color} />
                        <text
                          x={item.pt.x}
                          y={108}
                          textAnchor="middle"
                          className="fill-slate-400 font-mono text-[8.5px]"
                        >
                          {item.label}
                        </text>
                      </g>
                    ))}

                    {enableZne && (
                      <g>
                        <circle
                          cx={p0.x}
                          cy={p0.y}
                          r={5}
                          fill="#10b981"
                          stroke="#a7f3d0"
                          strokeWidth={1.5}
                        />
                        <text
                          x={p0.x}
                          y={108}
                          textAnchor="middle"
                          className="fill-emerald-300 font-mono text-[8.5px] font-bold"
                        >
                          0× ZNE
                        </text>
                      </g>
                    )}
                  </>
                );
              })()}
            </svg>
          </div>
        </div>

        <div className="mt-2.5 space-y-1 font-mono text-[11px]">
          {baselineFidelity !== undefined && (
            <div className="flex justify-between text-slate-400">
              <span>Naive SWAP Fidelity:</span>
              <span className="text-amber-300">{(baselineFidelity * 100).toFixed(1)}%</span>
            </div>
          )}
          <div className="flex justify-between text-slate-300">
            <span>Raw Hardware (1×):</span>
            <span className="text-cyan-300">{z1.toFixed(1)}%</span>
          </div>
          <div className="flex justify-between font-semibold text-emerald-300">
            <span className="inline-flex items-center gap-1">
              <Activity className="h-3.5 w-3.5" /> ZNE Extrapolated (0×):
            </span>
            <span>{z0.toFixed(1)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
