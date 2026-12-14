import React, { useEffect, useRef, useState } from 'react';
import { animate, createSpring } from 'animejs';
import {
  Bot,
  ChevronDown,
  ChevronUp,
  Database,
  KeyRound,
  Mic,
  Send,
  Sparkles,
  Terminal,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type { RetrievedRagChunk } from '../rag/knowledgeBase';
import {
  runRagWebsiteAssistant,
  type LiveWorkspaceSnapshot,
  type WebsiteControlAction,
} from '../rag/websiteAgent';
import { quantumSound } from '../utils/quantumAudio';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: WebsiteControlAction[];
  chunks?: RetrievedRagChunk[];
  usedCloudLlm?: boolean;
}

interface RagAssistantDrawerProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  snapshot: LiveWorkspaceSnapshot;
  onExecuteActions: (actions: WebsiteControlAction[]) => void;
}

const QUICK_PROMPTS: { label: string; text: string; isAction?: boolean }[] = [
  {
    label: '💡 Explain Qubit, CNOT & SWAP simply',
    text: 'Explain what a qubit, CNOT, and SWAP gate are in simple everyday words',
  },
  {
    label: '⚡ Explode 3D chip on 5Q T-Shape',
    text: 'Switch to T-Shape 5Q chip and explode 3D layers to 90%',
    isAction: true,
  },
  {
    label: '✂️ Cut wire Q0-Q1 & watch AI reroute!',
    text: 'Cut wire Q0-Q1 on the 3D chip and show how the AI adapts',
    isAction: true,
  },
  {
    label: '🔗 Entangle Q0 & Q4 (Parity Bridge)',
    text: 'Switch to T-Shape and entangle Q0 and Q4 into a Bell pair',
    isAction: true,
  },
  {
    label: '🔬 Why do Bloch arrows shrink to 0?',
    text: 'Why do the 3D Bloch sphere arrows shrink to zero during entanglement?',
  },
  {
    label: '🐍 Export IBM Qiskit Python',
    text: 'Open the IBM Qiskit Python code exporter',
    isAction: true,
  },
];

function renderSimpleMarkdown(md: string): React.ReactNode {
  const paragraphs = md.split(/\n\n+/);
  return paragraphs.map((para, pIdx) => {
    // Parse **bold** and *italic* inline segments safely without dangerouslySetInnerHTML
    const tokens = para.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return (
      <p key={pIdx} className={pIdx > 0 ? 'mt-2' : ''}>
        {tokens.map((tok, tIdx) => {
          if (tok.startsWith('**') && tok.endsWith('**')) {
            return (
              <strong key={tIdx} className="font-semibold text-cyan-200">
                {tok.slice(2, -2)}
              </strong>
            );
          }
          if (tok.startsWith('*') && tok.endsWith('*')) {
            return (
              <em key={tIdx} className="text-violet-200">
                {tok.slice(1, -1)}
              </em>
            );
          }
          return <React.Fragment key={tIdx}>{tok}</React.Fragment>;
        })}
      </p>
    );
  });
}

