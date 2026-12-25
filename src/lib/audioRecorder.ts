/**
 * Shared browser microphone recorder & WAV encoder for CloudVerse AI.
 * Picks the best supported MediaRecorder format and converts recordings to
 * standard 16kHz mono 16-bit PCM WAV ("audio/wav") so actual audio bytes
 * always match the declared MIME type across Chrome, Safari, Edge, and Firefox.
 */

const PREFERRED_RECORD_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
  "audio/wav",
];

export function pickSupportedRecorderMimeType(): string | undefined {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return undefined;
  }
  if (typeof MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }
  for (const mime of PREFERRED_RECORD_MIME_TYPES) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // ignore unsupported checks
    }
  }
  return undefined;
}

export interface PreparedAudioPayload {
  audioBase64: string;
  mimeType: string;
}

function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    parts.push(String.fromCharCode.apply(null, Array.from(slice)));
  }
  return btoa(parts.join(""));
}

function detectMimeFromMagicBytes(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;
  // RIFF....WAVE
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x41 && bytes[10] === 0x56 && bytes[11] === 0x45
  ) {
    return "audio/wav";
  }
  // EBML (WebM / Matroska)
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return "audio/webm";
  }
  // OggS
  if (bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) {
    return "audio/ogg";
  }
  // MP4 / M4A (....ftyp)
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    return "audio/mp4";
  }
  // MP3 (ID3 or MPEG frame sync)
  if (
    (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
    (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
  ) {
    return "audio/mp3";
  }
  // fLaC
  if (bytes[0] === 0x66 && bytes[1] === 0x4c && bytes[2] === 0x61 && bytes[3] === 0x43) {
    return "audio/flac";
  }
  return null;
}

function encodeMonoWav16k(samples: Float32Array, sourceRate: number): Uint8Array {
  const targetRate = 16000;
  let mono = samples;

  if (sourceRate !== targetRate && sourceRate > 0) {
    const ratio = sourceRate / targetRate;
    const newLength = Math.max(1, Math.round(samples.length / ratio));
    const resampled = new Float32Array(newLength);
    for (let i = 0; i < newLength; i++) {
      const start = Math.floor(i * ratio);
      const end = Math.min(samples.length, Math.floor((i + 1) * ratio));
      if (end <= start) {
        resampled[i] = samples[Math.min(samples.length - 1, start)];
      } else {
        let sum = 0;
        for (let j = start; j < end; j++) sum += samples[j];
        resampled[i] = sum / (end - start);
      }
    }
    mono = resampled;
  }

  const dataByteLength = mono.length * 2;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  // RIFF header
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(8, "WAVE");

  // fmt subchunk
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format = 1
  view.setUint16(22, 1, true); // mono = 1 channel
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true); // byte rate = sampleRate * channels * bytesPerSample
  view.setUint16(32, 2, true); // block align = channels * bytesPerSample
  view.setUint16(34, 16, true); // bits per sample = 16

  // data subchunk
  writeAscii(36, "data");
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < mono.length; i++) {
    const s = Math.max(-1, Math.min(1, mono[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

/**
 * Converts a recorded Blob into a verified base64 audio payload where the
 * encoded bytes always match the declared MIME type. Prefers 16kHz mono WAV
 * ("audio/wav") for universal compatibility with gemini-3.5-transcribe.
 */
export async function prepareAudioForTranscription(blob: Blob): Promise<PreparedAudioPayload> {
  const rawBuffer = await blob.arrayBuffer();
  const rawBytes = new Uint8Array(rawBuffer);

  // Convert to clean 16kHz mono PCM WAV via Web Audio API so bytes & MIME type always match
  const AudioCtx =
    typeof window !== "undefined"
      ? window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined;

  if (AudioCtx) {
    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioCtx();
      // Copy buffer because decodeAudioData may detach the original ArrayBuffer
      const decoded = await ctx.decodeAudioData(rawBuffer.slice(0));
      const ch0 = decoded.getChannelData(0);
      let mono = ch0;
      if (decoded.numberOfChannels > 1) {
        mono = new Float32Array(ch0.length);
        for (let i = 0; i < ch0.length; i++) {
          let sum = 0;
          for (let c = 0; c < decoded.numberOfChannels; c++) {
            sum += decoded.getChannelData(c)[i];
          }
          mono[i] = sum / decoded.numberOfChannels;
        }
      }
      const wavBytes = encodeMonoWav16k(mono, decoded.sampleRate);
      return {
        audioBase64: uint8ToBase64(wavBytes),
        mimeType: "audio/wav",
      };
    } catch {
      // Fall through to raw verified container bytes if decodeAudioData isn't available
    } finally {
      if (ctx) {
        try {
          await ctx.close();
        } catch {
          // ignore close error
        }
      }
    }
  }

  // Fallback: detect true container format from magic bytes (never trust unverified codec strings)
  const detectedMime = detectMimeFromMagicBytes(rawBytes);
  const declaredBase = (blob.type || "").split(";")[0].trim().toLowerCase();
  const safeMime =
    detectedMime ||
    (declaredBase === "video/webm" ? "audio/webm" : declaredBase) ||
    "audio/webm";

  return {
    audioBase64: uint8ToBase64(rawBytes),
    mimeType: safeMime,
  };
}

export function getMicErrorMessage(err: unknown): string {
  const name = (err as { name?: string } | null)?.name || "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Microphone permission was denied. Allow mic access in your browser address bar, or type your question instead.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No microphone was found on this device. Connect a mic or type your question instead.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "Your microphone is busy in another app. Close the other app or type your question instead.";
  }
  return "Could not access the microphone. Allow mic access or type your question instead.";
}
