# Q-PILOT · YouTube Demo Video Script (Target: 2 min 40 sec — Under 3-Min Limit)

> **Video Rubric Alignment (40 pts):**
> - **Accuracy (10 pts):** Explains real coupling constraints, `1 SWAP = 3 CNOTs`, $T_1/T_2$ decoherence, ZNE, and unitary verification.
> - **Informativeness (10 pts):** Shows natural-language/Qiskit prompt engineering $\to$ structured hardware optimization.
> - **Instructional Value (10 pts):** Beginner-friendly visuals (`1. AI Video`) + `Beginner Mode` $\to$ `Quantum Pro` toggle.
> - **Production Quality (10 pts):** Clean screen capture of the live 60fps Anime.js + Three.js WebGL app.

---

### 0:00 – 0:25 · Hook & Problem (Screen: `1. AI Video` Tab)
- **Visual:** Open Q-PILOT on `1. AI Video`. Click **Play AI Movie** (let Scene 1 & Scene 3 play briefly or scrub to Chapter 3 *Chip Crash*).
- **Voiceover:**
  > "If you ask an AI or textbook for a 3-qubit quantum circuit, it assumes every qubit connects to every other qubit. On a real superconducting chip, missing wires cause circuits to crash—and classical compilers fix that with `SWAP` gates that add three noisy pulses each. Meet **Q-PILOT**: an interactive 3D learning lab and autonomous AI agent that plans, builds, simulates, and fixes quantum circuits."

### 0:25 – 0:55 · Natural-Language Prompting & 5-Stage Agentic Loop (Screen: `2. 3D Quantum Lab`)
- **Visual:** Click **Jump to 3D Lab**. Show the prompt `"Create a 3-qubit GHZ state optimized for linear hardware connectivity"`. Click through `1. Broken Recipe` $\to$ `2. Musical Chairs` $\to$ `3. AI Shortcut` right on the 3D stage and press **Play Circuit in 3D**.
- **Voiceover:**
  > "In the 3D Quantum Lab, we give the agent a plain-English prompt—or even paste raw Qiskit code. Above the chip, you can see the 3D circuit rails and sweeping laser playhead. First, the textbook draft fails with a red violation between Q0 and Q2. Next, legacy SWAP routing burns 5 noisy CNOT hops. Finally, Q-PILOT's 5-stage loop—Plan, Generate, Simulate, Analyze, and Refine—discovers a zero-SWAP relay shortcut in just 2 CNOTs, verified at 100% ideal unitary fidelity."

### 0:55 – 1:35 · Live Physics Race & Self-Healing Hardware Fault (Screen: `3D Stage` + `Live Decoherence Race`)
- **Visual:** Scroll slightly to show **Live Decoherence Race** and press **Run Live Race**. Then click **Zap Wire** directly on the 3D chip (`Q0–Q1` cuts red!) and watch Q-PILOT re-route live.
- **Voiceover:**
  > "Why does cutting 3 CNOTs matter? In our real-time Cryo-Clock Decoherence Race, qubits fight microsecond $T_1/T_2$ thermal decay. The bloated SWAP circuit bleeds coherence while Q-PILOT finishes fast. Even better—watch what happens if we strike a physical coupler with a cosmic ray using **Zap Wire**. Q-PILOT prunes the broken link in real time and re-routes entanglement around the dead silicon."

### 1:35 – 2:15 · Deep Verification for Experts & Beginners (Screen: `AI Search Brain`, `2D X-Ray & Bloch`, `Quantum Pro` Toggle)
- **Visual:** Click **AI Search Brain & Trace**, then **2D X-Ray & Bloch Inspector** (toggle `X-Ray` on a SWAP), and flip **Beginner Mode $\to$ Quantum Pro** in the header. Briefly show the Qiskit Python exporter modal or the Kaggle `q_pilot_track08_verify.ipynb` notebook.
- **Voiceover:**
  > "Beginners can keep **Beginner Mode** on with live spoken explanations, while researchers can switch to **Quantum Pro** to inspect reduced 3D Bloch spheres, Kraus depolarizing noise, Richardson Zero-Noise Extrapolation, and export verified Qiskit Python—cross-checked across all 28 scenarios in our public Kaggle notebook."

### 2:15 – 2:35 · Wrap-Up & Links
- **Visual:** Return to the 3D Cryo-QPU orbiting smoothly.
- **Voiceover:**
  > "Try breaking wires, testing your own Qiskit code, or playing Beat the AI in the live Vercel link below. Thanks for watching!"
