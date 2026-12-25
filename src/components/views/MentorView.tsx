import { useState, useRef, useEffect } from "react";
import {
  Send,
  Mic,
  MicOff,
  ImagePlus,
  X,
  Volume2,
  Square,
  Trash2,
  AlertCircle,
  Loader2,
  Lightbulb,
} from "lucide-react";
import { BubbluAvatar } from "../BubbluAvatar";
import { MarkdownText } from "../MarkdownText";
import { speakAsBubblu, stopBubbluVoice } from "../../lib/voice";
import {
  getMicErrorMessage,
  pickSupportedRecorderMimeType,
  prepareAudioForTranscription,
} from "../../lib/audioRecorder";
import type { BubbluMood, ChatMessage, UserProgressState } from "../../types/cloudverse";

interface MentorViewProps {
  state: UserProgressState;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
  onAddMessage: (msg: ChatMessage, awardXp?: number) => void;
  onClearChat: () => void;
  onMoodChange: (mood: BubbluMood, message?: string) => void;
  onToggleHintFirst: () => void;
}

const STARTER_PROMPTS = [
  "Explain cloud computing using a kitchen analogy",
  "I'm a B.Com student — which cloud job fits me best?",
  "Draw a simple flow diagram of how HTTPS works",
  "Show me a super simple Dockerfile with explanations",
];

