import { useState, useRef, useEffect } from "react";
import { Send, Mic, MicOff, Volume2, Square, Loader2 } from "lucide-react";
import { BubbluAvatar } from "../BubbluAvatar";
import { MarkdownText } from "../MarkdownText";
import { speakAsBubblu, stopBubbluVoice } from "../../lib/voice";
import {
  getMicErrorMessage,
  pickSupportedRecorderMimeType,
  prepareAudioForTranscription,
} from "../../lib/audioRecorder";
import type { AcademyLesson, BubbluMood } from "../../types/cloudverse";

interface TaMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  mood?: BubbluMood;
}

interface ClassroomBubbluPanelProps {
  lesson: AcademyLesson;
  studentBackground: string;
  hintFirstMode: boolean;
  liveContext: {
    timestampSec: number;
    currentSubtitle: string;
    currentAnnotation: string;
    currentChapter: string;
    chapterNarration: string;
  };
  reducedMotion: boolean;
}

const QUICK_TA_QUESTIONS = [
  "Bubblu, explain what the teacher just said in detail.",
  "Why is this concept important in real jobs?",
  "Give me another everyday example.",
  "What should I do in this practical lab?",
];

export function ClassroomBubbluPanel({
  lesson,
  studentBackground,
  hintFirstMode,
  liveContext,
  reducedMotion,
}: ClassroomBubbluPanelProps) {
  const [messages, setMessages] = useState<TaMessage[]>([
    {
      id: "ta-welcome",
      role: "assistant",
      mood: "happy",
      text: `Hiii! I'm sitting right beside you during **${lesson.title}**. Ask me anything — like *"Why does a server need RAM?"* or *"Explain what Dr. Maya just said"* — and I'll walk through a full, clear explanation with examples!`,
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    setMessages([
      {
        id: `ta-welcome-${lesson.id}`,
        role: "assistant",
        mood: "happy",
        text: `Hiii! I'm sitting right beside you during **${lesson.title}**. Tap any quick question below or ask me in your own words — I'll always give you a full, patient explanation!`,
      },
    ]);
    setError(null);
  }, [lesson.id, lesson.title]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  useEffect(() => () => stopBubbluVoice(), []);

  const handleSend = async (promptText?: string) => {
    const q = (promptText ?? input).trim();
    if (!q || sending) return;
    setError(null);
    setInput("");
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: q }]);
    setSending(true);

    try {
      const classroomContext = [
        `Role: Thorough, patient Teaching Assistant sitting beside the CloudVerse classroom video player. Never give one-word answers.`,
        `Lesson: ${lesson.title} (${lesson.moduleTitle}).`,
        `Lesson summary: ${lesson.summary}`,
        `Analogy used in class: ${lesson.analogyTitle} — ${lesson.analogyText}`,
        `Current video position: ${liveContext.currentChapter} at ${liveContext.timestampSec}s.`,
        `Current caption sentence: "${liveContext.currentSubtitle}"`,
        `Full spoken teacher script in this chapter: "${liveContext.chapterNarration.slice(0, 1400)}"`,
        `Key definitions covered: ${lesson.keyTerms.map((k) => `${k.term}: ${k.definition}`).join(" | ")}`,
        `Connected practical lab task: ${lesson.assignment.title} — ${lesson.assignment.instruction}.`,
        `Student background: ${studentBackground}. Hint-first mode: ${hintFirstMode ? "ON" : "OFF"}.`,
      ].join("\n");

      const history = messages.slice(-4).map((m) => ({
        role: m.role,
        content: m.text,
      }));

      const res = await fetch("/api/mentor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: q,
          history,
          context: classroomContext,
        }),
      });
      const data = (await res.json()) as { reply?: string; mood?: BubbluMood; error?: string };
      if (!res.ok || !data.reply) {
        setError(data.error || "Bubblu couldn't respond right now. Please try again!");
        return;
      }
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: data.reply!, mood: data.mood || "happy" },
      ]);
    } catch {
      setError("Network error while reaching Bubblu TA. Try again in a moment.");
    } finally {
      setSending(false);
    }
  };

  const handleToggleMic = async () => {
    setError(null);
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone recording isn't available in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = pickSupportedRecorderMimeType();
      const rec = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      chunksRef.current = [];
      recorderRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const recordedMime = rec.mimeType || preferredMime || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: recordedMime });
        if (blob.size < 200) {
          setError("Recording was too short or silent. Try speaking a bit longer.");
          return;
        }
        setTranscribing(true);
        try {
          const payload = await prepareAudioForTranscription(blob);
          const res = await fetch("/api/mentor/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64: payload.audioBase64,
              mimeType: payload.mimeType,
            }),
          });
          const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
          if (!res.ok) {
            setError(data.error || "Could not transcribe voice right now.");
          } else if (data.text && data.text.trim()) {
            const transcript = data.text.trim();
            setInput((p) => (p ? `${p} ${transcript}` : transcript));
          } else {
            setError("No speech was detected. Try speaking clearly closer to your mic.");
          }
        } catch {
          setError("Could not transcribe voice right now.");
        } finally {
          setTranscribing(false);
        }
      };
      rec.start(250);
      setRecording(true);
    } catch (err) {
      setError(getMicErrorMessage(err));
    }
  };

  const handlePlay = async (m: TaMessage) => {
    if (speakingId === m.id) {
      stopBubbluVoice();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(m.id);
    await speakAsBubblu(m.text, { speaker: "bubblu" });
    setSpeakingId(null);
  };

  return (
    <div className="flex flex-col h-[540px]">
      <div className="pb-3 border-b border-[#1F2847] flex items-center gap-2.5">
        <BubbluAvatar mood="happy" size="sm" animate={!reducedMotion} />
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-white">Bubblu Teaching Assistant</p>
          <p className="text-[11px] text-[#7DD3FC] truncate">Watching: {liveContext.currentChapter}</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1">
        {messages.map((m) => {
          const isUser = m.role === "user";
          return (
            <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[92%] rounded-xl px-3 py-2 text-[12.5px] leading-relaxed ${
                  isUser
                    ? "bg-[#8B5CF6] text-white"
                    : "bg-[#141B34] border border-[#242E52] text-[#E2E8F0]"
                }`}
              >
                {isUser ? m.text : <MarkdownText content={m.text} />}
                {!isUser && (
                  <button
                    type="button"
                    onClick={() => handlePlay(m)}
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-[#7DD3FC] hover:text-white"
                  >
                    {speakingId === m.id ? <Square className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    {speakingId === m.id ? "Stop" : "Listen"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {sending && (
          <div className="inline-flex items-center gap-2 rounded-xl bg-[#141B34] border border-[#242E52] px-3 py-2 text-[12px] text-[#CBD5E1]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A78BFA]" />
            Thinking with lesson context...
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-1.5 pb-2.5 border-t border-[#1F2847] pt-2.5">
        {QUICK_TA_QUESTIONS.slice(0, 4).map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => handleSend(q)}
            disabled={sending}
            className="text-left text-[11px] px-2.5 py-1 rounded-lg bg-[#0B0F1F] hover:bg-[#192344] border border-[#1F2847] text-[#CBD5E1] hover:text-white transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      {error && <p className="text-[11.5px] text-[#FDA4AF] pb-1.5">{error}</p>}

      {/* Composer */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleToggleMic}
          disabled={transcribing}
          title={recording ? "Stop recording" : "Ask using voice"}
          className={`p-2 rounded-xl border shrink-0 ${
            recording
              ? "bg-[#3A1624] border-[#FB7185] text-[#FDA4AF]"
              : "bg-[#141B34] border-[#242E52] text-[#94A3B8] hover:text-[#7DD3FC]"
          }`}
        >
          {transcribing ? <Loader2 className="w-4 h-4 animate-spin" /> : recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="Ask Bubblu about this lesson..."
          className="flex-1 min-w-0 rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[12.5px] text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => handleSend()}
          disabled={sending || !input.trim()}
          className="p-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-45 text-white shrink-0"
          aria-label="Send question"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
