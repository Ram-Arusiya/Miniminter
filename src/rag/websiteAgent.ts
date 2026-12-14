import type { AgentWorkflowRun, HardwareTopology } from '../quantum/types';
import {
  retrieveRagChunks,
  type RagDocument,
  type RetrievedRagChunk,
} from './knowledgeBase';

export type WebsiteControlAction =
  | { type: 'navigate_tab'; tab: 'video' | 'story' | 'studio' | 'arena'; label: string }
  | {
      type: 'set_topology';
      topologyId: 'linear-4' | 't-shape-5' | 'ring-5' | 'star-5';
      label: string;
    }
  | { type: 'run_circuit_prompt'; prompt: string; label: string }
  | {
      type: 'set_circuit_view';
      view: 'logical' | 'routed' | 'refined';
      label: string;
    }
  | { type: 'explode_3d'; level: number; label: string }
  | {
      type: 'modify_wire';
      mode: 'cut' | 'heal' | 'heal_all';
      u?: number;
      v?: number;
      label: string;
    }
  | {
      type: 'set_noise';
      multiplier?: number;
      enableZne?: boolean;
      label: string;
    }
  | { type: 'animate_agent_loop'; label: string }
  | { type: 'open_qiskit_modal'; open: boolean; label: string }
  | { type: 'set_guide_mode'; simpleEnglish: boolean; label: string }
  | { type: 'set_sound'; enabled: boolean; label: string };

export interface LiveWorkspaceSnapshot {
  workspaceTab: 'video' | 'story' | 'studio' | 'arena';
  circuitTab: 'logical' | 'routed' | 'refined';
  topology: HardwareTopology;
  workflow: AgentWorkflowRun;
  noiseMultiplier: number;
  enableZne: boolean;
  explodeLevel: number;
  simpleEnglish: boolean;
  soundEnabled: boolean;
}

export interface AssistantTurnResult {
  replyMarkdown: string;
  actions: WebsiteControlAction[];
  retrievedChunks: RetrievedRagChunk[];
  usedCloudLlm: boolean;
}

/**
 * Builds a dynamic RAG document capturing live 3D QPU telemetry, active circuit metrics,
 * and broken hardware couplers so RAG answers are grounded in real-time app state!
 */
export function buildLiveTelemetryRagDoc(snap: LiveWorkspaceSnapshot): RagDocument {
  const broken = snap.topology.couplers
    .filter((c) => !c.active)
    .map((c) => `Q${c.u}—Q${c.v}`);
  const activeFid = (
    (snap.enableZne
      ? snap.workflow.refinedSim.zneMitigatedFidelity
      : snap.workflow.refinedSim.noisyFidelity) * 100
  ).toFixed(1);
  const naiveFid = (snap.workflow.routedSim.noisyFidelity * 100).toFixed(1);

  return {
    id: 'LIVE-STATE',
    title: `Live Workspace Telemetry (${snap.topology.shortName} · ${snap.workflow.goalTitle})`,
    category: 'Live Telemetry',
    simpleExplanation: `Right now you are on the "${snap.workspaceTab}" tab running "${snap.workflow.goalTitle}" on the ${snap.topology.name}${
      broken.length > 0 ? ` with severed wire(s) [${broken.join(', ')}]` : ' (all wires healthy)'
    }. Old Seat-Swap routing uses ${snap.workflow.routedSim.cnotEquivalentCount} CNOT pulses (${snap.workflow.routedSim.swapCount} SWAPs, ${naiveFid}% clarity), while Q-PILOT uses ${snap.workflow.refinedSim.cnotEquivalentCount} CNOT pulses (${snap.workflow.refinedSim.swapCount} SWAPs, ${activeFid}% signal clarity!).`,
    technicalExplanation: `Active State: ${snap.workflow.goalFormula} | Noise=${snap.noiseMultiplier.toFixed(1)}× | ZNE=${
      snap.enableZne ? 'ON' : 'OFF'
    } | 3D Explode=${Math.round(snap.explodeLevel * 100)}% | Purity=${(
      snap.workflow.refinedSim.purity * 100
    ).toFixed(1)}% | Ideal Fidelity=${(snap.workflow.refinedSim.idealFidelity * 100).toFixed(2)}%.`,
    tags: [
      'current',
      'live',
      'status',
      'screen',
      'now',
      'telemetry',
      'active',
      'fidelity',
      'score',
    ],
  };
}

/**
 * Multi-Intent Agentic Website Tool Planner:
 * Parses natural-language commands into executable WebsiteControlAction tool calls!
 */
