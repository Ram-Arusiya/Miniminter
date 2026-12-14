import type {
  BasisProbability,
  BlochVector,
  HardwareTopology,
  QuantumGate,
  SimulationResult,
  ZnePoint,
} from './types';

export interface DensityMatrix {
  dim: number;
  re: Float64Array;
  im: Float64Array;
}

export interface StateVector {
  dim: number;
  re: Float64Array;
  im: Float64Array;
}

const INV_SQRT2 = Math.SQRT1_2;

export function createZeroStateVector(numQubits: number): StateVector {
  const dim = 1 << numQubits;
  const re = new Float64Array(dim);
  const im = new Float64Array(dim);
  re[0] = 1.0;
  return { dim, re, im };
}

export function createZeroDensityMatrix(numQubits: number): DensityMatrix {
  const dim = 1 << numQubits;
  const re = new Float64Array(dim * dim);
  const im = new Float64Array(dim * dim);
  re[0] = 1.0;
  return { dim, re, im };
}

export function cloneDensityMatrix(rho: DensityMatrix): DensityMatrix {
  return {
    dim: rho.dim,
    re: new Float64Array(rho.re),
    im: new Float64Array(rho.im),
  };
}

/**
 * Returns the 2x2 unitary matrix [[u00, u01], [u10, u11]] for any single-qubit gate.
 */
export function getSingleQubitUnitary(
  gate: QuantumGate['gate'],
  theta = Math.PI / 2
): {
  r00: number; i00: number; r01: number; i01: number;
  r10: number; i10: number; r11: number; i11: number;
} {
  switch (gate) {
    case 'H':
      return {
        r00: INV_SQRT2, i00: 0, r01: INV_SQRT2, i01: 0,
        r10: INV_SQRT2, i10: 0, r11: -INV_SQRT2, i11: 0,
      };
    case 'X':
      return {
        r00: 0, i00: 0, r01: 1, i01: 0,
        r10: 1, i10: 0, r11: 0, i11: 0,
      };
    case 'Y':
      return {
        r00: 0, i00: 0, r01: 0, i01: -1,
        r10: 0, i10: 1, r11: 0, i11: 0,
      };
    case 'Z':
      return {
        r00: 1, i00: 0, r01: 0, i01: 0,
        r10: 0, i10: 0, r11: -1, i11: 0,
      };
    case 'S':
      return {
        r00: 1, i00: 0, r01: 0, i01: 0,
        r10: 0, i10: 0, r11: 0, i11: 1,
      };
    case 'T':
      return {
        r00: 1, i00: 0, r01: 0, i01: 0,
        r10: 0, i10: 0, r11: INV_SQRT2, i11: INV_SQRT2,
      };
    case 'SX':
      // Native superconducting sqrt(X) = 0.5 * [[1+i, 1-i], [1-i, 1+i]]
      return {
        r00: 0.5, i00: 0.5, r01: 0.5, i01: -0.5,
        r10: 0.5, i10: -0.5, r11: 0.5, i11: 0.5,
      };
    case 'RX': {
      const c = Math.cos(theta / 2);
      const s = Math.sin(theta / 2);
      return {
        r00: c, i00: 0, r01: 0, i01: -s,
        r10: 0, i10: -s, r11: c, i11: 0,
      };
    }
    case 'RY': {
      const c = Math.cos(theta / 2);
      const s = Math.sin(theta / 2);
      return {
        r00: c, i00: 0, r01: -s, i01: 0,
        r10: s, i10: 0, r11: c, i11: 0,
      };
    }
    case 'RZ': {
      const c = Math.cos(theta / 2);
      const s = Math.sin(theta / 2);
      return {
        r00: c, i00: -s, r01: 0, i01: 0,
        r10: 0, i10: 0, r11: c, i11: s,
      };
    }
    default:
      return {
        r00: 1, i00: 0, r01: 0, i01: 0,
        r10: 0, i10: 0, r11: 1, i11: 0,
      };
  }
}

/**
 * Applies a 2x2 operator K on qubit q: rho <- K_q * rho * K_q^\dagger
 */
