let currentAudio: HTMLAudioElement | null = null;
let currentVolume = 0.9;
let playbackToken = 0;

// Bounded in-memory cache so replaying answers is instant and preserves TTS quota
const MAX_CACHE_ENTRIES = 24;
const ttsDataUrlCache = new Map<string, string>();

function setCachedAudio(key: string, dataUrl: string): void {
  if (ttsDataUrlCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = ttsDataUrlCache.keys().next().value;
    if (oldest) ttsDataUrlCache.delete(oldest);
  }
  ttsDataUrlCache.set(key, dataUrl);
}

export function setVoiceVolume(volume: number): void {
  const clamped = Math.max(0, Math.min(1, volume));
  currentVolume = clamped;
  if (currentAudio) {
    currentAudio.volume = clamped;
  }
}

export function stopBubbluVoice(): void {
  playbackToken += 1;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== "undefined") {
    const synth = (window as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
    if (synth) synth.cancel();
  }
}

export interface SpeakOptions {
  speaker?: "bubblu" | "teacher";
  rate?: number;
  volume?: number;
}

export interface SpeakResult {
  used: "gemini-tts" | "browser" | "none";
  error?: string;
}

/**
 * Splits a full spoken paragraph into clean sentence chunks so neither Gemini TTS
 * nor browser SpeechSynthesis ever cuts off an explanation mid-sentence.
 */
function splitIntoChunks(text: string, maxLen = 450): string[] {
  const clean = text.replace(/\*\*/g, "").replace(/[`#>*]/g, "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let buf = "";
  for (const s of sentences) {
    if ((buf + " " + s).trim().length <= maxLen) {
      buf = (buf + " " + s).trim();
    } else {
      if (buf) chunks.push(buf);
      buf = s;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

const MALE_VOICE_PATTERN = /\b(david|mark|daniel|george|james|alex|fred|tom|male|guy|ryan|christopher|eric|roger|steffan|oliver|arthur|thomas|bruce|ralph|aaron)\b/i;

function pickBrowserVoice(speaker: "bubblu" | "teacher"): SpeechSynthesisVoice | undefined {
  if (typeof window === "undefined") return undefined;
  const synth = (window as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
  if (!synth) return undefined;
  const voices = synth.getVoices();
  const preferred = voices.find((v) => /google us english|samantha|aria|zira/i.test(v.name));
  if (preferred) return preferred;
  if (speaker === "bubblu") {
    const nonMaleEn = voices.find((v) => v.lang.startsWith("en") && !MALE_VOICE_PATTERN.test(v.name));
    if (nonMaleEn) return nonMaleEn;
  }
  return voices.find((v) => v.lang.startsWith("en"));
}

async function speakChunkBrowser(
  text: string,
  speaker: "bubblu" | "teacher",
  rate: number,
  vol: number
): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const synth = (window as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
  if (!synth) return false;
  return new Promise((resolve) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.volume = vol;
    // Exact original Bubblu & teacher pitch/rate settings
    utter.pitch = speaker === "teacher" ? 1.02 : 1.24;
    utter.rate = Math.max(0.5, Math.min(2, speaker === "teacher" ? rate * 0.96 : rate));
    const friendlyVoice = pickBrowserVoice(speaker);
    if (friendlyVoice) utter.voice = friendlyVoice;
    utter.onend = () => resolve(true);
    utter.onerror = () => resolve(false);
    synth.speak(utter);
  });
}

async function playAudioDataUrl(
  dataUrl: string,
  vol: number,
  rate: number,
  myToken: number
): Promise<boolean> {
  if (myToken !== playbackToken) return false;
  const audio = new Audio(dataUrl);
  audio.volume = vol;
  audio.playbackRate = Math.max(0.5, Math.min(2, rate));
  currentAudio = audio;
  return new Promise<boolean>((resolve) => {
    let settled = false;
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (currentAudio === audio) currentAudio = null;
      resolve(ok);
    };
    audio.onended = () => done(true);
    audio.onerror = () => done(false);
    audio.play().catch(() => done(false));
  });
}

/**
 * Speaks narration using Bubblu's exact original voice ("Zephyr" on gemini-3.8-flash-lite-tts)
 * across AI Mentor, Virtual Cloud Lab, and Ask Bubblu, with original pitch/rate browser fallback.
 */
export async function speakAsBubblu(text: string, options: SpeakOptions = {}): Promise<SpeakResult> {
  stopBubbluVoice();
  const myToken = playbackToken;

  const speaker = options.speaker || "bubblu";
  const rate = options.rate ?? 1;
  const vol = options.volume !== undefined ? Math.max(0, Math.min(1, options.volume)) : currentVolume;
  currentVolume = vol;

  if (vol <= 0.01) {
    return { used: "none" };
  }

  const fullClean = text.replace(/\*\*/g, "").replace(/[`#>*]/g, "").trim().slice(0, 2500);
  if (!fullClean) return { used: "none" };

  const cacheKey = `${speaker}:${fullClean}`;
  const cachedDataUrl = ttsDataUrlCache.get(cacheKey);
  if (cachedDataUrl) {
    const ok = await playAudioDataUrl(cachedDataUrl, vol, rate, myToken);
    if (ok) return { used: "gemini-tts" };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch("/api/mentor/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({ text: fullClean, speaker }),
    });

    if (myToken !== playbackToken) return { used: "none" };

    if (res.ok) {
      const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
      if (data.audioBase64 && myToken === playbackToken) {
        const dataUrl = `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;
        setCachedAudio(cacheKey, dataUrl);
        const ok = await playAudioDataUrl(dataUrl, vol, rate, myToken);
        if (ok) return { used: "gemini-tts" };
      }
    }
  } catch {
    // Fall through to exact original browser speech fallback
  } finally {
    window.clearTimeout(timeoutId);
  }

  if (myToken !== playbackToken) return { used: "none" };

  const chunks = splitIntoChunks(text, 380);
  let playedAny = false;
  for (const chunk of chunks) {
    if (myToken !== playbackToken) break;
    const ok = await speakChunkBrowser(chunk, speaker, rate, vol);
    if (ok) playedAny = true;
  }

  return playedAny ? { used: "browser" } : { used: "none", error: "Voice playback is unavailable right now." };
}
