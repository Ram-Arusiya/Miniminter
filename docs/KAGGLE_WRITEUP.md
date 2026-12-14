# Q-PILOT: Autonomous Agentic Quantum Circuit Architect & 3D Cryo-QPU Lab

**Subtitle:** An interactive Three.js & Anime.js visual studio where an autonomous AI agent plans, synthesizes, simulates, and self-heals quantum circuits on noisy superconducting chips.

- **Track:** Track 08 — Agentic AI in Quantum Computing
- **Team Name:** `<YOUR_TEAM_NAME>`
- **Team Members:** `<MEMBER_NAMES>`
- **Institution:** `<YOUR_INSTITUTION>`
- **Live Demo (Vercel):** `<YOUR_VERCEL_URL>`
- **GitHub Repo:** `<YOUR_GITHUB_URL>`
- **YouTube Video (<3 min):** `<YOUR_YOUTUBE_URL>`

## Problem Statement
Textbooks and LLMs typically generate quantum circuits assuming all-to-all qubit wiring. On real superconducting processors (linear, T-shape, heavy-hex), non-adjacent two-qubit gates fail. Legacy compilers fix missing links by inserting `SWAP` gates—each costing **3 noisy physical `CNOT` pulses**—which deepens circuits against finite $T_1/T_2$ coherence times and blurs quantum signals into noise. Beginners also lack intuitive visuals showing *why* circuits fail and *how* an AI agent repairs them.

## Solution: Closed-Loop Agentic AI + 3D Visual Lab
**Q-PILOT** pairs a **voiced Interactive Simulation Tutorial** (built with Anime.js 60fps spring choreography) with a **Three.js WebGL Cryo-QPU Digital Twin** and a **5-stage autonomous circuit agent (`Plan → Generate → Simulate → Analyze → Refine`)**:

1. **Plan & Parse:** Translates plain-English goals (GHZ, Bell, QFT, Grover, W-state, Bernstein-Vazirani, VQE) or raw Qiskit/OpenQASM code onto calibrated hardware graphs.
2. **Generate Draft:** Builds the canonical textbook circuit and flags illegal missing-wire gates directly on floating 3D circuit rails.
3. **Simulate Under Kraus Noise:** Runs an exact $2^n \times 2^n$ complex density-matrix simulator with 15-Pauli two-qubit depolarizing channels, $T_1/T_2$ relaxation, reduced Bloch vectors, and 3-point Richardson Zero-Noise Extrapolation (ZNE)—clearly distinguished from real QPU execution via Qiskit export.
4. **Analyze Noise & Depth:** Displays candidate pruning in a live Search Tree and a microsecond **Cryo-Clock Decoherence Race** contrasting SWAP bloat against Q-PILOT.
5. **Refine & Self-Heal:** Applies algebraic daisy-chaining, parity-bridge uncomputation, peephole cancellation, and topology-aware layout search. Clicking any coupler or **Zap Wire** breaks links live and triggers real-time autonomous re-routing.

## Verified Results (28 Scenarios · 100% Hardware Valid)
Across 7 missions × 4 topologies (`benchmarks/track08_results.csv`), Q-PILOT achieves **100.0% ideal unitary fidelity** and **48.7% average CNOT reduction**, verified in `vitest` and our public Qiskit Aer notebook (`q_pilot_track08_verify.ipynb`):
- **3-Qubit GHZ (Linear 4Q):** `5 → 2 CNOTs` (`1 → 0 SWAPs`, `-60%`), fidelity **91.73% → 95.95% raw (99.95% ZNE)**.
- **4-Qubit Cat State (Linear 4Q):** `9 → 3 CNOTs` (`2 → 0 SWAPs`, `-66.7%`), **83.88% → 93.67% raw (99.85% ZNE)**.
- **Bloated Circuit Debug:** `6 → 1 CNOT` (`-83.3%`), **89.68% → 98.23% raw (99.99% ZNE)**.

A **Beginner Mode / Quantum Pro** toggle lets newcomers learn effortlessly while experts inspect full quantum telemetry.