export function applySingleQubitOperatorOnRho(
  rho: DensityMatrix,
  numQubits: number,
  qubit: number,
  u: {
    r00: number; i00: number; r01: number; i01: number;
    r10: number; i10: number; r11: number; i11: number;
  }
): void {
  const dim = rho.dim;
  const mask = 1 << (numQubits - 1 - qubit);
  const { re, im } = rho;

  // Step 1: Left-multiply rows: L = K_q * rho
  for (let r0 = 0; r0 < dim; r0++) {
    if ((r0 & mask) !== 0) continue;
    const r1 = r0 | mask;
    const row0 = r0 * dim;
    const row1 = r1 * dim;
    for (let c = 0; c < dim; c++) {
      const aRe = re[row0 + c];
      const aIm = im[row0 + c];
      const bRe = re[row1 + c];
      const bIm = im[row1 + c];

      re[row0 + c] = u.r00 * aRe - u.i00 * aIm + (u.r01 * bRe - u.i01 * bIm);
      im[row0 + c] = u.r00 * aIm + u.i00 * aRe + (u.r01 * bIm + u.i01 * bRe);

      re[row1 + c] = u.r10 * aRe - u.i10 * aIm + (u.r11 * bRe - u.i11 * bIm);
      im[row1 + c] = u.r10 * aIm + u.i10 * aRe + (u.r11 * bIm + u.i11 * bRe);
    }
  }

  // Step 2: Right-multiply columns by K_q^\dagger: rho' = L * K_q^\dagger
  // Note: (L * K^\dagger)_{r, c0} = L_{r, c0} * conj(u00) + L_{r, c1} * conj(u01)
  //       (L * K^\dagger)_{r, c1} = L_{r, c0} * conj(u10) + L_{r, c1} * conj(u11)
  for (let c0 = 0; c0 < dim; c0++) {
    if ((c0 & mask) !== 0) continue;
    const c1 = c0 | mask;
    for (let r = 0; r < dim; r++) {
      const row = r * dim;
      const aRe = re[row + c0];
      const aIm = im[row + c0];
      const bRe = re[row + c1];
      const bIm = im[row + c1];

      re[row + c0] = aRe * u.r00 + aIm * u.i00 + (bRe * u.r01 + bIm * u.i01);
      im[row + c0] = aIm * u.r00 - aRe * u.i00 + (bIm * u.r01 - bRe * u.i01);

      re[row + c1] = aRe * u.r10 + aIm * u.i10 + (bRe * u.r11 + bIm * u.i11);
      im[row + c1] = aIm * u.r10 - aRe * u.i10 + (bIm * u.r11 - bRe * u.i11);
    }
  }
}

function swapBasisIndicesOnRho(rho: DensityMatrix, i: number, j: number): void {
  const dim = rho.dim;
  const { re, im } = rho;

  // Swap rows i and j
  const rowI = i * dim;
  const rowJ = j * dim;
  for (let c = 0; c < dim; c++) {
    const tmpRe = re[rowI + c];
    re[rowI + c] = re[rowJ + c];
    re[rowJ + c] = tmpRe;

    const tmpIm = im[rowI + c];
    im[rowI + c] = im[rowJ + c];
    im[rowJ + c] = tmpIm;
  }

  // Swap cols i and j
  for (let r = 0; r < dim; r++) {
    const row = r * dim;
    const tmpRe = re[row + i];
    re[row + i] = re[row + j];
    re[row + j] = tmpRe;

    const tmpIm = im[row + i];
    im[row + i] = im[row + j];
    im[row + j] = tmpIm;
  }
}

