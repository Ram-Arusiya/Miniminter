export type GateName =
  | 'H'
  | 'X'
  | 'Y'
  | 'Z'
  | 'S'
  | 'T'
  | 'SX'
  | 'RX'
  | 'RY'
  | 'RZ'
  | 'CNOT'
  | 'CZ'
  | 'SWAP';

export interface QuantumGate {
  id: string;
  gate: GateName;
  targets: number[]; // [target] for 1Q, [control, target] for CNOT/CZ, [qA, qB] for SWAP
  theta?: number; // radians for RX/RY/RZ
  annotation?: 'violation' | 'swap-inserted' | 'optimized' | 'normal';
  note?: string;
}

export interface CouplerEdge {
  u: number;
  v: number;
  error2Q: number; // Base CNOT depolarizing error probability (e.g., 0.016 = 1.6%)
  active: boolean; // Users can click couplers on the 3D QPU Twin to break/restore links!
}

export interface QubitSpec {
  id: number;
  label: string;
  x: number; // Normalized 3D chip coordinate [-1..1]
  y: number; // Normalized 3D chip coordinate [-1..1]
  t1Us: number; // T1 relaxation time in microseconds
  t2Us: number; // T2 dephasing time in microseconds
  error1Q: number; // Single-qubit gate error
}

export interface HardwareTopology {
  id: string;
  name: string;
  shortName: string;
  vendorInspired: string;
  description: string;
  numQubits: number;
  qubits: QubitSpec[];
  couplers: CouplerEdge[];
}

export interface BlochVector {
  qubit: number;
  x: number;
  y: number;
  z: number;
  length: number; // 1.0 = pure unentangled qubit; 0.0 = maximally entangled / maximally mixed
  p1: number; // Probability of measuring |1>
}

export interface BasisProbability {
  index: number;
  bitstring: string;
  idealProb: number;
  noisyProb: number;
  phaseRad: number; // Phase angle from ideal statevector
  amplitudeRe: number;
  amplitudeIm: number;
}

export interface ZnePoint {
  scaleFactor: number; // 1x, 2x, 3x noise folding
  fidelity: number;
}

export interface SimulationResult {
  numQubits: number;
  gates: QuantumGate[];
  depth: number;
  cnotEquivalentCount: number; // Each CNOT/CZ = 1, each SWAP = 3 CNOTs
  swapCount: number;
  singleQubitGateCount: number;
  violations: string[]; // Non-adjacent 2Q gate violations on the hardware coupling map
  isHardwareValid: boolean;
  idealFidelity: number; // Exact fidelity when noise = 0
  noisyFidelity: number; // Realistic Kraus density-matrix fidelity on physical QPU
  zneMitigatedFidelity: number; // Zero-Noise Extrapolation (Richardson quadratic/linear fit)
  zneCurve: ZnePoint[];
  purity: number; // Tr(rho^2)
  blochVectors: BlochVector[];
  entanglementLinks: { u: number; v: number; strength: number }[];
  probabilities: BasisProbability[];
  logicalToPhysical: number[]; // logical qubit l -> physical qubit p
}

export type AgentStageId = 'plan' | 'generate' | 'simulate' | 'analyze' | 'refine';

export interface AgentTraceStep {
  stage: AgentStageId;
  title: string;
  summary: string;
  details: string[];
  badge: string;
}

export interface CandidateBranchSummary {
  id: string;
  label: string;
  strategy: string;
  status: 'pruned-illegal' | 'suboptimal' | 'screened' | 'winner';
  cnotCount: number;
  swapCount: number;
  depth: number;
  noisyFidelityPct: number;
  reason: string;
}

export interface AgentWorkflowRun {
  prompt: string;
  goalId: string;
  goalTitle: string;
  goalFormula: string;
  beginnerAnalogy: string;
  topologyId: string;
  noiseMultiplier: number;
  enableZne: boolean;
  targetDescription: string;
  logicalCircuit: QuantumGate[];
  routedCircuit: QuantumGate[];
  refinedCircuit: QuantumGate[];
  logicalSim: SimulationResult;
  routedSim: SimulationResult;
  refinedSim: SimulationResult;
  initialLayout: number[]; // refined initial logical -> physical placement
  finalLayoutRouted: number[];
  finalLayoutRefined: number[];
  optimizationsApplied: string[];
  searchTreeBranches: CandidateBranchSummary[];
  trace: AgentTraceStep[];
}