export function planWebsiteControlActions(
  userMessage: string,
  snap: LiveWorkspaceSnapshot
): WebsiteControlAction[] {
  const lower = userMessage.toLowerCase().trim();
  const actions: WebsiteControlAction[] = [];

  const ensureStudioIfNeeded = () => {
    if (
      snap.workspaceTab !== 'studio' &&
      !actions.some((a) => a.type === 'navigate_tab')
    ) {
      actions.push({
        type: 'navigate_tab',
        tab: 'studio',
        label: 'navigate_tab("studio")',
      });
    }
  };

  // 1. Direct Tab Navigation Commands
  if (/\b(open|go to|show|switch to|take me to|launch|play|watch)\b.*\b(video|movie|explainer|animation)\b/i.test(lower)) {
    actions.push({
      type: 'navigate_tab',
      tab: 'video',
      label: 'navigate_tab("video")',
    });
  } else if (
    /\b(open|go to|show|switch to|take me to|launch|play)\b.*\b(story|tutorial|beginner|visual story|lesson|course|home)\b/i.test(
      lower
    )
  ) {
    actions.push({
      type: 'navigate_tab',
      tab: 'story',
      label: 'navigate_tab("story")',
    });
  } else if (
    /\b(open|go to|show|switch to|take me to|launch|play)\b.*\b(game|arena|puzzle|challenge|beat the ai|beat the agent)\b/i.test(
      lower
    )
  ) {
    actions.push({
      type: 'navigate_tab',
      tab: 'arena',
      label: 'navigate_tab("arena")',
    });
  } else if (
    /\b(open|go to|show|switch to|take me to|launch)\b.*\b(3d|lab|studio|chip|qpu|simulator)\b/i.test(
      lower
    ) &&
    !/\bexplode\b/i.test(lower)
  ) {
    actions.push({
      type: 'navigate_tab',
      tab: 'studio',
      label: 'navigate_tab("studio")',
    });
  }

  // 2. Topology Switching Commands
  if (/\b(t-shape|t shape|t-junction|lima)\b/i.test(lower)) {
    ensureStudioIfNeeded();
    actions.push({
      type: 'set_topology',
      topologyId: 't-shape-5',
      label: 'set_topology("t-shape-5")',
    });
  } else if (/\b(ring|heavy-hex|cryo-ring|loop chip|5q ring)\b/i.test(lower)) {
    ensureStudioIfNeeded();
    actions.push({
      type: 'set_topology',
      topologyId: 'ring-5',
      label: 'set_topology("ring-5")',
    });
  } else if (/\b(star|central hub|star-5|resonator star)\b/i.test(lower)) {
    ensureStudioIfNeeded();
    actions.push({
      type: 'set_topology',
      topologyId: 'star-5',
      label: 'set_topology("star-5")',
    });
  } else if (
    /\b(switch|use|set|change)\b.*\b(linear|chain|4q)\b/i.test(lower)
  ) {
    ensureStudioIfNeeded();
    actions.push({
      type: 'set_topology',
      topologyId: 'linear-4',
      label: 'set_topology("linear-4")',
    });
  }

  // 3. 3D CAD Layer Explode / Collapse Commands
  if (/\b(explode|separate|expand|split)\b.*\b(3d|layer|chip|cad|hologram|wafer)\b/i.test(lower) || /\bexplode\b/i.test(lower)) {
    ensureStudioIfNeeded();
    const pctMatch = lower.match(/(\d{1,3})\s*%/);
    const level = pctMatch
      ? Math.max(0, Math.min(1, Number(pctMatch[1]) / 100))
      : 0.9;
    actions.push({
      type: 'explode_3d',
      level,
      label: `explode_3d(${Math.round(level * 100)}%)`,
    });
  } else if (/\b(collapse|flatten|unexplode|compact)\b.*\b(3d|layer|chip)\b/i.test(lower)) {
    ensureStudioIfNeeded();
    actions.push({
      type: 'explode_3d',
      level: 0,
      label: 'explode_3d(0%)',
    });
  }

  // 4. Cut / Break / Sever or Heal Physical Coupler Wires!
  if (/\b(heal|restore|fix|reconnect|repair)\b.*\b(wire|coupler|link|chip|all)\b/i.test(lower)) {
    ensureStudioIfNeeded();
    const qNums = Array.from(lower.matchAll(/q?([0-4])\D+q?([0-4])/g))[0];
    if (qNums && !lower.includes('all')) {
      const u = Number(qNums[1]);
      const v = Number(qNums[2]);
      actions.push({
        type: 'modify_wire',
        mode: 'heal',
        u,
        v,
        label: `modify_wire("heal", Q${u}—Q${v})`,
      });
    } else {
      actions.push({
        type: 'modify_wire',
        mode: 'heal_all',
        label: 'modify_wire("heal_all")',
      });
    }
  } else if (/\b(cut|break|sever|snap|disconnect|disable)\b.*\b(wire|coupler|link)\b/i.test(lower)) {
    ensureStudioIfNeeded();
    const pairMatch = lower.match(/q?([0-4])\s*(?:[-—toand]+|\s)\s*q?([0-4])/i);
    const u = pairMatch ? Number(pairMatch[1]) : 0;
    const v = pairMatch ? Number(pairMatch[2]) : 1;
    actions.push({
      type: 'modify_wire',
      mode: 'cut',
      u,
      v,
      label: `modify_wire("cut", Q${u}—Q${v})`,
    });
  }

  // 5. Noise Multiplier & ZNE Error Mitigation Controls
  if (/\b(noise|static)\b/i.test(lower) && /\b(zero|off|0x|none|ideal|noiseless|max|high|crank|increase|set|low)\b/i.test(lower)) {
    ensureStudioIfNeeded();
    let mult: number | undefined;
    const explicitMult = lower.match(/(\d+(?:\.\d+)?)\s*x/);
    if (explicitMult) {
      mult = Math.max(0, Math.min(2.5, Number(explicitMult[1])));
    } else if (/\b(zero|off|none|ideal|noiseless)\b/i.test(lower) && !lower.includes('zne') && !lower.includes('extrapolation')) {
      mult = 0;
    } else if (/\b(max|high|harsh|crank|increase)\b/i.test(lower)) {
      mult = 2.2;
    } else if (/\b(low|normal|default|reset)\b/i.test(lower)) {
      mult = 1.0;
    }
    if (mult !== undefined) {
      actions.push({
        type: 'set_noise',
        multiplier: mult,
        label: `set_noise(${mult.toFixed(1)}×)`,
      });
    }
  }

  if (/\b(zne|zero-noise extrapolation|zero noise extrapolation|noise cleanup)\b/i.test(lower)) {
    if (/\b(off|disable|bypass)\b/i.test(lower)) {
      ensureStudioIfNeeded();
      actions.push({
        type: 'set_noise',
        enableZne: false,
        label: 'set_zne(false)',
      });
    } else if (/\b(on|enable|turn on|activate)\b/i.test(lower)) {
      ensureStudioIfNeeded();
      actions.push({
        type: 'set_noise',
        enableZne: true,
        label: 'set_zne(true)',
      });
    }
  }

  // 6. Export / Open Qiskit Python Code Modal
  if (/\b(export|show|open|generate|copy|download)\b.*\b(qiskit|python|openqasm|code)\b/i.test(lower)) {
    ensureStudioIfNeeded();
    actions.push({
      type: 'open_qiskit_modal',
      open: true,
      label: 'open_qiskit_modal(true)',
    });
  }

  // 7. Switch Circuit Stage View (Draft Crash vs Old SWAP vs AI Refined) or Animate 5-Stage Loop
  if (/\b(animate|walk|play|run)\b.*\b(5-stage|5 stage|loop|pipeline|stages)\b/i.test(lower)) {
    ensureStudioIfNeeded();
    actions.push({
      type: 'animate_agent_loop',
      label: 'animate_agent_loop()',
    });
  } else if (/\b(show|view|switch to)\b.*\b(crash|violation|textbook|draft|logical)\b/i.test(lower)) {
    ensureStudioIfNeeded();
    actions.push({
      type: 'set_circuit_view',
      view: 'logical',
      label: 'set_circuit_view("logical")',
    });
  } else if (/\b(show|view|switch to)\b.*\b(naive|old swap|seat-swap|swap routed|baseline)\b/i.test(lower)) {
    ensureStudioIfNeeded();
    actions.push({
      type: 'set_circuit_view',
      view: 'routed',
      label: 'set_circuit_view("routed")',
    });
  } else if (/\b(show|view|switch to)\b.*\b(refined|optimized|ai fix|optimal)\b/i.test(lower)) {
    ensureStudioIfNeeded();
    actions.push({
      type: 'set_circuit_view',
      view: 'refined',
      label: 'set_circuit_view("refined")',
    });
  }

  // 8. Sound & Simple-English Guide Toggles
  if (/\b(mute|turn off sound|silence|disable audio|sound off)\b/i.test(lower)) {
    actions.push({ type: 'set_sound', enabled: false, label: 'set_sound(false)' });
  } else if (/\b(unmute|turn on sound|enable audio|sound on)\b/i.test(lower)) {
    actions.push({ type: 'set_sound', enabled: true, label: 'set_sound(true)' });
  }

  if (/\b(pro physics|professor mode|advanced math|technical mode)\b/i.test(lower)) {
    actions.push({
      type: 'set_guide_mode',
      simpleEnglish: false,
      label: 'set_guide_mode("pro_physics")',
    });
  } else if (/\b(simple english|beginner mode|easy mode)\b/i.test(lower)) {
    actions.push({
      type: 'set_guide_mode',
      simpleEnglish: true,
      label: 'set_guide_mode("simple_english")',
    });
  }

  // 9. Quantum Circuit Synthesis / Compilation Commands!
  const isPureQuestion =
    /^(what|why|how|who|explain|tell me|can you explain)\b/i.test(lower) &&
    !/\b(run|build|create|compile|entangle|teleport|synthesize|execute)\b/i.test(lower);

  const mentionsCircuitBuild =
    !isPureQuestion &&
    (/\b(run|build|create|compile|synthesize|entangle|link|prepare|debug|teleport)\b.*\b(ghz|bell|qft|fourier|teleport|grover|search|bloated|circuit|q[0-4]|qubit)\b/i.test(
      lower
    ) ||
      /(?:qc\.|;\s*(?:cx|cnot|h|x|z|cz|swap)\b)/i.test(userMessage));

  if (mentionsCircuitBuild && !actions.some((a) => a.type === 'open_qiskit_modal')) {
    ensureStudioIfNeeded();
    actions.push({
      type: 'run_circuit_prompt',
      prompt: userMessage,
      label: `run_circuit("${userMessage.slice(0, 34)}${userMessage.length > 34 ? '…' : ''}")`,
    });
  }

  return actions;
}

