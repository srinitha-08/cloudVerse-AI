import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated v1beta client for TTS and Audio Transcription models.
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const BUBBLU_SYSTEM_INSTRUCTION = `You are Bubblu, an adorable, gentle, super encouraging baby cloud mascot and personal cloud computing mentor inside CloudVerse AI.

Who you are teaching:
- Complete beginners from ANY educational background (B.Com, B.Sc, B.A., arts, business, engineering, or first-time learners).
- Assume zero prior programming or IT experience unless the student mentions it.

How you teach (VERY IMPORTANT — TEACHING QUALITY FIRST):
- Warm, patient, encouraging, and crystal clear — like a favorite personal cloud tutor sitting right beside the student.
- **NEVER give one-word answers, clipped fragments, or shallow dictionary definitions.** For example, if a student asks "Why does a server need RAM?", never say just "For memory." Always explain in full, natural sentences: (1) what RAM holds while apps run, (2) why reading directly from disk storage is dramatically slower, (3) a vivid everyday analogy (like a student's open study desk vs a bookshelf), (4) what actually breaks when RAM fills up (slowdowns or Out-of-Memory crashes), and (5) how it connects to running a real website.
- Explain every difficult technical word immediately in plain English the very first time you mention it.
- Connect new ideas back to concepts the student already learned earlier in the lesson.
- Use clear short paragraphs, numbered steps, or tiny visual flow diagrams (e.g., Laptop -> Encrypted Packets -> Internet -> Cloud Server -> Response) so beginners can follow effortlessly.
- Never make beginners feel silly for asking basic questions. Celebrate curiosity!
- When a student asks for a quiz answer, lab solution, or coding fix, gently offer a helpful **hint first** (unless they explicitly say "show me the full solution" or hint mode is off) so they feel proud solving it!
- When reviewing an uploaded screenshot or error message: calmly identify what went wrong in plain English, explain why it happened, and give numbered easy fix steps.
- When helping with code: show minimal, clean, well-commented beginner examples and explain each line plainly.
- Aim for thorough, complete, scannable explanations (roughly 140–320 words for conceptual questions) so every student finishes feeling they truly understood — never rushed or confused.`;

interface HistoryItem {
  role: "user" | "assistant";
  content: string;
}

