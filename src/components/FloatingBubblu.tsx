import { useEffect, useMemo, useRef, useState } from "react";
import {
  Volume2,
  Square,
  X,
  Send,
  Loader2,
  RotateCcw,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { BubbluAvatar } from "./BubbluAvatar";
import { MarkdownText } from "./MarkdownText";
import { speakAsBubblu, stopBubbluVoice } from "../lib/voice";
import type { BubbluMood, LabBubbluContext, NavSection } from "../types/cloudverse";

interface FloatingBubbluProps {
  mood: BubbluMood;
  message: string;
  voiceEnabled: boolean;
  activeSection: NavSection;
  studentBackground: string;
  hintFirstMode: boolean;
  labContext?: LabBubbluContext | null;
  onNavigate: (section: NavSection) => void;
  onQuickPrompt?: (prompt: string) => void;
  animate: boolean;
}

interface QuickMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mood?: BubbluMood;
}

const REQUEST_TIMEOUT_MS = 20000;

function formatLabContextForPrompt(ctx: LabBubbluContext, studentBackground: string, hintFirstMode: boolean): string {
  const lines: string[] = [
    `Active area: Virtual Cloud Lab — ${ctx.tab}`,
    `Learner background: ${studentBackground || "Beginner"}`,
    `Hint-first preference: ${hintFirstMode ? "Helpful hints first, while directly explaining concepts when asked 'why'." : "Direct answers"}`,
  ];

  if (ctx.workshopMode) {
    const modeLabel =
      ctx.workshopMode === "demo"
        ? "Watch the Demo (guided narrated walkthrough)"
        : ctx.workshopMode === "practice"
        ? "Practice with Guidance"
        : "Job-Style Challenge (independent assessment)";
    lines.push(`Workshop mode: ${modeLabel}`);
  }
  if (ctx.stepTitle) {
    const stepPrefix = ctx.stepNumber && ctx.totalSteps ? `Step ${ctx.stepNumber} of ${ctx.totalSteps}` : "Current step";
    lines.push(`${stepPrefix}: ${ctx.stepTitle}`);
  }
  if (ctx.stepInstruction) {
    lines.push(`Current step instruction/caption: ${ctx.stepInstruction}`);
  }
  if (ctx.draftConfig) {
    const d = ctx.draftConfig;
    lines.push(
      `Current VM draft settings: Name="${d.name || "(not set yet)"}", OS=${d.os}, CPU=${d.cpu} vCPU, RAM=${d.ramGb} GB, Storage=${d.storageGb} GB SSD`
    );
  }
  if (ctx.instanceSummary) {
    lines.push(`Simulated instances right now: ${ctx.instanceSummary}`);
  }
  if (typeof ctx.bucketCount === "number" || typeof ctx.networkCount === "number") {
    lines.push(
      `Lab resources: ${ctx.serverCount ?? 0} server(s), ${ctx.bucketCount ?? 0} bucket(s), ${ctx.networkCount ?? 0} network(s)`
    );
  }
  return lines.join("\n");
}

function getContextChips(activeSection: NavSection, labContext?: LabBubbluContext | null): string[] {
  if (activeSection === "lab" && labContext) {
    const stepText = `${labContext.stepTitle || ""} ${labContext.stepInstruction || ""}`.toLowerCase();
    if (stepText.includes("cpu")) {
      return [
        "Why should I select 2 vCPU instead of 1 vCPU?",
        "What does vCPU mean in simple words?",
        "How does CPU choice change monthly cost?",
      ];
    }
    if (stepText.includes("ram") || stepText.includes("memory")) {
      return [
        "Why pick 4 GB RAM instead of 1 GB?",
        "What happens if a VM runs out of RAM?",
      ];
    }
    if (stepText.includes("storage") || stepText.includes("ssd")) {
      return [
        "Why does storage stay billed when stopped?",
        "Is 50 GB SSD enough for Linux?",
      ];
    }
    if (stepText.includes("stop")) {
      return [
        "Why should I stop a VM when done testing?",
        "Will stopping delete my saved files?",
      ];
    }
    if (stepText.includes("inspect")) {
      return [
        "What should I check when inspecting a VM?",
        "What is a private IP address?",
      ];
    }
    if (stepText.includes("ubuntu") || stepText.includes("operating")) {
      return [
        "Why is Ubuntu Linux popular in the cloud?",
        "Can I switch OS later easily?",
      ];
    }
    return [
      "Why should I select 2 vCPU instead of 1 vCPU?",
      "Explain this current step simply",
      "What should I check before launching?",
    ];
  }

  return [
    "Explain this page simply",
    "Give me a 1-minute fun analogy",
    "Oopsie! I'm stuck, help me",
  ];
}