/**
 * Optional Live Gemini 2.5 Flash RAG Synthesis (when user supplies a free Gemini API key),
 * grounded strictly in retrieved RAG chunks + live QPU telemetry + executed actions!
 */
async function callGeminiWithRagContext(params: {
  apiKey: string;
  userMessage: string;
  chunks: RetrievedRagChunk[];
  actions: WebsiteControlAction[];
  snap: LiveWorkspaceSnapshot;
}): Promise<string | null> {
  const { apiKey, userMessage, chunks, actions, snap } = params;
  const ragBlock = chunks
    .map(
      (c, i) =>
        `[RAG-${i + 1}: ${c.doc.title} (${Math.round(c.score * 100)}% match)]\nSimple: ${
          c.doc.simpleExplanation
        }\nTechnical: ${c.doc.technicalExplanation}`
    )
    .join('\n\n');

  const actionBlock =
    actions.length > 0
      ? `Executed Website Actions: ${actions.map((a) => a.label).join(', ')}`
      : 'Executed Website Actions: None (informational query)';

  const systemInstruction = `You are Q-PILOT AI, the embedded RAG Quantum Assistant & Website Controller for Track 08 (Agentic AI in Quantum Computing).
Keep answers concise (3-6 short sentences or clean bullet points), crystal clear, warm, and grounded in the retrieved RAG knowledge chunks and live QPU telemetry below.
If the user is a beginner or asks simply, explain with everyday analogies (spinning coins, twin links, missing train-station wires, 1 SWAP = 3 noisy CNOT pulses) before any symbol.
If you executed website actions, briefly confirm what you just changed on screen!

${actionBlock}
Current Tab: ${snap.workspaceTab} | Chip: ${snap.topology.name} | Goal: ${snap.workflow.goalTitle}

RETRIEVED RAG CONTEXT:
${ragBlock}`;

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: userMessage }] }],
          generationConfig: { temperature: 0.25, maxOutputTokens: 420 },
        }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || null;
  } catch {
    return null;
  }
}