export function applyGateUnitaryOnRho(
  rho: DensityMatrix,
  numQubits: number,
  gate: QuantumGate
): void {
  const dim = rho.dim;
  if (gate.gate === 'CNOT') {
    const [ctrl, targ] = gate.targets;
    if (ctrl === undefined || targ === undefined || ctrl === targ) return;
    const ctrlMask = 1 << (numQubits - 1 - ctrl);
    const targMask = 1 << (numQubits - 1 - targ);
    for (let idx = 0; idx < dim; idx++) {
      if ((idx & ctrlMask) !== 0 && (idx & targMask) === 0) {
        swapBasisIndicesOnRho(rho, idx, idx | targMask);
      }
    }
    return;
  }

  if (gate.gate === 'SWAP') {
    const [qA, qB] = gate.targets;
    if (qA === undefined || qB === undefined || qA === qB) return;
    const maskA = 1 << (numQubits - 1 - qA);
    const maskB = 1 << (numQubits - 1 - qB);
    for (let idx = 0; idx < dim; idx++) {
      if ((idx & maskA) === 0 && (idx & maskB) !== 0) {
        swapBasisIndicesOnRho(rho, idx, (idx | maskA) & ~maskB);
      }
    }
    return;
  }

  if (gate.gate === 'CZ') {
    const [qA, qB] = gate.targets;
    if (qA === undefined || qB === undefined || qA === qB) return;
    const maskAB = (1 << (numQubits - 1 - qA)) | (1 << (numQubits - 1 - qB));
    const { re, im } = rho;
    for (let idx = 0; idx < dim; idx++) {
      if ((idx & maskAB) === maskAB) {
        const row = idx * dim;
        for (let c = 0; c < dim; c++) {
          re[row + c] = -re[row + c];
          im[row + c] = -im[row + c];
        }
        for (let r = 0; r < dim; r++) {
          re[r * dim + idx] = -re[r * dim + idx];
          im[r * dim + idx] = -im[r * dim + idx];
        }
      }
    }
    return;
  }

  // Single-qubit gate
  const q = gate.targets[0];
  if (q === undefined) return;
  const u = getSingleQubitUnitary(gate.gate, gate.theta);
  applySingleQubitOperatorOnRho(rho, numQubits, q, u);
}

export function applyGateOnStateVector(
  sv: StateVector,
  numQubits: number,
  gate: QuantumGate
): void {
  const dim = sv.dim;
  const { re, im } = sv;

  if (gate.gate === 'CNOT') {
    const [ctrl, targ] = gate.targets;
    if (ctrl === undefined || targ === undefined || ctrl === targ) return;
    const ctrlMask = 1 << (numQubits - 1 - ctrl);
    const targMask = 1 << (numQubits - 1 - targ);
    for (let i = 0; i < dim; i++) {
      if ((i & ctrlMask) !== 0 && (i & targMask) === 0) {
        const j = i | targMask;
        const tr = re[i]; re[i] = re[j]; re[j] = tr;
        const ti = im[i]; im[i] = im[j]; im[j] = ti;
      }
    }
    return;
  }

  if (gate.gate === 'SWAP') {
    const [qA, qB] = gate.targets;
    if (qA === undefined || qB === undefined || qA === qB) return;
    const maskA = 1 << (numQubits - 1 - qA);
    const maskB = 1 << (numQubits - 1 - qB);
    for (let i = 0; i < dim; i++) {
      if ((i & maskA) === 0 && (i & maskB) !== 0) {
        const j = (i | maskA) & ~maskB;
        const tr = re[i]; re[i] = re[j]; re[j] = tr;
        const ti = im[i]; im[i] = im[j]; im[j] = ti;
      }
    }
    return;
  }

  if (gate.gate === 'CZ') {
    const [qA, qB] = gate.targets;
    if (qA === undefined || qB === undefined || qA === qB) return;
    const maskAB = (1 << (numQubits - 1 - qA)) | (1 << (numQubits - 1 - qB));
    for (let i = 0; i < dim; i++) {
      if ((i & maskAB) === maskAB) {
        re[i] = -re[i];
        im[i] = -im[i];
      }
    }
    return;
  }

  const q = gate.targets[0];
  if (q === undefined) return;
  const u = getSingleQubitUnitary(gate.gate, gate.theta);
  const mask = 1 << (numQubits - 1 - q);
  for (let i0 = 0; i0 < dim; i0++) {
    if ((i0 & mask) !== 0) continue;
    const i1 = i0 | mask;
    const aRe = re[i0], aIm = im[i0];
    const bRe = re[i1], bIm = im[i1];

    re[i0] = u.r00 * aRe - u.i00 * aIm + (u.r01 * bRe - u.i01 * bIm);
    im[i0] = u.r00 * aIm + u.i00 * aRe + (u.r01 * bIm + u.i01 * bRe);

    re[i1] = u.r10 * aRe - u.i10 * aIm + (u.r11 * bRe - u.i11 * bIm);
    im[i1] = u.r10 * aIm + u.i10 * aRe + (u.r11 * bIm + u.i11 * bRe);
  }
}

const PAULI_OPS = [
  null, // Identity
  getSingleQubitUnitary('X'),
  getSingleQubitUnitary('Y'),
  getSingleQubitUnitary('Z'),
] as const;

/**
 * Exact 1-Qubit Symmetric Depolarizing Kraus Channel:
 * E(rho) = (1 - p) rho + (p / 3) (X rho X + Y rho Y + Z rho Z)
 */
