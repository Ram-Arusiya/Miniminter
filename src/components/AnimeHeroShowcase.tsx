import React, { useEffect, useRef, useState } from 'react';
import { animate, createSpring, createTimeline, stagger, svg, type Timeline } from 'animejs';
import { Cpu, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';

interface AnimeHeroShowcaseProps {
  onStartStory: () => void;
  onOpenLab: () => void;
}

export const AnimeHeroShowcase: React.FC<AnimeHeroShowcaseProps> = ({
  onStartStory,
  onOpenLab,
}) => {
  const heroRootRef = useRef<HTMLDivElement | null>(null);
  const svgStageRef = useRef<SVGSVGElement | null>(null);
  const timelineRef = useRef<Timeline | null>(null);

  const [progressMs, setProgressMs] = useState(0);
  const [totalMs, setTotalMs] = useState(4800);
  const [isPlaying, setIsPlaying] = useState(true);
  const [phaseCaption, setPhaseCaption] = useState(
    '01 · Direct Q0→Q2 jump fails (no physical wire on the chip!)'
  );

  // Entrance kinetic typography
  useEffect(() => {
    const root = heroRootRef.current;
    if (!root) return;

    const words = root.querySelectorAll('.hero-kinetic-word');
    const animWords = animate(words, {
      translateY: [28, 0],
      opacity: [0, 1],
      scale: [0.94, 1],
      delay: stagger(65),
      ease: createSpring({ stiffness: 190, damping: 16 }),
    });

    return () => {
      animWords.revert();
    };
  }, []);

  // Master Scrubbable Anime.js SVG Circuit Morph & Motion-Path Timeline (like animejs.com!)
  useEffect(() => {
    const stage = svgStageRef.current;
    if (!stage) return;

    const brokenArc = stage.querySelector<SVGPathElement>('#hero-broken-arc');
    const swapDetourPath = stage.querySelector<SVGPathElement>('#hero-swap-path');
    const agentRelayPath1 = stage.querySelector<SVGPathElement>('#hero-relay-1');
    const agentRelayPath2 = stage.querySelector<SVGPathElement>('#hero-relay-2');
    const photonOrb = stage.querySelector<SVGGElement>('#hero-photon-orb');
    const crashBadge = stage.querySelector<SVGGElement>('#hero-crash-badge');
    const winBadge = stage.querySelector<SVGGElement>('#hero-win-badge');
    const stationNodes = stage.querySelectorAll<SVGCircleElement>('.hero-station-ring');

    if (
      !brokenArc ||
      !swapDetourPath ||
      !agentRelayPath1 ||
      !agentRelayPath2 ||
      !photonOrb ||
      !crashBadge ||
      !winBadge
    ) {
      return;
    }

    const drawBroken = svg.createDrawable(brokenArc);
    const drawSwap = svg.createDrawable(swapDetourPath);
    const drawRelay1 = svg.createDrawable(agentRelayPath1);
    const drawRelay2 = svg.createDrawable(agentRelayPath2);
    const motionRelay1 = svg.createMotionPath(agentRelayPath1);
    const motionRelay2 = svg.createMotionPath(agentRelayPath2);

    const tl = createTimeline({
      autoplay: true,
      loop: true,
      loopDelay: 650,
      onUpdate: (self) => {
        const t = Math.round(self.iterationCurrentTime);
        setProgressMs(t);
        if (t < 1500) {
          setPhaseCaption('01 · Textbook Shortcut Q0 → Q2 CRASHES (No physical wire on chip!)');
        } else if (t < 2900) {
          setPhaseCaption('02 · Old Compiler SWAPs seats (3 heavy pulses = noisy signal loss!)');
        } else {
          setPhaseCaption('03 · AI Agent Baton-Relay Q0 → Q1 → Q2 (0 SWAPs · 98% Clean Signal!)');
        }
      },
    });

    // Reset clean initial visual states at t = 0
    tl.set(drawBroken, { draw: '0 0', opacity: 1 }, 0)
      .set(drawSwap, { draw: '0 0', opacity: 0 }, 0)
      .set(drawRelay1, { draw: '0 0', opacity: 0 }, 0)
      .set(drawRelay2, { draw: '0 0', opacity: 0 }, 0)
      .set(crashBadge, { opacity: 0, scale: 0.5 }, 0)
      .set(winBadge, { opacity: 0, scale: 0.6 }, 0)
      .set(photonOrb, { opacity: 0, translateX: 90, translateY: 145 }, 0);

    // Phase 1 (0ms -> 1450ms): Direct red jump Q0 -> Q2 draws out & crashes mid-air!
    tl.add(
      drawBroken,
      {
        draw: ['0 0', '0 0.56'],
        duration: 650,
        ease: 'outCubic',
      },
      80
    )
      .add(
        crashBadge,
        {
          opacity: [0, 1],
          scale: [0.4, 1.08, 1],
          duration: 420,
          ease: 'outBack',
        },
        660
      )
      .add(
        [drawBroken, crashBadge],
        {
          opacity: 0,
          duration: 300,
          ease: 'inQuad',
        },
        1250
      );

    // Phase 2 (1500ms -> 2850ms): Heavy Amber 3-Loop SWAP Detour
    tl.set(drawSwap, { opacity: 0.95 }, 1500)
      .add(
        drawSwap,
        {
          draw: ['0 0', '0 1'],
          duration: 950,
          ease: 'inOutSine',
        },
        1520
      )
      .add(
        drawSwap,
        {
          opacity: 0.18,
          duration: 320,
        },
        2620
      );

    // Phase 3 (2900ms -> 4800ms): AI Agent Neon Mint Baton Relay Q0 -> Q1 -> Q2!
    tl.set([drawRelay1, drawRelay2], { opacity: 1 }, 2900)
      .set(photonOrb, { opacity: 1 }, 2900)
      .add(
        drawRelay1,
        {
          draw: ['0 0', '0 1'],
          duration: 520,
          ease: 'outCubic',
        },
        2920
      )
      .add(
        photonOrb,
        {
          ...motionRelay1,
          duration: 520,
          ease: 'outCubic',
        },
        2920
      )
      .add(
        drawRelay2,
        {
          draw: ['0 0', '0 1'],
          duration: 520,
          ease: 'outCubic',
        },
        3480
      )
      .add(
        photonOrb,
        {
          ...motionRelay2,
          duration: 520,
          ease: 'outCubic',
        },
        3480
      )
      .add(
        stationNodes,
        {
          r: [24, 30, 24],
          delay: stagger(160),
          duration: 480,
          ease: 'outBack',
        },
        3400
      )
      .add(
        winBadge,
        {
          opacity: [0, 1],
          scale: [0.6, 1.06, 1],
          duration: 460,
          ease: 'outBack',
        },
        3980
      );

    setTotalMs(Math.round(tl.iterationDuration || 4600));
    timelineRef.current = tl;

    return () => {
      tl.revert();
      timelineRef.current = null;
    };
  }, []);

  const handleScrub = (val: number) => {
    const tl = timelineRef.current;
    if (!tl) return;
    tl.pause();
    setIsPlaying(false);
    tl.seek(val);
    setProgressMs(val);
  };

  const togglePlay = () => {
    const tl = timelineRef.current;
    if (!tl) return;
    if (isPlaying) {
      tl.pause();
      setIsPlaying(false);
    } else {
      tl.play();
      setIsPlaying(true);
    }
  };

  const rulerTicks = [0, 800, 1600, 2400, 3200, 4000, totalMs];

  return (
    <section
      ref={heroRootRef}
      className="anime-blueprint-card anime-crosshairs overflow-hidden rounded-3xl p-5 sm:p-8"
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left 6 Cols: Bold Kinetic Story Headline + Interactive Dot Matrix */}
        <div className="space-y-5 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-cyan-300">
            <span className="h-2 w-2 rounded-full bg-[#ff4b4b] shadow-[0_0_10px_#ff4b4b]" />
            Visual Story · No Math Needed
          </div>

          <h1 className="font-display text-3xl font-bold leading-[1.1] text-white sm:text-5xl">
            {['How', 'an', 'AI', 'Agent', 'Fixes', 'a'].map((w, i) => (
              <span key={i} className="hero-kinetic-word mr-2.5 inline-block">
                {w}
              </span>
            ))}
            <span className="hero-kinetic-word text-gradient-quantum inline-block">
              Quantum Chip.
            </span>
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Forget scary equations. In <strong>5 playable animations</strong> below, you’ll spin a
            quantum coin, link telepathic twins, crash into a missing chip wire, and race an{' '}
            <strong>Autonomous AI Agent</strong> that finds a genius baton-relay shortcut.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onStartStory}
              className="inline-flex items-center gap-2 rounded-xl bg-[#ff4b4b] px-5 py-3 font-display text-sm font-bold text-white shadow-[0_0_28px_rgba(255,75,75,0.45)] transition hover:scale-[1.02] hover:bg-[#ff5e5e]"
            >
              <Sparkles className="h-4 w-4" />
              Play Step-by-Step Story ↓
            </button>
            <button
              type="button"
              onClick={onOpenLab}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 font-display text-sm font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:bg-cyan-400/10 hover:text-white"
            >
              <Cpu className="h-4 w-4 text-cyan-300" />
              Open Full 3D Quantum Lab
            </button>
          </div>

          {/* Quick Impact Pills */}
          <div className="grid grid-cols-3 gap-2.5 pt-2 font-mono text-xs">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/20 p-3">
              <div className="text-lg font-bold text-emerald-300">0 SWAPs</div>
              <div className="text-[10px] text-slate-400">Zero seat-trade overhead</div>
            </div>
            <div className="rounded-xl border border-cyan-400/25 bg-cyan-950/20 p-3">
              <div className="text-lg font-bold text-cyan-300">−60%</div>
              <div className="text-[10px] text-slate-400">Fewer noisy 2Q pulses</div>
            </div>
            <div className="rounded-xl border border-violet-400/25 bg-violet-950/20 p-3">
              <div className="text-lg font-bold text-violet-300">100%</div>
              <div className="text-[10px] text-slate-400">Verified math proof</div>
            </div>
          </div>
        </div>

        {/* Right 6 Cols: Live Choreographed SVG Stage + animejs.com Millisecond Timeline Scrubber */}
        <div className="flex flex-col rounded-2xl border border-white/10 bg-[#05060a] p-4 lg:col-span-6">
          {/* Top Stage Telemetry Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5 font-mono text-[11px]">
            <span className="truncate font-semibold text-cyan-300">{phaseCaption}</span>
            <span className="shrink-0 rounded bg-white/5 px-2 py-0.5 text-slate-300">
              {String(progressMs).padStart(4, '0')}ms / {totalMs}ms
            </span>
          </div>

          {/* Choreographed Vector SVG Canvas */}
          <div className="relative my-2 overflow-hidden rounded-xl bg-[#070911]">
            <svg
              ref={svgStageRef}
              viewBox="0 0 560 260"
              className="h-[230px] w-full select-none sm:h-[260px]"
            >
              {/* Subtle SVG coordinate crosshairs */}
              <line x1="20" y1="145" x2="540" y2="145" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 5" />

              {/* Physical Chip Track Wires: Q0 === Q1 === Q2 */}
              <line x1="90" y1="145" x2="280" y2="145" stroke="rgba(255,255,255,0.16)" strokeWidth="8" strokeLinecap="round" />
              <line x1="280" y1="145" x2="470" y2="145" stroke="rgba(255,255,255,0.16)" strokeWidth="8" strokeLinecap="round" />

              {/* Phase 1: Broken Direct Jump Arc Q0 -> Q2 */}
              <path
                id="hero-broken-arc"
                d="M 90 145 C 175 25, 385 25, 470 145"
                fill="none"
                stroke="#ff4b4b"
                strokeWidth="4"
                strokeDasharray="8 6"
                strokeLinecap="round"
              />

              {/* Phase 2: Clunky 3-Loop SWAP Detour */}
              <path
                id="hero-swap-path"
                d="M 90 145 C 135 215, 180 75, 215 145 C 240 205, 260 85, 280 145 L 470 145"
                fill="none"
                stroke="#ffb800"
                strokeWidth="3.5"
                strokeLinecap="round"
              />

              {/* Phase 3: Clean AI Agent Baton-Relay Paths Q0 -> Q1 -> Q2 */}
              <path
                id="hero-relay-1"
                d="M 90 145 Q 185 95 280 145"
                fill="none"
                stroke="#00e676"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                id="hero-relay-2"
                d="M 280 145 Q 375 95 470 145"
                fill="none"
                stroke="#00f0ff"
                strokeWidth="4.5"
                strokeLinecap="round"
              />

              {/* Crash Alert Pill */}
              <g id="hero-crash-badge" transform="translate(280, 56)">
                <rect
                  x="-96"
                  y="-16"
                  width="192"
                  height="32"
                  rx="8"
                  fill="#3b0a14"
                  stroke="#ff4b4b"
                  strokeWidth="1.8"
                />
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  className="fill-rose-200 font-mono text-[11px] font-bold"
                >
                  ✕ CRASH: NO DIRECT WIRE!
                </text>
              </g>

              {/* AI Agent Win Pill */}
              <g id="hero-win-badge" transform="translate(280, 56)">
                <rect
                  x="-112"
                  y="-16"
                  width="224"
                  height="32"
                  rx="8"
                  fill="#052e1c"
                  stroke="#00e676"
                  strokeWidth="1.8"
                />
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  className="fill-emerald-200 font-mono text-[11px] font-bold"
                >
                  ✓ AI RELAY: 0 SWAPS · 98% CLEAN!
                </text>
              </g>

              {/* 3 Qubit Stations: Q0, Q1, Q2 */}
              {[
                { id: 'Q0', sub: 'Coin 1', x: 90, color: '#00f0ff' },
                { id: 'Q1', sub: 'Middle Relay', x: 280, color: '#b366ff' },
                { id: 'Q2', sub: 'Coin 3', x: 470, color: '#00e676' },
              ].map((st) => (
                <g key={st.id} transform={`translate(${st.x}, 145)`}>
                  <circle
                    className="hero-station-ring"
                    cx="0"
                    cy="0"
                    r="24"
                    fill="#0c1120"
                    stroke={st.color}
                    strokeWidth="2.8"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    className="fill-white font-display text-[14px] font-bold"
                  >
                    {st.id}
                  </text>
                  <text
                    x="0"
                    y="44"
                    textAnchor="middle"
                    className="fill-slate-400 font-mono text-[10.5px]"
                  >
                    {st.sub}
                  </text>
                </g>
              ))}

              {/* Motion-Path Traveling Quantum Orb */}
              <g id="hero-photon-orb">
                <circle cx="0" cy="0" r="11" fill="rgba(0, 240, 255, 0.28)" />
                <circle cx="0" cy="0" r="5.5" fill="#ffffff" stroke="#00f0ff" strokeWidth="2" />
              </g>
            </svg>
          </div>

          {/* animejs.com-Style Millimeter Timeline Ruler & Interactive Playhead Scrubber */}
          <div className="mt-1 rounded-xl border border-white/10 bg-[#0a0d16] p-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ff4b4b] text-white shadow-[0_0_14px_rgba(255,75,75,0.6)] transition hover:bg-[#ff6262]"
                title={isPlaying ? 'Pause timeline' : 'Play timeline'}
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>

              <div className="flex-1">
                <input
                  type="range"
                  min={0}
                  max={totalMs}
                  value={progressMs}
                  onChange={(e) => handleScrub(Number(e.target.value))}
                  aria-label="Scrub animation timeline"
                  className="anime-timeline-slider w-full"
                />
                {/* Millisecond Ruler Ticks */}
                <div className="mt-1 flex justify-between px-0.5 font-mono text-[9.5px] text-slate-500">
                  {rulerTicks.map((tick, i) => (
                    <span key={i} className="flex flex-col items-center">
                      <span className="h-1.5 w-px bg-slate-700" />
                      <span>{tick}ms</span>
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const tl = timelineRef.current;
                  if (!tl) return;
                  tl.restart();
                  setIsPlaying(true);
                }}
                title="Restart timeline"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