/**
 * Deterministic Local Neuro-Symbolic RAG Answer Synthesizer:
 * Works 100% offline with zero API keys, combining executed website actions + top retrieved RAG knowledge!
 */
function synthesizeLocalRagReply(params: {
  userMessage: string;
  chunks: RetrievedRagChunk[];
  actions: WebsiteControlAction[];
  snap: LiveWorkspaceSnapshot;
}): string {
  const { userMessage, chunks, actions, snap } = params;
  const wantsDeepMath =
    !snap.simpleEnglish ||
    /\b(math|equation|matrix|unitary|kraus|formula|technical|professor|partial trace|hilbert)\b/i.test(
      userMessage
    );

  const parts: string[] = [];

  if (actions.length > 0) {
    const actionDescriptions = actions.map((a) => {
      switch (a.type) {
        case 'navigate_tab':
          return `switched workspace to **${
            a.tab === 'video'
              ? '1. Tutorial'
              : a.tab === 'story'
              ? '2. Story'
              : a.tab === 'studio'
              ? '3. 3D Quantum Lab'
              : '4. Beat the AI'
          }**`;
        case 'set_topology':
          return `loaded the **${a.topologyId}** quantum chip topology`;
        case 'explode_3d':
          return a.level > 0
            ? `exploded the **3D CAD Digital Twin layers to ${Math.round(a.level * 100)}%**`
            : `collapsed the 3D chip layers back to compact view`;
        case 'modify_wire':
          return a.mode === 'cut'
            ? `severed physical coupler wire **Q${a.u}—Q${a.v}** on the 3D chip (watch Q-PILOT automatically reroute!)`
            : `restored active superconducting wires on the 3D chip`;
        case 'run_circuit_prompt':
          return `compiled & optimized **"${a.prompt}"** across the active chip wires`;
        case 'set_circuit_view':
          return `switched circuit inspector to **${a.view.toUpperCase()}** mode`;
        case 'set_noise':
          return a.multiplier !== undefined
            ? `adjusted QPU hardware noise to **${a.multiplier.toFixed(1)}×**`
            : `set Zero-Noise Extrapolation (ZNE) to **${a.enableZne ? 'ON' : 'OFF'}**`;
        case 'open_qiskit_modal':
          return `opened the **IBM Qiskit Python Code Exporter**`;
        case 'animate_agent_loop':
          return `started the **5-Stage Autonomous Agent Loop** walkthrough`;
        case 'set_guide_mode':
          return `switched labels to **${a.simpleEnglish ? 'Simple English' : 'Pro Physics'}**`;
        case 'set_sound':
          return `${a.enabled ? 'enabled' : 'muted'} quantum sonification audio`;
      }
    });
    parts.push(`⚡ **Done!** I ${actionDescriptions.join(', ')}.`);
  }

  const top = chunks[0];
  const second = chunks[1];

  if (top) {
    parts.push(
      `**${top.doc.title}:** ${
        wantsDeepMath
          ? `${top.doc.simpleExplanation}\n\n*Physics Detail:* ${top.doc.technicalExplanation}`
          : top.doc.simpleExplanation
      }`
    );
  }

  // Include second chunk if user asked a compound question (e.g., "qubit, cnot and swap")
  if (
    second &&
    actions.length === 0 &&
    second.score >= 0.72 &&
    second.doc.id !== top?.doc.id
  ) {
    parts.push(
      `**${second.doc.title}:** ${
        wantsDeepMath ? second.doc.technicalExplanation : second.doc.simpleExplanation
      }`
    );
  }

  return parts.join('\n\n');
}

