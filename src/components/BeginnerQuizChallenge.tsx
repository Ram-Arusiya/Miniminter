import React, { useEffect, useRef, useState } from 'react';
import { animate, createSpring } from 'animejs';
import { Award, CheckCircle2 } from 'lucide-react';
import { quantumSound } from '../utils/quantumAudio';

interface QuizItem {
  q: string;
  options: string[];
  correctIdx: number;
  explain: string;
}

const QUIZ_ITEMS: QuizItem[] = [
  {
    q: '1. When 3 qubits are linked in a GHZ state and you catch (measure) them, what do you always see?',
    options: [
      'Random mismatches like 0·1·0',
      'All three match together: either 0·0·0 or 1·1·1!',
      'They turn off completely',
    ],
    correctIdx: 1,
    explain: 'Spot on! Entangled GHZ triplets share one combined fate—always 000 or 111.',
  },
  {
    q: '2. Why does a direct CNOT(Q0, Q2) crash on a Linear 4-Qubit quantum chip?',
    options: [
      'Because Q0 only has a physical wire to Q1—there is no wire straight from Q0 to Q2!',
      'Because Q2 cannot hold 0 or 1',
      'Because quantum chips only allow 1 qubit',
    ],
    correctIdx: 0,
    explain: 'Exactly! Superconducting qubits are only wired to immediate neighbors on silicon.',
  },
  {
    q: '3. Why does Q-PILOT’s AI Baton-Relay beat a standard SWAP gate?',
    options: [
      'SWAP gates are free and noiseless',
      '1 SWAP costs 3 noisy CNOT pulses, whereas the AI relays entanglement through Q1 with 0 SWAPs!',
      'The AI deletes Q2 from the circuit',
    ],
    correctIdx: 1,
    explain: 'Bingo! Skipping 1 SWAP saves 3 noisy hardware pulses—cutting noise by 60%!',
  },
];

export const BeginnerQuizChallenge: React.FC = () => {
  const [answers, setAnswers] = useState<(number | null)[]>([null, null, null]);
  const badgeRef = useRef<HTMLDivElement | null>(null);

  const correctCount = answers.reduce<number>(
    (acc, ans, idx) => acc + (ans === QUIZ_ITEMS[idx]!.correctIdx ? 1 : 0),
    0
  );
  const allCorrect = correctCount === QUIZ_ITEMS.length;

  useEffect(() => {
    if (allCorrect && badgeRef.current) {
      quantumSound.playAiSuccessArpeggio();
      animate(badgeRef.current, {
        scale: [0.85, 1.05, 1],
        opacity: [0, 1],
        ease: createSpring({ stiffness: 230, damping: 13 }),
      });
    }
  }, [allCorrect]);

  const pickAnswer = (qIdx: number, optIdx: number) => {
    const isRight = optIdx === QUIZ_ITEMS[qIdx]!.correctIdx;
    if (isRight) quantumSound.playEntangleLink();
    else quantumSound.playCrashBuzz();

    setAnswers((prev) => prev.map((v, i) => (i === qIdx ? optIdx : v)));
  };

  return (
    <section className="anime-blueprint-card anime-crosshairs rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded-md bg-amber-500/20 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
            20-SECOND CONCEPT CHECK · PROVE YOU GOT IT!
          </span>
          <h3 className="font-display mt-2 text-xl font-bold text-white sm:text-2xl">
            Quick 3-Click Check ({correctCount}/3 Mastered)
          </h3>
        </div>

        {allCorrect && (
          <div
            ref={badgeRef}
            className="inline-flex items-center gap-2 rounded-2xl border border-emerald-400/50 bg-emerald-500/20 px-4 py-2 font-display text-xs font-bold text-emerald-200 shadow-[0_0_24px_rgba(0,230,118,0.3)]"
          >
            <Award className="h-5 w-5 text-amber-300" />
            CERTIFIED QUANTUM AGENT EXPLORER ★
          </div>
        )}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {QUIZ_ITEMS.map((item, qIdx) => {
          const picked = answers[qIdx];
          const isSolved = picked === item.correctIdx;

          return (
            <div
              key={qIdx}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#06080f] p-4"
            >
              <div>
                <p className="font-display text-xs font-bold leading-relaxed text-white sm:text-sm">
                  {item.q}
                </p>

                <div className="mt-3 space-y-2">
                  {item.options.map((opt, optIdx) => {
                    const selectedThis = picked === optIdx;
                    const rightOpt = optIdx === item.correctIdx;

                    let cls =
                      'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white';
                    if (selectedThis && rightOpt) {
                      cls = 'border-emerald-400 bg-emerald-500/20 text-emerald-100';
                    } else if (selectedThis && !rightOpt) {
                      cls = 'border-rose-400 bg-rose-500/20 text-rose-200';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => pickAnswer(qIdx, optIdx)}
                        className={`w-full rounded-xl border px-3 py-2 text-left text-xs transition ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {isSolved && (
                <div className="mt-3 flex items-start gap-1.5 rounded-lg bg-emerald-500/10 p-2 text-[11px] text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>{item.explain}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