export function applyDepolarizing1Q(
  rho: DensityMatrix,
  numQubits: number,
  qubit: number,
  prob: number
): void {
  const p = Math.max(0, Math.min(0.75, prob));
  if (p <= 1e-9) return;

  const size = rho.dim * rho.dim;
  const accRe = new Float64Array(size);
  const accIm = new Float64Array(size);

  const w0 = 1 - p;
  for (let k = 0; k < size; k++) {
    accRe[k] = w0 * rho.re[k];
    accIm[k] = w0 * rho.im[k];
  }

  const wp = p / 3;
  for (let pIdx = 1; pIdx <= 3; pIdx++) {
    const branch = cloneDensityMatrix(rho);
    applySingleQubitOperatorOnRho(branch, numQubits, qubit, PAULI_OPS[pIdx]!);
    for (let k = 0; k < size; k++) {
      accRe[k] += wp * branch.re[k];
      accIm[k] += wp * branch.im[k];
    }
  }

  rho.re.set(accRe);
  rho.im.set(accIm);
}

/**
 * Exact 2-Qubit 15-Pauli Symmetric Depolarizing Kraus Channel:
 * E(rho) = (1 - p) rho + (p / 15) * sum_{(Pa, Pb) != (I, I)} (Pa x Pb) rho (Pa x Pb)^\dagger
 */
export function applyDepolarizing2Q(
  rho: DensityMatrix,
  numQubits: number,
  qA: number,
  qB: number,
  prob: number
): void {
  const p = Math.max(0, Math.min(0.9375, prob));
  if (p <= 1e-9) return;

  const size = rho.dim * rho.dim;
  const accRe = new Float64Array(size);
  const accIm = new Float64Array(size);

  const w0 = 1 - p;
  for (let k = 0; k < size; k++) {
    accRe[k] = w0 * rho.re[k];
    accIm[k] = w0 * rho.im[k];
  }

  const wp = p / 15;
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      if (a === 0 && b === 0) continue;
      const branch = cloneDensityMatrix(rho);
      if (a > 0) applySingleQubitOperatorOnRho(branch, numQubits, qA, PAULI_OPS[a]!);
      if (b > 0) applySingleQubitOperatorOnRho(branch, numQubits, qB, PAULI_OPS[b]!);
      for (let k = 0; k < size; k++) {
        accRe[k] += wp * branch.re[k];
        accIm[k] += wp * branch.im[k];
      }
    }
  }

  rho.re.set(accRe);
  rho.im.set(accIm);
}

/**
 * Applies physical T1 amplitude damping and T2 phase damping across a time slice dtUs.
 */
export function applyThermalRelaxationLayer(
  rho: DensityMatrix,
  topology: HardwareTopology,
  dtUs: number,
  noiseScale: number
): void {
  if (noiseScale <= 1e-9 || dtUs <= 0) return;
  const numQubits = topology.numQubits;
  const dim = rho.dim;
  const size = dim * dim;

  for (let q = 0; q < numQubits; q++) {
    const spec = topology.qubits[q];
    if (!spec) continue;
    const gamma1 = Math.min(0.45, (1 - Math.exp((-dtUs * noiseScale) / spec.t1Us)));
    const gammaPhi = Math.min(0.45, (1 - Math.exp((-dtUs * noiseScale) / spec.t2Us)));

    // 1. Amplitude damping K0 = [[1, 0], [0, sqrt(1-g1)]], K1 = [[0, sqrt(g1)], [0, 0]]
    if (gamma1 > 1e-9) {
      const s0 = Math.sqrt(1 - gamma1);
      const s1 = Math.sqrt(gamma1);
      const b0 = cloneDensityMatrix(rho);
      const b1 = cloneDensityMatrix(rho);
      applySingleQubitOperatorOnRho(b0, numQubits, q, {
        r00: 1, i00: 0, r01: 0, i01: 0,
        r10: 0, i10: 0, r11: s0, i11: 0,
      });
      applySingleQubitOperatorOnRho(b1, numQubits, q, {
        r00: 0, i00: 0, r01: s1, i01: 0,
        r10: 0, i10: 0, r11: 0, i11: 0,
      });
      for (let k = 0; k < size; k++) {
        rho.re[k] = b0.re[k] + b1.re[k];
        rho.im[k] = b0.im[k] + b1.im[k];
      }
    }

    // 2. Pure phase damping decays off-diagonal coherences between b_q=0 and b_q=1 by sqrt(1-gammaPhi)
    if (gammaPhi > 1e-9) {
      const damp = Math.sqrt(1 - gammaPhi);
      const mask = 1 << (numQubits - 1 - q);
      for (let r = 0; r < dim; r++) {
        const rBit = r & mask;
        const row = r * dim;
        for (let c = 0; c < dim; c++) {
          if ((c & mask) !== rBit) {
            rho.re[row + c] *= damp;
            rho.im[row + c] *= damp;
          }
        }
      }
    }
  }
}

