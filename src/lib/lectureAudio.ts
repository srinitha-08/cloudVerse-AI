/**
 * Master Audio Segment Cache & Preloader for CloudVerse AI Virtual Classroom.
 * Ensures narration audio is decoded into reusable Blob URLs with real measured durations,
 * preventing delays, gaps, duplicate fetches, overlapping audio, and React re-render restarts.
 */

export interface CachedAudioSegment {
  key: string;
  objectUrl: string | null; // null when using browser speech fallback
  duration: number; // real audio duration in seconds (from WAV metadata when available)
  mode: "gemini-tts" | "browser";
  error?: string;
}

const segmentCache = new Map<string, CachedAudioSegment>();
const inFlightRequests = new Map<string, Promise<CachedAudioSegment>>();

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || "audio/wav" });
  return URL.createObjectURL(blob);
}

function measureAudioDuration(objectUrl: string, fallbackSec: number): Promise<number> {
  return new Promise((resolve) => {
    const probe = new Audio();
    probe.preload = "metadata";
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(fallbackSec);
    }, 4000);

    const cleanup = () => {
      window.clearTimeout(timer);
      probe.onloadedmetadata = null;
      probe.onerror = null;
    };

    probe.onloadedmetadata = () => {
      const d = Number.isFinite(probe.duration) && probe.duration > 0.2 ? probe.duration : fallbackSec;
      cleanup();
      resolve(d);
    };
    probe.onerror = () => {
      cleanup();
      resolve(fallbackSec);
    };
    probe.src = objectUrl;
  });
}

export function getSegmentKey(lessonId: string, chapterId: string): string {
  return `${lessonId}::${chapterId}`;
}

export function getCachedSegment(lessonId: string, chapterId: string): CachedAudioSegment | undefined {
  return segmentCache.get(getSegmentKey(lessonId, chapterId));
}

export async function preloadChapterAudio(
  lessonId: string,
  chapterId: string,
  narration: string,
  fallbackDurationSec: number,
  speaker: "teacher" | "bubblu" = "teacher"
): Promise<CachedAudioSegment> {
  const key = getSegmentKey(lessonId, chapterId);
  const cached = segmentCache.get(key);
  if (cached) return cached;

  const existing = inFlightRequests.get(key);
  if (existing) return existing;

  const task = (async (): Promise<CachedAudioSegment> => {
    const cleanText = narration.replace(/\*\*/g, "").replace(/[`#>*]/g, "").trim().slice(0, 2500);
    if (!cleanText) {
      const empty: CachedAudioSegment = {
        key,
        objectUrl: null,
        duration: fallbackDurationSec,
        mode: "browser",
      };
      segmentCache.set(key, empty);
      return empty;
    }

    try {
      const res = await fetch("/api/mentor/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: cleanText, speaker }),
      });

      if (res.ok) {
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (data.audioBase64) {
          const objectUrl = base64ToBlobUrl(data.audioBase64, data.mimeType || "audio/wav");
          const realDuration = await measureAudioDuration(objectUrl, fallbackDurationSec);
          const seg: CachedAudioSegment = {
            key,
            objectUrl,
            duration: realDuration,
            mode: "gemini-tts",
          };
          segmentCache.set(key, seg);
          return seg;
        }
      }
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      const fallback: CachedAudioSegment = {
        key,
        objectUrl: null,
        duration: fallbackDurationSec,
        mode: "browser",
        error: errData.error || "Using browser speech voice fallback.",
      };
      // Don't permanently cache transient TTS errors so retries can still use Gemini TTS later
      return fallback;
    } catch {
      return {
        key,
        objectUrl: null,
        duration: fallbackDurationSec,
        mode: "browser",
        error: "Network error while loading studio voice.",
      };
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, task);
  return task;
}

export function clearLessonAudioCache(lessonId: string): void {
  const prefix = `${lessonId}::`;
  for (const [key, seg] of segmentCache.entries()) {
    if (!key.startsWith(prefix)) {
      // keep active lesson warm, revoke older lessons to save memory
      if (seg.objectUrl) {
        try {
          URL.revokeObjectURL(seg.objectUrl);
        } catch {
          // ignore
        }
      }
      segmentCache.delete(key);
    }
  }
}

export interface SentenceCue {
  index: number;
  text: string;
  startFrac: number; // 0..1 relative to chapter audio duration
  endFrac: number;   // 0..1 relative to chapter audio duration
}

/**
 * Computes exact proportional timing cues for every sentence in a chapter narration,
 * mapped cleanly onto whatever real audio duration is playing.
 */
export function buildSentenceCues(narration: string): SentenceCue[] {
  const sentences = narration
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length === 0) return [];

  // Weight by character count including punctuation pause weight for realistic speech pacing
  const weights = sentences.map((s) => {
    const commas = (s.match(/[,;:—]/g) || []).length;
    return Math.max(8, s.length + commas * 12 + 10);
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;

  let cursor = 0;
  return sentences.map((text, index) => {
    const startFrac = cursor / totalWeight;
    cursor += weights[index];
    const endFrac = index === sentences.length - 1 ? 1 : cursor / totalWeight;
    return { index, text, startFrac, endFrac };
  });
}

export function getActiveSentenceIndex(cues: SentenceCue[], localSec: number, durationSec: number): number {
  if (cues.length === 0) return 0;
  const frac = Math.max(0, Math.min(0.9999, localSec / Math.max(0.1, durationSec)));
  const found = cues.findIndex((c) => frac >= c.startFrac && frac < c.endFrac);
  return found >= 0 ? found : cues.length - 1;
}
