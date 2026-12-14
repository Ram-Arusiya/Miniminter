import { describe, expect, it } from 'vitest';
import {
  exportCircuitToQiskitPython,
  QUANTUM_MISSIONS,
  runAutonomousQuantumAgent,
} from './agent';
import { createZeroStateVector, simulateQuantumCircuit, applyGateOnStateVector } from './engine';
import { getTopologyById, HARDWARE_TOPOLOGIES } from './topologies';
import { retrieveRagChunks } from '../rag/knowledgeBase';
import { runRagWebsiteAssistant } from '../rag/websiteAgent';

describe('Quantum Density-Matrix Engine & Autonomous Agent', () => {
  it('verifies official prompt: 3-qubit GHZ on Linear 4Q drops from 5 CNOTs (1 SWAP) to 2 CNOTs (0 SWAPs) with 100% ideal fidelity', () => {
    const linear = getTopologyById('linear-4');
    const run = runAutonomousQuantumAgent({
      prompt: 'Create a 3-qubit GHZ state optimized for linear hardware connectivity',
      topology: linear,
      noiseMultiplier: 1.0,
      enableZne: true,
    });

    // Logical draft has violation CNOT(Q0, Q2)
    expect(run.logicalSim.isHardwareValid).toBe(false);
    expect(run.logicalSim.violations.length).toBe(1);

    // Baseline SWAP routed uses 1 SWAP + 2 CNOTs = 5 CNOTs
    expect(run.routedSim.isHardwareValid).toBe(true);
    expect(run.routedSim.swapCount).toBe(1);
    expect(run.routedSim.cnotEquivalentCount).toBe(5);
    expect(run.routedSim.idealFidelity).toBeCloseTo(1.0, 6);

    // Agent refined uses 0 SWAPs and 2 CNOTs with higher physical fidelity!
    expect(run.refinedSim.isHardwareValid).toBe(true);
    expect(run.refinedSim.swapCount).toBe(0);
    expect(run.refinedSim.cnotEquivalentCount).toBe(2);
    expect(run.refinedSim.idealFidelity).toBeCloseTo(1.0, 6);
    expect(run.refinedSim.noisyFidelity).toBeGreaterThan(run.routedSim.noisyFidelity);
    expect(run.refinedSim.zneMitigatedFidelity).toBeGreaterThanOrEqual(run.refinedSim.noisyFidelity);
  });

  it('verifies all 6 missions achieve 100% ideal mathematical fidelity and hardware validity across all 4 QPU topologies', () => {
    for (const topoTemplate of HARDWARE_TOPOLOGIES) {
      for (const mission of QUANTUM_MISSIONS) {
        const topo = getTopologyById(topoTemplate.id);
        const run = runAutonomousQuantumAgent({
          prompt: mission.prompt,
          missionId: mission.id,
          topology: topo,
          noiseMultiplier: 1.0,
        });

        expect(run.refinedSim.isHardwareValid).toBe(true);
        expect(run.refinedSim.idealFidelity).toBeCloseTo(1.0, 4);
        expect(run.refinedSim.cnotEquivalentCount).toBeLessThanOrEqual(
          run.routedSim.cnotEquivalentCount
        );
        expect(run.refinedSim.noisyFidelity).toBeGreaterThanOrEqual(
          run.routedSim.noisyFidelity - 1e-6
        );
      }
    }
  });

  it('autonomously reroutes 3-qubit GHZ onto [Q1, Q2, Q3] when coupler Q0-Q1 is severed on Linear 4Q', () => {
    const brokenLinear = getTopologyById('linear-4');
    brokenLinear.couplers[0]!.active = false; // Break Q0—Q1 coupler!

    const run = runAutonomousQuantumAgent({
      prompt: 'Create a 3-qubit GHZ state optimized for linear hardware connectivity',
      topology: brokenLinear,
      noiseMultiplier: 1.0,
    });

    expect(run.refinedSim.isHardwareValid).toBe(true);
    expect(run.refinedSim.idealFidelity).toBeCloseTo(1.0, 6);
    expect(run.refinedSim.swapCount).toBe(0);
    expect(run.refinedSim.cnotEquivalentCount).toBe(2);
  });

  it('computes authentic reduced Bloch vector shrinkage to 0 on maximally entangled Bell pairs', () => {
    const topo = getTopologyById('linear-4');
    const gates = [
      { id: '1', gate: 'H' as const, targets: [0] },
      { id: '2', gate: 'CNOT' as const, targets: [0, 1] },
    ];
    const target = createZeroStateVector(4);
    for (const g of gates) applyGateOnStateVector(target, 4, g);

    const sim = simulateQuantumCircuit({
      gates,
      topology: topo,
      targetLogicalState: target,
      noiseMultiplier: 0,
    });

    // Q0 and Q1 are maximally entangled -> individual Bloch lengths = 0!
    // Q2 and Q3 are pure |0> -> Bloch z = +1, length = 1!
    expect(sim.blochVectors[0]!.length).toBeCloseTo(0, 6);
    expect(sim.blochVectors[1]!.length).toBeCloseTo(0, 6);
    expect(sim.blochVectors[2]!.z).toBeCloseTo(1, 6);
    expect(sim.entanglementLinks.some((e) => e.u === 0 && e.v === 1 && e.strength > 0.99)).toBe(true);
  });

  it('compiles dynamic arbitrary qubit-pair prompts, Grover search, 5Q GHZ, and raw Qiskit Python code', () => {
    const tShape = getTopologyById('t-shape-5');

    // 1. Dynamic arbitrary pair: Entangle Q0 and Q4 across 3 hops on T-Shape 5Q
    const pairRun = runAutonomousQuantumAgent({
      prompt: 'Entangle Q0 and Q4 into a Bell pair',
      topology: tShape,
    });
    expect(pairRun.refinedSim.isHardwareValid).toBe(true);
    expect(pairRun.refinedSim.idealFidelity).toBeCloseTo(1.0, 5);
    expect(pairRun.refinedSim.swapCount).toBe(0);
    expect(pairRun.refinedSim.cnotEquivalentCount).toBeLessThan(
      pairRun.routedSim.cnotEquivalentCount
    );

    // 2. Dynamic 5-Qubit GHZ across all 5 qubits
    const ghz5Run = runAutonomousQuantumAgent({
      prompt: 'Create a 5-qubit GHZ state across T-shape chip',
      topology: tShape,
    });
    expect(ghz5Run.refinedSim.isHardwareValid).toBe(true);
    expect(ghz5Run.refinedSim.idealFidelity).toBeCloseTo(1.0, 5);
    expect(ghz5Run.refinedSim.swapCount).toBe(0);

    // 3. Dynamic Grover search for custom secret |01>
    const groverRun = runAutonomousQuantumAgent({
      prompt: 'Run Grover search for |01> on linear hardware',
      topology: getTopologyById('linear-4'),
    });
    expect(groverRun.refinedSim.isHardwareValid).toBe(true);
    expect(groverRun.refinedSim.idealFidelity).toBeCloseTo(1.0, 5);
    expect(groverRun.refinedSim.swapCount).toBe(0);

    // 4. Raw Qiskit code compilation + inverse cancellation + Python export
    const codeRun = runAutonomousQuantumAgent({
      prompt: 'qc.h(0); qc.x(2); qc.x(2); qc.cx(0, 3)',
      topology: getTopologyById('linear-4'),
    });
    expect(codeRun.refinedSim.isHardwareValid).toBe(true);
    expect(codeRun.refinedSim.idealFidelity).toBeCloseTo(1.0, 5);

    const exportedPy = exportCircuitToQiskitPython({
      title: codeRun.goalTitle,
      topologyName: 'Linear 4Q',
      numQubits: 4,
      gates: codeRun.refinedCircuit,
      sim: codeRun.refinedSim,
    });
    expect(exportedPy).toContain('from qiskit import QuantumCircuit');
    expect(exportedPy).toContain('qc = QuantumCircuit(4, 4)');
  });

  it('retrieves accurate RAG knowledge chunks and plans multi-step website control actions', async () => {
    const blochHits = retrieveRagChunks('Why do Bloch sphere arrows shrink to zero when entangled?');
    expect(blochHits[0]?.doc.id).toBe('KB-08');

    const swapHits = retrieveRagChunks('Why does 1 SWAP cost 3 noisy CNOTs?');
    expect(swapHits[0]?.doc.id).toBe('KB-04');

    const topo = getTopologyById('linear-4');
    const wf = runAutonomousQuantumAgent({
      prompt: QUANTUM_MISSIONS[0]!.prompt,
      topology: topo,
    });

    const turn = await runRagWebsiteAssistant({
      userMessage: 'Switch to T-shape chip, explode 3D layers to 80%, and cut wire Q0-Q1',
      snapshot: {
        workspaceTab: 'story',
        circuitTab: 'refined',
        topology: topo,
        workflow: wf,
        noiseMultiplier: 1.0,
        enableZne: true,
        explodeLevel: 0,
        simpleEnglish: true,
        soundEnabled: true,
      },
    });

    expect(turn.actions.some((a) => a.type === 'navigate_tab' && a.tab === 'studio')).toBe(true);
    expect(turn.actions.some((a) => a.type === 'set_topology' && a.topologyId === 't-shape-5')).toBe(true);
    expect(turn.actions.some((a) => a.type === 'explode_3d')).toBe(true);
    expect(turn.actions.some((a) => a.type === 'modify_wire' && a.mode === 'cut')).toBe(true);
    expect(turn.retrievedChunks.length).toBeGreaterThan(0);
  });
});