/**
 * Computes parallel circuit depth, where each physical SWAP decomposes into 3 sequential CNOT layers.
 */
export function computeCircuitDepth(numQubits: number, gates: QuantumGate[]): number {
  const qubitLayer = new Array<number>(numQubits).fill(0);
  for (const g of gates) {
    if (g.targets.length === 1) {
      const q = g.targets[0]!;
      qubitLayer[q] = (qubitLayer[q] ?? 0) + 1;
    } else if (g.targets.length >= 2) {
      const [qA, qB] = g.targets;
      const start = Math.max(qubitLayer[qA!] ?? 0, qubitLayer[qB!] ?? 0);
      const span = g.gate === 'SWAP' ? 3 : 1;
      qubitLayer[qA!] = start + span;
      qubitLayer[qB!] = start + span;
    }
  }
  return Math.max(0, ...qubitLayer);
}

/**
 * Permutes a logical target statevector onto physical QPU indices given logicalToPhysical[l] = p.
 */
export function mapLogicalStateToPhysical(
  logicalState: StateVector,
  numQubits: number,
  logicalToPhysical: number[]
): StateVector {
  const dim = 1 << numQubits;
  const re = new Float64Array(dim);
  const im = new Float64Array(dim);

  for (let logIdx = 0; logIdx < dim; logIdx++) {
    const ampRe = logicalState.re[logIdx]!;
    const ampIm = logicalState.im[logIdx]!;
    if (Math.abs(ampRe) < 1e-15 && Math.abs(ampIm) < 1e-15) continue;

    let physIdx = 0;
    for (let l = 0; l < numQubits; l++) {
      const bit = (logIdx >> (numQubits - 1 - l)) & 1;
      if (bit === 1) {
        const p = logicalToPhysical[l] ?? l;
        physIdx |= 1 << (numQubits - 1 - p);
      }
    }
    re[physIdx] = ampRe;
    im[physIdx] = ampIm;
  }
  return { dim, re, im };
}

/**
 * Exact State Fidelity F = <psi_target | rho | psi_target> in [0, 1].
 */
export function computeStateFidelity(target: StateVector, rho: DensityMatrix): number {
  const dim = rho.dim;
  let sumRe = 0;
  for (let r = 0; r < dim; r++) {
    const pr = target.re[r]!;
    const pi = target.im[r]!;
    if (Math.abs(pr) < 1e-15 && Math.abs(pi) < 1e-15) continue;
    const row = r * dim;
    for (let c = 0; c < dim; c++) {
      const qr = target.re[c]!;
      const qi = target.im[c]!;
      if (Math.abs(qr) < 1e-15 && Math.abs(qi) < 1e-15) continue;

      // conj(psi_r) * rho_{r,c} * psi_c
      const rhoRe = rho.re[row + c]!;
      const rhoIm = rho.im[row + c]!;

      // t = rho_{r,c} * psi_c
      const tRe = rhoRe * qr - rhoIm * qi;
      const tIm = rhoRe * qi + rhoIm * qr;

      // conj(psi_r) * t = (pr - i*pi)*(tRe + i*tIm) -> real part = pr*tRe + pi*tIm
      sumRe += pr * tRe + pi * tIm;
    }
  }
  return Math.max(0, Math.min(1, sumRe));
}

/**
 * Purity gamma = Tr(rho^2). For Hermitian rho, Tr(rho^2) = sum_{r,c} |rho_{r,c}|^2.
 */
export function computePurity(rho: DensityMatrix): number {
  const size = rho.dim * rho.dim;
  let sum = 0;
  for (let k = 0; k < size; k++) {
    sum += rho.re[k]! * rho.re[k]! + rho.im[k]! * rho.im[k]!;
  }
  return Math.max(0, Math.min(1, sum));
}

