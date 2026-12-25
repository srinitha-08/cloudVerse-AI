import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Server,
  Eye,
  Power,
  Trash2,
  BookOpen,
  Lightbulb,
  ClipboardCheck,
  ShieldAlert,
  Loader2,
  MousePointer2,
  Sparkles,
  ArrowRight,
  Cpu,
  HardDrive,
  Activity,
} from "lucide-react";
import { BubbluAvatar } from "../BubbluAvatar";
import { preloadChapterAudio } from "../../lib/lectureAudio";
import { speakAsBubblu, stopBubbluVoice } from "../../lib/voice";
import {
  VM_WORKSHOP_ID,
  VM_WORKSHOP_META,
  VM_DEMO_STEPS,
  VM_PRACTICE_STEPS,
  VM_CHALLENGE_BRIEF,
  VM_OS_OPTIONS,
  VM_CPU_OPTIONS,
  VM_RAM_OPTIONS,
  VM_STORAGE_OPTIONS,
  deriveServerSizeLabel,
  estimateSimMonthlyCost,
  evaluateVmChallenge,
  type ChallengeEvalResult,
  type DemoStepDef,
  type VmDraftConfig,
} from "../../data/vmWorkshop";
import type {
  LabBubbluContext,
  VirtualServer,
  WorkshopMode,
  WorkshopProgressRecord,
} from "../../types/cloudverse";

export interface VmWorkshopUpdatePayload {
  workshopId: string;
  demoCompleted?: boolean;
  practiceCompleted?: boolean;
  challengePassed?: boolean;
  challengeScore?: number;
  incrementAttempt?: boolean;
  demonstratedSkillIds?: string[];
  xpAward?: number;
  toastMessage?: string;
  verifiedVm?: VirtualServer;
}

interface VmWorkshopPanelProps {
  completedLessonIds: string[];
  existingRecord?: WorkshopProgressRecord;
  bubbluVoiceEnabled: boolean;
  onOpenLesson: (courseId: string, lessonId: string) => void;
  onSaveWorkshopResult: (payload: VmWorkshopUpdatePayload) => void;
  onContextChange?: (ctx: LabBubbluContext) => void;
}

function makeSimulatedIp(seed: number): string {
  return `10.0.2.${20 + (seed % 200)}`;
}

function buildServerFromDraft(draft: VmDraftConfig, tag: string): VirtualServer {
  const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const seed = Math.floor(Math.random() * 180) + 1;
  return {
    id: `ws-vm-${tag}-${Date.now()}`,
    name: draft.name.trim() || "staging-vm-01",
    region: "Asia South (Mumbai)",
    size: deriveServerSizeLabel(draft.cpu, draft.ramGb),
    os: draft.os,
    status: "Running",
    ipAddress: makeSimulatedIp(seed),
    connectedNetworkId: "net-default",
    createdAt: `Today, ${now}`,
    cpu: draft.cpu,
    ramGb: draft.ramGb,
    storageGb: draft.storageGb,
    inspected: false,
    lastEvent: `Booted ${draft.os} (${draft.cpu} vCPU, ${draft.ramGb} GB RAM, ${draft.storageGb} GB SSD)`,
  };
}

const DEFAULT_DEMO_DRAFT: VmDraftConfig = {
  name: "",
  os: "Debian",
  cpu: 1,
  ramGb: 1,
  storageGb: 20,
};

const DEFAULT_PRACTICE_DRAFT: VmDraftConfig = {
  name: "portal-practice-01",
  os: "Debian",
  cpu: 1,
  ramGb: 1,
  storageGb: 20,
};

const DEFAULT_CHALLENGE_DRAFT: VmDraftConfig = {
  name: "",
  os: "Debian",
  cpu: 1,
  ramGb: 2,
  storageGb: 20,
};

