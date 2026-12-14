import React, { useCallback, useEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import {
  ArrowRight,
  Brain,
  Cpu,
  GraduationCap,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
  Zap,
} from 'lucide-react';
import {
  getPreferredNaturalVoice,
  speakNaturally,
  stopNaturalSpeech,
} from '../utils/naturalVoice';
import { quantumSound } from '../utils/quantumAudio';

interface AnimatedVideoExplainerProps {
  onLaunch3DLab: (opts?: { missionId?: string; breakWire?: boolean }) => void;
}

interface TutorialChapter {
  id: number;
  shortTitle: string;
  title: string;
  durationSec: number;
  narration: string;
  takeaway: string;
  accent: string;
  glowColor: string;
}

const CHAPTERS: TutorialChapter[] = [
  {
    id: 0,
    shortTitle: '1. Qubits',
    title: 'Chapter 1 · Classical Bits vs. Quantum Superposition & Phase',
    durationSec: 21,
    narration:
      'Welcome to Q-PILOT. Normal computers store information using bits that are strictly zero or one. A quantum qubit holds a blend of zero and one at the same time — along with a wave phase, plus or minus, that separates it from any ordinary coin flip.',
    takeaway: 'Qubit = Superposition of |0⟩ and |1⟩ + Wave Phase (+ or −)',
    accent: 'text-cyan-300',
    glowColor: 'rgba(0, 240, 255, 0.14)',
  },
  {
    id: 1,
    shortTitle: '2. Waves',
    title: 'Chapter 2 · Wave Interference Amplifies the Right Answer',
    durationSec: 22,
    narration:
      'Because qubits carry wave phase, quantum circuits act like ripples on water. Wrong answers meet out of phase and cancel out to zero, while the correct answer meets in phase and grows stronger. Wave interference is what gives quantum algorithms their power.',
    takeaway: 'Interference = Wrong paths cancel out, right answers amplify',
    accent: 'text-sky-300',
    glowColor: 'rgba(56, 189, 248, 0.14)',
  },
  {
    id: 2,
    shortTitle: '3. Entangle',
    title: 'Chapter 3 · Entanglement: Linking Distant Qubits Together',
    durationSec: 22,
    narration:
      'Next, a two-qubit gate weaves separate qubits into a single shared state called entanglement. Even when no qubit has a fixed zero or one value alone, measuring one immediately collapses every partner linked to it into perfect agreement.',
    takeaway: 'Entanglement = Shared quantum state across multiple qubits',
    accent: 'text-fuchsia-300',
    glowColor: 'rgba(232, 121, 249, 0.14)',
  },
  {
    id: 3,
    shortTitle: '4. Chip Map',
    title: 'Chapter 4 · Real Quantum Chips Only Wire Neighbor Qubits',
    durationSec: 21,
    narration:
      'Here is the real hardware challenge. Textbook circuits assume every qubit connects directly to every other qubit. On a real superconducting chip, couplers only link immediate neighbors — so trying to run a two-qubit gate from Q0 straight to Q2 crashes.',
    takeaway: 'Coupling Map = 2-qubit gates require a physical wire between qubits',
    accent: 'text-rose-300',
    glowColor: 'rgba(255, 75, 75, 0.14)',
  },
  {
    id: 4,
    shortTitle: '5. SWAP Cost',
    title: 'Chapter 5 · Why SWAP Routing Burns Coherence Time',
    durationSec: 21,
    narration:
      'Legacy compilers solve missing wires by inserting SWAP gates to trade qubit seats. Every physical SWAP actually fires three noisy CNOT pulses. Because qubits lose coherence in millionths of a second, long SWAP chains blur quantum signals into static.',
    takeaway: '1 SWAP = 3 Noisy CNOTs → Extra depth drains T₁/T₂ clarity',
    accent: 'text-amber-300',
    glowColor: 'rgba(245, 158, 11, 0.14)',
  },
  {
    id: 5,
    shortTitle: '6. AI Plan',
    title: 'Chapter 6 · Agent Stages 1 & 2: Plan Intent & Draft Circuit',
    durationSec: 22,
    narration:
      'Now Q-PILOT takes over. In Stage 1, the agent parses your plain-English goal and inspects live chip coupler errors. In Stage 2, it generates the canonical textbook circuit and pinpoints every illegal missing-wire gate before touching hardware.',
    takeaway: 'Plan + Generate = Map goal, hardware graph & missing-wire violations',
    accent: 'text-cyan-300',
    glowColor: 'rgba(34, 211, 238, 0.14)',
  },
  {
    id: 6,
    shortTitle: '7. AI Test',
    title: 'Chapter 7 · Agent Stages 3 & 4: Simulate Kraus Noise & Analyze',
    durationSec: 22,
    narration:
      'In Stages 3 and 4, Q-PILOT runs an exact density-matrix physics simulation with depolarizing gate noise and T1, T2 thermal decay. It diagnoses exactly how much signal clarity is lost to SWAP detours and prunes inferior paths in a live search tree.',
    takeaway: 'Simulate + Analyze = Exact Kraus density-matrix noise diagnostics',
    accent: 'text-violet-300',
    glowColor: 'rgba(179, 102, 255, 0.15)',
  },
  {
    id: 7,
    shortTitle: '8. Shortcut',
    title: 'Chapter 8 · Agent Stage 5: Zero-SWAP Relay & ZNE Cleanup',
    durationSec: 22,
    narration:
      'In Stage 5, Q-PILOT discovers algebraic shortcuts and optimal qubit layouts. For a three-qubit GHZ state on a linear chip, it drops five CNOTs down to two with zero SWAPs, then applies Zero-Noise Extrapolation to boost signal clarity near ninety-nine percent.',
    takeaway: 'Refine = −60% CNOTs, 0 SWAPs & 100% ideal unitary fidelity',
    accent: 'text-emerald-300',
    glowColor: 'rgba(16, 185, 129, 0.15)',
  },
  {
    id: 8,
    shortTitle: '9. Self-Heal',
    title: 'Chapter 9 · Live Fault Tolerance Around Broken Wires',
    durationSec: 21,
    narration:
      'Real quantum chips also suffer sudden link dropouts. If you sever the wire between Q0 and Q1 right on the 3D chip, Q-PILOT detects the offline coupler, prunes broken branches, and seamlessly re-routes entanglement onto healthy neighbors.',
    takeaway: 'Fault Recovery = Live Dijkstra + VF2 remapping around dead wires',
    accent: 'text-amber-200',
    glowColor: 'rgba(251, 191, 36, 0.14)',
  },
  {
    id: 9,
    shortTitle: '10. 3D Lab',
    title: 'Chapter 10 · Try It Yourself Inside the 3D Quantum Lab',
    durationSec: 22,
    narration:
      'You are now ready to experiment hands-on. Step into the 3D Quantum Lab to run the sweeping laser playhead across circuits, watch the microsecond Decoherence Race, and inspect Bloch spheres and Qiskit code.',
    takeaway: 'Hands-On Sandbox = Test prompts, zap wires & verify live physics',
    accent: 'text-cyan-200',
    glowColor: 'rgba(0, 240, 255, 0.16)',
  },
];

const TOTAL_TUTORIAL_SEC = CHAPTERS.reduce((s, c) => s + c.durationSec, 0);

const CHAPTER_BOUNDS = (() => {
  const bounds: { start: number; end: number }[] = [];
  let acc = 0;
  for (const ch of CHAPTERS) {
    bounds.push({ start: acc, end: acc + ch.durationSec });
    acc += ch.durationSec;
  }
  return bounds;
})();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getChapterAtTime(sec: number): { idx: number; progress: number } {
  for (let i = 0; i < CHAPTER_BOUNDS.length; i++) {
    const b = CHAPTER_BOUNDS[i]!;
    if (sec < b.end || i === CHAPTER_BOUNDS.length - 1) {
      return {
        idx: i,
        progress: Math.max(0, Math.min(1, (sec - b.start) / CHAPTERS[i]!.durationSec)),
      };
    }
  }
  return { idx: 0, progress: 0 };
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export const AnimatedVideoExplainer: React.FC<AnimatedVideoExplainerProps> = ({
  onLaunch3DLab,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  // Interactive mini-simulations inside chapters
  const [qubitPhase, setQubitPhase] = useState<'+' | '−'>('+');
  const [measuredCoin, setMeasuredCoin] = useState<'superposition' | 0 | 1>('superposition');
  const [interferenceMode, setInterferenceMode] = useState<'constructive' | 'destructive'>(
    'constructive'
  );
  const [entangledSnap, setEntangledSnap] = useState<'unmeasured' | 0 | 1>('unmeasured');

  const subtitleTextRef = useRef<HTMLDivElement | null>(null);
  const jumpAnimRef = useRef<number>(0);
  const gapTimerRef = useRef<number | null>(null);
  const lastSpokenIdxRef = useRef<number>(-1);
  const lastVisualIdxRef = useRef<number>(-1);
  const currentTimeRef = useRef<number>(0);
  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  const { idx: chapterIdx, progress: chapterProgress } = getChapterAtTime(currentTime);
  const activeChapter = CHAPTERS[chapterIdx]!;

  const clearGapTimer = useCallback(() => {
    if (gapTimerRef.current !== null) {
      window.clearTimeout(gapTimerRef.current);
      gapTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const warmUp = () => {
      getPreferredNaturalVoice();
    };
    warmUp();
    window.speechSynthesis.addEventListener('voiceschanged', warmUp);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', warmUp);
      window.cancelAnimationFrame(jumpAnimRef.current);
      clearGapTimer();
      stopNaturalSpeech();
    };
  }, [clearGapTimer]);

  const glideTimeTo = useCallback((targetSec: number, durationMs = 480) => {
    window.cancelAnimationFrame(jumpAnimRef.current);
    const startSec = currentTimeRef.current;
    const startNow = performance.now();

    const step = (now: number) => {
      const p = Math.min(1, (now - startNow) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setCurrentTime(startSec + (targetSec - startSec) * eased);
      if (p < 1) {
        jumpAnimRef.current = window.requestAnimationFrame(step);
      }
    };
    jumpAnimRef.current = window.requestAnimationFrame(step);
  }, []);

  const speakChapterWithGap = useCallback(
    (idx: number) => {
      clearGapTimer();
      const ch = CHAPTERS[idx];
      if (!ch) return;

      speakNaturally(ch.narration, {
        rate: 0.95,
        pitch: 0.98,
        volume: 0.88,
        onDone: () => {
          clearGapTimer();
          gapTimerRef.current = window.setTimeout(() => {
            const nextIdx = idx + 1;
            if (nextIdx < CHAPTERS.length) {
              const target = CHAPTER_BOUNDS[nextIdx]!.start + 0.58;
              if (currentTimeRef.current < target - 0.5) {
                glideTimeTo(target, 480);
              }
            }
          }, 1500);
        },
      });
    },
    [clearGapTimer, glideTimeTo]
  );

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastNow) * 0.001);
      lastNow = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= TOTAL_TUTORIAL_SEC) {
          setIsPlaying(false);
          return TOTAL_TUTORIAL_SEC;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  useEffect(() => {
    if (lastVisualIdxRef.current !== chapterIdx) {
      lastVisualIdxRef.current = chapterIdx;
      if (subtitleTextRef.current) {
        animate(subtitleTextRef.current, {
          opacity: [0.35, 1],
          translateY: [6, 0],
          duration: 460,
          ease: 'outCubic',
        });
      }
    }

    if (isPlaying && lastSpokenIdxRef.current !== chapterIdx) {
      lastSpokenIdxRef.current = chapterIdx;
      if (voiceEnabled) {
        speakChapterWithGap(chapterIdx);
      }
    }
  }, [chapterIdx, isPlaying, voiceEnabled, speakChapterWithGap]);

  const handleTogglePlay = () => {
    window.cancelAnimationFrame(jumpAnimRef.current);
    clearGapTimer();
    if (!isPlaying) {
      const startSec = currentTime >= TOTAL_TUTORIAL_SEC - 0.2 ? 0 : currentTime;
      if (startSec === 0) setCurrentTime(0);
      const { idx } = getChapterAtTime(startSec);
      lastSpokenIdxRef.current = idx;
      if (voiceEnabled) {
        speakChapterWithGap(idx);
      }
      quantumSound.playSuperposition();
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
      stopNaturalSpeech();
    }
  };

  const handleJumpToChapter = (idx: number) => {
    clearGapTimer();
    const targetSec = CHAPTER_BOUNDS[idx]!.start + 0.58;
    lastSpokenIdxRef.current = idx;
    glideTimeTo(targetSec, 440);
    if (voiceEnabled) {
      speakChapterWithGap(idx);
    }
    quantumSound.playEntangleLink();
  };

  const toggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    clearGapTimer();
    if (!next) {
      stopNaturalSpeech();
    } else if (isPlaying) {
      speakChapterWithGap(chapterIdx);
    }
  };

  // Gentle, natural cross-dissolve across chapters
  const getSceneStyle = (idx: number): React.CSSProperties => {
    const b = CHAPTER_BOUNDS[idx]!;
    const fadeWindow = 0.52;
    const fadeIn = idx === 0 ? 1 : smoothstep(b.start - fadeWindow, b.start + fadeWindow, currentTime);
    const fadeOut =
      idx === CHAPTERS.length - 1
        ? 1
        : 1 - smoothstep(b.end - fadeWindow, b.end + fadeWindow, currentTime);
    const opacity = Math.max(0, Math.min(1, fadeIn * fadeOut));
    const offset =
      currentTime < b.start
        ? (1 - fadeIn) * 10
        : currentTime > b.end - fadeWindow
        ? -(1 - fadeOut) * 10
        : 0;

    return {
      opacity,
      transform: `translate3d(0, ${offset.toFixed(2)}px, 0)`,
      pointerEvents: opacity > 0.45 ? 'auto' : 'none',
      visibility: opacity > 0.01 ? 'visible' : 'hidden',
    };
  };

  const smoothWave = Math.sin(currentTime * 1.9);

  return (
    <div className="space-y-5">
      <div className="glass-panel relative overflow-hidden rounded-2xl border border-white/10 p-4 sm:p-6">
        {/* Clean Header */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#00f0ff]/25 via-[#b366ff]/25 to-[#ff4b4b]/25 ring-1 ring-white/20">
              <GraduationCap className="h-5 w-5 text-cyan-300" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-white sm:text-xl">
                Step-by-Step Quantum Tutorial
              </h1>
              <p className="text-xs text-slate-300">
                Follow along to see how qubits, interference, chip wiring, and AI circuit repair work.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              clearGapTimer();
              stopNaturalSpeech();
              onLaunch3DLab({ missionId: 'ghz-3' });
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00f0ff] to-[#00e676] px-4 py-2 font-mono text-xs font-bold text-slate-950 transition hover:shadow-[0_0_20px_rgba(0,240,255,0.4)]"
          >
            Jump to 3D Lab
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Main Anime.js Stage */}
        <div
          className="relative mt-4 overflow-hidden rounded-2xl border border-white/15 p-5 transition-colors duration-1000 sm:p-7"
          style={{
            background: `radial-gradient(circle at 50% 35%, ${activeChapter.glowColor}, rgba(5,7,14,0.98) 72%)`,
          }}
        >
          {/* Chapter Header */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`font-display text-base font-bold transition-colors duration-700 sm:text-lg ${activeChapter.accent}`}
            >
              {activeChapter.title}
            </span>
            <span className="rounded-full border border-white/15 bg-black/55 px-3 py-1 font-mono text-[11px] text-slate-300">
              Chapter {chapterIdx + 1} / {CHAPTERS.length}
            </span>
          </div>

          {/* Continuous Smoothstep Cross-Dissolve Stage */}
          <div className="relative z-10 my-4 h-[320px] overflow-hidden rounded-2xl border border-white/10 bg-slate-950/75 backdrop-blur-sm sm:h-[340px]">
            {/* CH 1: Superposition & Quantum Wave Phase */}
            <div style={getSceneStyle(0)} className="absolute inset-0 flex items-center justify-center p-4 sm:p-6">
              <div className="grid w-full max-w-3xl grid-cols-1 items-center gap-5 sm:grid-cols-2">
                <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center">
                  <span className="font-mono text-[11px] text-slate-400 uppercase">Classical Bit</span>
                  <div className="mt-3 flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-600 bg-slate-900 font-display text-3xl font-bold text-slate-200">
                    {Math.floor(currentTime * 1.1) % 2}
                  </div>
                  <p className="mt-3 text-xs text-slate-400">Only 0 or 1 — no phase, no interference.</p>
                </div>

                <div className="flex flex-col items-center rounded-2xl border border-cyan-400/35 bg-cyan-950/15 p-5 text-center">
                  <span className="font-mono text-[11px] text-cyan-300 uppercase">
                    Qubit · State |{qubitPhase}⟩
                  </span>
                  <div
                    style={{
                      transform:
                        measuredCoin === 'superposition'
                          ? `perspective(520px) rotateY(${currentTime * 165}deg) scale(${1 + 0.03 * smoothWave})`
                          : 'scale(1.03)',
                    }}
                    className={`mt-3 flex h-20 w-20 items-center justify-center rounded-full border-2 font-display text-xl font-bold text-white shadow-[0_0_24px_rgba(34,211,238,0.28)] ${
                      qubitPhase === '+'
                        ? 'border-cyan-300 bg-cyan-500/20'
                        : 'border-sky-300 bg-indigo-500/25'
                    }`}
                  >
                    {measuredCoin === 'superposition' ? `|0⟩${qubitPhase}|1⟩` : measuredCoin}
                  </div>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        quantumSound.playEntangleLink();
                        setQubitPhase((p) => (p === '+' ? '−' : '+'));
                      }}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white"
                    >
                      Flip Phase ({qubitPhase === '+' ? '→ −' : '→ +'})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (measuredCoin === 'superposition') {
                          const v: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
                          quantumSound.playMeasureSnap(v);
                          setMeasuredCoin(v);
                        } else {
                          quantumSound.playSuperposition();
                          setMeasuredCoin('superposition');
                        }
                      }}
                      className="rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25"
                    >
                      {measuredCoin === 'superposition' ? 'Measure' : 'Reset Spin'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* CH 2: Wave Interference */}
            <div style={getSceneStyle(1)} className="absolute inset-0 flex flex-col items-center justify-center p-4 sm:p-6">
              <div className="flex w-full max-w-2xl flex-col items-center gap-4">
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInterferenceMode('constructive')}
                    className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition ${
                      interferenceMode === 'constructive'
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    In-Phase (+ / +) · Amplify Answer
                  </button>
                  <button
                    type="button"
                    onClick={() => setInterferenceMode('destructive')}
                    className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition ${
                      interferenceMode === 'destructive'
                        ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    Opposite Phase (+ / −) · Cancel Wrong Path
                  </button>
                </div>

                <svg viewBox="0 0 600 130" className="w-full max-w-xl">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
                    const x = 35 + i * 48;
                    const y1 = Math.sin(currentTime * 2.8 + i * 0.6) * 18;
                    const y2 = interferenceMode === 'constructive' ? y1 : -y1;
                    const sum = y1 + y2;
                    return (
                      <g key={i}>
                        <circle cx={x} cy={40 + y1 * 0.55} r={4} fill="#38bdf8" opacity={0.75} />
                        <circle cx={x} cy={40 + y2 * 0.55} r={4} fill="#94a3b8" opacity={0.75} />
                        <circle
                          cx={x}
                          cy={98 + sum * 0.65}
                          r={interferenceMode === 'constructive' ? 7 : 4}
                          fill={interferenceMode === 'constructive' ? '#10b981' : '#f43f5e'}
                        />
                      </g>
                    );
                  })}
                  <line x1="20" y1="98" x2="580" y2="98" stroke="rgba(255,255,255,0.12)" strokeDasharray="4 4" />
                </svg>

                <p className="flex items-center gap-1.5 text-xs text-slate-300">
                  <Waves className="h-4 w-4 text-cyan-300" />
                  {interferenceMode === 'constructive'
                    ? 'Waves line up in phase — boosting probability toward 100%!'
                    : 'Waves meet out of phase — amplitude cancels cleanly to zero!'}
                </p>
              </div>
            </div>

            {/* CH 3: Entanglement */}
            <div style={getSceneStyle(2)} className="absolute inset-0 flex flex-col items-center justify-center p-4 sm:p-6">
              <div className="flex w-full max-w-2xl flex-col items-center gap-4">
                <div className="relative flex w-full items-center justify-around py-4">
                  <div className="absolute inset-x-16 top-1/2 h-1 -translate-y-1/2 rounded-full bg-gradient-to-r from-cyan-400/70 via-sky-300/80 to-cyan-400/70" />
                  {[0, 1, 2].map((q) => (
                    <div key={q} className="z-10 flex flex-col items-center gap-2">
                      <div
                        style={{
                          transform: `translateY(${
                            entangledSnap === 'unmeasured' ? Math.sin(currentTime * 2.4 + q) * 4 : 0
                          }px)`,
                        }}
                        className={`flex h-20 w-20 items-center justify-center rounded-full border-2 font-display text-xl font-bold ${
                          entangledSnap === 'unmeasured'
                            ? 'border-cyan-300 bg-cyan-500/20 text-white shadow-[0_0_24px_rgba(34,211,238,0.28)]'
                            : 'border-emerald-300 bg-emerald-500/20 text-emerald-100 shadow-[0_0_24px_rgba(16,185,129,0.28)]'
                        }`}
                      >
                        {entangledSnap === 'unmeasured' ? '?' : entangledSnap}
                      </div>
                      <span className="font-mono text-[11px] text-cyan-200">Q{q}</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (entangledSnap === 'unmeasured') {
                      const val: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
                      quantumSound.playMeasureSnap(val);
                      setEntangledSnap(val);
                    } else {
                      quantumSound.playEntangleLink();
                      setEntangledSnap('unmeasured');
                    }
                  }}
                  className="rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-4 py-1.5 font-mono text-xs font-bold text-cyan-100 hover:bg-cyan-500/25"
                >
                  {entangledSnap === 'unmeasured'
                    ? 'Measure Q0 (Watch All 3 Snap Together)'
                    : 'Re-Entangle All 3 Qubits'}
                </button>
              </div>
            </div>

            {/* CH 4: Missing Chip Wires */}
            <div style={getSceneStyle(3)} className="absolute inset-0 flex flex-col items-center justify-center p-4 sm:p-6">
              <svg viewBox="0 0 680 190" className="w-full max-w-2xl">
                {[0, 1, 2].map((i) => (
                  <line
                    key={i}
                    x1={95 + i * 160}
                    y1={115}
                    x2={255 + i * 160}
                    y2={115}
                    stroke="#22d3ee"
                    strokeWidth={5}
                    strokeLinecap="round"
                  />
                ))}
                <path
                  d="M 95 95 Q 255 10 415 95"
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth={3.5}
                  strokeDasharray="8 6"
                />
                <circle
                  cx={95 + ((chapterProgress * 1.2) % 1) * 320}
                  cy={95 - Math.sin(((chapterProgress * 1.2) % 1) * Math.PI) * 42}
                  r={7}
                  fill="#f43f5e"
                />
                <g transform="translate(255, 42)">
                  <circle r={18} fill="#4c0519" stroke="#f43f5e" strokeWidth={2.5} />
                  <text y={6} textAnchor="middle" fill="#fecdd3" fontSize={16} fontWeight="bold">
                    ✕
                  </text>
                </g>
                {[0, 1, 2, 3].map((q) => (
                  <g key={q} transform={`translate(${95 + q * 160}, 115)`}>
                    <circle r={24} fill="#0f172a" stroke={q === 0 || q === 2 ? '#f43f5e' : '#22d3ee'} strokeWidth={2.5} />
                    <text y={5} textAnchor="middle" fill="#ffffff" fontSize={14} fontWeight="bold">
                      Q{q}
                    </text>
                  </g>
                ))}
              </svg>
              <p className="text-xs font-medium text-rose-300">
                Textbook circuit demanded CNOT(Q0, Q2), but only adjacent wires exist on Linear 4Q.
              </p>
            </div>

            {/* CH 5: SWAP Noise */}
            <div style={getSceneStyle(4)} className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-center gap-6">
                <div className="flex items-center gap-3 rounded-xl border border-amber-400/35 bg-amber-950/20 px-4 py-3">
                  <Zap className="h-5 w-5 text-amber-300" />
                  <div>
                    <div className="font-mono text-xs font-bold text-amber-200">
                      SWAP(Q1, Q2) = 3 Noisy CNOTs
                    </div>
                    <div className="text-[11px] text-amber-100/80">
                      Each swap multiplies error &amp; execution time
                    </div>
                  </div>
                </div>
                <div className="w-60 rounded-xl border border-rose-400/30 bg-slate-900/90 p-3">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-slate-300">T₁/T₂ Coherence Left</span>
                    <span className="font-bold text-rose-400">
                      {Math.round(100 - chapterProgress * 26)}%
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-rose-500"
                      style={{ width: `${Math.round(100 - chapterProgress * 26)}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs">
                {[1, 2, 3].map((hop) => (
                  <div
                    key={hop}
                    className={`rounded-lg border px-3 py-1.5 ${
                      chapterProgress * 3 >= hop - 0.5
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-white/10 bg-white/5 text-slate-500'
                    }`}
                  >
                    SWAP Pulse {hop}/3
                  </div>
                ))}
              </div>
            </div>

            {/* CH 6: AI Plan & Generate */}
            <div style={getSceneStyle(5)} className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 sm:p-6">
              <div className="grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-cyan-400/35 bg-cyan-950/15 p-4">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-cyan-300">
                    <Brain className="h-4 w-4" />
                    STAGE 1 · PLAN
                  </div>
                  <p className="mt-2 text-xs text-slate-200">
                    Parses goal <strong>&quot;3-Qubit GHZ&quot;</strong> and scans active couplers (`0—1—2—3`) with noise calibration.
                  </p>
                </div>
                <div className="rounded-2xl border border-rose-400/35 bg-rose-950/15 p-4">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-rose-300">
                    <Zap className="h-4 w-4" />
                    STAGE 2 · GENERATE &amp; FLAG
                  </div>
                  <p className="mt-2 text-xs text-slate-200">
                    Builds textbook draft `H(0), CX(0,1), CX(0,2)` and catches the illegal missing-wire jump `Q0→Q2`.
                  </p>
                </div>
              </div>
            </div>

            {/* CH 7: AI Simulate & Analyze */}
            <div style={getSceneStyle(6)} className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 sm:p-6">
              <div className="grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-cyan-400/35 bg-slate-900/70 p-4">
                  <div className="font-mono text-xs font-bold text-cyan-300">STAGE 3 · SIMULATE</div>
                  <p className="mt-2 text-xs text-slate-200">
                    Runs exact 2ⁿ complex density-matrix evolution under 15-Pauli depolarizing noise &amp; T₁/T₂ decay.
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-400/35 bg-amber-950/15 p-4">
                  <div className="font-mono text-xs font-bold text-amber-300">STAGE 4 · ANALYZE</div>
                  <p className="mt-2 text-xs text-slate-200">
                    Prunes illegal &amp; SWAP-heavy branches in the search tree; spots 3 wasted SWAP pulses.
                  </p>
                </div>
              </div>
            </div>

            {/* CH 8: AI Refine Shortcut + ZNE */}
            <div style={getSceneStyle(7)} className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 sm:p-6">
              <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 font-mono text-xs font-bold text-emerald-200">
                <ShieldCheck className="h-4 w-4" />
                STAGE 5 · REFINE &amp; ZERO-NOISE EXTRAPOLATION
              </div>
              <div className="grid w-full max-w-xl grid-cols-2 gap-3 text-center font-mono text-xs">
                <div className="rounded-xl border border-amber-400/30 bg-amber-950/20 p-3">
                  <div className="text-amber-300">Legacy SWAP Compiler</div>
                  <div className="mt-1 text-lg font-bold text-white">5 CNOTs · 91.7%</div>
                </div>
                <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/25 p-3">
                  <div className="text-emerald-300">Q-PILOT AI + ZNE</div>
                  <div className="mt-1 text-lg font-bold text-emerald-200">2 CNOTs · 99.95%</div>
                </div>
              </div>
            </div>

            {/* CH 9: Self-Healing Broken Wires */}
            <div style={getSceneStyle(8)} className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 sm:p-6">
              <div className="flex items-center gap-3">
                {['Q0 (CUT)', 'Q1', 'Q2', 'Q3'].map((label, i) => (
                  <React.Fragment key={label}>
                    <div
                      className={`flex h-12 w-16 items-center justify-center rounded-xl border font-mono text-xs font-bold ${
                        i === 0
                          ? 'border-rose-400/60 bg-rose-950/50 text-rose-300'
                          : 'border-emerald-400/60 bg-emerald-950/40 text-emerald-200'
                      }`}
                    >
                      {label}
                    </div>
                    {i < 3 && (
                      <div
                        className={`h-1 w-10 rounded ${
                          i === 0 ? 'border-b-2 border-dashed border-rose-500' : 'bg-emerald-400'
                        }`}
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>
              <p className="text-center text-xs text-slate-200">
                When Q0—Q1 is severed, Q-PILOT automatically shifts GHZ onto surviving <strong>[Q1, Q2, Q3]</strong> with 0 SWAPs.
              </p>
            </div>

            {/* CH 10: Jump Into 3D Lab */}
            <div style={getSceneStyle(9)} className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 sm:p-6 text-center">
              <p className="max-w-lg text-sm text-slate-200">
                You now understand superposition, wave interference, entanglement, hardware coupling
                maps, SWAP noise, and autonomous agentic repair. Explore live in 3D:
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    clearGapTimer();
                    stopNaturalSpeech();
                    onLaunch3DLab({ missionId: 'ghz-3', breakWire: false });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00f0ff] to-[#00e676] px-5 py-2.5 font-mono text-xs font-bold text-slate-950 hover:brightness-110"
                >
                  <Cpu className="h-4 w-4" />
                  Open 3D Quantum Lab
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearGapTimer();
                    stopNaturalSpeech();
                    onLaunch3DLab({ missionId: 'ghz-3', breakWire: true });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/15 px-4 py-2.5 font-mono text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                >
                  <Scissors className="h-4 w-4" />
                  Launch With Broken Wire
                </button>
              </div>
            </div>
          </div>

          {/* Synchronized Smooth Subtitles */}
          <div
            ref={subtitleTextRef}
            className="relative z-10 rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 backdrop-blur-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-cyan-300 uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                Tutorial Narration
              </span>
              <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                {activeChapter.takeaway}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-white">{activeChapter.narration}</p>
          </div>

          {/* Clean Transport Controls */}
          <div className="relative z-10 mt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ff4b4b] to-[#b366ff] px-4 py-2 font-mono text-xs font-bold text-white shadow-[0_0_20px_rgba(255,75,75,0.35)] transition hover:brightness-110"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying
                  ? 'Pause'
                  : currentTime >= TOTAL_TUTORIAL_SEC - 0.2
                  ? 'Replay Tutorial'
                  : 'Play Tutorial'}
              </button>

              <button
                type="button"
                onClick={() => {
                  window.cancelAnimationFrame(jumpAnimRef.current);
                  clearGapTimer();
                  setIsPlaying(false);
                  setCurrentTime(0);
                  stopNaturalSpeech();
                }}
                className="rounded-xl border border-white/15 bg-white/5 p-2 text-slate-300 hover:text-white"
                title="Restart tutorial"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={toggleVoice}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-xs font-bold transition ${
                  voiceEnabled
                    ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                Voice: {voiceEnabled ? 'ON' : 'OFF'}
              </button>

              <div className="flex min-w-[160px] flex-1 items-center gap-2 font-mono text-xs text-slate-300">
                <span>{formatTime(currentTime)}</span>
                <input
                  type="range"
                  min={0}
                  max={TOTAL_TUTORIAL_SEC}
                  step={0.1}
                  value={currentTime}
                  onChange={(e) => {
                    window.cancelAnimationFrame(jumpAnimRef.current);
                    clearGapTimer();
                    setCurrentTime(Number(e.target.value));
                  }}
                  className="h-1.5 flex-1 accent-[#ff4b4b]"
                />
                <span>{formatTime(TOTAL_TUTORIAL_SEC)}</span>
              </div>
            </div>

            {/* 10 Smooth Chapter Buttons */}
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5 lg:grid-cols-10">
              {CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleJumpToChapter(idx)}
                  className={`rounded-xl border px-2 py-2 text-left font-mono text-[10.5px] font-semibold transition-all duration-300 ${
                    chapterIdx === idx
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100 shadow-[0_0_12px_rgba(0,240,255,0.2)]'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                  }`}
                >
                  {ch.shortTitle}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
