import React, { useEffect, useRef, useState } from 'react';
import { animate, createSpring, createTimeline, stagger, svg } from 'animejs';
import {
  ArrowRight,
  Cpu,
  Flag,
  Link2,
  Scissors,
  Sparkles,
  Trophy,
  Unlink2,
  Zap,
} from 'lucide-react';
import { quantumSound } from '../utils/quantumAudio';
import { AnimeHeroShowcase } from './AnimeHeroShowcase';
import { BeginnerQuizChallenge } from './BeginnerQuizChallenge';

interface AnimeVisualStoryProps {
  onOpenLabScenario: (missionId: string, topologyId: string, breakFirstCoupler?: boolean) => void;
  onOpenArena: () => void;
}

export const AnimeVisualStory: React.FC<AnimeVisualStoryProps> = ({
  onOpenLabScenario,
  onOpenArena,
}) => {
  const storyRootRef = useRef<HTMLDivElement | null>(null);
  const storyStartRef = useRef<HTMLDivElement | null>(null);

  // Scroll-linked Anime.js card reveal choreography as you scroll down the story!
  useEffect(() => {
    const root = storyRootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const cards = root.querySelectorAll('.story-scroll-card');
    const seen = new WeakSet<Element>();

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !seen.has(entry.target)) {
            seen.add(entry.target);
            animate(entry.target, {
              translateY: [34, 0],
              opacity: [0.15, 1],
              scale: [0.975, 1],
              duration: 720,
              ease: createSpring({ stiffness: 180, damping: 18 }),
            });
          }
        });
      },
      { threshold: 0.14 }
    );

    cards.forEach((c) => obs.observe(c));
    return () => obs.disconnect();
  }, []);

  // ============================================================================
  // ACT 1 STATE: The Spinning Coin (Superposition)
  // ============================================================================
  const [normalBit, setNormalBit] = useState<0 | 1>(0);
  const [isQubitSpinning, setIsQubitSpinning] = useState<boolean>(true);
  const [qubitCaughtValue, setQubitCaughtValue] = useState<0 | 1>(1);
  const [catchStats, setCatchStats] = useState({ zeros: 0, ones: 0 });
  const qubitOrbRef = useRef<HTMLDivElement | null>(null);
  const qubitShockwaveRef = useRef<HTMLDivElement | null>(null);

  const handleSpinQubit = () => {
    quantumSound.playSuperposition();
    setIsQubitSpinning(true);
    if (qubitOrbRef.current) {
      animate(qubitOrbRef.current, {
        scale: [0.82, 1.12, 1],
        rotate: '+=360',
        duration: 680,
        ease: createSpring({ stiffness: 220, damping: 13 }),
      });
    }
  };

  const handleCatchQubit = () => {
    const landed: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
    quantumSound.playMeasureSnap(landed);
    setIsQubitSpinning(false);
    setQubitCaughtValue(landed);
    setCatchStats((prev) => ({
      zeros: prev.zeros + (landed === 0 ? 1 : 0),
      ones: prev.ones + (landed === 1 ? 1 : 0),
    }));

    if (qubitOrbRef.current) {
      animate(qubitOrbRef.current, {
        scale: [1.32, 0.9, 1],
        duration: 520,
        ease: createSpring({ stiffness: 280, damping: 14 }),
      });
    }
    if (qubitShockwaveRef.current) {
      animate(qubitShockwaveRef.current, {
        scale: [0.6, 2.1],
        opacity: [0.9, 0],
        duration: 620,
        ease: 'outCubic',
      });
    }
  };

  // ============================================================================
  // ACT 2 STATE: Telepathic Twin Coins (Entanglement & GHZ)
  // ============================================================================
  const [twinsLinked, setTwinsLinked] = useState<boolean>(true);
  const [threeCoins, setThreeCoins] = useState<[0 | 1, 0 | 1, 0 | 1]>([1, 1, 1]);
  const [twinHistory, setTwinHistory] = useState<string[]>(['111', '000']);
  const twinStageRef = useRef<HTMLDivElement | null>(null);
  const twinLaserSvgRef = useRef<SVGSVGElement | null>(null);

  const handleToggleTwinLink = (linked: boolean) => {
    if (linked) quantumSound.playEntangleLink();
    setTwinsLinked(linked);
    if (linked && twinLaserSvgRef.current) {
      const lines = twinLaserSvgRef.current.querySelectorAll('path');
      if (lines.length > 0) {
        const drawable = svg.createDrawable(lines);
        animate(drawable, {
          draw: ['0 0', '0 1'],
          duration: 620,
          ease: 'outCubic',
        });
      }
    }
  };

  const handleCatchAllThree = () => {
    let next: [0 | 1, 0 | 1, 0 | 1];
    if (twinsLinked) {
      const shared: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
      next = [shared, shared, shared];
    } else {
      // Force at least occasional visible mismatch when unlinked so contrast is unmistakable!
      const b0: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
      const b1: 0 | 1 = Math.random() < 0.5 ? (b0 === 0 ? 1 : 0) : b0;
      const b2: 0 | 1 = b1 === b0 ? (b0 === 0 ? 1 : 0) : Math.random() < 0.5 ? 0 : 1;
      next = [b0, b1, b2];
    }

    setThreeCoins(next);
    setTwinHistory((prev) => [next.join(''), ...prev].slice(0, 6));

    const cards = twinStageRef.current?.querySelectorAll('.twin-coin-orb');
    if (cards && cards.length > 0) {
      animate(cards, {
        translateY: [-22, 0],
        scale: [1.22, 1],
        rotate: [-12, 0],
        delay: twinsLinked ? 0 : stagger(95), // Simultaneous snap when entangled!
        ease: createSpring({ stiffness: 250, damping: 13 }),
      });
    }
  };

  // ============================================================================
  // ACT 3 STATE: The Missing Wire & Expensive Seat-Swap (Coupling Map + SWAP)
  // ============================================================================
  const [act3Status, setAct3Status] = useState<'idle' | 'crashed' | 'swapped'>('idle');
  const [signalHealth, setSignalHealth] = useState<number>(100);
  const [seatOrder, setSeatOrder] = useState<[string, string, string]>(['Q0', 'Q1', 'Q2']);
  const act3BoxRef = useRef<HTMLDivElement | null>(null);

  const handleTryDirectJump = () => {
    quantumSound.playCrashBuzz();
    setAct3Status('crashed');
    setSeatOrder(['Q0', 'Q1', 'Q2']);
    setSignalHealth(0);
    if (act3BoxRef.current) {
      animate(act3BoxRef.current, {
        translateX: [-12, 12, -9, 9, -5, 5, 0],
        duration: 460,
        ease: 'outQuad',
      });
    }
  };

  const handleOldSeatSwap = () => {
    quantumSound.playSwapThreeHits();
    setAct3Status('swapped');
    setSeatOrder(['Q1', 'Q0', 'Q2']);
    setSignalHealth(88);

    const badges = act3BoxRef.current?.querySelectorAll('.act3-station-pill');
    if (badges && badges.length >= 2) {
      animate([badges[0]!, badges[1]!], {
        scale: [0.78, 1.14, 1],
        translateY: [
          { to: -14, duration: 170 },
          { to: 0, duration: 360, ease: createSpring({ stiffness: 230, damping: 13 }) },
        ],
      });
    }
  };

  // ============================================================================
  // ACT 4 STATE: Split-Screen Synchronized Race (Old SWAP vs AI Agent!)
  // ============================================================================
  const [raceState, setRaceState] = useState<'ready' | 'running' | 'done'>('ready');
  const oldRunnerRef = useRef<HTMLDivElement | null>(null);
  const aiRunnerRef = useRef<HTMLDivElement | null>(null);
  const [oldPulseCount, setOldPulseCount] = useState(0);
  const [aiPulseCount, setAiPulseCount] = useState(0);

  const handleStartRace = () => {
    if (!oldRunnerRef.current || !aiRunnerRef.current) return;
    setRaceState('running');
    setOldPulseCount(0);
    setAiPulseCount(0);

    const tl = createTimeline({
      onComplete: () => setRaceState('done'),
    });

    tl.set([oldRunnerRef.current, aiRunnerRef.current], { left: '2%' }, 0);

    // AI Agent Lane finishes FAST in 2 smooth hops (900ms total)!
    tl.add(
      aiRunnerRef.current,
      {
        left: '48%',
        duration: 420,
        ease: 'outCubic',
      },
      50
    )
      .call(() => setAiPulseCount(1), 450)
      .add(
        aiRunnerRef.current,
        {
          left: '92%',
          duration: 420,
          ease: 'outCubic',
        },
        520
      )
      .call(() => {
        setAiPulseCount(2);
        quantumSound.playAiSuccessArpeggio();
      }, 940);

    // Old SWAP Compiler gets stuck doing 3 clunky zig-zag SWAP pulses in the middle (2300ms total)!
    tl.add(
      oldRunnerRef.current,
      {
        left: '44%',
        duration: 420,
        ease: 'outQuad',
      },
      50
    )
      .call(() => setOldPulseCount(1), 460)
      .add(
        oldRunnerRef.current,
        {
          left: '32%',
          duration: 340,
          ease: 'inOutSine',
        },
        520
      )
      .call(() => setOldPulseCount(2), 860)
      .add(
        oldRunnerRef.current,
        {
          left: '48%',
          duration: 340,
          ease: 'inOutSine',
        },
        900
      )
      .call(() => setOldPulseCount(3), 1240)
      .add(
        oldRunnerRef.current,
        {
          left: '38%',
          duration: 320,
          ease: 'inOutSine',
        },
        1280
      )
      .call(() => setOldPulseCount(4), 1600)
      .add(
        oldRunnerRef.current,
        {
          left: '92%',
          duration: 520,
          ease: 'outQuad',
        },
        1640
      )
      .call(() => setOldPulseCount(5), 2160);
  };

  // ============================================================================
  // ACT 5 STATE: Cut a Wire Live & Watch the 5-Step AI Brain Heal It!
  // ============================================================================
  const [cutWireIndex, setCutWireIndex] = useState<number | null>(null); // 0 = Q0-Q1, 2 = Q2-Q3
  const [aiBrainStep, setAiBrainStep] = useState<number>(4);
  const act5ContainerRef = useRef<HTMLDivElement | null>(null);

  const handleCutWire = (wireIdx: 0 | 2) => {
    const nextCut = cutWireIndex === wireIdx ? null : wireIdx;
    setCutWireIndex(nextCut);

    // Animate the 5-stage AI Agent brain lighting up 0 -> 1 -> 2 -> 3 -> 4!
    setAiBrainStep(0);
    window.setTimeout(() => setAiBrainStep(1), 220);
    window.setTimeout(() => setAiBrainStep(2), 440);
    window.setTimeout(() => setAiBrainStep(3), 660);
    window.setTimeout(() => setAiBrainStep(4), 880);

    const nodes = act5ContainerRef.current?.querySelectorAll('.act5-qubit-node');
    if (nodes && nodes.length > 0) {
      animate(nodes, {
        scale: [0.88, 1.08, 1],
        delay: stagger(70),
        ease: createSpring({ stiffness: 230, damping: 14 }),
      });
    }
  };

  // Active stations chosen by AI when wire 0 (Q0-Q1) or wire 2 (Q2-Q3) is cut
  const activeTeamStations =
    cutWireIndex === 0 ? [1, 2, 3] : [0, 1, 2];

  return (
    <div ref={storyRootRef} className="space-y-8">
      {/* Top Kinetic Anime.js Hero + Interactive Ripple Matrix + Scrubbable SVG Stage */}
      <AnimeHeroShowcase
        onStartStory={() =>
          storyStartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
        onOpenLab={() => onOpenLabScenario('ghz-3', 'linear-4')}
      />

      {/* Quick Progress Strip */}
      <div
        ref={storyStartRef}
        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0b0e17] px-5 py-3"
      >
        <div className="flex items-center gap-2 font-mono text-xs text-cyan-300">
          <Sparkles className="h-4 w-4 text-[#ff4b4b]" />
          <span>5 PLAYABLE ANIMATIONS · ZERO FORMULAS · CLICK EVERY TOY BELOW!</span>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          Reading time: ~2.5 mins → Unlocks 100% of the 3D Lab
        </span>
      </div>

      {/* ===================================================================== */}
      {/* ACT 01: THE SPINNING COIN (WHAT IS A QUBIT?)                          */}
      {/* ===================================================================== */}
      <section className="story-scroll-card anime-blueprint-card anime-crosshairs rounded-3xl p-6 sm:p-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <span className="inline-block rounded-md bg-cyan-400/15 px-2.5 py-1 font-mono text-xs font-bold text-cyan-300">
              ACT 01 / 05 · MEET THE QUBIT
            </span>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              A Qubit is just a <span className="text-cyan-300">Spinning Coin.</span>
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Every phone or laptop switch is stuck on either <strong>0</strong> or{' '}
              <strong>1</strong>.
            </p>
            <p className="text-sm leading-relaxed text-slate-300">
              A <strong>Quantum Bit (Qubit)</strong> can be spun like a coin in mid-air—while it
              spins, it acts like a <strong>50/50 blend of 0 AND 1 at the exact same time</strong>.
              The moment you catch (measure) it, it snaps to 0 or 1!
            </p>

            <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/[0.07] p-3 text-xs text-cyan-100">
              <strong>Good to know:</strong> Whenever you see a box labeled{' '}
              <code className="rounded bg-cyan-400/20 px-1.5 py-0.5 font-bold text-cyan-200">
                H
              </code>{' '}
              in a quantum circuit, that is simply the <strong>“Spin the Coin”</strong> step.
            </div>
          </div>

          {/* Interactive Comparison Playground */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            {/* Boring Normal Bit */}
            <div className="flex flex-col items-center justify-between rounded-2xl border border-white/10 bg-[#06080f] p-5 text-center">
              <div className="font-mono text-[11px] tracking-wider text-slate-400 uppercase">
                Normal Computer Bit
              </div>
              <div className="my-5 flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-slate-600 bg-slate-900 font-display text-4xl font-bold text-white">
                {normalBit}
              </div>
              <div className="space-y-2">
                <p className="text-xs text-slate-400">Stuck on one number at a time.</p>
                <button
                  type="button"
                  onClick={() => setNormalBit((b) => (b === 0 ? 1 : 0))}
                  className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 font-mono text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  Flip Switch ({normalBit} → {normalBit === 0 ? 1 : 0})
                </button>
              </div>
            </div>

            {/* Glowing Quantum Coin */}
            <div className="relative flex flex-col items-center justify-between overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#060b16] p-5 text-center">
              <div className="font-mono text-[11px] tracking-wider text-cyan-300 uppercase">
                Quantum Bit (Qubit)
              </div>

              <div className="relative my-5 flex h-28 w-28 items-center justify-center">
                {/* Shockwave Ring */}
                <div
                  ref={qubitShockwaveRef}
                  className="pointer-events-none absolute inset-2 rounded-full border-2 border-cyan-300 opacity-0"
                />

                {/* Spinning / Caught Orb */}
                <div
                  ref={qubitOrbRef}
                  className={`flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 transition-colors ${
                    isQubitSpinning
                      ? 'animate-spin border-cyan-300 bg-gradient-to-tr from-cyan-500/35 via-violet-500/30 to-rose-500/35 shadow-[0_0_32px_rgba(0,240,255,0.4)]'
                      : qubitCaughtValue === 0
                      ? 'border-cyan-400 bg-cyan-950/90 shadow-[0_0_24px_rgba(0,240,255,0.35)]'
                      : 'border-[#ff4b4b] bg-rose-950/90 shadow-[0_0_24px_rgba(255,75,75,0.35)]'
                  }`}
                  style={{ animationDuration: isQubitSpinning ? '1.3s' : undefined }}
                >
                  <span className="font-display text-2xl font-bold text-white">
                    {isQubitSpinning ? '0 + 1' : qubitCaughtValue}
                  </span>
                </div>
              </div>

              <div className="w-full space-y-2">
                <div className="font-mono text-[11px] text-slate-300">
                  {isQubitSpinning
                    ? '✨ Spinning: 50% Zero + 50% One!'
                    : `🎯 Caught! Snapped to ${qubitCaughtValue}!`}
                </div>

                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleSpinQubit}
                    className="rounded-xl border border-cyan-400/50 bg-cyan-400/15 px-3 py-2 font-mono text-xs font-bold text-cyan-200 transition hover:bg-cyan-400/25"
                  >
                    1. Spin [H]
                  </button>
                  <button
                    type="button"
                    onClick={handleCatchQubit}
                    className="rounded-xl bg-[#ff4b4b] px-3.5 py-2 font-mono text-xs font-bold text-white shadow-[0_0_16px_rgba(255,75,75,0.45)] transition hover:bg-[#ff6262]"
                  >
                    2. Catch It!
                  </button>
                </div>

                <div className="font-mono text-[10px] text-slate-400">
                  Your Catches → Zeros: <strong className="text-cyan-300">{catchStats.zeros}</strong>{' '}
                  · Ones: <strong className="text-rose-300">{catchStats.ones}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* ACT 02: TELEPATHIC TWIN COINS (WHAT IS ENTANGLEMENT & GHZ?)           */}
      {/* ===================================================================== */}
      <section className="story-scroll-card anime-blueprint-card anime-crosshairs rounded-3xl p-6 sm:p-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <span className="inline-block rounded-md bg-violet-500/20 px-2.5 py-1 font-mono text-xs font-bold text-violet-300">
              ACT 02 / 05 · QUANTUM ENTANGLEMENT
            </span>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Linking 3 Coins into <span className="text-violet-300">Telepathic Triplets.</span>
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Normally, if you catch 3 spinning coins, they land on random mismatched combos like{' '}
              <code className="text-slate-200">0 · 1 · 0</code>.
            </p>
            <p className="text-sm leading-relaxed text-slate-300">
              Quantum physics lets us <strong>link</strong> them together so they share one fate:
              the instant you catch them, <strong>all three ALWAYS match</strong>—either{' '}
              <strong className="text-cyan-300">0 · 0 · 0</strong> or{' '}
              <strong className="text-emerald-300">1 · 1 · 1</strong>!
            </p>

            <div className="rounded-xl border border-violet-400/25 bg-violet-500/[0.08] p-3 text-xs text-violet-100">
              <strong>Words Unlocked for Later:</strong> The linker symbol{' '}
              <code className="rounded bg-violet-400/20 px-1.5 py-0.5 font-bold">●──⊕</code> is
              called <strong>CNOT</strong> (“Copy-Link”). Three qubits locked into{' '}
              <code>000 / 111</code> together is called a <strong>GHZ State</strong>!
            </div>
          </div>

          <div
            ref={twinStageRef}
            className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#06080f] p-5 lg:col-span-7"
          >
            {/* Link Toggle Switch */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleTwinLink(true)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-mono text-xs font-bold transition ${
                    twinsLinked
                      ? 'border-violet-400 bg-violet-500/25 text-violet-100 shadow-[0_0_20px_rgba(179,102,255,0.3)]'
                      : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Twin-Link: ON (GHZ Linked!)
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleTwinLink(false)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-mono text-xs font-bold transition ${
                    !twinsLinked
                      ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                      : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  <Unlink2 className="h-3.5 w-3.5" />
                  Unlinked (Separate)
                </button>
              </div>

              <button
                type="button"
                onClick={handleCatchAllThree}
                className="rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 px-4 py-2 font-display text-xs font-bold text-slate-950 shadow-[0_0_20px_rgba(179,102,255,0.4)] transition hover:scale-[1.03]"
              >
                🎯 Catch All 3 Coins!
              </button>
            </div>

            {/* 3 Coins Visual Row + Connecting Laser SVG */}
            <div className="relative my-7 flex items-center justify-around px-4">
              {twinsLinked && (
                <svg
                  ref={twinLaserSvgRef}
                  viewBox="0 0 400 60"
                  className="pointer-events-none absolute inset-x-8 top-1/2 h-12 -translate-y-1/2"
                >
                  <path
                    d="M 40 30 L 200 30 L 360 30"
                    fill="none"
                    stroke="#b366ff"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              )}

              {threeCoins.map((val, idx) => (
                <div key={idx} className="relative z-10 flex flex-col items-center gap-1.5">
                  <div
                    className={`twin-coin-orb flex h-20 w-20 items-center justify-center rounded-full border-2 font-display text-3xl font-bold text-white shadow-lg ${
                      val === 1
                        ? 'border-emerald-400 bg-emerald-950/95 shadow-[0_0_24px_rgba(0,230,118,0.3)]'
                        : 'border-cyan-400 bg-cyan-950/95 shadow-[0_0_24px_rgba(0,240,255,0.3)]'
                    }`}
                  >
                    {val}
                  </div>
                  <span className="font-mono text-xs text-slate-400">Coin Q{idx}</span>
                </div>
              ))}
            </div>

            {/* Live Result Readout */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 font-mono text-xs">
              <span className={twinsLinked ? 'text-emerald-300' : 'text-amber-300'}>
                {twinsLinked
                  ? `✓ All 3 Matched (${threeCoins.join('')})! Always 000 or 111!`
                  : `⚠ Unlinked (${threeCoins.join('')}): Coins land randomly on different numbers.`}
              </span>
              <div className="flex items-center gap-1 text-[10px] text-slate-400">
                <span>Recent:</span>
                {twinHistory.map((h, i) => (
                  <span
                    key={i}
                    className={`rounded px-1.5 py-0.5 ${
                      h === '000' || h === '111'
                        ? 'bg-emerald-500/20 text-emerald-200'
                        : 'bg-amber-500/20 text-amber-200'
                    }`}
                  >
                    {h}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* ACT 03: THE MISSING WIRE & SEAT-SWAP TAX                              */}
      {/* ===================================================================== */}
      <section className="story-scroll-card anime-blueprint-card anime-crosshairs rounded-3xl p-6 sm:p-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <span className="inline-block rounded-md bg-rose-500/20 px-2.5 py-1 font-mono text-xs font-bold text-rose-300">
              ACT 03 / 05 · REAL HARDWARE LIMITATION
            </span>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              The Catch: <span className="text-[#ff4b4b]">Q0 Can’t Reach Q2!</span>
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Suppose a programmer asks to link <strong>Q0 → Q1</strong> and then{' '}
              <strong>Q0 → Q2</strong>. On a real physical quantum chip, qubits sit in a row like
              train stations: <code className="text-white">Q0 ═══ Q1 ═══ Q2</code>.
            </p>
            <p className="text-sm leading-relaxed text-slate-300">
              <strong>There is NO wire directly from Q0 to Q2!</strong> Old software fixes this by{' '}
              <strong>swapping Q0 and Q1’s seats</strong>—but trading seats takes{' '}
              <strong className="text-amber-300">3 noisy pulses</strong> that fill your fragile
              quantum state with static!
            </p>
          </div>

          <div
            ref={act3BoxRef}
            className="space-y-4 rounded-2xl border border-white/10 bg-[#06080f] p-5 lg:col-span-7"
          >
            {/* Signal Clarity Health Meter */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono text-xs">
                <span className="text-slate-300">Quantum Signal Clarity (Health):</span>
                <span
                  className={`font-bold ${
                    signalHealth === 0
                      ? 'text-[#ff4b4b]'
                      : signalHealth < 93
                      ? 'text-amber-300'
                      : 'text-emerald-300'
                  }`}
                >
                  {act3Status === 'crashed'
                    ? '0% (HARDWARE CRASH!)'
                    : `${signalHealth}% ${
                        act3Status === 'swapped' ? '(Drained by 3 SWAP hits!)' : '(Pristine)'
                      }`}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-900">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    signalHealth === 0
                      ? 'bg-[#ff4b4b]'
                      : signalHealth < 93
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                  }`}
                  style={{ width: `${signalHealth}%` }}
                />
              </div>
            </div>

            {/* Physical Train-Station Track */}
            <div className="my-5 flex items-center justify-between px-2 sm:px-8">
              <div className="act3-station-pill flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 border-cyan-400 bg-cyan-950 font-display text-lg font-bold text-white">
                {seatOrder[0]}
              </div>
              <div className="h-1.5 flex-1 bg-cyan-400/60" />
              <div className="act3-station-pill flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 border-violet-400 bg-violet-950 font-display text-lg font-bold text-white">
                {seatOrder[1]}
              </div>
              <div className="h-1.5 flex-1 bg-cyan-400/60" />
              <div className="act3-station-pill flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 border-emerald-400 bg-emerald-950 font-display text-lg font-bold text-white">
                {seatOrder[2]}
              </div>
            </div>

            {/* Experiment Buttons */}
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleTryDirectJump}
                className="flex-1 rounded-xl border border-[#ff4b4b]/50 bg-[#ff4b4b]/15 px-4 py-2.5 font-mono text-xs font-bold text-rose-200 transition hover:bg-[#ff4b4b]/25"
              >
                ❌ Test 1: Force Direct Q0 → Q2 Jump
              </button>
              <button
                type="button"
                onClick={handleOldSeatSwap}
                className="flex-1 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 font-mono text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
              >
                ⚠️ Test 2: Old Seat-Swap Fix (Costs 3 Hits!)
              </button>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 font-mono text-xs text-slate-300">
              {act3Status === 'crashed' &&
                '💥 CRASH! There is no wire connecting Station 1 straight to Station 3!'}
              {act3Status === 'swapped' &&
                '⚠️ Seat-Swap worked (Q0 moved to the middle seat), BUT trading seats fired 3 noisy pulses + 2 links = 5 total hits, draining signal clarity down to 88%!'}
              {act3Status === 'idle' &&
                '👆 Click Test 1 and Test 2 above to see why real quantum chips fail or lose clarity!'}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* ACT 04: THE GREAT RACE (OLD COMPILER VS. OUR AI AGENT!)               */}
      {/* ===================================================================== */}
      <section className="story-scroll-card anime-blueprint-card anime-crosshairs rounded-3xl p-6 sm:p-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <span className="inline-block rounded-md bg-emerald-500/20 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300">
              ACT 04 / 05 · THE AI AGENT’S EUREKA MOMENT
            </span>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Why Swap Seats When You Can <span className="text-gradient-mint">Pass the Baton?</span>
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Here is the clever trick our <strong>AI Agent (Q-PILOT)</strong> discovers:
            </p>
            <p className="text-sm leading-relaxed text-slate-300">
              Once <strong>Q0</strong> links with <strong>Q1</strong>, Q0 and Q1 are{' '}
              <em>already identical twins</em>! So Q0 doesn’t need to move at all—
              <strong>Q1 simply turns right and links directly with Q2!</strong> Zero seat-swaps,{' '}
              <strong>2 pulses instead of 5 (60% less noise!)</strong>.
            </p>

            <button
              type="button"
              onClick={handleStartRace}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00e676] px-5 py-3 font-display text-sm font-bold text-slate-950 shadow-[0_0_26px_rgba(0,230,118,0.45)] transition hover:scale-[1.03]"
            >
              <Flag className="h-4 w-4" />
              {raceState === 'ready' ? 'Start Live Race!' : 'Replay Race!'}
            </button>
          </div>

          {/* Dual-Lane Anime.js Race Track */}
          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#06080f] p-5 lg:col-span-7">
            {/* Lane 1: Old SWAP Compiler */}
            <div className="rounded-xl border border-amber-400/25 bg-amber-950/15 p-3.5">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="font-bold text-amber-300">
                  LANE 1 · OLD SEAT-SWAP COMPILER
                </span>
                <span className="text-amber-200">
                  Pulses Fired: <strong>{oldPulseCount} / 5</strong> · Clarity: ~89%
                </span>
              </div>
              <div className="relative mt-3 h-9 rounded-full border border-white/10 bg-black/60 px-3">
                <div className="absolute inset-y-0 left-4 right-4 flex items-center justify-between font-mono text-[10px] text-slate-600">
                  <span>Q0</span>
                  <span>⇄ 3× SWAP DETOUR ⇄</span>
                  <span>Q2</span>
                </div>
                <div
                  ref={oldRunnerRef}
                  style={{ left: '2%' }}
                  className="absolute top-1.5 h-6 w-6 rounded-full border-2 border-white bg-amber-400 shadow-[0_0_14px_#ffb800]"
                />
              </div>
            </div>

            {/* Lane 2: Q-PILOT AI Agent */}
            <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/20 p-3.5">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="font-bold text-emerald-300">
                  LANE 2 · Q-PILOT AI AGENT (BATON RELAY!)
                </span>
                <span className="text-emerald-200">
                  Pulses Fired: <strong>{aiPulseCount} / 2</strong> · Clarity: <strong>98%+</strong>
                </span>
              </div>
              <div className="relative mt-3 h-9 rounded-full border border-emerald-400/30 bg-black/60 px-3">
                <div className="absolute inset-y-0 left-4 right-4 flex items-center justify-between font-mono text-[10px] text-emerald-500/70">
                  <span>Q0</span>
                  <span>──► Q1 RELAY ──►</span>
                  <span>Q2</span>
                </div>
                <div
                  ref={aiRunnerRef}
                  style={{ left: '2%' }}
                  className="absolute top-1.5 h-6 w-6 rounded-full border-2 border-white bg-[#00e676] shadow-[0_0_18px_#00e676]"
                />
              </div>
            </div>

            {raceState === 'done' && (
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 font-mono text-xs text-emerald-200">
                🏆 <strong>AI Agent Wins in 2 Pulses vs 5!</strong> Cutting out that 1 SWAP saved 3
                noisy hardware hits—cutting noise by 60%!
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* ACT 05: BREAK A WIRE LIVE & WATCH THE 5-STEP AI BRAIN HEAL IT!        */}
      {/* ===================================================================== */}
      <section
        ref={act5ContainerRef}
        className="anime-blueprint-card anime-crosshairs rounded-3xl p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <span className="inline-block rounded-md bg-[#ff4b4b]/20 px-2.5 py-1 font-mono text-xs font-bold text-[#ff4b4b]">
              ACT 05 / 05 · AUTONOMOUS SELF-HEALING LOOP
            </span>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Cut a Wire & Watch the AI <span className="text-gradient-quantum">Reroute Live!</span>
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Real quantum chips have 4, 5, or 100+ stations, and sometimes a physical wire goes
              bad.
            </p>
            <p className="text-sm leading-relaxed text-slate-300">
              Click the scissors on <strong>Wire Q0—Q1</strong> right now! Watch our AI Agent’s{' '}
              <strong>5-step brain</strong> spot the broken wire and automatically shift the 3-coin
              team onto healthy stations <strong>Q1 — Q2 — Q3</strong>!
            </p>
          </div>

          <div className="space-y-5 rounded-2xl border border-white/10 bg-[#06080f] p-5 lg:col-span-7">
            {/* 5-Step AI Brain Loop Strip */}
            <div className="grid grid-cols-5 gap-1.5 text-center font-mono text-[10px]">
              {[
                '1. Plan',
                '2. Draft',
                '3. Test',
                '4. Diagnose',
                '5. Smart Fix!',
              ].map((stepLabel, idx) => (
                <div
                  key={stepLabel}
                  className={`rounded-lg border px-1.5 py-2 font-bold transition-all ${
                    idx <= aiBrainStep
                      ? idx === 4
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                      : 'border-white/10 bg-white/5 text-slate-500'
                  }`}
                >
                  {stepLabel}
                </div>
              ))}
            </div>

            {/* 4-Station Interactive Chip (Q0 == Q1 == Q2 == Q3) */}
            <div className="my-4 flex items-center justify-between px-1 sm:px-4">
              {[0, 1, 2, 3].map((qId) => {
                const isSelectedByAi = activeTeamStations.includes(qId);
                return (
                  <React.Fragment key={qId}>
                    <div
                      className={`act5-qubit-node flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 transition-all ${
                        isSelectedByAi
                          ? 'border-emerald-400 bg-emerald-950/90 text-white shadow-[0_0_22px_rgba(0,230,118,0.35)]'
                          : 'border-slate-700 bg-slate-900/60 text-slate-500'
                      }`}
                    >
                      <span className="font-display text-base font-bold">Q{qId}</span>
                      <span className="font-mono text-[9px]">
                        {isSelectedByAi ? 'ACTIVE' : 'BYPASSED'}
                      </span>
                    </div>

                    {qId < 3 && (
                      <div className="flex flex-1 flex-col items-center px-1">
                        {qId === 0 || qId === 2 ? (
                          <button
                            type="button"
                            onClick={() => handleCutWire(qId as 0 | 2)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                              cutWireIndex === qId
                                ? 'border-[#ff4b4b] bg-[#ff4b4b]/25 text-rose-200'
                                : 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-[#ff4b4b]/20 hover:text-white'
                            }`}
                          >
                            <Scissors className="h-3 w-3" />
                            {cutWireIndex === qId ? 'CUT! (Heal)' : 'Cut Wire'}
                          </button>
                        ) : (
                          <div className="h-1.5 w-full rounded bg-emerald-400" />
                        )}
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 font-mono text-xs text-emerald-100">
              {cutWireIndex === 0
                ? '🧠 AI Agent Diagnosis: Wire Q0—Q1 was severed! Automatically relocated the 3-coin GHZ team onto healthy stations [Q1 — Q2 — Q3] with 0 SWAPs and 98% signal clarity!'
                : '✓ Healthy Mode: Using [Q0 — Q1 — Q2]. Click "Cut Wire" between Q0 and Q1 above to test the AI Agent!'}
            </div>
          </div>
        </div>

        {/* Finale Graduation Banner */}
      </section>

      {/* 20-Second Beginner Visual Concept Check Quiz + Certified Badge */}
      <BeginnerQuizChallenge />

      <section className="anime-blueprint-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cyan-400/30 bg-gradient-to-r from-cyan-950/45 via-violet-950/40 to-emerald-950/45 p-5">
          <div>
            <div className="font-mono text-xs font-bold text-emerald-300 uppercase">
              Ready to try it yourself?
            </div>
            <p className="mt-1 text-sm text-slate-200">
              Jump into the 3D Quantum Lab to build your own random circuit, break chip wires, and watch Q-PILOT fix it live.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                onOpenLabScenario('ghz-3', 'linear-4', cutWireIndex === 0)
              }
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 font-display text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(0,240,255,0.4)] transition hover:scale-[1.02]"
            >
              <Cpu className="h-4 w-4" />
              Launch 3D Quantum Chip Lab <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenArena}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/15 px-4 py-3 font-display text-sm font-bold text-amber-200 transition hover:bg-amber-500/25"
            >
              <Trophy className="h-4 w-4" />
              Play 3-Star Puzzle Game <Zap className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