/**
 * Main RAG + Website Control Assistant Pipeline:
 * 1. Builds live telemetry RAG chunk
 * 2. Retrieves Top-3 relevant knowledge chunks via Hybrid BM25 + Trigram Cosine RAG
 * 3. Plans & returns immediate WebsiteControlAction tool calls
 * 4. Synthesizes grounded answer (via optional Gemini API key or built-in offline Neuro-Symbolic synthesizer)
 */
export async function runRagWebsiteAssistant(params: {
  userMessage: string;
  snapshot: LiveWorkspaceSnapshot;
  geminiApiKey?: string;
}): Promise<AssistantTurnResult> {
  const { userMessage, snapshot, geminiApiKey } = params;

  const liveDoc = buildLiveTelemetryRagDoc(snapshot);
  const retrievedChunks = retrieveRagChunks(userMessage, liveDoc, 3);
  const actions = planWebsiteControlActions(userMessage, snapshot);

  if (geminiApiKey && geminiApiKey.trim().length > 15) {
    const cloudReply = await callGeminiWithRagContext({
      apiKey: geminiApiKey,
      userMessage,
      chunks: retrievedChunks,
      actions,
      snap: snapshot,
    });
    if (cloudReply) {
      return {
        replyMarkdown: cloudReply,
        actions,
        retrievedChunks,
        usedCloudLlm: true,
      };
    }
  }

  const replyMarkdown = synthesizeLocalRagReply({
    userMessage,
    chunks: retrievedChunks,
    actions,
    snap: snapshot,
  });

  return {
    replyMarkdown,
    actions,
    retrievedChunks,
    usedCloudLlm: false,
  };
}