// Browser Web Speech recognition minimal typing
interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const RagAssistantDrawer: React.FC<RagAssistantDrawerProps> = ({
  isOpen,
  onToggleOpen,
  snapshot,
  onExecuteActions,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hi! I am **Q-PILOT AI**—powered by **Hybrid Vector RAG** with **full live control over this website**.\n\nAsk me any quantum question in plain English, OR tell me to **switch chips, explode the 3D hologram, cut hardware wires, compile custom circuits, adjust noise, or export Qiskit Python**!',
    },
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [expandedRagMsgId, setExpandedRagMsgId] = useState<string | null>(null);
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [geminiKey, setGeminiKey] = useState<string>(() => {
    try {
      return window.localStorage.getItem('qpilot_gemini_key') ?? '';
    } catch {
      return '';
    }
  });
  const [isListening, setIsListening] = useState(false);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Global Ctrl+K / Cmd+K shortcut to summon Q-PILOT AI Assistant
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onToggleOpen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onToggleOpen]);

  useEffect(() => {
    if (isOpen && panelRef.current) {
      animate(panelRef.current, {
        translateY: [22, 0],
        opacity: [0, 1],
        scale: [0.96, 1],
        duration: 420,
        ease: createSpring({ stiffness: 240, damping: 18 }),
      });
    }
  }, [isOpen]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const sendQuery = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isThinking) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    const turn = await runRagWebsiteAssistant({
      userMessage: text,
      snapshot,
      geminiApiKey: geminiKey,
    });

    if (turn.actions.length > 0) {
      onExecuteActions(turn.actions);
      quantumSound.playAiSuccessArpeggio();
    } else {
      quantumSound.playEntangleLink();
    }

    const botMsg: ChatMessage = {
      id: `a_${Date.now()}`,
      role: 'assistant',
      content: turn.replyMarkdown,
      actions: turn.actions,
      chunks: turn.retrievedChunks,
      usedCloudLlm: turn.usedCloudLlm,
    };

    setMessages((prev) => [...prev, botMsg]);
    setIsThinking(false);
  };

  const handleVoiceInput = () => {
    const Win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = Win.SpeechRecognition ?? Win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setIsListening(true);

    rec.onresult = (ev) => {
      const spoken = ev.results[0]?.[0]?.transcript ?? '';
      setIsListening(false);
      if (spoken.trim()) {
        void sendQuery(spoken);
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    rec.start();
  };

  const supportsSpeech =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  return (
    <>
      {/* Floating Neon Summon Button (Bottom Right) */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggleOpen}
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2.5 rounded-2xl border border-[#00f0ff]/50 bg-gradient-to-r from-[#0a1224] via-[#12102b] to-[#1a0b1e] px-4 py-3 text-left shadow-[0_12px_40px_rgba(0,0,0,0.8),0_0_26px_rgba(0,240,255,0.32)] transition hover:scale-[1.03] hover:border-[#00f0ff]"
        >
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#00f0ff]/20 text-[#00f0ff]">
            <Bot className="h-5 w-5" />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#00e676] ring-2 ring-[#07080d]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 font-display text-xs font-bold text-white">
              <span>Ask Q-PILOT AI</span>
              <span className="rounded bg-[#ff4b4b]/25 px-1.5 py-0.5 font-mono text-[9px] text-rose-200">
                RAG + CONTROL
              </span>
            </div>
            <div className="font-mono text-[10px] text-cyan-300">
              Controls 3D Chip & Explains Anything (Ctrl+K)
            </div>
          </div>
        </button>
      )}

      {/* Interactive RAG + Website Controller Drawer */}
      {isOpen && (
        <aside
          ref={panelRef}
          aria-label="Q-PILOT RAG AI Assistant"
          className="fixed bottom-3 right-3 z-50 flex h-[min(640px,86vh)] w-[min(430px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-[#00f0ff]/40 bg-[#080b14]/96 shadow-[0_24px_70px_rgba(0,0,0,0.9),0_0_36px_rgba(0,240,255,0.18)] backdrop-blur-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-cyan-950/50 via-slate-950 to-violet-950/40 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#00f0ff]/20 text-[#00f0ff] ring-1 ring-[#00f0ff]/40">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-display text-sm font-bold text-white">
                    Q-PILOT RAG Assistant
                  </h3>
                  <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
                    FULL UI ACCESS
                  </span>
                </div>
                <p className="font-mono text-[10px] text-slate-400">
                  15 Vector Docs + Live QPU State · 11 Control Tools
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowKeyPanel((v) => !v)}
                title="Optional Gemini API Key (works 100% offline without one!)"
                className={`rounded-lg border p-1.5 transition ${
                  geminiKey.trim()
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMessages((prev) => prev.slice(0, 1))}
                title="Clear chat history"
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 transition hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggleOpen}
                title="Minimize assistant"
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Optional Cloud LLM Key Drawer */}
          {showKeyPanel && (
            <div className="border-b border-white/10 bg-slate-950/90 px-4 py-2.5 text-[11px]">
              <div className="font-mono font-semibold text-cyan-300">
                Optional Gemini 2.5 Flash Key (Offline RAG works automatically without key!)
              </div>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => {
                    setGeminiKey(e.target.value);
                    try {
                      window.localStorage.setItem('qpilot_gemini_key', e.target.value);
                    } catch {
                      // ignore storage quota errors
                    }
                  }}
                  placeholder="AIzaSy... (optional)"
                  className="flex-1 rounded-lg border border-white/15 bg-black/60 px-2.5 py-1 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKeyPanel(false)}
                  className="rounded-lg bg-cyan-500/20 px-2.5 py-1 font-mono text-xs text-cyan-200"
                >
                  Save
                </button>
              </div>
            </div>
          )}

          {/* Messages Stream */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {messages.map((m) => {
              const isUser = m.role === 'user';
              const isRagOpen = expandedRagMsgId === m.id;

              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-gradient-to-r from-cyan-500 to-violet-500 font-medium text-slate-950'
                        : 'border border-white/10 bg-slate-900/90 text-slate-200'
                    }`}
                  >
                    {/* Executed Website Control Tool Pills */}
                    {m.actions && m.actions.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1 border-b border-white/10 pb-2">
                        {m.actions.map((act, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-200"
                          >
                            <Wrench className="h-2.5 w-2.5" />
                            {act.label}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Message Body */}
                    <div>{isUser ? m.content : renderSimpleMarkdown(m.content)}</div>

                    {/* Expandable Retrieved RAG Context Citations */}
                    {m.chunks && m.chunks.length > 0 && (
                      <div className="mt-2.5 border-t border-white/10 pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRagMsgId(isRagOpen ? null : m.id)
                          }
                          className="flex w-full items-center justify-between font-mono text-[10px] text-cyan-300/90 hover:text-cyan-200"
                        >
                          <span className="inline-flex items-center gap-1">
                            <Database className="h-3 w-3" />
                            RAG Retrieved ({m.chunks.length} chunks · top{' '}
                            {Math.round((m.chunks[0]?.score ?? 0.9) * 100)}% match)
                            {m.usedCloudLlm ? ' · Gemini' : ' · Local Neural'}
                          </span>
                          {isRagOpen ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>

                        {isRagOpen && (
                          <div className="mt-2 space-y-1.5">
                            {m.chunks.map((c) => (
                              <div
                                key={c.doc.id}
                                className="rounded-lg border border-white/10 bg-black/45 p-2 font-mono text-[10px]"
                              >
                                <div className="flex items-center justify-between text-cyan-200">
                                  <span className="font-bold">
                                    [{c.doc.id}] {c.doc.title}
                                  </span>
                                  <span className="text-emerald-300">
                                    {Math.round(c.score * 100)}%
                                  </span>
                                </div>
                                <div className="mt-0.5 text-[9.5px] text-slate-400">
                                  Category: {c.doc.category} · Matched:{' '}
                                  {c.matchedTerms.join(', ')}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isThinking && (
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/75 px-3 py-2 font-mono text-[11px] text-cyan-300">
                <Sparkles className="h-3.5 w-3.5 animate-spin" />
                Retrieving RAG vectors & executing UI tools…
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Quick 1-Click RAG & Website Control Prompts */}
          <div className="border-t border-white/10 bg-slate-950/85 px-3 py-2">
            <div className="mb-1.5 flex items-center gap-1 font-mono text-[9.5px] text-slate-400 uppercase">
              <Terminal className="h-3 w-3 text-cyan-400" />
              Try 1-Click RAG & Website Control Commands:
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {QUICK_PROMPTS.map((qp, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => void sendQuery(qp.text)}
                  className={`shrink-0 rounded-lg border px-2.5 py-1 text-[10.5px] font-medium transition ${
                    qp.isAction
                      ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                      : 'border-cyan-400/30 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
                  }`}
                >
                  {qp.label}
                </button>
              ))}
            </div>
          </div>

          {/* Input Bar + Voice Mic */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuery(input);
            }}
            className="flex items-center gap-1.5 border-t border-white/10 bg-[#05070e] p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Ask anything or say "Cut wire Q0-Q1", "Explode 3D"...'
              className="flex-1 rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            {supportsSpeech && (
              <button
                type="button"
                onClick={handleVoiceInput}
                title="Voice command"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition ${
                  isListening
                    ? 'animate-pulse border-[#ff4b4b] bg-[#ff4b4b]/25 text-rose-200'
                    : 'border-white/15 bg-white/5 text-slate-300 hover:text-white'
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#00f0ff] to-[#00e676] text-slate-950 transition hover:opacity-95 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
};
