import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Subtitles,
  Maximize2,
  Minimize2,
  Bookmark,
  CheckCircle2,
  RotateCw,
  HelpCircle,
  MessageSquare,
  Loader2,
} from "lucide-react";
import { SceneCanvas } from "./SceneCanvas";
import { ASSETS } from "../../lib/assets";
import {
  preloadChapterAudio,
  getCachedSegment,
  clearLessonAudioCache,
  buildSentenceCues,
  getActiveSentenceIndex,
} from "../../lib/lectureAudio";
import type {
  ClassroomCheckpoint,
  ClassroomLessonPlan,
  CustomVideoSource,
  VideoBookmark,
} from "../../types/cloudverse";

interface ClassroomVideoPlayerProps {
  lessonId: string;
  title: string;
  plan: ClassroomLessonPlan;
  customVideo?: CustomVideoSource;
  savedProgressSec: number;
  isWatched: boolean;
  defaultVoice: boolean;
  bookmarks: VideoBookmark[];
  answeredCheckpoints: Record<string, boolean>;
  onSaveProgress: (lessonId: string, sec: number) => void;
  onWatchedComplete: (lessonId: string) => void;
  onAddBookmark: (lessonId: string, timestampSec: number, note: string) => void;
  onCheckpointAnswered: (checkpointId: string, lessonId: string) => void;
  onContextChange: (ctx: {
    timestampSec: number;
    currentSubtitle: string;
    currentAnnotation: string;
    currentChapter: string;
    chapterNarration: string;
  }) => void;
  seekRequest: { sec: number; nonce: number } | null;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function parseEmbedUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const ytMatch =
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/.exec(trimmed);
  if (ytMatch) return `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?rel=0`;
  const vimeoMatch = /vimeo\.com\/(?:video\/)?(\d+)/.exec(trimmed);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  return null;
}

export function formatVideoTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

