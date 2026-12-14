import type { HardwareTopology } from './types';

export const HARDWARE_TOPOLOGIES: HardwareTopology[] = [
  {
    id: 'linear-4',
    name: 'Linear 4Q Superconducting Bus',
    shortName: 'Linear 4Q',
    vendorInspired: 'Linear Nearest-Neighbor (LNN)',
    description:
      'Qubits wired in a 1D chain (Q0—Q1—Q2—Q3). Non-adjacent qubits like Q0 and Q2 cannot interact directly without SWAP routing or algebraic bridging.',
    numQubits: 4,
    qubits: [
      { id: 0, label: 'Q0', x: -0.78, y: 0.0, t1Us: 115, t2Us: 88, error1Q: 0.0018 },
      { id: 1, label: 'Q1', x: -0.26, y: 0.0, t1Us: 128, t2Us: 96, error1Q: 0.0015 },
      { id: 2, label: 'Q2', x: 0.26, y: 0.0, t1Us: 108, t2Us: 82, error1Q: 0.0021 },
      { id: 3, label: 'Q3', x: 0.78, y: 0.0, t1Us: 120, t2Us: 91, error1Q: 0.0017 },
    ],
    couplers: [
      { u: 0, v: 1, error2Q: 0.016, active: true },
      { u: 1, v: 2, error2Q: 0.019, active: true },
      { u: 2, v: 3, error2Q: 0.017, active: true },
    ],
  },
  {
    id: 't-shape-5',
    name: '5Q T-Junction Processor',
    shortName: 'T-Shape 5Q',
    vendorInspired: 'IBM Falcon / Lima Digital Twin',
    description:
      'Asymmetric T-junction topology where Q1 acts as a central degree-3 junction connecting top wing (Q0, Q2) to vertical stem (Q3, Q4).',
    numQubits: 5,
    qubits: [
      { id: 0, label: 'Q0', x: -0.72, y: -0.38, t1Us: 112, t2Us: 84, error1Q: 0.0019 },
      { id: 1, label: 'Q1', x: 0.0, y: -0.38, t1Us: 136, t2Us: 105, error1Q: 0.0014 },
      { id: 2, label: 'Q2', x: 0.72, y: -0.38, t1Us: 118, t2Us: 89, error1Q: 0.0018 },
      { id: 3, label: 'Q3', x: 0.0, y: 0.18, t1Us: 104, t2Us: 76, error1Q: 0.0022 },
      { id: 4, label: 'Q4', x: 0.0, y: 0.76, t1Us: 122, t2Us: 92, error1Q: 0.0017 },
    ],
    couplers: [
      { u: 0, v: 1, error2Q: 0.015, active: true },
      { u: 1, v: 2, error2Q: 0.017, active: true },
      { u: 1, v: 3, error2Q: 0.021, active: true },
      { u: 3, v: 4, error2Q: 0.018, active: true },
    ],
  },
  {
    id: 'ring-5',
    name: '5Q Heavy-Hex Cryo-Ring',
    shortName: 'Cryo-Ring 5Q',
    vendorInspired: 'IBM Heron Sub-Loop Digital Twin',
    description:
      'Closed 5-qubit superconducting ring with heterogeneous coupler noise (Q0—Q1 has elevated 4.2% crosstalk). Click any coupler to simulate hardware link faults!',
    numQubits: 5,
    qubits: [
      { id: 0, label: 'Q0', x: 0.0, y: -0.78, t1Us: 125, t2Us: 95, error1Q: 0.0016 },
      { id: 1, label: 'Q1', x: 0.75, y: -0.22, t1Us: 92, t2Us: 68, error1Q: 0.0028 },
      { id: 2, label: 'Q2', x: 0.46, y: 0.68, t1Us: 118, t2Us: 88, error1Q: 0.0019 },
      { id: 3, label: 'Q3', x: -0.46, y: 0.68, t1Us: 132, t2Us: 102, error1Q: 0.0015 },
      { id: 4, label: 'Q4', x: -0.75, y: -0.22, t1Us: 138, t2Us: 108, error1Q: 0.0014 },
    ],
    couplers: [
      { u: 0, v: 1, error2Q: 0.042, active: true }, // High-noise degraded coupler!
      { u: 1, v: 2, error2Q: 0.024, active: true },
      { u: 2, v: 3, error2Q: 0.014, active: true },
      { u: 3, v: 4, error2Q: 0.012, active: true },
      { u: 4, v: 0, error2Q: 0.013, active: true },
    ],
  },
  {
    id: 'star-5',
    name: '5Q Central Resonator Star',
    shortName: 'Star Hub 5Q',
    vendorInspired: 'QuTech / Starmon Resonator Bus',
    description:
      'Four outer qubits (Q0, Q1, Q3, Q4) wired exclusively through central resonator qubit Q2. Remapping control qubits to Q2 eliminates all SWAP overhead.',
    numQubits: 5,
    qubits: [
      { id: 0, label: 'Q0', x: -0.68, y: -0.62, t1Us: 116, t2Us: 86, error1Q: 0.0018 },
      { id: 1, label: 'Q1', x: 0.68, y: -0.62, t1Us: 119, t2Us: 90, error1Q: 0.0017 },
      { id: 2, label: 'Q2', x: 0.0, y: 0.0, t1Us: 142, t2Us: 112, error1Q: 0.0013 },
      { id: 3, label: 'Q3', x: -0.68, y: 0.62, t1Us: 114, t2Us: 85, error1Q: 0.0019 },
      { id: 4, label: 'Q4', x: 0.68, y: 0.62, t1Us: 121, t2Us: 92, error1Q: 0.0017 },
    ],
    couplers: [
      { u: 0, v: 2, error2Q: 0.015, active: true },
      { u: 1, v: 2, error2Q: 0.016, active: true },
      { u: 3, v: 2, error2Q: 0.017, active: true },
      { u: 4, v: 2, error2Q: 0.015, active: true },
    ],
  },
];

export function cloneTopology(topo: HardwareTopology): HardwareTopology {
  return {
    ...topo,
    qubits: topo.qubits.map((q) => ({ ...q })),
    couplers: topo.couplers.map((c) => ({ ...c })),
  };
}

export function getTopologyById(id: string): HardwareTopology {
  const found = HARDWARE_TOPOLOGIES.find((t) => t.id === id) ?? HARDWARE_TOPOLOGIES[0]!;
  return cloneTopology(found);
}
