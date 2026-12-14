// Zero-dependency WebAudio Quantum Sonification Synthesizer
// Lets learners & judges literally HEAR superposition chords, 3-hit SWAP thuds, crashes, and clean AI relays!

class QuantumSoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    durationSec: number,
    opts?: {
      type?: OscillatorType;
      delaySec?: number;
      gain?: number;
      slideToFreq?: number;
    }
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + (opts?.delaySec ?? 0);
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = opts?.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (opts?.slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(opts.slideToFreq, start + durationSec);
    }

    const peak = opts?.gain ?? 0.08;
    gainNode.gain.setValueAtTime(0.0001, start);
    gainNode.gain.exponentialRampToValueAtTime(peak, start + 0.015);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  }

  /** Pure dual-frequency harmonic chord representing |0> + |1> superposition */
  playSuperposition() {
    this.tone(440, 0.32, { type: 'sine', gain: 0.07 });
    this.tone(659.25, 0.36, { type: 'triangle', gain: 0.05, delaySec: 0.02 });
  }

  /** Snap sound when measuring / catching a spinning qubit */
  playMeasureSnap(resultBit: 0 | 1) {
    this.tone(resultBit === 1 ? 784 : 523.25, 0.16, {
      type: 'triangle',
      gain: 0.08,
    });
  }

  /** Entanglement phase-lock chime */
  playEntangleLink() {
    this.tone(523.25, 0.22, { type: 'sine', gain: 0.065 });
    this.tone(783.99, 0.28, { type: 'sine', gain: 0.065, delaySec: 0.06 });
  }

  /** Hardware missing-wire coupling crash buzz */
  playCrashBuzz() {
    this.tone(155, 0.28, {
      type: 'sawtooth',
      gain: 0.075,
      slideToFreq: 78,
    });
  }

  /** Three heavy percussive thuds demonstrating 1 SWAP = 3 CNOT pulses! */
  playSwapThreeHits() {
    this.tone(190, 0.12, { type: 'triangle', gain: 0.09, delaySec: 0 });
    this.tone(175, 0.12, { type: 'triangle', gain: 0.09, delaySec: 0.15 });
    this.tone(160, 0.15, { type: 'triangle', gain: 0.09, delaySec: 0.3 });
  }

  /** Ascending crystal pentatonic arpeggio for AI Zero-SWAP optimization & 3-star wins */
  playAiSuccessArpeggio() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.24, {
        type: 'sine',
        gain: 0.065,
        delaySec: idx * 0.07,
      });
    });
  }
}

export const quantumSound = new QuantumSoundEngine();