/**
 * Extracts reduced single-qubit 2x2 density matrix rho_q = Tr_{!= q}(rho) and returns Bloch coordinates.
 */
export function computeBlochVectors(rho: DensityMatrix, numQubits: number): BlochVector[] {
  const dim = rho.dim;
  const vectors: BlochVector[] = [];

  for (let q = 0; q < numQubits; q++) {
    const mask = 1 << (numQubits - 1 - q);
    let rho00 = 0;
    let rho11 = 0;
    let rho01Re = 0;
    let rho01Im = 0;

    for (let i0 = 0; i0 < dim; i0++) {
      if ((i0 & mask) !== 0) continue;
      const i1 = i0 | mask;
      rho00 += rho.re[i0 * dim + i0]!;
      rho11 += rho.re[i1 * dim + i1]!;
      rho01Re += rho.re[i0 * dim + i1]!;
      rho01Im += rho.im[i0 * dim + i1]!;
    }

    // For 2x2 Hermitian rho_q:
    // x = Tr(rho_q X) = 2 Re(rho_01)
    // y = Tr(rho_q Y) = -2 Im(rho_01)
    // z = Tr(rho_q Z) = rho_00 - rho_11
    const x = 2 * rho01Re;
    const y = -2 * rho01Im;
    const z = rho00 - rho11;
    const length = Math.min(1, Math.hypot(x, y, z));

    vectors.push({
      qubit: q,
      x,
      y,
      z,
      length,
      p1: Math.max(0, Math.min(1, rho11)),
    });
  }

  return vectors;
}

/**
 * Computes pairwise connected correlation / entanglement proxy ||rho_{u,v} - rho_u (x) rho_v||_F
 * so the 3D QPU Digital Twin displays authentic glowing entanglement arcs between entangled qubits!
 */
export function computePairwiseEntanglement(
  rho: DensityMatrix,
  numQubits: number
): { u: number; v: number; strength: number }[] {
  const dim = rho.dim;
  const links: { u: number; v: number; strength: number }[] = [];

  for (let u = 0; u < numQubits; u++) {
    for (let v = u + 1; v < numQubits; v++) {
      const maskU = 1 << (numQubits - 1 - u);
      const maskV = 1 << (numQubits - 1 - v);

      // 4x4 reduced density matrix rho_{uv}
      const r2Re = new Float64Array(16);
      const r2Im = new Float64Array(16);

      for (let r = 0; r < dim; r++) {
        const ru = (r & maskU) !== 0 ? 1 : 0;
        const rv = (r & maskV) !== 0 ? 1 : 0;
        const subR = (ru << 1) | rv;
        const restR = r & ~(maskU | maskV);

        for (let bu = 0; bu < 2; bu++) {
          for (let bv = 0; bv < 2; bv++) {
            const c = restR | (bu ? maskU : 0) | (bv ? maskV : 0);
            const subC = (bu << 1) | bv;
            r2Re[subR * 4 + subC] += rho.re[r * dim + c]!;
            r2Im[subR * 4 + subC] += rho.im[r * dim + c]!;
          }
        }
      }

      // Single-qubit marginals rho_u (2x2) and rho_v (2x2) from rho_{uv}
      const ruRe = [r2Re[0] + r2Re[5], r2Re[2] + r2Re[7], r2Re[8] + r2Re[13], r2Re[10] + r2Re[15]];
      const ruIm = [r2Im[0] + r2Im[5], r2Im[2] + r2Im[7], r2Im[8] + r2Im[13], r2Im[10] + r2Im[15]];
      const rvRe = [r2Re[0] + r2Re[10], r2Re[1] + r2Re[11], r2Re[4] + r2Re[14], r2Re[5] + r2Re[15]];
      const rvIm = [r2Im[0] + r2Im[10], r2Im[1] + r2Im[11], r2Im[4] + r2Im[14], r2Im[5] + r2Im[15]];

      let diffSq = 0;
      for (let a = 0; a < 4; a++) {
        const ua = a >> 1, va = a & 1;
        for (let b = 0; b < 4; b++) {
          const ub = b >> 1, vb = b & 1;
          const idxU = ua * 2 + ub;
          const idxV = va * 2 + vb;
          const prodRe = ruRe[idxU]! * rvRe[idxV]! - ruIm[idxU]! * rvIm[idxV]!;
          const prodIm = ruRe[idxU]! * rvIm[idxV]! + ruIm[idxU]! * rvRe[idxV]!;
          const dRe = r2Re[a * 4 + b]! - prodRe;
          const dIm = r2Im[a * 4 + b]! - prodIm;
          diffSq += dRe * dRe + dIm * dIm;
        }
      }

      // For a maximally entangled Bell state, ||rho_AB - rho_A x rho_B||_F = sqrt(3)/2 ≈ 0.866025
      const strength = Math.min(1, Math.sqrt(diffSq) / 0.866025);
      if (strength > 0.03) {
        links.push({ u, v, strength });
      }
    }
  }
  return links;
}

