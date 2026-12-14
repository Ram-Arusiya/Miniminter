# Q-PILOT

Interactive quantum circuit visualizer and hardware routing tool built for Track 08 (Agentic AI in Quantum Computing).

**Live demo:** https://qpilot-test.vercel.app

Real superconducting chips do not wire every qubit to every other qubit. Q-PILOT shows why naive circuits fail on real hardware, why adding SWAP gates hurts signal quality, and how an optimization agent fixes those circuits around physical chip constraints and broken wires.

## What's inside

- **1. Story** — Short interactive animations introducing superposition, entanglement, missing chip wires, SWAP overhead, and fault recovery without requiring math prerequisites.
- **2. Tutorial** — 10-part guided walkthrough with optional browser voice narration and interactive mini-controls inside the scenes.
- **3. 3D Quantum Lab** — Interactive Three.js QPU viewer paired with a circuit comparison view, microwave pulse stepping, wire breaking/healing, microsecond T1/T2 timing race, Bloch spheres, Qiskit Python export, and a helper chat drawer.
- **4. Beat the AI** — Routing challenges where you try wiring gates across chip layouts with as few SWAPs and CNOTs as possible.

## Sample benchmark numbers

Measured with the local density-matrix simulator on the Linear 4Q topology (`benchmarks/track08_results.csv`):

| Circuit | Standard SWAP routing | Q-PILOT | Fidelity (standard vs Q-PILOT + ZNE) |
| :--- | :--- | :--- | :--- |
| 3-Qubit GHZ | 1 SWAP / 5 CNOTs | 0 SWAPs / 2 CNOTs | 91.73% -> 99.95% |
| 4-Qubit GHZ | 2 SWAPs / 9 CNOTs | 0 SWAPs / 3 CNOTs | 83.88% -> 99.85% |
| Boundary Bell (Q0 to Q3) | 4 SWAPs / 13 CNOTs | 0 SWAPs / 5 CNOTs | 78.81% -> 99.56% |
| Noisy circuit cleanup | 1 SWAP / 6 CNOTs | 0 SWAPs / 1 CNOT | 89.68% -> 99.99% |

## Running locally

Requires Node.js 20+.

```bash
npm install
npm run dev
```

On Windows, you can also run `startup.bat` directly.

Other useful scripts:

```bash
npm test                        # run physics and routing verification tests
npm run lint                    # run oxlint checks
npm run build                   # type-check and build production bundle
node benchmarks/run_benchmarks.mjs  # regenerate benchmark CSV and JSON outputs
```

## Project layout

- `src/quantum/` — complex statevector and density-matrix simulator (`engine.ts`), chip topologies (`topologies.ts`), routing and optimization agent (`agent.ts`), and tests (`quantum.test.ts`)
- `src/components/` — Three.js chip view, story, tutorial player, circuit visualizer, decoherence race, Bloch state inspector, and Qiskit export modal
- `src/rag/` — local documentation lookup and workspace command parser for the assistant drawer
- `notebooks/q_pilot_track08_verify.ipynb` — companion Jupyter/Kaggle notebook with Qiskit Aer cross-checks
- `benchmarks/` — script and output data across 28 topology and circuit pairs
- `docs/` — competition writeup and video script