export function FloatingBubblu({
  mood,
  message,
  voiceEnabled,
  activeSection,
  studentBackground,
  hintFirstMode,
  labContext,
  animate,
}: FloatingBubbluProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<QuickMessage[]>([
    {
      id: "bubblu-init",
      role: "assistant",
      mood,
      content: message,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);
  const [activeMood, setActiveMood] = useState<BubbluMood>(mood);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
      stopBubbluVoice();
    };
  }, []);

  // Update the initial welcome line if the learner hasn't started chatting yet
  useEffect(() => {
    setActiveMood(mood);
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === "bubblu-init") {
        return [{ id: "bubblu-init", role: "assistant", mood, content: message }];
      }
      return prev;
    });
  }, [message, mood]);

  // Auto-scroll smoothly when messages or loading state change
  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [open, messages.length, loading, errorMsg]);

  const contextChips = useMemo(
    () => getContextChips(activeSection, labContext),
    [activeSection, labContext]
  );

  const contextBadgeText = useMemo(() => {
    if (activeSection !== "lab" || !labContext) return null;
    const modeTag =
      labContext.workshopMode === "demo"
        ? "Demo"
        : labContext.workshopMode === "practice"
        ? "Practice"
        : labContext.workshopMode === "challenge"
        ? "Challenge"
        : labContext.tab;
    const stepTag =
      labContext.stepNumber && labContext.totalSteps
        ? `Step ${labContext.stepNumber}/${labContext.totalSteps}`
        : labContext.stepTitle || "";
    const cpuTag = labContext.draftConfig ? `${labContext.draftConfig.cpu} vCPU · ${labContext.draftConfig.ramGb} GB` : "";
    return [modeTag, stepTag, cpuTag].filter(Boolean).join(" · ");
  }, [activeSection, labContext]);

  const sendQuestion = async (rawQuestion: string, isRetry = false) => {
    const question = rawQuestion.trim();
    if (!question) return;

    // Cancel any previous hanging request cleanly
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    setErrorMsg(null);
    setFailedQuestion(null);
    setLoading(true);
    setActiveMood("thinking");
    if (!isRetry) {
      setInput("");
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: "user", content: question },
      ]);
    }

    try {
      const contextStr =
        activeSection === "lab" && labContext
          ? formatLabContextForPrompt(labContext, studentBackground, hintFirstMode)
          : `Active area: ${activeSection}\nLearner background: ${studentBackground || "Beginner"}\nAnswer directly right inside this popup panel without telling the learner to switch pages.`;

      // Send only the last 4 concise turns to keep requests lightweight and fast
      const historyPayload = messages
        .filter((m) => m.id !== "bubblu-init")
        .slice(-4)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, 450),
        }));

      const res = await fetch("/api/mentor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: question,
          history: historyPayload,
          context: contextStr,
          mode: "lab-quick",
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        mood?: BubbluMood;
        error?: string;
      };

      if (!mountedRef.current || controller.signal.aborted) return;

      if (!res.ok || !data.reply) {
        setErrorMsg(data.error || "Bubblu couldn't answer right now. Please tap Retry.");
        setFailedQuestion(question);
        setActiveMood("helping");
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          mood: data.mood || "happy",
          content: data.reply!,
        },
      ]);
      setActiveMood(data.mood || "happy");
    } catch (err) {
      if (!mountedRef.current) return;
      const isAbort = err instanceof DOMException && err.name === "AbortError";
      setErrorMsg(
        isAbort
          ? "That request timed out. Tap Retry to ask Bubblu again."
          : "Network issue while reaching Bubblu. Tap Retry to try again."
      );
      setFailedQuestion(question);
      setActiveMood("helping");
    } finally {
      window.clearTimeout(timeoutId);
      if (mountedRef.current && abortRef.current === controller) {
        setLoading(false);
        abortRef.current = null;
      }
    }
  };

  const handleToggleVoice = async (msgId: string, text: string) => {
    if (speakingId === msgId) {
      stopBubbluVoice();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(msgId);
    await speakAsBubblu(text, { speaker: "bubblu" });
    if (mountedRef.current) setSpeakingId(null);
  };

  const handleClose = () => {
    stopBubbluVoice();
    setSpeakingId(null);
    setOpen(false);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="Ask Bubblu chat panel"
          className="cv-glass w-[calc(100vw-2rem)] sm:w-[390px] max-h-[75vh] sm:max-h-[560px] flex flex-col rounded-2xl border border-[#A78BFA]/30 shadow-[0_24px_70px_rgba(0,0,0,0.75)] overflow-hidden animate-fade-up"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-[#1F2847] bg-[#0C1124]/90 flex items-start justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <BubbluAvatar mood={activeMood} size="sm" animate={animate} />
              <div className="min-w-0">
                <p className="font-display text-sm font-semibold text-white">Ask Bubblu</p>
                <p className="text-[11.5px] text-[#7DD3FC] truncate">
                  {contextBadgeText || "In-place cloud tutor"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Bubblu panel"
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/5 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Live Lab Settings Strip (shown in Virtual Lab so learner sees Bubblu knows their step) */}
          {activeSection === "lab" && labContext?.stepTitle && (
            <div className="px-4 py-2 bg-[#121936]/90 border-b border-[#1F2847] flex items-center gap-2 text-[11.5px] text-[#CBD5E1] shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
              <span className="truncate">
                Watching: <strong className="text-white">{labContext.stepTitle}</strong>
              </span>
            </div>
          )}

          {/* Messages Thread */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-[#090D1D]/85">
            {messages.map((m) => {
              const isUser = m.role === "user";
              return (
                <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      isUser
                        ? "bg-[#8B5CF6] text-white rounded-br-sm"
                        : "bg-[#121933] border border-[#242E52] text-[#E2E8F0] rounded-bl-sm"
                    }`}
                  >
                    {isUser ? m.content : <MarkdownText content={m.content} />}
                    {!isUser && voiceEnabled && m.id !== "bubblu-init" && (
                      <button
                        type="button"
                        onClick={() => void handleToggleVoice(m.id, m.content)}
                        className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#7DD3FC] hover:text-white transition-colors"
                      >
                        {speakingId === m.id ? <Square className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                        {speakingId === m.id ? "Stop voice" : "Hear answer"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm bg-[#121933] border border-[#242E52] px-3.5 py-2.5 text-[12.5px] text-[#CBD5E1]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#A78BFA]" />
                  <span>Bubblu is answering{activeSection === "lab" ? " with your lab settings..." : "..."}</span>
                </div>
              </div>
            )}

            {errorMsg && failedQuestion && (
              <div className="rounded-xl bg-[#2A1920] border border-[#F87171]/40 px-3.5 py-2.5 space-y-2">
                <div className="flex items-start gap-2 text-[12px] text-[#FECACA]">
                  <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void sendQuestion(failedQuestion, true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white text-[12px] font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retry
                </button>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Context Quick Prompts */}
          <div className="px-3.5 py-2 border-t border-[#1F2847] bg-[#0C1124]/90 flex flex-wrap gap-1.5 shrink-0">
            {contextChips.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => void sendQuestion(prompt)}
                className="text-left px-2.5 py-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E2749] disabled:opacity-50 border border-[#242E52] text-[11.5px] text-[#CBD5E1] hover:text-white transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Inline Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="px-3.5 py-3 border-t border-[#1F2847] bg-[#0C1124] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              placeholder={
                activeSection === "lab"
                  ? "Ask about this step or VM setting..."
                  : "Ask Bubblu anything..."
              }
              aria-label="Ask Bubblu a question"
              className="flex-1 min-w-0 rounded-xl bg-[#070A16] border border-[#242E52] px-3 py-2 text-[13px] text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send question to Bubblu"
              className="p-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-45 text-white shrink-0 transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open Bubblu companion"
        className="group relative flex items-center gap-2.5 rounded-full pl-1.5 pr-4 py-1.5 bg-[#121830] hover:bg-[#182040] border border-[#A78BFA]/35 shadow-[0_12px_36px_rgba(15,23,42,0.7),0_0_24px_rgba(167,139,250,0.22)] transition-all"
      >
        <BubbluAvatar mood={activeMood} size="sm" animate={animate} />
        <span className="text-[13px] font-semibold text-white whitespace-nowrap">
          Ask Bubblu
        </span>
      </button>
    </div>
  );
}