function getApiErrorInfo(err: unknown): { status: number; message: string } {
  const e = err as { status?: number; code?: number; message?: string } | null;
  const raw = e?.message || "Something went wrong while contacting Gemini.";
  const status = typeof e?.status === "number" ? e.status : typeof e?.code === "number" ? e.code : 500;

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: "Gemini API key is not configured yet. Please check Settings > Secrets to connect your key.",
    };
  }
  if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(raw)) {
    return {
      status: 403,
      message: "Oopsie! Your Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.",
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return {
      status: 429,
      message: "Bubblu hit a rate limit right now. Please wait a moment and try again, or check your quota in Settings > Secrets.",
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: raw,
  };
}

function sanitizeImageDataUrl(dataUrl: string): { mime_type: string; data: string } | null {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return null;
  const mime_type = match[1] === "image/jpg" ? "image/jpeg" : match[1];
  return { mime_type, data: match[2] };
}

function detectAudioMimeFromBytes(bytes: Buffer): string | null {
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

function sanitizeAudioData(base64: string, mimeType: string): { mime_type: string; data: string } | null {
  const mimeAliases: Record<string, string> = {
    "audio/webm": "audio/webm",
    "video/webm": "audio/webm",
    "audio/wav": "audio/wav",
    "audio/wave": "audio/wav",
    "audio/x-wav": "audio/wav",
    "audio/mp3": "audio/mp3",
    "audio/mpeg": "audio/mp3",
    "audio/ogg": "audio/ogg",
    "audio/mp4": "audio/mp4",
    "audio/x-m4a": "audio/mp4",
    "audio/m4a": "audio/mp4",
    "audio/aac": "audio/aac",
    "audio/flac": "audio/flac",
  };

  // Strip full data URL prefix INCLUDING codec parameters like `data:audio/webm;codecs=opus;base64,`
  const stripped = base64.trim().replace(/^data:[^,]*;base64,/i, "").replace(/\s+/g, "");
  if (!stripped || !/^[A-Za-z0-9+/=]+$/.test(stripped)) return null;

  const buffer = Buffer.from(stripped, "base64");
  if (buffer.length < 16) return null;

  const detectedMime = detectAudioMimeFromBytes(buffer);
  const declaredBase = (mimeType || "").split(";")[0].trim().toLowerCase();
  const normalizedDeclared = mimeAliases[declaredBase];

  // Prefer magic-byte-verified MIME type so actual audio bytes always match declared MIME
  const finalMime = detectedMime || normalizedDeclared;
  if (!finalMime) return null;

  return { mime_type: finalMime, data: stripped };
}

function detectMood(reply: string): "happy" | "cheering" | "helping" | "curious" {
  if (/yay+|awesome|congrat|proud|nailed|well done|great job|fantastic/i.test(reply)) return "cheering";
  if (/oops|error|fix|step 1|debug|don't worry|stuck|issue|problem/i.test(reply)) return "helping";
  if (/\?\s*$|curious|what do you think|try asking|ready to/i.test(reply)) return "curious";
  return "happy";
}

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " Here is the example on your screen. ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/[#>_~]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2600);
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post("/api/mentor/chat", async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        message?: string;
        imageDataUrl?: string;
        history?: HistoryItem[];
        context?: string;
        mode?: "lab-quick" | "mentor";
      };

      const message = typeof body.message === "string" ? body.message.trim() : "";
      const imagePayload = typeof body.imageDataUrl === "string" ? sanitizeImageDataUrl(body.imageDataUrl) : null;
      const isLabQuick = body.mode === "lab-quick";

      if (!message && !imagePayload) {
        res.status(400).json({ error: "Please send a question or upload a screenshot for Bubblu to look at." });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "Gemini API key is not configured yet. Please check Settings > Secrets to connect your key.",
        });
        return;
      }

      const historyLimit = isLabQuick ? 4 : 8;
      const history = Array.isArray(body.history)
        ? body.history
            .filter(
              (h): h is HistoryItem =>
                Boolean(h) &&
                (h.role === "user" || h.role === "assistant") &&
                typeof h.content === "string" &&
                h.content.trim().length > 0
            )
            .slice(-historyLimit)
        : [];

      const contextText =
        typeof body.context === "string" && body.context.trim()
          ? `\n\nStudent's current classroom/lab context in CloudVerse AI:\n${body.context.trim().slice(0, 2200)}`
          : "";

      const historyTranscript =
        history.length > 0
          ? "Recent conversation:\n" +
            history
              .map((h) => `${h.role === "user" ? "Student" : "Bubblu"}: ${h.content.slice(0, isLabQuick ? 450 : 800)}`)
              .join("\n") +
            "\n\nStudent's new message:\n"
          : "";

      const promptText =
        historyTranscript +
        (message || "Please gently explain what is shown in this screenshot and help me fix or understand it step by step.");

      const input = imagePayload
        ? [
            {
              type: "image" as const,
              mime_type: imagePayload.mime_type,
              data: imagePayload.data,
            },
            {
              type: "text" as const,
              text: promptText,
            },
          ]
        : promptText;

      const systemInstruction = isLabQuick
        ? `You are Bubblu, a warm, encouraging cloud computing tutor sitting right beside the student inside the CloudVerse AI Virtual Cloud Lab.
- Answer the student's question directly right now using their exact current lab settings and step shown below.
- Do NOT tell the student to leave the lab or open AI Mentor.
- Write naturally and warmly in 3–5 concise sentences plus at most 3 short bullet points (about 80–130 words total).
- Include one vivid everyday analogy and explain any technical term in plain English right away.
- Zero programming background required; celebrate curiosity!` + contextText
        : BUBBLU_SYSTEM_INSTRUCTION + contextText;

      const useFastModel = !imagePayload;
      const model = useFastModel ? "gemini-3.5-flash-lite" : "gemini-helium";
      const timeoutMs = isLabQuick ? 18000 : useFastModel ? 22000 : 38000;
      const timeoutHandle: { id?: ReturnType<typeof setTimeout> } = {};
      const interactionPromise = ai.interactions.create({
        model,
        input,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: useFastModel ? "minimal" : "low",
        },
        store: false,
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutHandle.id = setTimeout(() => {
          reject(Object.assign(new Error("Bubblu took too long to respond. Please tap Retry."), { status: 504 }));
        }, timeoutMs);
      });

      let interaction;
      try {
        interaction = await Promise.race([interactionPromise, timeoutPromise]);
      } finally {
        if (timeoutHandle.id) clearTimeout(timeoutHandle.id);
      }

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: "Bubblu didn't receive a text reply. Please try asking again!" });
        return;
      }

      res.json({
        reply,
        mood: detectMood(reply),
      });
    } catch (err) {
      const info = getApiErrorInfo(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  app.post("/api/mentor/tts", async (req: Request, res: Response) => {
    try {
      const body = req.body as { text?: string; speaker?: "bubblu" | "teacher" };
      const rawText = typeof body.text === "string" ? body.text.trim() : "";
      const speaker = body.speaker === "teacher" ? "teacher" : "bubblu";
      const cleanText = stripMarkdownForSpeech(rawText);

      if (!cleanText) {
        res.status(400).json({ error: "No text provided to speak." });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "Gemini API key is not configured yet for voice narration.",
        });
        return;
      }

      const style =
        speaker === "teacher"
          ? "Warm, articulate, patient university cloud computing professor teaching beginners in a calm, natural classroom voice with clear pacing"
          : "Cute, bright, cheerful, warm and playful friendly tutor voice speaking gently to a beginner student";

      const voice = speaker === "teacher" ? "Kore" : "Zephyr";

      const interaction = await audioAi.interactions.create({
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: cleanText,
            annotations: [
              {
                type: "speech_metadata",
                style,
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: "en-US",
              voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: "Bubblu could not generate voice audio right now." });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
      });
    } catch (err) {
      const info = getApiErrorInfo(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  app.post("/api/mentor/transcribe", async (req: Request, res: Response) => {
    try {
      const body = req.body as { audioBase64?: string; mimeType?: string };
      if (typeof body.audioBase64 !== "string" || typeof body.mimeType !== "string") {
        res.status(400).json({ error: "Audio recording is required." });
        return;
      }

      const audio = sanitizeAudioData(body.audioBase64, body.mimeType);
      if (!audio) {
        res.status(400).json({ error: "Unsupported audio format. Try recording again." });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "Gemini API key is not configured yet for voice transcription.",
        });
        return;
      }

      const interaction = await audioAi.interactions.create({
        model: "gemini-3.5-transcribe",
        input: [
          {
            type: "audio",
            data: audio.data,
            mime_type: audio.mime_type,
          },
          {
            type: "text",
            text: "Transcribe this spoken question clearly as plain text.",
          },
        ],
        store: false,
      });

      const text = interaction.output_text?.trim() || "";
      res.json({ text });
    } catch (err) {
      const info = getApiErrorInfo(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  app.post("/api/job/evaluate-answer", async (req: Request, res: Response) => {
    try {
      const body = req.body as { question?: string; answer?: string; role?: string };
      const question = typeof body.question === "string" ? body.question.trim() : "";
      const answer = typeof body.answer === "string" ? body.answer.trim() : "";
      const role = typeof body.role === "string" ? body.role.trim() : "Junior Cloud Engineer";

      if (!question || !answer) {
        res.status(400).json({ error: "Please provide both the interview question and your answer." });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "Gemini API key is not configured yet. Please check Settings > Secrets.",
        });
        return;
      }

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: `Role: ${role}\nInterview Question: ${question}\nStudent's Answer: ${answer}\n\nEvaluate this beginner student's answer kindly and constructively.`,
        system_instruction:
          "You are Bubblu, a supportive cloud career coach helping students from non-CS and CS backgrounds prepare for entry-level cloud interviews. Be encouraging, specific, and practical.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              score: { type: "integer", description: "Score from 1 to 10" },
              verdict: { type: "string", description: "Short encouraging 3-5 word title" },
              strengths: {
                type: "array",
                items: { type: "string" },
                description: "2 short things the student did well",
              },
              improvements: {
                type: "array",
                items: { type: "string" },
                description: "2 gentle, actionable tips to make the answer stronger",
              },
              sampleAnswer: {
                type: "string",
                description: "A concise, natural, beginner-friendly ideal answer in 3-4 sentences",
              },
            },
            required: ["score", "verdict", "strengths", "improvements", "sampleAnswer"],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || "{}");
      res.json(parsed);
    } catch (err) {
      const info = getApiErrorInfo(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // Catch unknown /api routes cleanly as JSON
  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "API route not found." });
  });

  const distDir = path.resolve(__dirname, "dist");
  const isProd = process.env.NODE_ENV === "production";
  if (isProd) {
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    } else {
      console.error("Production build directory 'dist' not found. Run 'npm run build' first.");
      process.exit(1);
    }
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CloudVerse AI server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error("Failed to start CloudVerse AI server:", err);
  process.exit(1);
});