export function VmWorkshopPanel({
  completedLessonIds,
  existingRecord,
  bubbluVoiceEnabled,
  onOpenLesson,
  onSaveWorkshopResult,
  onContextChange,
}: VmWorkshopPanelProps) {
  const [mode, setMode] = useState<WorkshopMode>("demo");

  // Demo mode state
  const [demoStepIdx, setDemoStepIdx] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoBuffering, setDemoBuffering] = useState(false);
  const [demoMuted, setDemoMuted] = useState(false);
  const [demoDraft, setDemoDraft] = useState<VmDraftConfig>(DEFAULT_DEMO_DRAFT);
  const [demoServers, setDemoServers] = useState<VirtualServer[]>([]);
  const [demoInspectId, setDemoInspectId] = useState<string | null>(null);
  const [demoFinished, setDemoFinished] = useState(Boolean(existingRecord?.demoCompleted));
  const [demoActionApplied, setDemoActionApplied] = useState<Record<string, boolean>>({});
  const [demoCaption, setDemoCaption] = useState(VM_DEMO_STEPS[0].caption);
  const [demoAudioMode, setDemoAudioMode] = useState<"gemini-tts" | "browser" | "idle">("idle");
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visible: boolean; clicking: boolean }>({
    x: 40,
    y: 40,
    visible: false,
    clicking: false,
  });

  // Practice mode state
  const [practiceDraft, setPracticeDraft] = useState<VmDraftConfig>(DEFAULT_PRACTICE_DRAFT);
  const [practiceServers, setPracticeServers] = useState<VirtualServer[]>([]);
  const [practiceInspectId, setPracticeInspectId] = useState<string | null>(null);
  const [practiceStepIdx, setPracticeStepIdx] = useState(0);
  const [practiceMistake, setPracticeMistake] = useState<string | null>(null);
  const [practiceNotice, setPracticeNotice] = useState<string | null>(null);
  const [practiceShowHint, setPracticeShowHint] = useState(false);
  const [practiceSpeakingHint, setPracticeSpeakingHint] = useState(false);
  const [practiceDone, setPracticeDone] = useState(Boolean(existingRecord?.practiceCompleted));

  // Challenge mode state
  const [challengeDraft, setChallengeDraft] = useState<VmDraftConfig>(DEFAULT_CHALLENGE_DRAFT);
  const [challengeServers, setChallengeServers] = useState<VirtualServer[]>([]);
  const [challengeInspectId, setChallengeInspectId] = useState<string | null>(null);
  const [challengeResult, setChallengeResult] = useState<ChallengeEvalResult | null>(null);

  // Refs for master audio clock & dynamic cursor positioning
  const consoleRef = useRef<HTMLDivElement | null>(null);
  const demoAudioRef = useRef<HTMLAudioElement | null>(null);
  const demoRunIdRef = useRef(0);
  const fallbackTimerRef = useRef<number | null>(null);
  const clickPulseTimerRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const demonstratedSkills = useMemo(() => {
    return new Set(existingRecord?.demonstratedSkillIds || []);
  }, [existingRecord?.demonstratedSkillIds]);

  const activeDemoStep = VM_DEMO_STEPS[demoStepIdx] || VM_DEMO_STEPS[0];
  const activePracticeStep = VM_PRACTICE_STEPS[practiceStepIdx];

  // Pick active console slice based on current mode
  const activeDraft =
    mode === "demo" ? demoDraft : mode === "practice" ? practiceDraft : challengeDraft;
  const activeServers =
    mode === "demo" ? demoServers : mode === "practice" ? practiceServers : challengeServers;
  const activeInspectId =
    mode === "demo" ? demoInspectId : mode === "practice" ? practiceInspectId : challengeInspectId;
  const inspectedServer = activeServers.find((s) => s.id === activeInspectId) || null;

  // Publish live lab context so Ask Bubblu answers using the exact current step & VM settings
  useEffect(() => {
    if (!onContextChange) return;
    const summary =
      activeServers.length > 0
        ? activeServers
            .slice(0, 3)
            .map(
              (s) =>
                `${s.name} (${s.status}, ${s.os}, ${s.cpu ?? 1} vCPU, ${s.ramGb ?? 1} GB RAM, ${s.storageGb ?? 20} GB SSD, IP ${s.ipAddress}${s.inspected ? ", inspected" : ""})`
            )
            .join("; ")
        : "No VM launched yet in this mode.";

    if (mode === "demo") {
      onContextChange({
        tab: "VM Workshop",
        workshopMode: "demo",
        stepNumber: activeDemoStep.stepNumber,
        totalSteps: VM_DEMO_STEPS.length,
        stepTitle: activeDemoStep.title,
        stepInstruction: activeDemoStep.caption,
        draftConfig: { ...activeDraft },
        instanceSummary: summary,
        serverCount: activeServers.length,
      });
    } else if (mode === "practice") {
      const pStep = activePracticeStep;
      onContextChange({
        tab: "VM Workshop",
        workshopMode: "practice",
        stepNumber: pStep ? pStep.stepNumber : VM_PRACTICE_STEPS.length,
        totalSteps: VM_PRACTICE_STEPS.length,
        stepTitle: pStep ? pStep.title : "Practice complete",
        stepInstruction: pStep ? pStep.instruction : "All guided practice steps completed.",
        draftConfig: { ...activeDraft },
        instanceSummary: summary,
        serverCount: activeServers.length,
      });
    } else {
      onContextChange({
        tab: "VM Workshop",
        workshopMode: "challenge",
        stepTitle: VM_CHALLENGE_BRIEF.title,
        stepInstruction: VM_CHALLENGE_BRIEF.prompt,
        draftConfig: { ...activeDraft },
        instanceSummary: summary,
        serverCount: activeServers.length,
      });
    }
  }, [
    onContextChange,
    mode,
    activeDemoStep,
    activePracticeStep,
    activeDraft,
    activeServers,
  ]);

  // Clean up all timers and audio safely
  const stopAllDemoAudio = useCallback(() => {
    demoRunIdRef.current += 1;
    if (fallbackTimerRef.current) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (clickPulseTimerRef.current) {
      window.clearTimeout(clickPulseTimerRef.current);
      clickPulseTimerRef.current = null;
    }
    if (demoAudioRef.current) {
      demoAudioRef.current.pause();
      demoAudioRef.current.onended = null;
      demoAudioRef.current.onerror = null;
      demoAudioRef.current.oncanplay = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setDemoBuffering(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopAllDemoAudio();
      stopBubbluVoice();
    };
  }, [stopAllDemoAudio]);

  // Move animated cursor cleanly onto the active target control in Demo mode
  const updateCursorToTarget = useCallback((controlId: string, pulse = false) => {
    const container = consoleRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`[data-ws-control="${controlId}"]`);
    if (!target) {
      setCursorPos((p) => ({ ...p, visible: false }));
      return;
    }
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    const x = Math.max(12, Math.min(cRect.width - 20, tRect.left - cRect.left + tRect.width * 0.55));
    const y = Math.max(12, Math.min(cRect.height - 20, tRect.top - cRect.top + tRect.height * 0.55));
    setCursorPos({ x, y, visible: true, clicking: pulse });
    if (pulse) {
      if (clickPulseTimerRef.current) window.clearTimeout(clickPulseTimerRef.current);
      clickPulseTimerRef.current = window.setTimeout(() => {
        if (mountedRef.current) setCursorPos((p) => ({ ...p, clicking: false }));
      }, 450);
    }
  }, []);

  // Re-measure cursor on resize or step change while in demo mode
  useEffect(() => {
    if (mode !== "demo") {
      setCursorPos((p) => ({ ...p, visible: false }));
      return;
    }
    const raf = window.requestAnimationFrame(() => updateCursorToTarget(activeDemoStep.targetControlId, false));
    const onResize = () => updateCursorToTarget(activeDemoStep.targetControlId, false);
    window.addEventListener("resize", onResize);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [mode, activeDemoStep.targetControlId, demoServers.length, demoInspectId, updateCursorToTarget]);

  // Apply the actual simulated console state mutation for a demo step
  const applyDemoStepAction = useCallback((step: DemoStepDef) => {
    setDemoActionApplied((prev) => ({ ...prev, [step.id]: true }));
    switch (step.actionType) {
      case "set-name":
        setDemoDraft((d) => ({ ...d, name: String(step.actionValue || "staging-demo-01") }));
        break;
      case "select-os":
        setDemoDraft((d) => ({ ...d, os: (step.actionValue as VirtualServer["os"]) || "Ubuntu Linux" }));
        break;
      case "select-cpu":
        setDemoDraft((d) => ({ ...d, cpu: Number(step.actionValue) || 2 }));
        break;
      case "select-ram":
        setDemoDraft((d) => ({ ...d, ramGb: Number(step.actionValue) || 4 }));
        break;
      case "select-storage":
        setDemoDraft((d) => ({ ...d, storageGb: Number(step.actionValue) || 50 }));
        break;
      case "launch": {
        setDemoServers((prev) => {
          if (prev.length > 0) return prev;
          const created = buildServerFromDraft(
            {
              name: "staging-demo-01",
              os: "Ubuntu Linux",
              cpu: 2,
              ramGb: 4,
              storageGb: 50,
            },
            "demo"
          );
          return [created];
        });
        break;
      }
      case "inspect": {
        setDemoServers((prev) => {
          if (prev.length === 0) return prev;
          const first = prev[0];
          setDemoInspectId(first.id);
          return prev.map((s) =>
            s.id === first.id
              ? { ...s, inspected: true, lastEvent: `Inspected health & private IP (${s.ipAddress})` }
              : s
          );
        });
        break;
      }
      case "stop": {
        setDemoServers((prev) =>
          prev.map((s, i) =>
            i === 0
              ? { ...s, status: "Stopped", lastEvent: "Stopped cleanly to prevent idle compute cost" }
              : s
          )
        );
        break;
      }
    }
  }, []);

  const markDemoComplete = useCallback(() => {
    setDemoFinished(true);
    setDemoPlaying(false);
    if (!existingRecord?.demoCompleted) {
      onSaveWorkshopResult({
        workshopId: VM_WORKSHOP_ID,
        demoCompleted: true,
        xpAward: VM_WORKSHOP_META.xpDemo,
        toastMessage: `Demo watched! Ready to practice hands-on? (+${VM_WORKSHOP_META.xpDemo} XP)`,
      });
    }
  }, [existingRecord?.demoCompleted, onSaveWorkshopResult]);

  // Core synchronized demo runner: loads narration first -> animates cursor + mutates UI -> advances ONLY after audio finishes
  const runDemoStep = useCallback(
    async (index: number, autoContinue: boolean) => {
      stopAllDemoAudio();
      const runId = demoRunIdRef.current;
      const step = VM_DEMO_STEPS[index];
      if (!step) return;

      setDemoStepIdx(index);
      setDemoCaption(step.caption);
      setDemoPlaying(autoContinue);
      setDemoBuffering(true);

      // Glide cursor immediately to target control
      window.requestAnimationFrame(() => updateCursorToTarget(step.targetControlId, false));

      const segment = await preloadChapterAudio(
        VM_WORKSHOP_ID,
        step.id,
        step.narration,
        step.estimatedSec,
        "teacher"
      );

      if (!mountedRef.current || runId !== demoRunIdRef.current) return;
      setDemoBuffering(false);
      setDemoAudioMode(segment.mode);

      // Only preload the next step AFTER current step audio finishes loading so requests don't compete
      const nextStep = VM_DEMO_STEPS[index + 1];
      if (nextStep && autoContinue && !demoMuted) {
        void preloadChapterAudio(VM_WORKSHOP_ID, nextStep.id, nextStep.narration, nextStep.estimatedSec, "teacher");
      }

      // Perform the visual click pulse and real console mutation right as narration starts
      updateCursorToTarget(step.targetControlId, true);
      applyDemoStepAction(step);

      const finishStep = () => {
        if (!mountedRef.current || runId !== demoRunIdRef.current) return;
        if (index < VM_DEMO_STEPS.length - 1) {
          if (autoContinue) {
            advanceTimerRef.current = window.setTimeout(() => {
              if (mountedRef.current && runId === demoRunIdRef.current) {
                void runDemoStep(index + 1, true);
              }
            }, 500);
          } else {
            setDemoPlaying(false);
          }
        } else {
          markDemoComplete();
        }
      };

      if (demoMuted) {
        fallbackTimerRef.current = window.setTimeout(finishStep, 3200);
        return;
      }

      if (segment.objectUrl && segment.mode === "gemini-tts") {
        if (!demoAudioRef.current) {
          demoAudioRef.current = new Audio();
        }
        const audio = demoAudioRef.current;
        audio.src = segment.objectUrl;
        audio.currentTime = 0;
        audio.volume = 0.92;
        audio.onended = finishStep;
        audio.onerror = () => {
          fallbackTimerRef.current = window.setTimeout(finishStep, Math.max(3000, step.estimatedSec * 650));
        };
        try {
          await audio.play();
        } catch {
          fallbackTimerRef.current = window.setTimeout(finishStep, Math.max(3000, step.estimatedSec * 650));
        }
        return;
      }

      // Browser SpeechSynthesis fallback locked to end callback
      if (typeof window === "undefined") return;
      const synth = (window as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
      if (synth) {
        synth.cancel();
        const utter = new SpeechSynthesisUtterance(step.narration);
        utter.rate = 0.97;
        utter.pitch = 1.02;
        utter.volume = 0.92;
        const voices = synth.getVoices();
        const pick =
          voices.find((v) => /google us english|samantha|aria|zira/i.test(v.name)) ||
          voices.find((v) => v.lang.startsWith("en"));
        if (pick) utter.voice = pick;
        utter.onend = finishStep;
        utter.onerror = () => {
          fallbackTimerRef.current = window.setTimeout(finishStep, 3800);
        };
        synth.speak(utter);
      } else {
        fallbackTimerRef.current = window.setTimeout(finishStep, 3800);
      }
    },
    [applyDemoStepAction, demoMuted, markDemoComplete, stopAllDemoAudio, updateCursorToTarget]
  );

  // Sync mute state immediately onto live audio
  useEffect(() => {
    if (demoAudioRef.current) {
      demoAudioRef.current.muted = demoMuted;
    }
    if (demoMuted && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, [demoMuted]);

  const handleDemoTogglePlay = () => {
    if (demoPlaying) {
      stopAllDemoAudio();
      setDemoPlaying(false);
    } else {
      void runDemoStep(demoStepIdx, true);
    }
  };

  const handleDemoReplay = () => {
    stopAllDemoAudio();
    setDemoDraft(DEFAULT_DEMO_DRAFT);
    setDemoServers([]);
    setDemoInspectId(null);
    setDemoActionApplied({});
    setDemoStepIdx(0);
    setDemoCaption(VM_DEMO_STEPS[0].caption);
    window.setTimeout(() => {
      if (mountedRef.current) void runDemoStep(0, true);
    }, 80);
  };

  const handleDemoNextStep = () => {
    const nextIdx = Math.min(VM_DEMO_STEPS.length - 1, demoStepIdx + 1);
    if (!demoActionApplied[activeDemoStep.id]) {
      applyDemoStepAction(activeDemoStep);
    }
    if (demoStepIdx >= VM_DEMO_STEPS.length - 1) {
      stopAllDemoAudio();
      markDemoComplete();
      return;
    }
    void runDemoStep(nextIdx, demoPlaying);
  };

  const handleSwitchMode = (nextMode: WorkshopMode) => {
    stopAllDemoAudio();
    stopBubbluVoice();
    setDemoPlaying(false);
    setPracticeSpeakingHint(false);
    setMode(nextMode);
  };

  // --- PRACTICE MODE HANDLERS (Guided with instant mistake explanations + Bubblu hints) ---
  const advancePractice = (nextIdx: number, message: string) => {
    setPracticeMistake(null);
    setPracticeShowHint(false);
    setPracticeNotice(message);
    if (nextIdx >= VM_PRACTICE_STEPS.length) {
      setPracticeStepIdx(VM_PRACTICE_STEPS.length);
      setPracticeDone(true);
      onSaveWorkshopResult({
        workshopId: VM_WORKSHOP_ID,
        practiceCompleted: true,
        demonstratedSkillIds: ["vm-rightsize", "vm-launch", "vm-inspect", "vm-stop-cost"],
        xpAward: existingRecord?.practiceCompleted ? 0 : VM_WORKSHOP_META.xpPractice,
        toastMessage: existingRecord?.practiceCompleted
          ? "Guided practice replayed cleanly!"
          : `Guided practice complete! Skills demonstrated (+${VM_WORKSHOP_META.xpPractice} XP)`,
      });
    } else {
      setPracticeStepIdx(nextIdx);
    }
  };

  const handleAskBubbluHint = async (speak: boolean) => {
    if (!activePracticeStep) return;
    setPracticeShowHint(true);
    if (speak && bubbluVoiceEnabled) {
      setPracticeSpeakingHint(true);
      await speakAsBubblu(activePracticeStep.bubbluHint, { speaker: "bubblu", volume: 0.9 });
      if (mountedRef.current) setPracticeSpeakingHint(false);
    }
  };

  const handleResetPractice = () => {
    stopBubbluVoice();
    setPracticeDraft(DEFAULT_PRACTICE_DRAFT);
    setPracticeServers([]);
    setPracticeInspectId(null);
    setPracticeStepIdx(0);
    setPracticeMistake(null);
    setPracticeNotice(null);
    setPracticeShowHint(false);
  };

  // --- SHARED CONSOLE MUTATION HANDLERS ---
  const handleSelectOs = (os: VirtualServer["os"]) => {
    if (mode === "demo") return;
    if (mode === "practice") {
      setPracticeDraft((d) => ({ ...d, os }));
      if (practiceStepIdx === 0) {
        if (os === "Ubuntu Linux") {
          advancePractice(1, VM_PRACTICE_STEPS[0].successNote);
        } else {
          setPracticeMistake(
            `You selected ${os}. While ${os} is real Linux, this staging ticket asks for Ubuntu Linux so teammates share familiar setup guides.`
          );
        }
      }
      return;
    }
    setChallengeDraft((d) => ({ ...d, os }));
  };

  const handleSelectCpu = (cpu: number) => {
    if (mode === "demo") return;
    if (mode === "practice") {
      setPracticeDraft((d) => ({ ...d, cpu }));
      if (practiceStepIdx === 1) {
        if (cpu === 2) {
          advancePractice(2, VM_PRACTICE_STEPS[1].successNote);
        } else if (cpu < 2) {
          setPracticeMistake("1 vCPU may feel sluggish for a staging web portal. Pick 2 vCPU for smooth testing.");
        } else {
          setPracticeMistake("4 vCPU doubles your simulated compute bill for a small test server. Right-size down to 2 vCPU.");
        }
      }
      return;
    }
    setChallengeDraft((d) => ({ ...d, cpu }));
  };

  const handleSelectRam = (ramGb: number) => {
    if (mode === "demo") return;
    if (mode === "practice") {
      setPracticeDraft((d) => ({ ...d, ramGb }));
      if (practiceStepIdx === 2) {
        if (ramGb === 4) {
          advancePractice(3, VM_PRACTICE_STEPS[2].successNote);
        } else if (ramGb < 4) {
          setPracticeMistake(`${ramGb} GB RAM is tight for staging services. Choose 4 GB RAM so apps don't run out of memory.`);
        } else {
          setPracticeMistake("8 GB RAM is more than this staging server needs and increases monthly cost. Choose 4 GB RAM.");
        }
      }
      return;
    }
    setChallengeDraft((d) => ({ ...d, ramGb }));
  };

  const handleSelectStorage = (storageGb: number) => {
    if (mode === "demo") return;
    if (mode === "practice") {
      setPracticeDraft((d) => ({ ...d, storageGb }));
      if (practiceStepIdx === 3) {
        if (storageGb === 50) {
          advancePractice(4, VM_PRACTICE_STEPS[3].successNote);
        } else if (storageGb < 50) {
          setPracticeMistake("20 GB leaves very little space after OS updates and logs. Choose 50 GB SSD.");
        } else {
          setPracticeMistake("100 GB adds extra storage cost you don't need yet. Choose 50 GB SSD.");
        }
      }
      return;
    }
    setChallengeDraft((d) => ({ ...d, storageGb }));
  };

  const handleLaunchVm = () => {
    if (mode === "demo") return;
    if (mode === "practice") {
      if (practiceStepIdx < 4) {
        setPracticeMistake(
          `Finish Step ${practiceStepIdx + 1} (${VM_PRACTICE_STEPS[practiceStepIdx].title}) before launching your VM.`
        );
        return;
      }
      const created = buildServerFromDraft(practiceDraft, "practice");
      setPracticeServers((prev) => [created, ...prev]);
      if (practiceStepIdx === 4) {
        advancePractice(5, VM_PRACTICE_STEPS[4].successNote);
      }
      return;
    }
    // Challenge mode: unrestricted launch so students experience real mistakes/checks
    const cleanName = challengeDraft.name.trim() || `vm-${challengeServers.length + 1}`;
    const created = buildServerFromDraft({ ...challengeDraft, name: cleanName }, "chal");
    setChallengeServers((prev) => [created, ...prev]);
    setChallengeResult(null);
  };

  const handleInspectVm = (serverId: string) => {
    if (mode === "demo") return;
    const markInspected = (prev: VirtualServer[]) =>
      prev.map((s) =>
        s.id === serverId
          ? { ...s, inspected: true, lastEvent: `Inspected health status & IP (${s.ipAddress})` }
          : s
      );
    if (mode === "practice") {
      setPracticeServers(markInspected);
      setPracticeInspectId(serverId);
      if (practiceStepIdx === 5) {
        advancePractice(6, VM_PRACTICE_STEPS[5].successNote);
      }
      return;
    }
    setChallengeServers(markInspected);
    setChallengeInspectId(serverId);
  };

  const handleTogglePowerVm = (serverId: string) => {
    if (mode === "demo") return;
    const toggle = (prev: VirtualServer[]) =>
      prev.map((s) => {
        if (s.id !== serverId) return s;
        const nextStatus: VirtualServer["status"] = s.status === "Running" ? "Stopped" : "Running";
        return {
          ...s,
          status: nextStatus,
          lastEvent:
            nextStatus === "Stopped"
              ? "Stopped cleanly — compute cost paused"
              : "Restarted virtual machine — services booting",
        };
      });

    if (mode === "practice") {
      const target = practiceServers.find((s) => s.id === serverId);
      setPracticeServers(toggle);
      if (practiceStepIdx === 6 && target?.status === "Running") {
        advancePractice(7, VM_PRACTICE_STEPS[6].successNote);
      }
      return;
    }
    setChallengeServers(toggle);
  };

  const handleDeleteVm = (serverId: string) => {
    if (mode === "demo") return;
    if (mode === "practice") {
      setPracticeServers((prev) => prev.filter((s) => s.id !== serverId));
      if (practiceInspectId === serverId) setPracticeInspectId(null);
      return;
    }
    setChallengeServers((prev) => prev.filter((s) => s.id !== serverId));
    if (challengeInspectId === serverId) setChallengeInspectId(null);
  };

  // --- CHALLENGE VERIFICATION & RETRY ---
  const handleVerifyChallenge = () => {
    const evalRes = evaluateVmChallenge(challengeServers);
    setChallengeResult(evalRes);
    const verifiedVm =
      challengeServers.find((s) => s.name.trim().toLowerCase() === "portal-staging-01") ||
      challengeServers[0];

    const firstPass = evalRes.passed && !existingRecord?.challengePassed;
    onSaveWorkshopResult({
      workshopId: VM_WORKSHOP_ID,
      challengePassed: evalRes.passed || Boolean(existingRecord?.challengePassed),
      challengeScore: evalRes.score,
      incrementAttempt: true,
      demonstratedSkillIds: evalRes.demonstratedSkillIds,
      xpAward: firstPass ? VM_WORKSHOP_META.xpChallenge : 0,
      toastMessage: evalRes.passed
        ? firstPass
          ? `Challenge passed (${evalRes.score}/100)! VM skills verified (+${VM_WORKSHOP_META.xpChallenge} XP)`
          : `Challenge passed again (${evalRes.score}/100)!`
        : `Challenge checked: ${evalRes.score}/100 — review failed checks and retry.`,
      verifiedVm: evalRes.passed ? verifiedVm : undefined,
    });
  };

  const handleRetryChallenge = () => {
    setChallengeDraft(DEFAULT_CHALLENGE_DRAFT);
    setChallengeServers([]);
    setChallengeInspectId(null);
    setChallengeResult(null);
  };

  // Highlight ring helper (Demo shows target control; Practice highlights ONLY next required control; Challenge highlights NOTHING!)
  const getHighlightClass = (controlId: string) => {
    if (mode === "demo" && activeDemoStep.targetControlId === controlId) {
      return "ring-2 ring-[#38BDF8] shadow-[0_0_0_4px_rgba(56,189,248,0.18)] rounded-xl";
    }
    if (mode === "practice" && activePracticeStep?.targetControlId === controlId) {
      return "ring-2 ring-[#A78BFA] shadow-[0_0_0_4px_rgba(139,92,246,0.22)] rounded-xl";
    }
    return "";
  };

  const estDraftCost = estimateSimMonthlyCost(
    activeDraft.cpu,
    activeDraft.ramGb,
    activeDraft.storageGb,
    true
  );

  const vmLessonDone = completedLessonIds.includes("c3-vms");
  const completedChecklistCount = [
    vmLessonDone,
    demoFinished,
    practiceDone,
    Boolean(existingRecord?.challengePassed),
  ].filter(Boolean).length;

  return (
    <div className="space-y-5">
      {/* Workshop Hero Card: Scenario + Simulation Label + Companion Lesson Link */}
      <section className="rounded-2xl bg-gradient-to-br from-[#121833] via-[#0E1326] to-[#0B1124] border border-[#2A345C] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#7DD3FC]">
                <Server className="w-3.5 h-3.5" />
                Workshop 1 · {VM_WORKSHOP_META.difficulty}
              </span>
              <span className="text-[#475569]">•</span>
              <span className="text-[#94A3B8]">{VM_WORKSHOP_META.duration}</span>
              <span className="text-[#475569]">•</span>
              <span className="text-[#FDE047] font-medium">Simulated Console (Zero Charges)</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              {VM_WORKSHOP_META.title}
            </h2>
            <p className="text-[13.5px] text-[#CBD5E1] leading-relaxed">
              <strong className="text-white">{VM_WORKSHOP_META.scenario.ticketId} ({VM_WORKSHOP_META.scenario.role}):</strong>{" "}
              {VM_WORKSHOP_META.scenario.summary}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenLesson("course-3", "c3-vms")}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1A2346] hover:bg-[#23305E] border border-[#38BDF8]/35 text-[13px] font-medium text-[#7DD3FC] shrink-0 transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            Open Virtual Machines Lesson
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Simulation disclaimer strip */}
        <div className="rounded-xl bg-[#0B0F1F] border border-[#1F2847] px-3.5 py-2.5 flex items-start gap-2.5 text-[12px] text-[#94A3B8]">
          <ShieldAlert className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
          <span>{VM_WORKSHOP_META.simulationNotice}</span>
        </div>

        {/* Prerequisites */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {VM_WORKSHOP_META.prerequisites.map((pre) => {
            const done = completedLessonIds.includes(pre.lessonId);
            return (
              <button
                key={pre.lessonId}
                type="button"
                onClick={() => onOpenLesson(pre.courseId, pre.lessonId)}
                className={`text-left rounded-xl px-3.5 py-2.5 border flex items-start gap-2.5 transition-colors ${
                  done
                    ? "bg-[#0D2B24]/55 border-[#34D399]/35"
                    : "bg-[#0B0F1F] border-[#1F2847] hover:border-[#33416B]"
                }`}
              >
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 mt-0.5 ${done ? "text-[#34D399]" : "text-[#475569]"}`}
                />
                <span className="text-[12px] text-[#CBD5E1] leading-snug">
                  <span className="block text-[11px] font-semibold text-[#7DD3FC]">
                    {done ? "Prerequisite done" : "Recommended lesson"}
                  </span>
                  {pre.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3-Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0E1326] border border-[#1F2847]">
          {(
            [
              { id: "demo", label: "1. Watch the Demo", done: demoFinished },
              { id: "practice", label: "2. Practice with Guidance", done: practiceDone },
              { id: "challenge", label: "3. Job-Style Challenge", done: Boolean(existingRecord?.challengePassed) },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSwitchMode(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                mode === item.id
                  ? "bg-[#8B5CF6] text-white"
                  : "text-[#94A3B8] hover:text-white"
              }`}
            >
              {item.done && <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />}
              {item.label}
            </button>
          ))}
        </div>

        <span className="text-[12.5px] text-[#94A3B8]">
          Workshop progress:{" "}
          <strong className="text-white tabular-nums">{completedChecklistCount}/4</strong> milestones
        </span>
      </div>

      {/* Main Workshop Grid: Console (8 cols) + Right Checklist/Progress (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-4">
          {/* MODE 1: Narrated Demo Control Bar */}
          {mode === "demo" && (
            <div className="rounded-2xl bg-[#0E1326] border border-[#38BDF8]/35 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11.5px] font-semibold text-[#7DD3FC]">
                    Mentor Demo · Step {demoStepIdx + 1} of {VM_DEMO_STEPS.length}
                    {demoBuffering ? " · Loading voice..." : demoAudioMode === "gemini-tts" ? " · Studio Voice" : demoAudioMode === "browser" ? " · Browser Voice" : ""}
                  </p>
                  <h3 className="text-[15px] font-semibold text-white">{activeDemoStep.title}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDemoTogglePlay}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[12.5px] font-semibold transition-colors"
                  >
                    {demoBuffering ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : demoPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    {demoPlaying ? "Pause" : demoStepIdx === 0 && !demoActionApplied[activeDemoStep.id] ? "Play Demo" : "Resume"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDemoReplay}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12.5px] text-[#CBD5E1]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Replay
                  </button>
                  <button
                    type="button"
                    onClick={handleDemoNextStep}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12.5px] text-[#7DD3FC]"
                  >
                    Next Step
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoMuted((m) => !m)}
                    aria-label={demoMuted ? "Unmute narration" : "Mute narration"}
                    className="p-2 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[#CBD5E1]"
                  >
                    {demoMuted ? <VolumeX className="w-4 h-4 text-[#F87171]" /> : <Volume2 className="w-4 h-4 text-[#34D399]" />}
                  </button>
                </div>
              </div>

              {/* Synchronized Progress Steps */}
              <div className="grid grid-cols-8 gap-1.5">
                {VM_DEMO_STEPS.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    title={`Step ${st.stepNumber}: ${st.title}`}
                    onClick={() => {
                      void runDemoStep(idx, demoPlaying);
                    }}
                    className={`h-1.5 rounded-full transition-colors ${
                      idx < demoStepIdx || demoFinished
                        ? "bg-[#34D399]"
                        : idx === demoStepIdx
                        ? "bg-[#38BDF8]"
                        : "bg-[#1F2847]"
                    }`}
                  />
                ))}
              </div>

              {/* Synchronized Caption Bar */}
              <div className="rounded-xl bg-[#070914] border border-[#1F2847] px-4 py-3 space-y-1">
                <p className="text-[13px] text-white leading-relaxed">{demoCaption}</p>
                <p className="text-[12px] text-[#7DD3FC]">
                  Why it matters: <span className="text-[#94A3B8]">{activeDemoStep.whyItMatters}</span>
                </p>
              </div>
            </div>
          )}

          {/* MODE 2: Guided Practice Instruction + Bubblu Hint Bar */}
          {mode === "practice" && (
            <div className="rounded-2xl bg-[#0E1326] border border-[#A78BFA]/40 p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11.5px] font-semibold text-[#C4B5FD]">
                    Guided Practice · {practiceDone ? "All 7 steps completed" : `Step ${practiceStepIdx + 1} of ${VM_PRACTICE_STEPS.length}`}
                  </p>
                  <h3 className="text-[15px] font-semibold text-white">
                    {activePracticeStep ? activePracticeStep.title : "Practice complete — try the Job-Style Challenge next!"}
                  </h3>
                  <p className="text-[13px] text-[#CBD5E1]">
                    {activePracticeStep
                      ? activePracticeStep.instruction
                      : "You selected the OS, right-sized CPU/RAM/storage, launched, inspected status, and stopped the VM."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activePracticeStep && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleAskBubbluHint(false)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A2244] hover:bg-[#242F5E] border border-[#A78BFA]/35 text-[12.5px] text-[#E9D5FF]"
                      >
                        <Lightbulb className="w-3.5 h-3.5 text-[#FDE047]" />
                        Bubblu Hint
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleAskBubbluHint(true)}
                        disabled={practiceSpeakingHint || !bubbluVoiceEnabled}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12.5px] text-[#7DD3FC] disabled:opacity-45"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        {practiceSpeakingHint ? "Speaking..." : "Voice Hint"}
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={handleResetPractice}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12.5px] text-[#94A3B8]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>
              </div>

              {practiceShowHint && activePracticeStep && (
                <div className="rounded-xl bg-[#131936] border border-[#A78BFA]/30 px-3.5 py-2.5 flex items-start gap-3">
                  <BubbluAvatar size="sm" mood="helping" />
                  <p className="text-[12.5px] text-[#E2E8F0] leading-relaxed">
                    <strong className="text-[#C4B5FD]">Bubblu says:</strong> {activePracticeStep.bubbluHint}
                  </p>
                </div>
              )}

              {practiceMistake && (
                <div className="rounded-xl bg-[#2A1920] border border-[#F87171]/40 px-3.5 py-2.5 flex items-start gap-2.5 text-[12.5px] text-[#FECACA]">
                  <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
                  <span>{practiceMistake}</span>
                </div>
              )}

              {practiceNotice && !practiceMistake && (
                <div className="rounded-xl bg-[#0D2B24] border border-[#34D399]/40 px-3.5 py-2.5 flex items-center justify-between gap-3 text-[12.5px] text-[#D1FAE5]">
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
                    {practiceNotice}
                  </span>
                  {practiceDone && (
                    <button
                      type="button"
                      onClick={() => handleSwitchMode("challenge")}
                      className="px-3 py-1 rounded-lg bg-[#34D399] text-[#052E1E] font-semibold text-[12px] shrink-0"
                    >
                      Start Challenge
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* MODE 3: Job-Style Challenge Ticket Brief (NO step highlights!) */}
          {mode === "challenge" && (
            <div className="rounded-2xl bg-[#0E1326] border border-[#2A345C] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11.5px] font-semibold text-[#FDE047]">
                    {VM_CHALLENGE_BRIEF.ticketId} · Independent Assessment (No Step Highlights)
                  </p>
                  <h3 className="text-[16px] font-semibold text-white mt-0.5">
                    {VM_CHALLENGE_BRIEF.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleVerifyChallenge}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[12.5px] font-semibold"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    Verify My Configuration
                  </button>
                  <button
                    type="button"
                    onClick={handleRetryChallenge}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12.5px] text-[#CBD5E1]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                </div>
              </div>

              <p className="text-[13px] text-[#CBD5E1] leading-relaxed">
                <strong className="text-white">{VM_CHALLENGE_BRIEF.requester}:</strong>{" "}
                &ldquo;{VM_CHALLENGE_BRIEF.prompt}&rdquo;
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[12px] text-[#94A3B8]">
                {VM_CHALLENGE_BRIEF.requirements.map((req) => (
                  <div key={req} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] shrink-0 mt-1.5" />
                    <span>{req}</span>
                  </div>
                ))}
              </div>

              {challengeResult && (
                <div
                  className={`rounded-xl p-4 border space-y-3 ${
                    challengeResult.passed
                      ? "bg-[#0D2B24] border-[#34D399]/45"
                      : "bg-[#241A28] border-[#FBBF24]/45"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className={`text-[13.5px] font-semibold ${challengeResult.passed ? "text-[#6EE7B7]" : "text-[#FDE68A]"}`}>
                      {challengeResult.summary}
                    </p>
                    <span className="font-mono text-[14px] font-bold text-white tabular-nums">
                      Score: {challengeResult.score}/100
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {challengeResult.checks.map((c) => (
                      <div key={c.id} className="rounded-lg bg-[#070914]/70 border border-white/10 p-2.5 flex items-start gap-2">
                        {c.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
                        )}
                        <div className="text-[12px]">
                          <p className="text-white font-medium">{c.label}</p>
                          <p className="text-[#94A3B8] mt-0.5">{c.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SIMULATED CLOUD CONSOLE (Stateful VM Configurator + Instances Table + Inspector) */}
          <div
            ref={consoleRef}
            className="relative rounded-2xl bg-[#070A16] border border-[#242E52] overflow-hidden"
          >
            {/* Animated Cursor Overlay (ONLY in Watch the Demo mode) */}
            {mode === "demo" && cursorPos.visible && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-30 transition-transform duration-700 ease-out"
                style={{ transform: `translate(${cursorPos.x}px, ${cursorPos.y}px)` }}
              >
                <div className={`relative ${cursorPos.clicking ? "scale-90" : "scale-100"} transition-transform`}>
                  {cursorPos.clicking && (
                    <span className="absolute -inset-2.5 rounded-full bg-[#38BDF8]/35 animate-ping" />
                  )}
                  <MousePointer2 className="w-6 h-6 text-[#38BDF8] fill-[#070A16] drop-shadow-[0_2px_8px_rgba(56,189,248,0.8)]" />
                </div>
              </div>
            )}

            {/* Console Window Chrome */}
            <div className="px-4 py-2.5 bg-[#0C1124] border-b border-[#1F2847] flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div className="flex items-center gap-2 text-[#CBD5E1] font-medium">
                <span className="w-2 h-2 rounded-full bg-[#34D399]" />
                CloudVerse Compute Console · Region: Asia South (Mumbai)
              </div>
              <span className="text-[#7DD3FC] font-mono text-[11px]">
                SIMULATION · $0.00 real cost
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-5">
              {/* Step 1: VM Configuration Form */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div className={`p-1 transition-all ${getHighlightClass("vm-name")}`} data-ws-control="vm-name">
                    <label className="block text-[12px] font-medium text-[#CBD5E1] mb-1.5">
                      Virtual Machine Name
                    </label>
                    <input
                      type="text"
                      value={activeDraft.name}
                      readOnly={mode === "demo"}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (mode === "practice") setPracticeDraft((d) => ({ ...d, name: val }));
                        else if (mode === "challenge") setChallengeDraft((d) => ({ ...d, name: val }));
                      }}
                      placeholder="e.g. portal-staging-01"
                      className="w-full rounded-xl bg-[#0E1326] border border-[#242E52] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#64748B] focus:border-[#38BDF8] focus:outline-none"
                    />
                  </div>

                  <div className="rounded-xl bg-[#0E1326] border border-[#1F2847] px-3.5 py-2.5 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-[#94A3B8]">Est. Simulated Monthly Rate (Running)</p>
                      <p className="font-mono text-[15px] font-semibold text-[#7DD3FC] tabular-nums">
                        ${estDraftCost.toFixed(2)} / mo
                      </p>
                    </div>
                    <Activity className="w-4 h-4 text-[#38BDF8]" />
                  </div>
                </div>

                {/* OS Selector */}
                <div className={`p-1 transition-all ${getHighlightClass("vm-os")}`} data-ws-control="vm-os">
                  <p className="text-[12px] font-medium text-[#CBD5E1] mb-2">Operating System</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {VM_OS_OPTIONS.map((opt) => {
                      const active = activeDraft.os === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={mode === "demo"}
                          onClick={() => handleSelectOs(opt.value)}
                          className={`text-left rounded-xl p-3 border transition-colors ${
                            active
                              ? "bg-[#192146] border-[#8B5CF6] text-white"
                              : "bg-[#0E1326] border-[#1F2847] hover:border-[#33416B] text-[#CBD5E1]"
                          }`}
                        >
                          <p className="text-[13px] font-semibold">{opt.value}</p>
                          <p className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">{opt.tagline}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* CPU, RAM, Storage Selectors */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className={`p-1 transition-all ${getHighlightClass("vm-cpu")}`} data-ws-control="vm-cpu">
                    <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#CBD5E1] mb-2">
                      <Cpu className="w-3.5 h-3.5 text-[#A78BFA]" /> CPU Cores
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {VM_CPU_OPTIONS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          disabled={mode === "demo"}
                          onClick={() => handleSelectCpu(c)}
                          className={`py-2 rounded-lg text-[12.5px] font-medium border transition-colors ${
                            activeDraft.cpu === c
                              ? "bg-[#8B5CF6] border-[#A78BFA] text-white"
                              : "bg-[#0E1326] border-[#1F2847] text-[#CBD5E1] hover:border-[#33416B]"
                          }`}
                        >
                          {c} vCPU
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={`p-1 transition-all ${getHighlightClass("vm-ram")}`} data-ws-control="vm-ram">
                    <p className="text-[12px] font-medium text-[#CBD5E1] mb-2">Memory (RAM)</p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {VM_RAM_OPTIONS.map((r) => (
                        <button
                          key={r}
                          type="button"
                          disabled={mode === "demo"}
                          onClick={() => handleSelectRam(r)}
                          className={`py-2 rounded-lg text-[12px] font-medium border transition-colors ${
                            activeDraft.ramGb === r
                              ? "bg-[#8B5CF6] border-[#A78BFA] text-white"
                              : "bg-[#0E1326] border-[#1F2847] text-[#CBD5E1] hover:border-[#33416B]"
                          }`}
                        >
                          {r} GB
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={`p-1 transition-all ${getHighlightClass("vm-storage")}`} data-ws-control="vm-storage">
                    <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#CBD5E1] mb-2">
                      <HardDrive className="w-3.5 h-3.5 text-[#38BDF8]" /> SSD Storage
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {VM_STORAGE_OPTIONS.map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={mode === "demo"}
                          onClick={() => handleSelectStorage(st)}
                          className={`py-2 rounded-lg text-[12px] font-medium border transition-colors ${
                            activeDraft.storageGb === st
                              ? "bg-[#8B5CF6] border-[#A78BFA] text-white"
                              : "bg-[#0E1326] border-[#1F2847] text-[#CBD5E1] hover:border-[#33416B]"
                          }`}
                        >
                          {st} GB
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Launch Button */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className={`inline-block p-1 transition-all ${getHighlightClass("vm-launch")}`} data-ws-control="vm-launch">
                    <button
                      type="button"
                      disabled={mode === "demo"}
                      onClick={handleLaunchVm}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] hover:opacity-95 disabled:opacity-80 text-white text-[13.5px] font-semibold transition-opacity"
                    >
                      <Server className="w-4 h-4" />
                      Launch Virtual Machine
                    </button>
                  </div>
                  <p className="text-[12px] text-[#94A3B8]">
                    Selected: {activeDraft.os} · {activeDraft.cpu} vCPU · {activeDraft.ramGb} GB RAM · {activeDraft.storageGb} GB SSD
                  </p>
                </div>
              </div>

              {/* Instances Table */}
              <div className="border-t border-[#1F2847] pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[13.5px] font-semibold text-white">
                    Simulated Instances ({activeServers.length})
                  </h4>
                  <span className="text-[11.5px] text-[#94A3B8]">
                    {mode === "demo" ? "Automated demo sandbox" : mode === "practice" ? "Guided practice sandbox" : "Challenge sandbox"}
                  </span>
                </div>

                {activeServers.length === 0 ? (
                  <div className="rounded-xl bg-[#0B0F1F] border border-dashed border-[#242E52] py-6 px-4 text-center text-[13px] text-[#94A3B8]">
                    No virtual machines launched in this mode yet. Configure specs above and click{" "}
                    <strong className="text-white">Launch Virtual Machine</strong>.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {activeServers.map((vm, idx) => {
                      const cost = estimateSimMonthlyCost(
                        vm.cpu ?? 1,
                        vm.ramGb ?? 1,
                        vm.storageGb ?? 20,
                        vm.status === "Running"
                      );
                      const isFirstRow = idx === 0;
                      return (
                        <div
                          key={vm.id}
                          className="rounded-xl bg-[#0E1326] border border-[#1F2847] p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[13.5px] font-semibold text-white">{vm.name}</span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  vm.status === "Running"
                                    ? "bg-[#0D2B24] text-[#34D399] border border-[#34D399]/35"
                                    : "bg-[#1E2438] text-[#94A3B8] border border-[#334155]"
                                }`}
                              >
                                {vm.status}
                              </span>
                              {vm.inspected && (
                                <span className="text-[11px] text-[#7DD3FC]">✓ Inspected</span>
                              )}
                            </div>
                            <p className="text-[12px] text-[#94A3B8]">
                              {vm.os} · {vm.cpu ?? 1} vCPU · {vm.ramGb ?? 1} GB RAM · {vm.storageGb ?? 20} GB SSD ·{" "}
                              <span className="font-mono text-[#CBD5E1]">{vm.ipAddress}</span> ·{" "}
                              <span className="text-[#7DD3FC]">${cost.toFixed(2)}/mo</span>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <div
                              className={`p-0.5 ${isFirstRow ? getHighlightClass("vm-inspect") : ""}`}
                              data-ws-control={isFirstRow ? "vm-inspect" : undefined}
                            >
                              <button
                                type="button"
                                disabled={mode === "demo"}
                                onClick={() => handleInspectVm(vm.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12px] text-[#7DD3FC]"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Inspect
                              </button>
                            </div>

                            <div
                              className={`p-0.5 ${isFirstRow ? getHighlightClass("vm-stop") : ""}`}
                              data-ws-control={isFirstRow ? "vm-stop" : undefined}
                            >
                              <button
                                type="button"
                                disabled={mode === "demo"}
                                onClick={() => handleTogglePowerVm(vm.id)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-medium ${
                                  vm.status === "Running"
                                    ? "bg-[#2A1920] hover:bg-[#3A2029] border-[#F87171]/35 text-[#FCA5A5]"
                                    : "bg-[#0D2B24] hover:bg-[#134237] border-[#34D399]/35 text-[#6EE7B7]"
                                }`}
                              >
                                <Power className="w-3.5 h-3.5" />
                                {vm.status === "Running" ? "Stop" : "Start"}
                              </button>
                            </div>

                            {mode !== "demo" && (
                              <button
                                type="button"
                                onClick={() => handleDeleteVm(vm.id)}
                                aria-label={`Delete ${vm.name}`}
                                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#F87171] hover:bg-[#2A1920]/60 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Instance Status Inspector Drawer */}
                {inspectedServer && (
                  <div className="rounded-xl bg-[#0B1228] border border-[#38BDF8]/35 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold text-[#7DD3FC]">
                        Instance Inspector · {inspectedServer.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          if (mode === "demo") setDemoInspectId(null);
                          else if (mode === "practice") setPracticeInspectId(null);
                          else setChallengeInspectId(null);
                        }}
                        className="text-[11.5px] text-[#94A3B8] hover:text-white"
                      >
                        Close
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[12px]">
                      <div className="rounded-lg bg-[#070A16] p-2.5 border border-[#1F2847]">
                        <p className="text-[#94A3B8]">Health Status</p>
                        <p className={`font-semibold mt-0.5 ${inspectedServer.status === "Running" ? "text-[#34D399]" : "text-[#FDE047]"}`}>
                          {inspectedServer.status === "Running" ? "Healthy (Running)" : "Powered Off"}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#070A16] p-2.5 border border-[#1F2847]">
                        <p className="text-[#94A3B8]">Private IP</p>
                        <p className="font-mono text-white mt-0.5">{inspectedServer.ipAddress}</p>
                      </div>
                      <div className="rounded-lg bg-[#070A16] p-2.5 border border-[#1F2847]">
                        <p className="text-[#94A3B8]">Compute Rate</p>
                        <p className="font-mono text-white mt-0.5">
                          {inspectedServer.status === "Running"
                            ? `$${((inspectedServer.cpu ?? 1) * 7 + (inspectedServer.ramGb ?? 1) * 3.5).toFixed(2)}/mo`
                            : "$0.00/mo (paused)"}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#070A16] p-2.5 border border-[#1F2847]">
                        <p className="text-[#94A3B8]">Disk Persisted</p>
                        <p className="font-mono text-white mt-0.5">{inspectedServer.storageGb ?? 20} GB SSD</p>
                      </div>
                    </div>
                    <p className="text-[12px] text-[#94A3B8]">
                      Latest event: <span className="text-[#E2E8F0]">{inspectedServer.lastEvent || "Instance initialized"}</span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Completion Checklist, Saved Results & Demonstrated Skills */}
        <aside className="xl:col-span-4 space-y-4">
          <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 space-y-4">
            <div>
              <h3 className="font-display text-[16px] font-semibold text-white">
                Completion Checklist
              </h3>
              <p className="text-[12px] text-[#94A3B8] mt-0.5">
                Saved automatically to your student profile.
              </p>
            </div>

            <div className="space-y-2.5 text-[13px]">
              {[
                { label: "Watch Virtual Machines lesson", done: vmLessonDone },
                { label: "Complete narrated demo", done: demoFinished },
                { label: "Finish guided practice", done: practiceDone },
                { label: "Pass job-style challenge", done: Boolean(existingRecord?.challengePassed) },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-xl bg-[#0B0F1F] border border-[#1F2847] px-3 py-2.5"
                >
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-[#475569] shrink-0" />
                  )}
                  <span className={item.done ? "text-white font-medium" : "text-[#94A3B8]"}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Saved Score Summary */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-xl bg-[#0B0F1F] border border-[#1F2847] p-3">
                <p className="text-[11px] text-[#94A3B8]">Best Challenge Score</p>
                <p className="font-mono text-lg font-bold text-[#7DD3FC] mt-0.5 tabular-nums">
                  {existingRecord?.bestChallengeScore ?? 0}/100
                </p>
              </div>
              <div className="rounded-xl bg-[#0B0F1F] border border-[#1F2847] p-3">
                <p className="text-[11px] text-[#94A3B8]">Challenge Attempts</p>
                <p className="font-mono text-lg font-bold text-white mt-0.5 tabular-nums">
                  {existingRecord?.attempts ?? 0}
                </p>
              </div>
            </div>
          </div>

          {/* Skills Demonstrated (Tracked Independently from Videos) */}
          <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#A78BFA]" />
              <h3 className="font-display text-[15.5px] font-semibold text-white">
                Demonstrated VM Skills
              </h3>
            </div>
            <p className="text-[12px] text-[#94A3B8] leading-relaxed">
              Proven by completing hands-on practice or passing the challenge — watching videos alone never checks these off.
            </p>
            <div className="space-y-2">
              {VM_WORKSHOP_META.skills.map((sk) => {
                const proved = demonstratedSkills.has(sk.id);
                return (
                  <div
                    key={sk.id}
                    className={`rounded-xl p-3 border text-[12.5px] ${
                      proved
                        ? "bg-[#0D2B24]/55 border-[#34D399]/35"
                        : "bg-[#0B0F1F] border-[#1F2847]"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {proved ? (
                        <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-[#475569] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className={proved ? "text-white font-semibold" : "text-[#CBD5E1] font-medium"}>
                          {sk.label}
                        </p>
                        <p className="text-[11.5px] text-[#94A3B8] mt-0.5">{sk.description}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Transparent note about future workshops (no fake buttons) */}
          <div className="rounded-2xl bg-[#0B0F1F] border border-[#1F2847] p-4 text-[12px] text-[#94A3B8] leading-relaxed">
            <strong className="text-[#CBD5E1]">Next Workshops Roadmap:</strong>{" "}
            {VM_WORKSHOP_META.futureRoadmapNote}
          </div>
        </aside>
      </div>
    </div>
  );
}
