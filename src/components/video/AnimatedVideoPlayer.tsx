import { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, Volume2, VolumeX, Subtitles, CheckCircle2 } from "lucide-react";
import { SceneCanvas } from "./SceneCanvas";
import { speakAsBubblu, stopBubbluVoice } from "../../lib/voice";
import type { VideoScene } from "../../types/cloudverse";

interface AnimatedVideoPlayerProps {
  lessonId: string;
  title: string;
  scenes: VideoScene[];
  defaultVoice: boolean;
  onWatchedComplete: (lessonId: string) => void;
  isWatched: boolean;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export function AnimatedVideoPlayer({
  lessonId,
  title,
  scenes,
  defaultVoice,
  onWatchedComplete,
  isWatched,
}: AnimatedVideoPlayerProps) {
  const totalSec = scenes.reduce((sum, s) => sum + s.durationSec, 0);
  const [elapsed, setElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1); // 1x
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [narrationOn, setNarrationOn] = useState(defaultVoice);
  const lastSpokenSceneRef = useRef<number>(-1);
  const completedRef = useRef<boolean>(false);

  const speed = SPEEDS[speedIdx];

  // Reset player whenever lesson changes
  useEffect(() => {
    stopBubbluVoice();
    setElapsed(0);
    setIsPlaying(false);
    lastSpokenSceneRef.current = -1;
    completedRef.current = false;
  }, [lessonId]);

  // Stop voice on unmount
  useEffect(() => {
    return () => stopBubbluVoice();
  }, []);

  // Determine current scene from elapsed time
  let acc = 0;
  let sceneIndex = 0;
  for (let i = 0; i < scenes.length; i++) {
    if (elapsed >= acc && elapsed < acc + scenes[i].durationSec) {
      sceneIndex = i;
      break;
    }
    if (i === scenes.length - 1) sceneIndex = scenes.length - 1;
    acc += scenes[i].durationSec;
  }
  const activeScene = scenes[sceneIndex];

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 0.1 * speed;
        if (next >= totalSec) {
          setIsPlaying(false);
          if (!completedRef.current) {
            completedRef.current = true;
            onWatchedComplete(lessonId);
          }
          return totalSec;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [isPlaying, speed, totalSec, lessonId, onWatchedComplete]);

  // Voice narration when entering a new scene while playing
  useEffect(() => {
    if (!isPlaying || !narrationOn) return;
    if (lastSpokenSceneRef.current === sceneIndex) return;
    lastSpokenSceneRef.current = sceneIndex;
    speakAsBubblu(activeScene.narration);
  }, [isPlaying, narrationOn, sceneIndex, activeScene.narration]);

  const jumpToScene = (idx: number) => {
    stopBubbluVoice();
    const offset = scenes.slice(0, idx).reduce((s, sc) => s + sc.durationSec, 0);
    setElapsed(offset);
    lastSpokenSceneRef.current = -1;
    if (isPlaying && narrationOn) {
      speakAsBubblu(scenes[idx].narration);
      lastSpokenSceneRef.current = idx;
    }
  };

  const handleTogglePlay = () => {
    if (elapsed >= totalSec) {
      setElapsed(0);
      lastSpokenSceneRef.current = -1;
      setIsPlaying(true);
      return;
    }
    if (isPlaying) {
      stopBubbluVoice();
      setIsPlaying(false);
    } else {
      lastSpokenSceneRef.current = -1;
      setIsPlaying(true);
    }
  };

  const handleReplay = () => {
    stopBubbluVoice();
    setElapsed(0);
    lastSpokenSceneRef.current = -1;
    setIsPlaying(true);
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setElapsed(val);
    lastSpokenSceneRef.current = -1;
  };

  const formatTime = (sec: number) => {
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r.toString().padStart(2, "0")}`;
  };

  return (
    <div className="rounded-2xl border border-[#242E52] bg-[#080C1B] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
      {/* Player Stage Header */}
      <div className="px-4 py-2.5 bg-[#0E1326] border-b border-[#1F2847] flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2 text-[#CBD5E1] min-w-0">
          <span className="text-[#A78BFA] font-medium whitespace-nowrap">Animated Lesson</span>
          <span aria-hidden="true">·</span>
          <span className="truncate font-medium text-white">{title}</span>
        </div>
        <div className="flex items-center gap-2 text-[#7DD3FC] whitespace-nowrap">
          <span>Highlight: {activeScene.highlight}</span>
          {isWatched && (
            <span className="inline-flex items-center gap-1 text-[#34D399]">
              <CheckCircle2 className="w-3.5 h-3.5" /> Watched
            </span>
          )}
        </div>
      </div>

      {/* Animated SVG Stage */}
      <div className="relative bg-gradient-to-br from-[#070A18] via-[#0B1024] to-[#0D1029] aspect-[16/7] min-h-[210px] sm:min-h-[260px] flex items-center justify-center p-2 sm:p-4">
        <SceneCanvas
          visualKey={activeScene.visualKey}
          sceneIndex={sceneIndex}
          isPlaying={isPlaying}
        />

        {/* Subtle centered play CTA before user starts */}
        {!isPlaying && elapsed === 0 && (
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label="Play animated lesson"
            className="absolute inset-0 flex items-center justify-center bg-[#070914]/35 hover:bg-[#070914]/20 transition-colors"
          >
            <span className="w-16 h-16 rounded-full bg-[#8B5CF6] hover:bg-[#7C3AED] text-white flex items-center justify-center shadow-[0_0_32px_rgba(139,92,246,0.65)] transition-transform hover:scale-105">
              <Play className="w-7 h-7 ml-0.5 fill-white" />
            </span>
          </button>
        )}
      </div>

      {/* Synced Subtitles Bar */}
      {showSubtitles && (
        <div className="px-5 py-3 bg-[#0C1124] border-t border-[#1A223D] text-center">
          <p className="text-[13.5px] sm:text-[14.5px] text-[#F1F5F9] leading-relaxed">
            {activeScene.subtitle}
          </p>
        </div>
      )}

      {/* Scrubber & Controls */}
      <div className="p-4 bg-[#0E1326] border-t border-[#1F2847] space-y-3">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11.5px] text-[#94A3B8] tabular-nums w-9">
            {formatTime(elapsed)}
          </span>
          <input
            type="range"
            min={0}
            max={totalSec}
            step={0.1}
            value={elapsed}
            onChange={handleScrub}
            aria-label="Lesson video progress"
            className="flex-1 accent-[#A78BFA] h-1.5 cursor-pointer"
          />
          <span className="font-mono text-[11.5px] text-[#94A3B8] tabular-nums w-9 text-right">
            {formatTime(totalSec)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[12.5px] font-semibold transition-colors whitespace-nowrap"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? "Pause" : elapsed >= totalSec ? "Watch Again" : "Play"}
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12.5px] text-[#CBD5E1] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay
            </button>
            <button
              type="button"
              onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
              className="px-2.5 py-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] font-mono text-[12px] text-[#7DD3FC] tabular-nums"
              title="Change playback speed"
            >
              {speed}x
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSubtitles((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-medium transition-colors whitespace-nowrap ${
                showSubtitles
                  ? "bg-[#1A2146] border-[#A78BFA]/45 text-white"
                  : "bg-[#141B34] border-[#242E52] text-[#94A3B8]"
              }`}
            >
              <Subtitles className="w-3.5 h-3.5" />
              Subtitles
            </button>
            <button
              type="button"
              onClick={() => {
                if (narrationOn) stopBubbluVoice();
                setNarrationOn((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-medium transition-colors whitespace-nowrap ${
                narrationOn
                  ? "bg-[#14253B] border-[#38BDF8]/45 text-[#7DD3FC]"
                  : "bg-[#141B34] border-[#242E52] text-[#94A3B8]"
              }`}
            >
              {narrationOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              Voice {narrationOn ? "On" : "Off"}
            </button>
          </div>
        </div>

        {/* Chapter Navigation */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {scenes.map((sc, idx) => {
            const active = idx === sceneIndex;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => jumpToScene(idx)}
                className={`text-left px-3 py-2 rounded-xl border transition-colors ${
                  active
                    ? "bg-[#1A2146] border-[#A78BFA]/60 text-white"
                    : "bg-[#0B0F1F] border-[#1F2847] text-[#94A3B8] hover:text-white hover:border-[#2E3A66]"
                }`}
              >
                <p className="font-mono text-[10.5px] text-[#7DD3FC]">Scene {idx + 1}</p>
                <p className="text-[12px] font-medium truncate mt-0.5">{sc.title}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
