import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { animate, createSpring } from 'animejs';
import {
  Activity,
  Bot,
  Code2,
  Cpu,
  Film,
  GitBranch,
  Layers,
  Microscope,
  PlayCircle,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { stopNaturalSpeech } from './utils/naturalVoice';
import {
  explainGateInPlainEnglish,
  parseNaturalLanguagePrompt,
  QUANTUM_MISSIONS,
  runAutonomousQuantumAgent,
} from './quantum/agent';
import {
  applyGateOnStateVector,
  createZeroStateVector,
  simulateQuantumCircuit,
} from './quantum/engine';
import { getTopologyById, HARDWARE_TOPOLOGIES } from './quantum/topologies';
import type { AgentStageId, HardwareTopology } from './quantum/types';
import type { LiveWorkspaceSnapshot, WebsiteControlAction } from './rag/websiteAgent';
import { quantumSound } from './utils/quantumAudio';
import { AgentLoopPipeline } from './components/AgentLoopPipeline';
import { AgentSearchTreeVisualizer } from './components/AgentSearchTreeVisualizer';
import { AnimatedVideoExplainer } from './components/AnimatedVideoExplainer';
import { AnimeVisualStory } from './components/AnimeVisualStory';
import { BeatTheAgentArena } from './components/BeatTheAgentArena';
import { CircuitCompareVisualizer } from './components/CircuitCompareVisualizer';
import { CryoClockDecoherenceRace } from './components/CryoClockDecoherenceRace';
import { QiskitCodeModal } from './components/QiskitCodeModal';
import { QpuDigitalTwin3D } from './components/QpuDigitalTwin3D';
import { QuantumStateInspector } from './components/QuantumStateInspector';
import { RagAssistantDrawer } from './components/RagAssistantDrawer';

type WorkspaceTab = 'story' | 'video' | 'studio' | 'arena';
type CircuitCompareTab = 'logical' | 'routed' | 'refined';
type LabDrawerTab = 'race' | 'brain' | 'bloch';

const STAGE_ORDER: AgentStageId[] = ['plan', 'generate', 'simulate', 'analyze', 'refine'];

export function App() {
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('story');
  const [labDrawerTab, setLabDrawerTab] = useState<LabDrawerTab>('race');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [qiskitModalOpen, setQiskitModalOpen] = useState<boolean>(false);
  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);
  const [forcedExplode, setForcedExplode] = useState<number | undefined>(undefined);
  const [cosmicBanner, setCosmicBanner] = useState<string | null>(null);
  const mainContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mainContainerRef.current) return;
    animate(mainContainerRef.current, {
      opacity: [0.35, 1],
      translateY: [14, 0],
      duration: 540,
      ease: createSpring({ stiffness: 200, damping: 20 }),
    });
  }, [workspaceTab]);

  // Agent Studio State (`missionId = undefined` means dynamic free-text / custom Qiskit code!)
  const [missionId, setMissionId] = useState<string | undefined>('ghz-3');
  const [promptInput, setPromptInput] = useState<string>(QUANTUM_MISSIONS[0]!.prompt);
  const [submittedPrompt, setSubmittedPrompt] = useState<string>(QUANTUM_MISSIONS[0]!.prompt);
  const [topology, setTopology] = useState<HardwareTopology>(() => getTopologyById('linear-4'));
  const [noiseMultiplier, setNoiseMultiplier] = useState<number>(1.0);
  const [enableZne, setEnableZne] = useState<boolean>(true);

  const [activeStage, setActiveStage] = useState<AgentStageId>('refine');
  const [circuitTab, setCircuitTab] = useState<CircuitCompareTab>('refined');
  const [isAutoWalking, setIsAutoWalking] = useState<boolean>(false);

  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const [isPlayingSteps, setIsPlayingSteps] = useState<boolean>(false);

  const workflow = useMemo(
    () =>
      runAutonomousQuantumAgent({
        prompt: submittedPrompt,
        missionId,
        topology,
        noiseMultiplier,
        enableZne,
      }),
    [submittedPrompt, missionId, topology, noiseMultiplier, enableZne]
  );

  const selectedCircuitGates =
    circuitTab === 'logical'
      ? workflow.logicalCircuit
      : circuitTab === 'routed'
      ? workflow.routedCircuit
      : workflow.refinedCircuit;

  const clampedStep =
    stepIndex === null
      ? selectedCircuitGates.length
      : Math.min(stepIndex, selectedCircuitGates.length);

  // Auto-walk the 5-stage agentic loop
  useEffect(() => {
    if (!isAutoWalking) return;
    const timer = window.setInterval(() => {
      setActiveStage((prev) => {
        const idx = STAGE_ORDER.indexOf(prev);
        const next = STAGE_ORDER[(idx + 1) % STAGE_ORDER.length]!;
        if (next === 'generate') {
          setCircuitTab('logical');
          quantumSound.playCrashBuzz();
        } else if (next === 'simulate' || next === 'analyze') {
          setCircuitTab('routed');
          if (next === 'simulate') quantumSound.playSwapThreeHits();
        } else if (next === 'refine') {
          setCircuitTab('refined');
          quantumSound.playAiSuccessArpeggio();
          setIsAutoWalking(false);
        }
        return next;
      });
    }, 1850);
    return () => window.clearInterval(timer);
  }, [isAutoWalking]);

  // Step-by-step gate animation playback
  useEffect(() => {
    if (!isPlayingSteps) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        const cur =
          prev === null
            ? selectedCircuitGates.length
            : Math.min(prev, selectedCircuitGates.length);
        if (cur >= selectedCircuitGates.length) {
          setIsPlayingSteps(false);
          return null;
        }
        return cur + 1;
      });
    }, 700);
    return () => window.clearInterval(timer);
  }, [isPlayingSteps, selectedCircuitGates.length]);

  const targetLogicalState = useMemo(() => {
    const sv = createZeroStateVector(topology.numQubits);
    for (const g of workflow.logicalCircuit) {
      applyGateOnStateVector(sv, topology.numQubits, g);
    }
    return sv;
  }, [workflow.logicalCircuit, topology.numQubits]);

  const activeSimulation = useMemo(() => {
    const fullSim =
      circuitTab === 'logical'
        ? workflow.logicalSim
        : circuitTab === 'routed'
        ? workflow.routedSim
        : workflow.refinedSim;

    if (clampedStep >= selectedCircuitGates.length) {
      return fullSim;
    }

    return simulateQuantumCircuit({
      gates: selectedCircuitGates,
      topology,
      targetLogicalState,
      logicalToPhysical: fullSim.logicalToPhysical,
      noiseMultiplier,
      maxGatesToRun: clampedStep,
    });
  }, [
    circuitTab,
    workflow,
    clampedStep,
    selectedCircuitGates,
    topology,
    targetLogicalState,
    noiseMultiplier,
  ]);

  const resetScrubber = useCallback(() => {
    setStepIndex(null);
    setIsPlayingSteps(false);
  }, []);

  const handleSelectStage = (stage: AgentStageId) => {
    setIsAutoWalking(false);
    resetScrubber();
    setActiveStage(stage);
    if (stage === 'generate') setCircuitTab('logical');
    else if (stage === 'simulate' || stage === 'analyze') setCircuitTab('routed');
    else if (stage === 'refine') setCircuitTab('refined');
  };

  const executeDynamicPrompt = useCallback(
    (rawText: string, skipAutoTopologySwitch = false) => {
      const clean = rawText.trim();
      if (!clean) return;
      const parsed = parseNaturalLanguagePrompt(clean);
      resetScrubber();
      setMissionId(undefined);
      setPromptInput(clean);
      setSubmittedPrompt(clean);
      if (
        !skipAutoTopologySwitch &&
        parsed.suggestedTopologyId &&
        parsed.suggestedTopologyId !== topology.id
      ) {
        setTopology(getTopologyById(parsed.suggestedTopologyId));
      }
      setActiveStage('refine');
      setCircuitTab('refined');
      quantumSound.playAiSuccessArpeggio();
    },
    [resetScrubber, topology.id]
  );

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForcedExplode(undefined);
    executeDynamicPrompt(promptInput);
  };

  const handleSelectMissionPreset = (mId: string) => {
    const found = QUANTUM_MISSIONS.find((m) => m.id === mId);
    if (!found) return;
    resetScrubber();
    setForcedExplode(undefined);
    setMissionId(found.id);
    setPromptInput(found.prompt);
    setSubmittedPrompt(found.prompt);
    setActiveStage('refine');
    setCircuitTab('refined');
  };

  const handleSwitchTopology = (topoId: string) => {
    resetScrubber();
    setForcedExplode(undefined);
    setTopology(getTopologyById(topoId));
  };

  const handleToggleCoupler = (couplerIdx: number) => {
    setTopology((prev) => ({
      ...prev,
      couplers: prev.couplers.map((c, idx) =>
        idx === couplerIdx ? { ...c, active: !c.active } : c
      ),
    }));
  };

  const handleLaunchFromStory = (
    mId: string,
    topoId: string,
    breakFirstCoupler = false
  ) => {
    const found = QUANTUM_MISSIONS.find((m) => m.id === mId) ?? QUANTUM_MISSIONS[0]!;
    const freshTopo = getTopologyById(topoId);
    if (breakFirstCoupler && freshTopo.couplers[0]) {
      freshTopo.couplers[0].active = false;
    }
    resetScrubber();
    setForcedExplode(undefined);
    setTopology(freshTopo);
    setMissionId(found.id);
    setPromptInput(found.prompt);
    setSubmittedPrompt(found.prompt);
    setWorkspaceTab('studio');
    setActiveStage('refine');
    setCircuitTab('refined');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    quantumSound.enabled = next;
    if (next) quantumSound.playEntangleLink();
  };

  const handleCosmicRayZap = useCallback(() => {
    setTopology((prev) => {
      const activeIndices = prev.couplers
        .map((c, idx) => (c.active ? idx : -1))
        .filter((idx) => idx >= 0);

      // Keep at least 1 active coupler if only 1 remains, otherwise heal & zap a fresh one
      if (activeIndices.length <= 1) {
        const fresh = getTopologyById(prev.id);
        if (fresh.couplers[0]) {
          fresh.couplers[0].active = false;
          setCosmicBanner(
            `Cosmic ray struck Q${fresh.couplers[0].u}–Q${fresh.couplers[0].v} on ${fresh.shortName}! Q-PILOT automatically healed prior faults and re-routed around the new break.`
          );
        }
        return fresh;
      }

      const pick = activeIndices[Math.floor(Math.random() * activeIndices.length)]!;
      const struck = prev.couplers[pick]!;
      setCosmicBanner(
        `⚡ Cosmic ray severed physical coupler Q${struck.u}–Q${struck.v}! Q-PILOT pruned the dead link and re-compiled a valid path.`
      );
      return {
        ...prev,
        couplers: prev.couplers.map((c, idx) => (idx === pick ? { ...c, active: false } : c)),
      };
    });
    setActiveStage('refine');
    setCircuitTab('refined');
  }, []);

  // Full Agentic Website Controller Executor (invoked by Q-PILOT RAG Assistant!)
  const handleExecuteAssistantActions = useCallback(
    (actions: WebsiteControlAction[]) => {
      const hasExplicitTopo = actions.some((a) => a.type === 'set_topology');

      for (const act of actions) {
        switch (act.type) {
          case 'navigate_tab':
            setWorkspaceTab(act.tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            break;

          case 'set_topology':
            resetScrubber();
            setTopology(() => getTopologyById(act.topologyId));
            break;

          case 'explode_3d':
            setForcedExplode(act.level);
            break;

          case 'modify_wire':
            setTopology((prev) => {
              if (act.mode === 'heal_all') {
                return {
                  ...prev,
                  couplers: prev.couplers.map((c) => ({ ...c, active: true })),
                };
              }
              const targetActive = act.mode === 'heal';
              let matched = false;
              const nextCouplers = prev.couplers.map((c) => {
                if (
                  act.u !== undefined &&
                  act.v !== undefined &&
                  ((c.u === act.u && c.v === act.v) ||
                    (c.u === act.v && c.v === act.u))
                ) {
                  matched = true;
                  return { ...c, active: targetActive };
                }
                return c;
              });
              // Fallback: if specified pair isn't directly wired, toggle first coupler so visual effect still triggers
              if (!matched && nextCouplers[0]) {
                nextCouplers[0] = { ...nextCouplers[0], active: targetActive };
              }
              return { ...prev, couplers: nextCouplers };
            });
            break;

          case 'run_circuit_prompt':
            executeDynamicPrompt(act.prompt, hasExplicitTopo);
            break;

          case 'set_circuit_view':
            setIsAutoWalking(false);
            resetScrubber();
            setCircuitTab(act.view);
            setActiveStage(
              act.view === 'logical'
                ? 'generate'
                : act.view === 'routed'
                ? 'simulate'
                : 'refine'
            );
            break;

          case 'set_noise':
            if (act.multiplier !== undefined) setNoiseMultiplier(act.multiplier);
            if (act.enableZne !== undefined) setEnableZne(act.enableZne);
            break;

          case 'animate_agent_loop':
            resetScrubber();
            setActiveStage('plan');
            setCircuitTab('logical');
            setIsAutoWalking(true);
            break;

          case 'open_qiskit_modal':
            setQiskitModalOpen(act.open);
            break;

          case 'set_guide_mode':
            break;

          case 'set_sound':
            setSoundEnabled(act.enabled);
            quantumSound.enabled = act.enabled;
            break;
        }
      }
    },
    [executeDynamicPrompt, resetScrubber]
  );

  const liveSnapshot: LiveWorkspaceSnapshot = useMemo(
    () => ({
      workspaceTab,
      circuitTab,
      topology,
      workflow,
      noiseMultiplier,
      enableZne,
      explodeLevel: forcedExplode ?? 0,
      simpleEnglish: true,
      soundEnabled,
    }),
    [
      workspaceTab,
      circuitTab,
      topology,
      workflow,
      noiseMultiplier,
      enableZne,
      forcedExplode,
      soundEnabled,
    ]
  );

  const currentHighlightedGate =
    clampedStep > 0 ? selectedCircuitGates[clampedStep - 1] ?? null : null;

  const brokenCouplerCount = topology.couplers.filter((c) => !c.active).length;

  return (
    <div className="quantum-grid-bg min-h-screen pb-24">
      {/* Top Neon Gradient Line */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#00f0ff] via-[#b366ff] to-[#ff4b4b]" />

      {/* Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07080d]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#00f0ff]/20 via-[#b366ff]/20 to-[#ff4b4b]/25 ring-1 ring-white/20">
              <Sparkles className="h-5 w-5 text-[#00f0ff]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-tight text-white">
                  Q-PILOT
                </span>
                <span className="rounded-md border border-[#ff4b4b]/40 bg-[#ff4b4b]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-200">
                  Circuit Agent
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Build, test, and fix quantum circuits visually
              </p>
            </div>
          </div>

          {/* 4 Progressive Mode Pills + AI Co-Pilot + Audio Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <nav
              aria-label="Workspace modes"
              className="flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1"
            >
              <button
                type="button"
                onClick={() => {
                  stopNaturalSpeech();
                  setWorkspaceTab('story');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  workspaceTab === 'story'
                    ? 'bg-[#ff4b4b] text-white shadow-[0_0_20px_rgba(255,75,75,0.5)]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <PlayCircle className="h-3.5 w-3.5" />
                1. Story
              </button>
              <button
                type="button"
                onClick={() => {
                  stopNaturalSpeech();
                  setWorkspaceTab('video');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  workspaceTab === 'video'
                    ? 'bg-gradient-to-r from-[#ff4b4b] to-[#b366ff] text-white shadow-[0_0_20px_rgba(255,75,75,0.45)]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                2. Tutorial
              </button>
              <button
                type="button"
                onClick={() => {
                  stopNaturalSpeech();
                  setWorkspaceTab('studio');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  workspaceTab === 'studio'
                    ? 'bg-gradient-to-r from-[#00f0ff] to-[#00e676] text-slate-950 shadow-[0_0_20px_rgba(0,240,255,0.4)]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                3. 3D Quantum Lab
              </button>
              <button
                type="button"
                onClick={() => {
                  stopNaturalSpeech();
                  setWorkspaceTab('arena');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  workspaceTab === 'arena'
                    ? 'bg-[#ffb800] text-slate-950 shadow-[0_0_20px_rgba(255,184,0,0.45)]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Trophy className="h-3.5 w-3.5" />
                4. Beat the AI
              </button>
            </nav>

            {/* AI Co-Pilot Header Toggle */}
            <button
              type="button"
              onClick={() => setAssistantOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-xs font-bold transition ${
                assistantOpen
                  ? 'border-[#00f0ff] bg-[#00f0ff]/20 text-cyan-100 shadow-[0_0_18px_rgba(0,240,255,0.35)]'
                  : 'border-cyan-400/35 bg-cyan-500/10 text-cyan-200 hover:border-cyan-400 hover:bg-cyan-500/20'
              }`}
            >
              <Bot className="h-3.5 w-3.5 text-[#00f0ff]" />
              Ask Q-PILOT
            </button>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={toggleSound}
              title={soundEnabled ? 'Mute quantum audio' : 'Enable quantum audio'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-slate-300 transition hover:text-white"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main ref={mainContainerRef} className="mx-auto mt-5 max-w-[1400px] px-4 sm:px-6">
        {workspaceTab === 'video' && (
          <AnimatedVideoExplainer
            onLaunch3DLab={(opts) => {
              if (opts?.breakWire) {
                handleLaunchFromStory(opts.missionId ?? 'ghz-3', 'linear-4', true);
              } else {
                handleLaunchFromStory(opts?.missionId ?? 'ghz-3', 'linear-4', false);
              }
              setStepIndex(0);
              setIsPlayingSteps(true);
            }}
          />
        )}

        {workspaceTab === 'story' && (
          <AnimeVisualStory
            onOpenLabScenario={handleLaunchFromStory}
            onOpenArena={() => {
              setWorkspaceTab('arena');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {workspaceTab === 'arena' && <BeatTheAgentArena />}

        {workspaceTab === 'studio' && (
          <div className="space-y-4">
            {/* Cosmic-Ray Self-Healing Alert Banner */}
            {cosmicBanner && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/45 bg-amber-950/35 px-4 py-2.5 text-xs text-amber-100">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 shrink-0 text-amber-300" />
                  <span>{cosmicBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTopology(getTopologyById(topology.id));
                    setCosmicBanner(null);
                    quantumSound.playAiSuccessArpeggio();
                  }}
                  className="rounded-lg border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-200 hover:bg-amber-500/30"
                >
                  Heal Chip
                </button>
              </div>
            )}

            {/* Clean Unified AI Summary Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/30 bg-gradient-to-r from-cyan-950/35 via-slate-950/85 to-violet-950/35 px-4 py-3">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/35">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="text-xs leading-relaxed text-slate-200">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold text-cyan-300 uppercase">
                    <span>{workflow.goalTitle}</span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-emerald-300">
                      {workflow.routedSim.cnotEquivalentCount} CNOTs → {workflow.refinedSim.cnotEquivalentCount} CNOTs ({workflow.refinedSim.swapCount} SWAPs)
                    </span>
                  </div>
                  <p className="mt-0.5">
                    {currentHighlightedGate && isPlayingSteps
                      ? explainGateInPlainEnglish(currentHighlightedGate)
                      : workflow.beginnerAnalogy}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  stopNaturalSpeech();
                  setWorkspaceTab('video');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 font-mono text-[11px] font-bold text-rose-200 hover:bg-rose-500/25"
              >
                <Film className="h-3.5 w-3.5" />
                Watch Tutorial
              </button>
            </div>

            {/* Unified Prompt, Mission Demos & Chip Topology Bar */}
            <section className="glass-panel rounded-2xl p-4">
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                <div className="xl:col-span-7">
                  <form onSubmit={handlePromptSubmit} className="flex gap-2">
                    <input
                      id="agent-nl-prompt"
                      type="text"
                      value={promptInput}
                      onChange={(e) => setPromptInput(e.target.value)}
                      placeholder='Ask AI: "Create a 3-qubit GHZ state" or "Entangle Q0 and Q4" or paste Qiskit code'
                      className="w-full rounded-xl border border-white/15 bg-slate-950/85 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#00f0ff] to-[#00e676] px-4 py-2 text-xs font-bold text-slate-950 transition hover:shadow-[0_0_24px_rgba(0,240,255,0.45)]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Run AI
                    </button>
                    <button
                      type="button"
                      onClick={() => setQiskitModalOpen(true)}
                      title="Export IBM Qiskit Python code"
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-violet-400/40 bg-violet-500/15 px-3 py-2 font-mono text-xs font-bold text-violet-200 hover:bg-violet-500/25"
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      Qiskit
                    </button>
                  </form>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {QUANTUM_MISSIONS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          handleSelectMissionPreset(m.id);
                          setStepIndex(0);
                          setIsPlayingSteps(true);
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          workflow.goalId === m.id
                            ? 'border-cyan-400/55 bg-cyan-400/15 text-cyan-200'
                            : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {m.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right 5 cols: Chip Topology + Noise & ZNE */}
                <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-white/10 bg-slate-950/65 p-3 xl:col-span-5">
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {HARDWARE_TOPOLOGIES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSwitchTopology(t.id)}
                        className={`rounded-lg border px-2 py-1.5 text-center font-mono text-[11px] font-semibold transition ${
                          topology.id === t.id
                            ? 'border-violet-400/60 bg-violet-500/20 text-violet-100'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        {t.shortName}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 pt-2">
                    <div className="flex flex-1 items-center gap-2">
                      <Sliders className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                      <span className="font-mono text-[11px] text-slate-300">
                        Noise <strong>{noiseMultiplier.toFixed(1)}×</strong>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={2.5}
                        step={0.1}
                        value={noiseMultiplier}
                        onChange={(e) => setNoiseMultiplier(Number(e.target.value))}
                        className="h-1.5 w-20 flex-1 accent-violet-400"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setEnableZne((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                        enableZne
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                          : 'border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      ZNE Cleanup: {enableZne ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Balanced Split Workspace: Clean 3D Hardware Chip (Left) + Synchronized Circuit Comparison (Right) */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <QpuDigitalTwin3D
                  topology={topology}
                  simulation={activeSimulation}
                  activeGate={currentHighlightedGate}
                  externalExplode={forcedExplode}
                  isPlayingSteps={isPlayingSteps}
                  onTogglePlaySteps={() => {
                    if (!isPlayingSteps && clampedStep >= selectedCircuitGates.length) {
                      setStepIndex(0);
                    }
                    setIsPlayingSteps((v) => !v);
                  }}
                  modeLabel={
                    circuitTab === 'logical'
                      ? '1. Broken Draft'
                      : circuitTab === 'routed'
                      ? '2. Old SWAPs'
                      : '3. AI Shortcut'
                  }
                  onToggleCoupler={handleToggleCoupler}
                  onResetCouplers={() => {
                    setCosmicBanner(null);
                    setTopology(getTopologyById(topology.id));
                  }}
                  onCosmicRayZap={handleCosmicRayZap}
                />
              </div>

              <div className="flex flex-col gap-3 lg:col-span-7">
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoWalking(false);
                      setStepIndex(0);
                      setIsPlayingSteps(true);
                      setCircuitTab('logical');
                      setActiveStage('generate');
                    }}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      circuitTab === 'logical'
                        ? 'border-rose-400/60 bg-rose-500/15 ring-1 ring-rose-400/30'
                        : 'border-white/10 bg-slate-950/60 hover:bg-slate-900/70'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="text-rose-300">1. TEXTBOOK DRAFT</span>
                      <span>
                        {workflow.logicalSim.isHardwareValid
                          ? '✓ Valid'
                          : `${workflow.logicalSim.violations.length} Crash`}
                      </span>
                    </div>
                    <div className="mt-1 font-display text-xs font-semibold text-white">
                      {workflow.logicalSim.cnotEquivalentCount} CNOTs · Ignores Wires
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoWalking(false);
                      setStepIndex(0);
                      setIsPlayingSteps(true);
                      setCircuitTab('routed');
                      setActiveStage('simulate');
                    }}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      circuitTab === 'routed'
                        ? 'border-amber-400/60 bg-amber-500/15 ring-1 ring-amber-400/30'
                        : 'border-white/10 bg-slate-950/60 hover:bg-slate-900/70'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="text-amber-300">2. OLD SEAT-SWAP</span>
                      <span className="text-amber-200">
                        {workflow.routedSim.cnotEquivalentCount} CNOTs
                      </span>
                    </div>
                    <div className="mt-1 font-display text-xs font-semibold text-white">
                      +{workflow.routedSim.swapCount} SWAPs ·{' '}
                      {(workflow.routedSim.noisyFidelity * 100).toFixed(1)}% Clarity
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoWalking(false);
                      setStepIndex(0);
                      setIsPlayingSteps(true);
                      setCircuitTab('refined');
                      setActiveStage('refine');
                    }}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      circuitTab === 'refined'
                        ? 'border-emerald-400/60 bg-emerald-500/15 ring-1 ring-emerald-400/30'
                        : 'border-white/10 bg-slate-950/60 hover:bg-slate-900/70'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="text-emerald-300">3. AI SHORTCUT</span>
                      <span className="font-bold text-emerald-200">
                        {workflow.refinedSim.cnotEquivalentCount} CNOTs
                      </span>
                    </div>
                    <div className="mt-1 font-display text-xs font-semibold text-white">
                      {workflow.refinedSim.swapCount} SWAPs ·{' '}
                      {(
                        (enableZne
                          ? workflow.refinedSim.zneMitigatedFidelity
                          : workflow.refinedSim.noisyFidelity) * 100
                      ).toFixed(1)}
                      % Clarity
                    </div>
                  </button>
                </div>

                <CircuitCompareVisualizer
                  title={
                    circuitTab === 'logical'
                      ? 'Textbook Draft (Fails on Missing Chip Wires)'
                      : circuitTab === 'routed'
                      ? 'Old Seat-Swap Fix (1 SWAP = 3 Noisy CNOT Pulses)'
                      : 'Q-PILOT AI Shortcut (Minimum Pulses, Highest Clarity)'
                  }
                  subtitle={
                    circuitTab === 'logical'
                      ? 'Red gates try to connect two qubits that have no physical wire between them.'
                      : circuitTab === 'routed'
                      ? 'Click "X-Ray" to expand each SWAP into 3 noisy CNOTs—or press Play to animate the 3D chip!'
                      : 'Relays entanglement along active neighbors with 100% ideal mathematical equivalence.'
                  }
                  numQubits={topology.numQubits}
                  gates={selectedCircuitGates}
                  simulation={activeSimulation}
                  initialLayout={circuitTab === 'refined' ? workflow.initialLayout : undefined}
                  stepIndex={clampedStep}
                  onStepChange={(s) => {
                    setIsPlayingSteps(false);
                    setStepIndex(s);
                  }}
                  isPlayingSteps={isPlayingSteps}
                  onTogglePlaySteps={() => {
                    if (!isPlayingSteps && clampedStep >= selectedCircuitGates.length) {
                      setStepIndex(0);
                    }
                    setIsPlayingSteps((v) => !v);
                  }}
                />
              </div>
            </div>

            {/* Clean 3-Tab Analysis Drawer Below the Split */}
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/60 p-2">
              <button
                type="button"
                onClick={() => setLabDrawerTab('race')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs font-bold transition ${
                  labDrawerTab === 'race'
                    ? 'bg-gradient-to-r from-cyan-500/25 to-emerald-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                Live Decoherence Race
              </button>
              <button
                type="button"
                onClick={() => setLabDrawerTab('brain')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs font-bold transition ${
                  labDrawerTab === 'brain'
                    ? 'bg-fuchsia-500/20 text-fuchsia-200 ring-1 ring-fuchsia-400/50'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                5-Stage AI Loop & Search Tree
              </button>
              <button
                type="button"
                onClick={() => setLabDrawerTab('bloch')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs font-bold transition ${
                  labDrawerTab === 'bloch'
                    ? 'bg-violet-500/20 text-violet-200 ring-1 ring-violet-400/50'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Microscope className="h-3.5 w-3.5" />
                Bloch Spheres & Scoreboard
              </button>
            </div>

            {labDrawerTab === 'race' && (
              <CryoClockDecoherenceRace
                key={`${workflow.goalId}-${topology.id}-${workflow.refinedCircuit.length}-${brokenCouplerCount}`}
                workflow={workflow}
                topology={topology}
                noiseMultiplier={noiseMultiplier}
                enableZne={enableZne}
                onTriggerCosmicRay={handleCosmicRayZap}
              />
            )}

            {labDrawerTab === 'brain' && (
              <div className="space-y-5">
                <AgentLoopPipeline
                  workflow={workflow}
                  activeStage={activeStage}
                  onSelectStage={handleSelectStage}
                  isAutoWalking={isAutoWalking}
                  onToggleAutoWalk={() => {
                    resetScrubber();
                    if (!isAutoWalking) {
                      setActiveStage('plan');
                      setCircuitTab('logical');
                      setIsAutoWalking(true);
                    } else {
                      setIsAutoWalking(false);
                    }
                  }}
                />
                <AgentSearchTreeVisualizer
                  workflow={workflow}
                  onSelectCircuitTab={(tab) => {
                    setIsAutoWalking(false);
                    resetScrubber();
                    setCircuitTab(tab);
                  }}
                />
              </div>
            )}

            {labDrawerTab === 'bloch' && (
              <div className="space-y-5">
                <QuantumStateInspector
                  simulation={activeSimulation}
                  baselineFidelity={workflow.routedSim.noisyFidelity}
                  enableZne={enableZne}
                />

                <section className="glass-panel rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-cyan-400" />
                    <h3 className="font-display text-sm font-semibold text-white">
                      Before-vs-After Scoreboard ({topology.name})
                    </h3>
                  </div>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left font-mono text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-[10px] tracking-wider text-slate-400 uppercase">
                          <th className="pb-2 pr-4">Version</th>
                          <th className="pb-2 pr-4">Works on Chip Wires?</th>
                          <th className="pb-2 pr-4">SWAPs</th>
                          <th className="pb-2 pr-4">CNOTs</th>
                          <th className="pb-2 pr-4">Depth</th>
                          <th className="pb-2 pr-4">Math Accuracy</th>
                          <th className="pb-2">Signal Clarity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        <tr>
                          <td className="py-2.5 pr-4 font-sans font-medium text-rose-200">
                            1. Textbook Draft
                          </td>
                          <td className="py-2.5 pr-4">
                            {workflow.logicalSim.isHardwareValid ? (
                              <span className="text-emerald-300">YES</span>
                            ) : (
                              <span className="text-rose-400">
                                NO ({workflow.logicalSim.violations.length} missing wire)
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-300">{workflow.logicalSim.swapCount}</td>
                          <td className="py-2.5 pr-4 text-slate-300">
                            {workflow.logicalSim.cnotEquivalentCount}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-300">{workflow.logicalSim.depth}</td>
                          <td className="py-2.5 pr-4 text-cyan-300">
                            {(workflow.logicalSim.idealFidelity * 100).toFixed(2)}%
                          </td>
                          <td className="py-2.5 text-slate-500">Crashes on Hardware</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 pr-4 font-sans font-medium text-amber-200">
                            2. Old Seat-Swap Compiler
                          </td>
                          <td className="py-2.5 pr-4 text-emerald-300">YES</td>
                          <td className="py-2.5 pr-4 text-amber-300">{workflow.routedSim.swapCount}</td>
                          <td className="py-2.5 pr-4 text-amber-300">
                            {workflow.routedSim.cnotEquivalentCount}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-200">{workflow.routedSim.depth}</td>
                          <td className="py-2.5 pr-4 text-cyan-300">
                            {(workflow.routedSim.idealFidelity * 100).toFixed(2)}%
                          </td>
                          <td className="py-2.5 text-amber-300">
                            {(workflow.routedSim.noisyFidelity * 100).toFixed(1)}%
                          </td>
                        </tr>
                        <tr className="bg-emerald-500/[0.06]">
                          <td className="py-2.5 pr-4 font-sans font-bold text-emerald-300">
                            3. Q-PILOT AI Agent + ZNE
                          </td>
                          <td className="py-2.5 pr-4 font-bold text-emerald-300">YES (Optimal)</td>
                          <td className="py-2.5 pr-4 font-bold text-emerald-300">
                            {workflow.refinedSim.swapCount}
                          </td>
                          <td className="py-2.5 pr-4 font-bold text-emerald-300">
                            {workflow.refinedSim.cnotEquivalentCount}
                          </td>
                          <td className="py-2.5 pr-4 font-bold text-emerald-300">
                            {workflow.refinedSim.depth}
                          </td>
                          <td className="py-2.5 pr-4 font-bold text-cyan-300">
                            {(workflow.refinedSim.idealFidelity * 100).toFixed(2)}%
                          </td>
                          <td className="py-2.5 font-bold text-emerald-300">
                            {(workflow.refinedSim.noisyFidelity * 100).toFixed(1)}% raw →{' '}
                            {(workflow.refinedSim.zneMitigatedFidelity * 100).toFixed(1)}% ZNE
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}
          </div>
        )}
      </main>

      {/* IBM Qiskit Python Exporter & Custom Code Importer Modal */}
      <QiskitCodeModal
        isOpen={qiskitModalOpen}
        onClose={() => setQiskitModalOpen(false)}
        workflow={workflow}
        topology={topology}
        onRunSampleCodePrompt={(code) => executeDynamicPrompt(code)}
      />

      {/* Embedded Hybrid Vector RAG + Full Website Controller AI Assistant */}
      <RagAssistantDrawer
        isOpen={assistantOpen}
        onToggleOpen={() => setAssistantOpen((v) => !v)}
        snapshot={liveSnapshot}
        onExecuteActions={handleExecuteAssistantActions}
      />
    </div>
  );
}

export default App;