export function MentorView({
  state,
  pendingPrompt,
  onConsumePendingPrompt,
  onAddMessage,
  onClearChat,
  onMoodChange,
  onToggleHintFirst,
}: MentorViewProps) {
  const [input, setInput] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mood, setMood] = useState<BubbluMood>("happy");
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(state.settings.bubbluVoiceEnabled);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state.chatMessages.length, sending]);

  useEffect(() => {
    if (pendingPrompt) {
      setInput(pendingPrompt);
      onConsumePendingPrompt();
    }
  }, [pendingPrompt, onConsumePendingPrompt]);

  useEffect(() => {
    return () => {
      stopBubbluVoice();
    };
  }, []);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError("Oopsie! That image is a bit large. Please pick a screenshot under 4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageDataUrl(reader.result);
        setImageName(file.name);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleToggleRecording = async () => {
    setError(null);
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone recording isn't available in this browser. You can type your question instead!");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = pickSupportedRecorderMimeType();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const recordedMime = recorder.mimeType || preferredMime || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: recordedMime });
        if (blob.size < 200) {
          setError("Recording was too short or silent. Hold the mic for a moment and try again.");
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
            setError(data.error || "Couldn't transcribe audio right now. Try recording again or type your question.");
          } else if (data.text && data.text.trim()) {
            const transcript = data.text.trim();
            setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
          } else {
            setError("No speech was detected in that recording. Try speaking clearly closer to your mic.");
          }
        } catch {
          setError("Could not reach voice transcription. Please try again or type your question.");
        } finally {
          setTranscribing(false);
        }
      };

      recorder.start(250);
      setRecording(true);
    } catch (err) {
      setError(getMicErrorMessage(err));
    }
  };

  const handlePlayMessage = async (msg: ChatMessage) => {
    if (speakingMsgId === msg.id) {
      stopBubbluVoice();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msg.id);
    await speakAsBubblu(msg.content);
    setSpeakingMsgId(null);
  };

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if ((!text && !imageDataUrl) || sending) return;

    setError(null);
    const attachedImage = imageDataUrl;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text || "Please explain this screenshot gently!",
      imagePreview: attachedImage || undefined,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    onAddMessage(userMsg, 15);
    setInput("");
    setImageDataUrl(null);
    setImageName(null);
    setSending(true);
    setMood("thinking");
    onMoodChange("thinking", "Ooh, good question! Let me think softly...");

    try {
      const history = state.chatMessages.slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/mentor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          imageDataUrl: attachedImage || undefined,
          history,
          context: `Student background: ${state.studentBackground}. Goal: ${state.studentGoal}. Completed ${state.completedLessonIds.length} lessons and ${state.completedLabIds.length} practical labs. Currently viewing ${state.activeLessonId}. Hint-first mode: ${state.settings.hintFirstMode ? "ON (give a gentle guiding hint before giving the full answer or code fix)" : "OFF (feel free to give a clear direct explanation)"}.`,
        }),
      });

      const data = (await res.json()) as { reply?: string; mood?: BubbluMood; error?: string };

      if (!res.ok || !data.reply) {
        const msg = data.error || "Bubblu couldn't connect to Gemini right now. Please try again.";
        setError(msg);
        setMood("helping");
        onMoodChange("helping", "Oopsie! Let's check the connection and try again!");
        return;
      }

      const nextMood = data.mood || "happy";
      const replyMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        mood: nextMood,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      onAddMessage(replyMsg, 0);
      setMood(nextMood);
      onMoodChange(nextMood, nextMood === "cheering" ? "Yayyy! Glad that clicked!" : "Ask me anytime — zero silly questions!");

      if (autoSpeak) {
        setSpeakingMsgId(replyMsg.id);
        speakAsBubblu(replyMsg.content).finally(() => setSpeakingMsgId((curr) => (curr === replyMsg.id ? null : curr)));
      }
    } catch {
      setError("Network error while reaching Bubblu. Please check your connection and retry.");
      setMood("helping");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-116px)] min-h-[540px] max-h-[860px] animate-fade-up gap-4">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <BubbluAvatar mood={mood} size="md" animate={!state.settings.reducedMotion} />
          <div>
            <h1 className="font-display text-2xl font-bold text-white leading-tight">Bubblu AI Mentor</h1>
            <p className="text-[13px] text-[#94A3B8]">
              Ask with text or voice · Upload error screenshots · Zero judgment, beginner-friendly explanations
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleHintFirst}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-medium transition-colors whitespace-nowrap ${
              state.settings.hintFirstMode
                ? "bg-[#221A40] border-[#A78BFA]/45 text-[#C4B5FD]"
                : "bg-[#0E1326] border-[#1F2847] text-[#94A3B8] hover:text-white"
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            Hint First: {state.settings.hintFirstMode ? "On" : "Off"}
          </button>
          <button
            type="button"
            onClick={() => {
              stopBubbluVoice();
              setSpeakingMsgId(null);
              setAutoSpeak((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-medium transition-colors whitespace-nowrap ${
              autoSpeak
                ? "bg-[#192344] border-[#38BDF8]/45 text-[#7DD3FC]"
                : "bg-[#0E1326] border-[#1F2847] text-[#94A3B8] hover:text-white"
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            Auto-Voice: {autoSpeak ? "On" : "Off"}
          </button>
          <button
            type="button"
            onClick={() => {
              stopBubbluVoice();
              onClearChat();
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1326] hover:bg-[#19203D] border border-[#1F2847] text-[12px] text-[#94A3B8] hover:text-white transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Chat
          </button>
        </div>
      </div>

      {/* Chat Stream */}
      <div className="flex-1 overflow-y-auto rounded-2xl bg-[#0E1326] border border-[#1F2847] p-4 sm:p-6 space-y-5">
        {state.chatMessages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div key={msg.id} className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
              {!isUser && <BubbluAvatar mood={msg.mood || "happy"} size="sm" animate={false} />}
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 ${
                  isUser
                    ? "bg-[#8B5CF6] text-white"
                    : "bg-[#141B34] border border-[#242E52] text-[#E2E8F0]"
                }`}
              >
                {msg.imagePreview && (
                  <img
                    src={msg.imagePreview}
                    alt="Uploaded screenshot"
                    className="mb-2.5 max-h-48 rounded-xl border border-white/15 object-contain"
                  />
                )}
                {isUser ? (
                  <p className="text-[14px] leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <MarkdownText content={msg.content} />
                )}
                <div className={`mt-2 flex items-center gap-3 text-[11px] ${isUser ? "text-white/75 justify-end" : "text-[#94A3B8]"}`}>
                  <span>{msg.timestamp}</span>
                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => handlePlayMessage(msg)}
                      className="inline-flex items-center gap-1 text-[#7DD3FC] hover:text-white transition-colors"
                    >
                      {speakingMsgId === msg.id ? <Square className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                      {speakingMsgId === msg.id ? "Stop" : "Listen"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex items-start gap-3">
            <BubbluAvatar mood="thinking" size="sm" animate={!state.settings.reducedMotion} />
            <div className="rounded-2xl bg-[#141B34] border border-[#242E52] px-4 py-3 inline-flex items-center gap-2 text-[13.5px] text-[#CBD5E1]">
              <Loader2 className="w-4 h-4 animate-spin text-[#A78BFA]" />
              Bubblu is floating up a simple answer...
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Starter Prompt Strip */}
      {state.chatMessages.length <= 2 && (
        <div className="flex flex-wrap gap-2">
          {STARTER_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => handleSend(p)}
              disabled={sending}
              className="px-3 py-1.5 rounded-xl bg-[#0E1326] hover:bg-[#161E3D] border border-[#1F2847] text-[12.5px] text-[#CBD5E1] hover:text-white transition-colors"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="rounded-xl bg-[#2B1420] border border-[#FB7185]/45 px-4 py-2.5 flex items-start gap-2.5 text-[13px] text-[#FECDD3]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FB7185]" />
          <span>{error}</span>
        </div>
      )}

      {/* Composer */}
      <div className="rounded-2xl bg-[#0E1326] border border-[#242E52] p-3 space-y-2.5">
        {imageDataUrl && (
          <div className="flex items-center gap-3 px-2">
            <img src={imageDataUrl} alt="Screenshot preview" className="w-12 h-12 rounded-lg object-cover border border-[#2E3A66]" />
            <span className="text-[12.5px] text-[#CBD5E1] truncate flex-1">{imageName || "Attached screenshot"}</span>
            <button
              type="button"
              onClick={() => {
                setImageDataUrl(null);
                setImageName(null);
              }}
              aria-label="Remove screenshot"
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-2">
          <label
            className="p-2.5 rounded-xl bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer transition-colors shrink-0"
            title="Upload error screenshot"
          >
            <ImagePlus className="w-5 h-5" />
            <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
          </label>

          <button
            type="button"
            onClick={handleToggleRecording}
            disabled={transcribing}
            title={recording ? "Stop voice recording" : "Ask using your voice"}
            className={`p-2.5 rounded-xl border transition-colors shrink-0 ${
              recording
                ? "bg-[#3A1624] border-[#FB7185] text-[#FDA4AF]"
                : "bg-[#141B34] hover:bg-[#1E274A] border-[#242E52] text-[#94A3B8] hover:text-[#C4B5FD]"
            }`}
          >
            {transcribing ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#A78BFA]" />
            ) : recording ? (
              <MicOff className="w-5 h-5" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
          </button>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            rows={1}
            placeholder={recording ? "Listening... tap mic again when done" : "Ask Bubblu anything about the cloud..."}
            className="flex-1 resize-none bg-transparent px-2 py-2.5 text-[14px] text-white placeholder-[#64748B] focus:outline-none max-h-32"
          />

          <button
            type="button"
            onClick={() => handleSend()}
            disabled={sending || (!input.trim() && !imageDataUrl)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-45 disabled:hover:bg-[#8B5CF6] text-white text-[13.5px] font-semibold transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </div>
    </div>
  );
}
