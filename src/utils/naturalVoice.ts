export interface VoiceOption {
  id: string;
  label: string;
  voice: SpeechSynthesisVoice;
  score: number;
}

const PREFERRED_VOICE_PATTERNS: [RegExp, number][] = [
  [/microsoft\s+aria\s+online.*natural/i, 260],
  [/aria.*natural|aria.*online/i, 230],
  [/google\s+uk\s+english\s+female/i, 225],
  [/google\s+us\s+english/i, 215],
  [/ava.*natural|jenny.*natural|emma.*natural|sonia.*natural/i, 200],
  [/samantha|karen|serena|moira/i, 190],
  [/natural|neural/i, 160],
  [/online/i, 130],
  [/google/i, 120],
  [/daniel|tessa|fiona/i, 100],
  [/english/i, 35],
];

const PENALTY_PATTERNS: RegExp[] = [/david|mark|zira|george|hazel|espeak|robot|compact/i];

function scoreVoice(v: SpeechSynthesisVoice): number {
  let score = v.lang.toLowerCase().startsWith('en') ? 25 : 0;
  for (const [re, pts] of PREFERRED_VOICE_PATTERNS) {
    if (re.test(v.name)) score += pts;
  }
  for (const pen of PENALTY_PATTERNS) {
    if (pen.test(v.name) && !/online|natural|neural|aria|google/i.test(v.name)) {
      score -= 40;
    }
  }
  if (!v.localService && v.lang.toLowerCase().startsWith('en')) {
    score += 25;
  }
  return score;
}

export function getRankedEnglishVoices(): VoiceOption[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const raw = window.speechSynthesis.getVoices();
  const english = raw.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = english.length > 0 ? english : raw;

  return pool
    .map((v) => ({
      id: `${v.name}::${v.lang}`,
      label: v.name,
      voice: v,
      score: scoreVoice(v),
    }))
    .sort((a, b) => b.score - a.score);
}

export function getPreferredNaturalVoice(): SpeechSynthesisVoice | undefined {
  const ranked = getRankedEnglishVoices();
  return ranked[0]?.voice;
}

export function stopNaturalSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Speaks narration smoothly using the best soft/natural voice available in the user's browser
 * (Chrome Google voices, Edge Aria Natural, macOS Samantha, etc.) and invokes `onDone` after the final clause.
 */
export function speakNaturally(
  text: string,
  options?: {
    rate?: number;
    pitch?: number;
    volume?: number;
    onDone?: () => void;
  }
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  const chosen = getPreferredNaturalVoice();

  const clauses = text
    .split(/(?<=[.!?—])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (clauses.length === 0) {
    options?.onDone?.();
    return;
  }

  clauses.forEach((clause, idx) => {
    const utter = new SpeechSynthesisUtterance(clause);
    if (chosen) utter.voice = chosen;
    utter.rate = options?.rate ?? 0.95;
    utter.pitch = options?.pitch ?? 0.98;
    utter.volume = options?.volume ?? 0.88;
    if (idx === clauses.length - 1 && options?.onDone) {
      utter.onend = () => options.onDone?.();
    }
    window.speechSynthesis.speak(utter);
  });
}