export function ClassroomVideoPlayer({
  lessonId,
  title,
  plan,
  customVideo,
  savedProgressSec,
  isWatched,
  defaultVoice,
  bookmarks,
  answeredCheckpoints,
  onSaveProgress,
  onWatchedComplete,
  onAddBookmark,
  onCheckpointAnswered,
  onContextChange,
  seekRequest,
}: ClassroomVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);
  const masterAudioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const playIntentRef = useRef<number>(0); // monotonic token preventing overlapping async starts
  const activeAudioKeyRef = useRef<string>("");
  const activeChapterIdxRef = useRef<number>(0);
  const browserQueueTokenRef = useRef<number>(0);
  const triggeredCheckpointsRef = useRef<Set<string>>(new Set());
  const completedRef = useRef<boolean>(false);

  const chapters = plan.chapters;
  const isUpload = customVideo?.kind === "upload" && Boolean(customVideo.url);
  const embedSrc = customVideo?.kind === "embed" ? parseEmbedUrl(customVideo.url) : null;
  const isEmbed = Boolean(embedSrc);

  // Store measured real audio durations per chapter index (initialized from estimated word durations)
  const [chapterDurations, setChapterDurations] = useState<number[]>(() =>
    chapters.map((c) => c.durationSec)
  );
  const chapterDurationsRef = useRef<number[]>(chapters.map((c) => c.durationSec));
  chapterDurationsRef.current = chapterDurations;

  const [uploadDuration, setUploadDuration] = useState(() =>
    chapters.reduce((s, c) => s + c.durationSec, 0)
  );

  // Real chapter start offsets computed from measured audio durations
  const chapterOffsets = useMemo(() => {
    let cursor = 0;
    return chapters.map((ch, idx) => {
      const dur = chapterDurations[idx] ?? ch.durationSec;
      const offset = cursor;
      cursor += dur;
      return { ...ch, offset, measuredDuration: dur };
    });
  }, [chapters, chapterDurations]);

  const demoTotalSec = useMemo(
    () => chapterDurations.reduce((s, d) => s + d, 0) || 1,
    [chapterDurations]
  );
  const totalSec = isUpload && uploadDuration > 0 ? uploadDuration : demoTotalSec;

  // Precomputed proportional sentence cues per chapter
  const allCues = useMemo(
    () => chapters.map((ch) => buildSentenceCues(ch.narration)),
    [chapters]
  );

  // Master playback position state (driven directly by HTMLAudioElement.currentTime or HTMLVideoElement.currentTime)
  const [chapterIdx, setChapterIdx] = useState(0);
  const [localSec, setLocalSec] = useState(0);
  const [uploadSec, setUploadSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [bufferingLabel, setBufferingLabel] = useState("Loading instructor voice...");
  const [audioMode, setAudioMode] = useState<"gemini-tts" | "browser" | "muted">("gemini-tts");

  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(1);
  speedRef.current = speed;

  const [volume, setVolume] = useState(0.9);
  const volumeRef = useRef(0.9);
  volumeRef.current = volume;

  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  const [showSubtitles, setShowSubtitles] = useState(true);
  const [quality, setQuality] = useState(customVideo?.qualityLabel || "Auto (HD)");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showBookmarkForm, setShowBookmarkForm] = useState(false);
  const [bookmarkNote, setBookmarkNote] = useState("");

  const [activeCheckpoint, setActiveCheckpoint] = useState<ClassroomCheckpoint | null>(null);
  const [cpSelectedOpt, setCpSelectedOpt] = useState<number | null>(null);
  const [cpShortAnswer, setCpShortAnswer] = useState("");
  const [cpSubmitted, setCpSubmitted] = useState(false);
  const [showCpHint, setShowCpHint] = useState(false);

  const isPlayingRef = useRef(false);
  isPlayingRef.current = isPlaying;

  // Derived global elapsed seconds
  const elapsed = isUpload
    ? uploadSec
    : (chapterOffsets[chapterIdx]?.offset ?? 0) + localSec;

  const activeChapter = chapterOffsets[chapterIdx] || chapterOffsets[0];
  const activeCues = allCues[chapterIdx] || [];
  const activeSentenceIdx = getActiveSentenceIndex(
    activeCues,
    localSec,
    activeChapter.measuredDuration
  );
  const activeSubtitle =
    activeCues[activeSentenceIdx]?.text || activeChapter.narration;

  // Helper: map global seconds to (chapterIdx, localSec)
  const resolveGlobalPosition = useCallback(
    (globalSec: number): { chIdx: number; secInCh: number } => {
      const clamped = Math.max(0, globalSec);
      let cursor = 0;
      const durs = chapterDurationsRef.current;
      for (let i = 0; i < durs.length; i++) {
        const dur = durs[i] || 1;
        if (clamped < cursor + dur || i === durs.length - 1) {
          return {
            chIdx: i,
            secInCh: Math.max(0, Math.min(dur, clamped - cursor)),
          };
        }
        cursor += dur;
      }
      return { chIdx: 0, secInCh: 0 };
    },
    []
  );

  // Stop all active audio/timers cleanly (without resetting position unless asked)
  const haltAllPlaybackEngines = useCallback(() => {
    playIntentRef.current += 1;
    browserQueueTokenRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (masterAudioRef.current) {
      masterAudioRef.current.pause();
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  // Update real duration of a chapter cleanly when WAV metadata arrives
  const applyMeasuredDuration = useCallback((idx: number, measuredSec: number) => {
    if (!Number.isFinite(measuredSec) || measuredSec <= 0.5) return;
    setChapterDurations((prev) => {
      if (Math.abs((prev[idx] ?? 0) - measuredSec) < 0.25) return prev;
      const next = [...prev];
      next[idx] = measuredSec;
      return next;
    });
  }, []);

  // Check if crossing a checkpoint pause timestamp
  const maybeTriggerCheckpoint = useCallback(
    (prevGlobal: number, nextGlobal: number): boolean => {
      const hit = plan.checkpoints.find(
        (cp) =>
          !triggeredCheckpointsRef.current.has(cp.id) &&
          !answeredCheckpoints[cp.id] &&
          prevGlobal < cp.atSec &&
          nextGlobal >= cp.atSec
      );
      if (hit) {
        triggeredCheckpointsRef.current.add(hit.id);
        haltAllPlaybackEngines();
        setIsPlaying(false);
        setIsBuffering(false);
        setActiveCheckpoint(hit);
        setCpSelectedOpt(null);
        setCpShortAnswer("");
        setCpSubmitted(false);
        setShowCpHint(false);
        return true;
      }
      return false;
    },
    [plan.checkpoints, answeredCheckpoints, haltAllPlaybackEngines]
  );

  // Silent fallback clock (only when voice narration is turned OFF / muted by user)
  const startSilentMasterClock = useCallback(
    (targetChIdx: number, startSecInCh: number) => {
      const myIntent = playIntentRef.current;
      let lastTs = performance.now();
      let currentLocal = startSecInCh;
      activeChapterIdxRef.current = targetChIdx;
      setChapterIdx(targetChIdx);
      setLocalSec(startSecInCh);
      setAudioMode("muted");
      setIsBuffering(false);
      setIsPlaying(true);

      const tick = (now: number) => {
        if (myIntent !== playIntentRef.current) return;
        const dt = ((now - lastTs) / 1000) * speedRef.current;
        lastTs = now;
        const chDur = chapterDurationsRef.current[targetChIdx] || 1;
        const prevGlobal =
          chapterDurationsRef.current.slice(0, targetChIdx).reduce((a, b) => a + b, 0) +
          currentLocal;
        currentLocal += dt;
        const nextGlobal =
          chapterDurationsRef.current.slice(0, targetChIdx).reduce((a, b) => a + b, 0) +
          Math.min(chDur, currentLocal);

        if (maybeTriggerCheckpoint(prevGlobal, nextGlobal)) return;

        if (currentLocal >= chDur) {
          if (targetChIdx < chapters.length - 1) {
            startSilentMasterClock(targetChIdx + 1, 0);
          } else {
            haltAllPlaybackEngines();
            setLocalSec(chDur);
            setIsPlaying(false);
            if (!completedRef.current) {
              completedRef.current = true;
              onWatchedComplete(lessonId);
            }
          }
          return;
        }
        setLocalSec(currentLocal);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [chapters.length, haltAllPlaybackEngines, maybeTriggerCheckpoint, onWatchedComplete, lessonId]
  );

  // Browser SpeechSynthesis fallback locked sentence-by-sentence to cue timing
  const startBrowserSyncedPlayback = useCallback(
    (targetChIdx: number, startSecInCh: number) => {
      const ch = chapters[targetChIdx];
      const cues = allCues[targetChIdx] || [];
      const chDur = chapterDurationsRef.current[targetChIdx] || ch.durationSec;
      const startSentIdx = getActiveSentenceIndex(cues, startSecInCh, chDur);
      const myQueue = ++browserQueueTokenRef.current;
      const myIntent = playIntentRef.current;

      activeChapterIdxRef.current = targetChIdx;
      setChapterIdx(targetChIdx);
      setAudioMode("browser");
      setIsBuffering(false);
      setIsPlaying(true);

      const speakFromSentence = (sIdx: number) => {
        if (myQueue !== browserQueueTokenRef.current || myIntent !== playIntentRef.current) return;
        if (sIdx >= cues.length) {
          if (targetChIdx < chapters.length - 1) {
            playChapterRef.current(targetChIdx + 1, 0);
          } else {
            haltAllPlaybackEngines();
            setLocalSec(chDur);
            setIsPlaying(false);
            if (!completedRef.current) {
              completedRef.current = true;
              onWatchedComplete(lessonId);
            }
          }
          return;
        }

        const cue = cues[sIdx];
        const cueStartSec = cue.startFrac * chDur;
        const cueEndSec = cue.endFrac * chDur;
        setLocalSec(cueStartSec);

        if (typeof window === "undefined" || !("speechSynthesis" in window)) {
          startSilentMasterClock(targetChIdx, cueStartSec);
          return;
        }

        const utter = new SpeechSynthesisUtterance(cue.text);
        utter.volume = mutedRef.current ? 0 : volumeRef.current;
        utter.pitch = 1.02;
        utter.rate = Math.max(0.5, Math.min(2, speedRef.current * 0.98));
        const voices = window.speechSynthesis.getVoices();
        const picked =
          voices.find((v) => /google us english|samantha|aria|zira/i.test(v.name)) ||
          voices.find((v) => v.lang.startsWith("en"));
        if (picked) utter.voice = picked;

        utter.onend = () => {
          if (myQueue !== browserQueueTokenRef.current || myIntent !== playIntentRef.current) return;
          const prevGlobal =
            chapterDurationsRef.current.slice(0, targetChIdx).reduce((a, b) => a + b, 0) +
            cueStartSec;
          const nextGlobal =
            chapterDurationsRef.current.slice(0, targetChIdx).reduce((a, b) => a + b, 0) +
            cueEndSec;
          if (maybeTriggerCheckpoint(prevGlobal, nextGlobal)) return;
          speakFromSentence(sIdx + 1);
        };
        utter.onerror = () => {
          if (myQueue !== browserQueueTokenRef.current || myIntent !== playIntentRef.current) return;
          speakFromSentence(sIdx + 1);
        };

        window.speechSynthesis.speak(utter);
      };

      speakFromSentence(startSentIdx);
    },
    [allCues, chapters, haltAllPlaybackEngines, lessonId, maybeTriggerCheckpoint, onWatchedComplete, startSilentMasterClock]
  );

  // Ref holder so callbacks can seamlessly advance chapters without circular dep warnings
  const playChapterRef = useRef<(idx: number, secInCh: number) => void>(() => {});

  // CORE MASTER PLAY FUNCTION: Loads/waits for chapter audio BEFORE starting animation!
  const playChapterAt = useCallback(
    async (targetChIdx: number, startSecInCh: number) => {
      haltAllPlaybackEngines();
      const myIntent = playIntentRef.current;
      const ch = chapters[targetChIdx];
      if (!ch) return;

      activeChapterIdxRef.current = targetChIdx;
      setChapterIdx(targetChIdx);
      setLocalSec(startSecInCh);

      // If voice is turned off or muted by user, run silent synchronized clock
      if (!defaultVoice || mutedRef.current || volumeRef.current <= 0.01) {
        startSilentMasterClock(targetChIdx, startSecInCh);
        return;
      }

      // Check cache first — instant playback with ZERO delay when already preloaded!
      const cached = getCachedSegment(lessonId, ch.id);
      if (!cached) {
        setIsBuffering(true);
        setBufferingLabel(`Loading narration for Step ${ch.stepNumber}...`);
      }

      const seg =
        cached ||
        (await preloadChapterAudio(lessonId, ch.id, ch.narration, ch.durationSec, "teacher"));

      // Bail immediately if user paused, jumped, or switched lessons while buffering
      if (myIntent !== playIntentRef.current) return;

      if (seg.mode === "gemini-tts" && seg.objectUrl) {
        applyMeasuredDuration(targetChIdx, seg.duration);
        setAudioMode("gemini-tts");

        // Ensure single reusable HTMLAudioElement
        if (!masterAudioRef.current) {
          masterAudioRef.current = new Audio();
          masterAudioRef.current.preload = "auto";
        }
        const audio = masterAudioRef.current;

        // Only swap src if moving to a different chapter (preserves smooth resume!)
        if (activeAudioKeyRef.current !== seg.key || audio.src !== seg.objectUrl) {
          activeAudioKeyRef.current = seg.key;
          audio.src = seg.objectUrl;
          audio.load();
        }

        // Wait until audio is buffered & ready to seek/play
        if (audio.readyState < 2) {
          setIsBuffering(true);
          setBufferingLabel(`Syncing audio for Step ${ch.stepNumber}...`);
          await new Promise<void>((resolve) => {
            const done = () => {
              audio.removeEventListener("canplay", done);
              audio.removeEventListener("error", done);
              resolve();
            };
            audio.addEventListener("canplay", done);
            audio.addEventListener("error", done);
          });
          if (myIntent !== playIntentRef.current) return;
        }

        // Seek to exact position inside this chapter's real audio duration
        const targetTime = Math.max(0, Math.min(Math.max(0, seg.duration - 0.1), startSecInCh));
        try {
          audio.currentTime = targetTime;
        } catch {
          // ignore if browser hasn't settled seek range yet
        }
        audio.volume = mutedRef.current ? 0 : volumeRef.current;
        audio.muted = mutedRef.current;
        audio.playbackRate = speedRef.current;

        let lastGlobal =
          chapterDurationsRef.current.slice(0, targetChIdx).reduce((a, b) => a + b, 0) +
          targetTime;

        // Handle unexpected stalls honestly by showing buffering indicator
        audio.onwaiting = () => {
          if (myIntent !== playIntentRef.current) return;
          setIsBuffering(true);
          setBufferingLabel("Buffering audio...");
        };
        audio.onplaying = () => {
          if (myIntent !== playIntentRef.current) return;
          setIsBuffering(false);
          setIsPlaying(true);
        };
        audio.onended = () => {
          if (myIntent !== playIntentRef.current) return;
          if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          if (targetChIdx < chapters.length - 1) {
            playChapterRef.current(targetChIdx + 1, 0);
          } else {
            setLocalSec(seg.duration);
            setIsPlaying(false);
            setIsBuffering(false);
            if (!completedRef.current) {
              completedRef.current = true;
              onWatchedComplete(lessonId);
            }
          }
        };

        try {
          await audio.play();
        } catch {
          // Autoplay or playback error -> fall back cleanly to sentence-synced browser speech
          if (myIntent !== playIntentRef.current) return;
          startBrowserSyncedPlayback(targetChIdx, startSecInCh);
          return;
        }

        if (myIntent !== playIntentRef.current) {
          audio.pause();
          return;
        }

        setIsBuffering(false);
        setIsPlaying(true);

        // Preload NEXT chapter in the background right away for gapless transitions!
        const nextCh = chapters[targetChIdx + 1];
        if (nextCh && !getCachedSegment(lessonId, nextCh.id)) {
          preloadChapterAudio(lessonId, nextCh.id, nextCh.narration, nextCh.durationSec, "teacher").then(
            (nextSeg) => {
              if (nextSeg.mode === "gemini-tts") {
                applyMeasuredDuration(targetChIdx + 1, nextSeg.duration);
              }
            }
          );
        }

        // MASTER CLOCK LOOP: Reads audio.currentTime directly every frame!
        const syncLoop = () => {
          if (myIntent !== playIntentRef.current) return;
          const cur = audio.currentTime;
          const globalNow =
            chapterDurationsRef.current.slice(0, targetChIdx).reduce((a, b) => a + b, 0) + cur;

          if (maybeTriggerCheckpoint(lastGlobal, globalNow)) return;
          lastGlobal = globalNow;

          setLocalSec(cur);
          if (!audio.paused && !audio.ended) {
            rafRef.current = requestAnimationFrame(syncLoop);
          }
        };
        rafRef.current = requestAnimationFrame(syncLoop);
      } else {
        // Gemini TTS unavailable/offline -> sync sentence-by-sentence with browser SpeechSynthesis
        startBrowserSyncedPlayback(targetChIdx, startSecInCh);
      }
    },
    [
      applyMeasuredDuration,
      chapters,
      defaultVoice,
      haltAllPlaybackEngines,
      lessonId,
      maybeTriggerCheckpoint,
      onWatchedComplete,
      startBrowserSyncedPlayback,
      startSilentMasterClock,
    ]
  );

  playChapterRef.current = (idx: number, sec: number) => {
    void playChapterAt(idx, sec);
  };

  // Preload Chapter 1 & initialize lesson state cleanly when switching lessons
  useEffect(() => {
    haltAllPlaybackEngines();
    activeAudioKeyRef.current = "";
    clearLessonAudioCache(lessonId);

    const estDurations = chapters.map((c) => c.durationSec);
    setChapterDurations(estDurations);
    chapterDurationsRef.current = estDurations;

    const estTotal = estDurations.reduce((a, b) => a + b, 0);
    const startGlobal =
      savedProgressSec > 1 && savedProgressSec < estTotal - 2 ? savedProgressSec : 0;

    const pos = (() => {
      let cursor = 0;
      for (let i = 0; i < estDurations.length; i++) {
        if (startGlobal < cursor + estDurations[i] || i === estDurations.length - 1) {
          return { chIdx: i, secInCh: Math.max(0, startGlobal - cursor) };
        }
        cursor += estDurations[i];
      }
      return { chIdx: 0, secInCh: 0 };
    })();

    activeChapterIdxRef.current = pos.chIdx;
    setChapterIdx(pos.chIdx);
    setLocalSec(pos.secInCh);
    setUploadSec(startGlobal);
    setIsPlaying(false);
    setIsBuffering(false);
    setActiveCheckpoint(null);
    setCpSubmitted(false);
    setCpSelectedOpt(null);
    setCpShortAnswer("");
    setShowCpHint(false);
    completedRef.current = false;
    triggeredCheckpointsRef.current = new Set();

    if (videoElRef.current) {
      videoElRef.current.currentTime = startGlobal;
    }

    // Proactively preload the starting chapter audio immediately so first click plays with ZERO lag!
    if (!isUpload && !isEmbed && defaultVoice) {
      const startCh = chapters[pos.chIdx];
      if (startCh) {
        preloadChapterAudio(lessonId, startCh.id, startCh.narration, startCh.durationSec, "teacher").then(
          (seg) => {
            if (seg.mode === "gemini-tts") {
              applyMeasuredDuration(pos.chIdx, seg.duration);
            }
          }
        );
      }
    }

    return () => {
      haltAllPlaybackEngines();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, customVideo?.url]);

  // Live update speed & volume WITHOUT restarting audio!
  useEffect(() => {
    const effVol = muted ? 0 : volume;
    if (masterAudioRef.current) {
      masterAudioRef.current.playbackRate = speed;
      masterAudioRef.current.volume = effVol;
      masterAudioRef.current.muted = muted;
    }
    if (videoElRef.current) {
      videoElRef.current.playbackRate = speed;
      videoElRef.current.volume = effVol;
      videoElRef.current.muted = muted;
    }
  }, [speed, volume, muted]);

  // Push live synced context to Bubblu TA sidebar
  useEffect(() => {
    onContextChange({
      timestampSec: Math.floor(elapsed),
      currentSubtitle: activeSubtitle,
      currentAnnotation: activeChapter.annotation,
      currentChapter: `Step ${activeChapter.stepNumber}: ${activeChapter.title}`,
      chapterNarration: activeChapter.narration,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterIdx, activeSentenceIdx]);

  // Persist video progress cleanly
  useEffect(() => {
    if (elapsed <= 0.5) return;
    const timer = window.setTimeout(() => {
      onSaveProgress(lessonId, Math.floor(elapsed));
    }, 800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.floor(elapsed / 3), lessonId]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Unified seek helper keeping voice, subtitles, and animation locked together
  const seekToGlobal = useCallback(
    (targetGlobalSec: number, autoPlayIfPaused = false) => {
      const clamped = Math.max(0, Math.min(totalSec, targetGlobalSec));
      if (isUpload && videoElRef.current) {
        videoElRef.current.currentTime = clamped;
        setUploadSec(clamped);
        return;
      }
      const { chIdx, secInCh } = resolveGlobalPosition(clamped);
      const shouldResume = isPlayingRef.current || autoPlayIfPaused;

      // Instant in-place audio seek when staying inside same cached Gemini TTS chapter!
      if (
        shouldResume &&
        chIdx === activeChapterIdxRef.current &&
        audioMode === "gemini-tts" &&
        masterAudioRef.current &&
        !masterAudioRef.current.paused &&
        activeAudioKeyRef.current === `${lessonId}::${chapters[chIdx]?.id}`
      ) {
        try {
          masterAudioRef.current.currentTime = secInCh;
          setLocalSec(secInCh);
          return;
        } catch {
          // fall through to playChapterAt
        }
      }

      if (shouldResume) {
        void playChapterAt(chIdx, secInCh);
      } else {
        haltAllPlaybackEngines();
        activeChapterIdxRef.current = chIdx;
        setChapterIdx(chIdx);
        setLocalSec(secInCh);
        setIsBuffering(false);
        setIsPlaying(false);
      }
    },
    [audioMode, chapters, haltAllPlaybackEngines, isUpload, lessonId, playChapterAt, resolveGlobalPosition, totalSec]
  );

  // Honor jump requests from Transcript or Bookmarks tabs
  useEffect(() => {
    if (!seekRequest) return;
    seekToGlobal(seekRequest.sec, isPlayingRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seekRequest]);

  // Unified Play / Pause toggle (true pause preserves exact millisecond!)
  const handleTogglePlay = () => {
    if (activeCheckpoint) return;

    if (isUpload && videoElRef.current) {
      if (videoElRef.current.paused) {
        videoElRef.current.play().catch(() => {});
      } else {
        videoElRef.current.pause();
      }
      return;
    }

    if (isPlaying || isBuffering) {
      // PAUSE: freeze voice, animation & subtitles together in place!
      haltAllPlaybackEngines();
      setIsPlaying(false);
      setIsBuffering(false);
      return;
    }

    // Completed -> restart cleanly from beginning
    if (elapsed >= totalSec - 0.5) {
      triggeredCheckpointsRef.current = new Set();
      completedRef.current = false;
      void playChapterAt(0, 0);
      return;
    }

    // RESUME from exact saved millisecond!
    void playChapterAt(chapterIdx, localSec);
  };

  const handleReplay = () => {
    triggeredCheckpointsRef.current = new Set();
    completedRef.current = false;
    setActiveCheckpoint(null);
    if (isUpload && videoElRef.current) {
      videoElRef.current.currentTime = 0;
      setUploadSec(0);
      videoElRef.current.play().catch(() => {});
      return;
    }
    void playChapterAt(0, 0);
  };

  const handleSkip = (delta: number) => {
    seekToGlobal(elapsed + delta, isPlaying);
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    seekToGlobal(Number(e.target.value), isPlaying);
  };

  const handleToggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await containerRef.current.requestFullscreen();
    } catch {
      // restricted in iframe sandbox
    }
  };

  const handleSaveBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    const note = bookmarkNote.trim() || `Step ${activeChapter.stepNumber}: ${activeChapter.title}`;
    onAddBookmark(lessonId, Math.floor(elapsed), note);
    setBookmarkNote("");
    setShowBookmarkForm(false);
  };

  const handleSubmitCheckpoint = () => {
    if (!activeCheckpoint) return;
    setCpSubmitted(true);
    onCheckpointAnswered(activeCheckpoint.id, lessonId);
  };

  const handleContinueFromCheckpoint = () => {
    setActiveCheckpoint(null);
    setCpSubmitted(false);
    setCpSelectedOpt(null);
    setCpShortAnswer("");
    setShowCpHint(false);
    if (isUpload && videoElRef.current) {
      videoElRef.current.play().catch(() => {});
      return;
    }
    void playChapterAt(chapterIdx, localSec);
  };

  const instructorDisplay = customVideo?.instructorName || plan.instructorName;

  return (
    <div
      ref={containerRef}
      className="rounded-2xl border border-[#242E52] bg-[#060916] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.5)]"
    >
      {/* Top Player Header */}
      <div className="px-4 py-2.5 bg-[#0E1326] border-b border-[#1F2847] flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2 text-[#CBD5E1] min-w-0">
          <span className="text-[#C4B5FD] font-medium whitespace-nowrap">
            Step {activeChapter.stepNumber} of {chapters.length} · {activeChapter.stepLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate font-medium text-white">{title}</span>
        </div>
        <div className="flex items-center gap-3 text-[#94A3B8] whitespace-nowrap">
          <span>{instructorDisplay}</span>
          <span>{formatVideoTime(totalSec)}</span>
          {isWatched && (
            <span className="inline-flex items-center gap-1 text-[#34D399]">
              <CheckCircle2 className="w-3.5 h-3.5" /> Watched
            </span>
          )}
        </div>
      </div>

      {/* Main Stage */}
      <div className="relative bg-gradient-to-br from-[#070B19] via-[#0B1126] to-[#0D102A] aspect-[16/9] min-h-[270px] flex items-center justify-center overflow-hidden">
        {isEmbed && embedSrc ? (
          <iframe
            src={embedSrc}
            title={title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : isUpload && customVideo?.url ? (
          <video
            ref={videoElRef}
            src={customVideo.url}
            className="w-full h-full object-contain bg-black"
            onLoadedMetadata={(e) => setUploadDuration(e.currentTarget.duration || demoTotalSec)}
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime;
              if (maybeTriggerCheckpoint(uploadSec, t)) {
                e.currentTarget.pause();
                return;
              }
              setUploadSec(t);
            }}
            onWaiting={() => {
              setIsBuffering(true);
              setBufferingLabel("Buffering video...");
            }}
            onPlaying={() => {
              setIsBuffering(false);
              setIsPlaying(true);
            }}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              setIsPlaying(false);
              onWatchedComplete(lessonId);
            }}
            onClick={handleTogglePlay}
          />
        ) : (
          <>
            <div className="w-full h-full flex items-center justify-center p-4 pb-20 sm:p-6 sm:pb-24">
              <SceneCanvas
                visualKey={activeChapter.visualKey}
                sceneIndex={(activeChapter.stepNumber - 1) % 4}
                isPlaying={isPlaying && !isBuffering}
              />
            </div>

            {/* Instructor PiP */}
            <div className="absolute left-3 bottom-3 sm:left-4 sm:bottom-4 flex items-center gap-2.5 rounded-xl bg-[#0B0F1F]/92 backdrop-blur-md border border-[#2A355F] px-2.5 py-2 max-w-[66%] sm:max-w-[52%] shadow-xl">
              <img
                src={ASSETS.instructorMaya}
                alt={instructorDisplay}
                referrerPolicy="no-referrer"
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg object-cover shrink-0 border border-[#A78BFA]/45"
              />
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold text-white truncate">{instructorDisplay}</p>
                <p className="text-[10.5px] text-[#7DD3FC] truncate">{activeChapter.annotation}</p>
              </div>
            </div>

            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#0B0F1F]/80 backdrop-blur-sm border border-[#242E52] text-[10.5px] text-[#CBD5E1]">
              Interactive Demo · Attach real video in Video CMS
            </div>

            {/* Centered Play Button before playback starts */}
            {!isPlaying && !isBuffering && elapsed === 0 && !activeCheckpoint && (
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label="Start synchronized classroom lecture"
                className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[#050814]/45 hover:bg-[#050814]/25 transition-colors"
              >
                <span className="w-16 h-16 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white flex items-center justify-center shadow-[0_0_32px_rgba(139,92,246,0.65)] transition-transform hover:scale-105">
                  <Play className="w-7 h-7 ml-0.5 fill-white" />
                </span>
                <span className="text-[12.5px] font-medium text-white bg-[#0B0F1F]/85 px-3.5 py-1 rounded-lg border border-[#242E52]">
                  {savedProgressSec > 1
                    ? `Continue Lecture (${formatVideoTime(savedProgressSec)})`
                    : `Start 12-Step Lecture (${formatVideoTime(totalSec)})`}
                </span>
              </button>
            )}
          </>
        )}

        {/* Honest Audio Buffering Lock Overlay (animation pauses until voice is ready!) */}
        {isBuffering && !activeCheckpoint && (
          <div className="absolute inset-0 z-10 bg-[#050814]/65 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="rounded-xl bg-[#0E1326] border border-[#38BDF8]/45 px-5 py-3 flex items-center gap-3 text-[13px] text-white shadow-xl">
              <Loader2 className="w-4 h-4 animate-spin text-[#38BDF8]" />
              <span>{bufferingLabel}</span>
            </div>
          </div>
        )}

        {/* Synced Active-Sentence Subtitle Overlay */}
        {showSubtitles && !isEmbed && !activeCheckpoint && (
          <div className="pointer-events-none absolute inset-x-4 bottom-16 sm:bottom-[4.5rem] flex justify-center">
            <p className="max-w-3xl text-center rounded-lg bg-[#050814]/92 backdrop-blur-sm border border-[#38BDF8]/30 px-4 py-2 text-[12.5px] sm:text-[13.5px] text-white font-medium leading-snug shadow-lg">
              {activeSubtitle}
            </p>
          </div>
        )}

        {/* Teacher Pause Checkpoint Overlay */}
        {activeCheckpoint && (
          <div className="absolute inset-0 z-20 bg-[#050814]/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-lg rounded-2xl bg-[#0E1326] border border-[#A78BFA]/55 p-5 sm:p-6 space-y-4 shadow-2xl">
              <div className="flex items-start gap-3">
                <img
                  src={ASSETS.instructorMaya}
                  alt={instructorDisplay}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#A78BFA]/45"
                />
                <div>
                  <p className="text-[11.5px] text-[#7DD3FC] font-medium">
                    Teacher Pause · {formatVideoTime(activeCheckpoint.atSec)}
                  </p>
                  <p className="text-[14.5px] font-semibold text-white mt-0.5 leading-snug">
                    {activeCheckpoint.teacherPrompt}
                  </p>
                </div>
              </div>

              {activeCheckpoint.kind === "mcq" && activeCheckpoint.options ? (
                <div className="space-y-2">
                  {activeCheckpoint.options.map((opt, idx) => {
                    const picked = cpSelectedOpt === idx;
                    const right = idx === activeCheckpoint.correctIndex;
                    let cls = "bg-[#0B0F1F] border-[#1F2847] text-[#CBD5E1] hover:border-[#A78BFA]/50";
                    if (cpSubmitted) {
                      if (right) cls = "bg-[#0D2B24] border-[#34D399]/70 text-white";
                      else if (picked) cls = "bg-[#2C1620] border-[#FB7185]/70 text-white";
                    } else if (picked) cls = "bg-[#1A2146] border-[#A78BFA] text-white";
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => !cpSubmitted && setCpSelectedOpt(idx)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-[13px] transition-colors ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  value={cpShortAnswer}
                  onChange={(e) => setCpShortAnswer(e.target.value)}
                  disabled={cpSubmitted}
                  rows={3}
                  placeholder="Write 1–2 complete sentences in plain English..."
                  className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13px] text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:outline-none"
                />
              )}

              {showCpHint && !cpSubmitted && (
                <p className="text-[12.5px] text-[#FDE047] bg-[#221F12] border border-[#FDE047]/30 rounded-xl px-3 py-2">
                  Hint: {activeCheckpoint.hint}
                </p>
              )}

              {cpSubmitted && (
                <p className="text-[13px] text-[#CBD5E1] bg-[#131C3A] border border-[#38BDF8]/35 rounded-xl px-3.5 py-2.5 leading-relaxed">
                  {activeCheckpoint.explanation}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {!cpSubmitted ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowCpHint((v) => !v)}
                      className="inline-flex items-center gap-1.5 text-[12px] text-[#7DD3FC] hover:text-white"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      {showCpHint ? "Hide Hint" : "Need a Hint?"}
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitCheckpoint}
                      disabled={activeCheckpoint.kind === "mcq" ? cpSelectedOpt === null : !cpShortAnswer.trim()}
                      className="px-4 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-45 text-white text-[13px] font-semibold"
                    >
                      Check Answer
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleContinueFromCheckpoint}
                    className="ml-auto px-5 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[13px] font-semibold"
                  >
                    Continue Lecture
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Controls & Sentence-Highlighted Spoken Script */}
      <div className="p-4 bg-[#0E1326] border-t border-[#1F2847] space-y-3">
        {!isEmbed && (
          <>
            <div className="space-y-1.5">
              <div className="relative flex items-center">
                <input
                  type="range"
                  min={0}
                  max={totalSec}
                  step={0.1}
                  value={Math.min(elapsed, totalSec)}
                  onChange={handleScrub}
                  aria-label="Lesson video progress"
                  className="w-full accent-[#A78BFA] h-1.5 cursor-pointer relative z-10"
                />
                {plan.checkpoints.map((cp) => (
                  <span
                    key={cp.id}
                    title={`Teacher Question at ${formatVideoTime(cp.atSec)}`}
                    style={{ left: `${Math.min(98, (cp.atSec / Math.max(1, totalSec)) * 100)}%` }}
                    className="pointer-events-none absolute w-2 h-2 rounded-full bg-[#FDE047] -translate-x-1/2 z-20"
                  />
                ))}
                {bookmarks.map((bm) => (
                  <span
                    key={bm.id}
                    title={`Bookmark: ${bm.note}`}
                    style={{ left: `${Math.min(98, (bm.timestampSec / Math.max(1, totalSec)) * 100)}%` }}
                    className="pointer-events-none absolute w-2 h-2 rounded-full bg-[#38BDF8] -translate-x-1/2 -top-1.5 z-20"
                  />
                ))}
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8] tabular-nums">
                <span>{formatVideoTime(elapsed)}</span>
                <span className="font-sans text-[#64748B]">
                  {isBuffering
                    ? bufferingLabel
                    : audioMode === "gemini-tts"
                    ? "Master audio clock synced"
                    : audioMode === "browser"
                    ? "Browser voice sentence sync"
                    : "Muted visual playback"}
                </span>
                <span>{formatVideoTime(totalSec)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[12.5px] font-semibold whitespace-nowrap"
                >
                  {isPlaying || isBuffering ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isBuffering ? "Loading..." : isPlaying ? "Pause" : elapsed >= totalSec - 0.5 ? "Watch Again" : "Play"}
                </button>
                <button
                  type="button"
                  onClick={() => handleSkip(-15)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12px] text-[#CBD5E1] inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> 15s
                </button>
                <button
                  type="button"
                  onClick={() => handleSkip(15)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12px] text-[#CBD5E1] inline-flex items-center gap-1"
                >
                  15s <RotateCw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  className="px-2.5 py-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12px] text-[#CBD5E1]"
                >
                  Replay
                </button>

                <div className="inline-flex items-center gap-1.5 pl-1">
                  <button
                    type="button"
                    onClick={() => {
                      const nextMuted = !muted;
                      setMuted(nextMuted);
                      mutedRef.current = nextMuted;
                      if (!nextMuted && isPlaying && audioMode === "muted" && defaultVoice && volumeRef.current > 0.01 && !isUpload && !isEmbed) {
                        void playChapterAt(chapterIdx, localSec);
                      }
                    }}
                    aria-label={muted ? "Unmute" : "Mute"}
                    className="p-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[#CBD5E1]"
                  >
                    {muted || volume <= 0.01 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVolume(val);
                      volumeRef.current = val;
                      if (val > 0.01 && (muted || audioMode === "muted")) {
                        setMuted(false);
                        mutedRef.current = false;
                        if (isPlaying && audioMode === "muted" && defaultVoice && !isUpload && !isEmbed) {
                          void playChapterAt(chapterIdx, localSec);
                        }
                      }
                    }}
                    aria-label="Volume"
                    className="w-16 accent-[#38BDF8] h-1 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  aria-label="Playback speed"
                  className="rounded-lg bg-[#141B34] border border-[#242E52] px-2 py-1.5 font-mono text-[12px] text-[#7DD3FC]"
                >
                  {SPEEDS.map((s) => (
                    <option key={s} value={s}>{s}x</option>
                  ))}
                </select>
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value)}
                  aria-label="Video quality"
                  className="rounded-lg bg-[#141B34] border border-[#242E52] px-2 py-1.5 text-[11.5px] text-[#CBD5E1]"
                >
                  <option value="Auto (HD)">Auto (HD)</option>
                  <option value="1080p Vector">1080p</option>
                  <option value="720p Standard">720p</option>
                </select>
                <button
                  type="button"
                  onClick={() => setShowSubtitles((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[12px] font-medium ${
                    showSubtitles
                      ? "bg-[#1A2146] border-[#A78BFA]/45 text-white"
                      : "bg-[#141B34] border-[#242E52] text-[#94A3B8]"
                  }`}
                >
                  <Subtitles className="w-3.5 h-3.5" /> CC
                </button>
                <button
                  type="button"
                  onClick={() => setShowBookmarkForm((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12px] text-[#7DD3FC]"
                >
                  <Bookmark className="w-3.5 h-3.5" /> Bookmark
                </button>
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                  className="p-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[#CBD5E1]"
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </>
        )}

        {showBookmarkForm && (
          <form onSubmit={handleSaveBookmark} className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#1F2847]">
            <span className="font-mono text-[11.5px] text-[#7DD3FC]">@{formatVideoTime(elapsed)}</span>
            <input
              value={bookmarkNote}
              onChange={(e) => setBookmarkNote(e.target.value)}
              placeholder="Write a quick note about this explanation..."
              className="flex-1 min-w-[180px] rounded-lg bg-[#0B0F1F] border border-[#242E52] px-3 py-1.5 text-[12.5px] text-white placeholder-[#64748B] focus:border-[#38BDF8] focus:outline-none"
            />
            <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-[#38BDF8] text-[#070914] text-[12px] font-semibold">
              Save
            </button>
          </form>
        )}

        {/* Active Chapter Script with Exact Active Sentence Highlighted */}
        <div className="rounded-xl bg-[#0B0F1F] border border-[#1F2847] p-3.5 space-y-2">
          <p className="text-[11.5px] text-[#7DD3FC] font-medium">
            Step {activeChapter.stepNumber}: {activeChapter.stepLabel} — {activeChapter.title}
          </p>
          <p className="text-[13px] leading-relaxed space-x-1">
            {activeCues.map((cue) => {
              const isActive = cue.index === activeSentenceIdx;
              const targetSec =
                activeChapter.offset + cue.startFrac * activeChapter.measuredDuration;
              return (
                <button
                  key={cue.index}
                  type="button"
                  onClick={() => seekToGlobal(targetSec, true)}
                  className={`inline text-left rounded px-0.5 transition-colors ${
                    isActive
                      ? "text-white bg-[#1D2B59] underline decoration-[#38BDF8]/70 underline-offset-4"
                      : "text-[#7C8BA6] hover:text-[#CBD5E1]"
                  }`}
                >
                  {cue.text}{" "}
                </button>
              );
            })}
          </p>
        </div>

        {/* Scrollable 12-Chapter Timeline */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {chapterOffsets.map((ch, idx) => {
            const active = idx === chapterIdx;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => seekToGlobal(ch.offset, isPlaying)}
                className={`text-left px-3 py-2 rounded-xl border transition-colors shrink-0 w-44 ${
                  active
                    ? "bg-[#1A2146] border-[#A78BFA]/60 text-white"
                    : "bg-[#0B0F1F] border-[#1F2847] text-[#94A3B8] hover:text-white hover:border-[#2E3A66]"
                }`}
              >
                <p className="font-mono text-[10.5px] text-[#7DD3FC] tabular-nums">
                  {formatVideoTime(ch.offset)} · Step {ch.stepNumber}/12
                </p>
                <p className="text-[12px] font-medium truncate mt-0.5">{ch.title}</p>
                <p className="text-[10.5px] text-[#64748B] truncate">{ch.stepLabel}</p>
              </button>
            );
          })}
        </div>

        {!isEmbed && plan.checkpoints.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11.5px] text-[#94A3B8]">
            <MessageSquare className="w-3.5 h-3.5 text-[#FDE047]" />
            <span>In-video checks:</span>
            {plan.checkpoints.map((cp, idx) => {
              const done = Boolean(answeredCheckpoints[cp.id]);
              return (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => {
                    haltAllPlaybackEngines();
                    setIsPlaying(false);
                    setIsBuffering(false);
                    setActiveCheckpoint(cp);
                    setCpSubmitted(false);
                    setShowCpHint(false);
                  }}
                  className={`px-2.5 py-1 rounded-lg border transition-colors ${
                    done
                      ? "bg-[#0D2B24] border-[#34D399]/40 text-[#34D399]"
                      : "bg-[#141B34] border-[#242E52] text-[#CBD5E1] hover:text-white"
                  }`}
                >
                  Q{idx + 1} at {formatVideoTime(cp.atSec)} {done ? "✓" : ""}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