function findActiveCoupler(topology: HardwareTopology, qA: number, qB: number) {
  return topology.couplers.find(
    (c) => c.active && ((c.u === qA && c.v === qB) || (c.u === qB && c.v === qA))
  );
}

function runNoisyDensityMatrixPass(
  gates: QuantumGate[],
  topology: HardwareTopology,
  noiseMultiplier: number
): DensityMatrix {
  const numQubits = topology.numQubits;
  const rho = createZeroDensityMatrix(numQubits);

  for (const g of gates) {
    if (g.targets.length === 1) {
      const q = g.targets[0]!;
      applyGateUnitaryOnRho(rho, numQubits, g);
      const baseErr = topology.qubits[q]?.error1Q ?? 0.002;
      applyDepolarizing1Q(rho, numQubits, q, baseErr * noiseMultiplier);
      applyThermalRelaxationLayer(rho, topology, 0.04, noiseMultiplier);
    } else if (g.gate === 'SWAP') {
      // Physical hardware executes 1 SWAP as 3 sequential CNOTs across coupler (qA, qB)
      const [qA, qB] = g.targets;
      const coupler = findActiveCoupler(topology, qA!, qB!);
      // Unroutable off-coupler gates incur severe long-range penalty if forced in hypothetical simulation
      const baseErr = coupler ? coupler.error2Q : 0.065;
      for (let pass = 0; pass < 3; pass++) {
        const ctrl = pass === 1 ? qB! : qA!;
        const targ = pass === 1 ? qA! : qB!;
        applyGateUnitaryOnRho(rho, numQubits, {
          id: `${g.id}_sw_${pass}`,
          gate: 'CNOT',
          targets: [ctrl, targ],
        });
        applyDepolarizing2Q(rho, numQubits, qA!, qB!, baseErr * noiseMultiplier);
        applyThermalRelaxationLayer(rho, topology, 0.28, noiseMultiplier);
      }
    } else {
      const [qA, qB] = g.targets;
      applyGateUnitaryOnRho(rho, numQubits, g);
      const coupler = findActiveCoupler(topology, qA!, qB!);
      const baseErr = coupler ? coupler.error2Q : 0.065;
      applyDepolarizing2Q(rho, numQubits, qA!, qB!, baseErr * noiseMultiplier);
      applyThermalRelaxationLayer(rho, topology, 0.28, noiseMultiplier);
    }
  }

  return rho;
}

/**
 * Full Quantum Circuit Simulation Engine:
 * Evaluates hardware coupling compliance, ideal statevector, exact Kraus noisy density matrix,
 * Bloch sphere vectors, pairwise entanglement correlations, and Richardson Zero-Noise Extrapolation (ZNE).
 */
export function simulateQuantumCircuit(params: {
  gates: QuantumGate[];
  topology: HardwareTopology;
  targetLogicalState: StateVector;
  logicalToPhysical?: number[];
  noiseMultiplier?: number;
  maxGatesToRun?: number;
}): SimulationResult {
  const {
    gates,
    topology,
    targetLogicalState,
    noiseMultiplier = 1.0,
    maxGatesToRun,
  } = params;
  const numQubits = topology.numQubits;
  const activeGates =
    maxGatesToRun !== undefined ? gates.slice(0, maxGatesToRun) : gates;

  const logicalToPhysical =
    params.logicalToPhysical ??
    Array.from({ length: numQubits }, (_, idx) => idx);

  // 1. Hardware Coupling Validation & Gate Accounting
  const violations: string[] = [];
  let cnotEquivalentCount = 0;
  let swapCount = 0;
  let singleQubitGateCount = 0;

  for (let i = 0; i < activeGates.length; i++) {
    const g = activeGates[i]!;
    if (g.targets.length === 1) {
      singleQubitGateCount++;
    } else {
      const [qA, qB] = g.targets;
      if (g.gate === 'SWAP') {
        swapCount++;
        cnotEquivalentCount += 3;
      } else {
        cnotEquivalentCount += 1;
      }
      const coupler = findActiveCoupler(topology, qA!, qB!);
      if (!coupler) {
        violations.push(
          `Step ${i + 1}: ${g.gate}(Q${qA}, Q${qB}) violates physical coupling map (no active superconducting link between Q${qA} and Q${qB}).`
        );
      }
    }
  }

  // 2. Ideal noiseless statevector simulation
  const idealSv = createZeroStateVector(numQubits);
  for (const g of activeGates) {
    applyGateOnStateVector(idealSv, numQubits, g);
  }
  const idealRho = runNoisyDensityMatrixPass(activeGates, topology, 0);

  // 3. Noisy Kraus density-matrix simulation at scale = 1x
  const noisyRho = runNoisyDensityMatrixPass(activeGates, topology, noiseMultiplier);

  // 4. Fidelity against target logical state mapped onto physical qubits
  const mappedTarget = mapLogicalStateToPhysical(
    targetLogicalState,
    numQubits,
    logicalToPhysical
  );
  const idealFidelity = computeStateFidelity(mappedTarget, idealRho);
  const noisyFidelity = computeStateFidelity(mappedTarget, noisyRho);

  // 5. Zero-Noise Extrapolation (ZNE) at scale factors lambda = 1x, 2x, 3x
  const f1 = noisyFidelity;
  const rho2 = runNoisyDensityMatrixPass(activeGates, topology, noiseMultiplier * 2.0);
  const rho3 = runNoisyDensityMatrixPass(activeGates, topology, noiseMultiplier * 3.0);
  const f2 = computeStateFidelity(mappedTarget, rho2);
  const f3 = computeStateFidelity(mappedTarget, rho3);

  const zneCurve: ZnePoint[] = [
    { scaleFactor: 1, fidelity: f1 },
    { scaleFactor: 2, fidelity: f2 },
    { scaleFactor: 3, fidelity: f3 },
  ];

  // Richardson 3-point Lagrange extrapolation to lambda = 0: F(0) = 3*F(1) - 3*F(2) + F(3),
  // blended safely with 2-point linear extrapolation 2*F(1) - F(2) for physical stability in [noisyFidelity, idealFidelity]
  const richardson = 3 * f1 - 3 * f2 + f3;
  const linearZne = 2 * f1 - f2;
  const rawZne = 0.65 * richardson + 0.35 * linearZne;
  const zneMitigatedFidelity =
    noiseMultiplier <= 1e-6
      ? idealFidelity
      : Math.max(noisyFidelity, Math.min(idealFidelity, rawZne));

  // 6. Reduced Bloch spheres, purity, entanglement, and measurement probabilities
  const purity = computePurity(noisyRho);
  const blochVectors = computeBlochVectors(noisyRho, numQubits);
  const entanglementLinks = computePairwiseEntanglement(noisyRho, numQubits);

  const dim = 1 << numQubits;
  const probabilities: BasisProbability[] = [];
  for (let idx = 0; idx < dim; idx++) {
    const ar = idealSv.re[idx]!;
    const ai = idealSv.im[idx]!;
    const idealProb = ar * ar + ai * ai;
    const noisyProb = Math.max(0, noisyRho.re[idx * dim + idx]!);
    const phaseRad = idealProb > 1e-8 ? Math.atan2(ai, ar) : 0;
    probabilities.push({
      index: idx,
      bitstring: idx.toString(2).padStart(numQubits, '0'),
      idealProb,
      noisyProb,
      phaseRad,
      amplitudeRe: ar,
      amplitudeIm: ai,
    });
  }

  return {
    numQubits,
    gates: activeGates,
    depth: computeCircuitDepth(numQubits, activeGates),
    cnotEquivalentCount,
    swapCount,
    singleQubitGateCount,
    violations,
    isHardwareValid: violations.length === 0,
    idealFidelity,
    noisyFidelity,
    zneMitigatedFidelity,
    zneCurve,
    purity,
    blochVectors,
    entanglementLinks,
    probabilities,
    logicalToPhysical,
  };
}
