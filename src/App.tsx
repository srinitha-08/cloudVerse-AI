import { useState, useEffect, useCallback, useRef } from "react";
import {
  LayoutDashboard,
  BookOpen,
  CalendarCheck,
  Map,
  FlaskConical,
  FolderKanban,
  MessageCircle,
  Briefcase,
  Award,
  User,
  Settings,
  Menu,
  X,
  Cloud,
  Flame,
  Zap,
  LogOut,
  Loader2,
  MailCheck,
} from "lucide-react";
import { onAuthStateChanged, sendEmailVerification, signOut } from "firebase/auth";
import { ACHIEVEMENTS } from "./data/content";
import { auth, authPersistenceReady } from "./lib/firebaseAuth";
import {
  clearProgressState,
  createInitialState,
  getLevelFromXp,
  loadProgressState,
  saveProgressState,
} from "./lib/storage";
import { LoginScreen } from "./components/auth/LoginScreen";
import { BubbluAvatar } from "./components/BubbluAvatar";
import { FloatingBubblu } from "./components/FloatingBubblu";
import { DashboardView } from "./components/views/DashboardView";
import { RoadmapView } from "./components/views/RoadmapView";
import { LearnView } from "./components/views/LearnView";
import { DailyLearningView } from "./components/views/DailyLearningView";
import { VirtualLabView } from "./components/views/VirtualLabView";
import type { VmWorkshopUpdatePayload } from "./components/lab/VmWorkshopPanel";
import { VM_LINKED_LAB_ID } from "./data/vmWorkshop";
import { ProjectsView } from "./components/views/ProjectsView";
import { MentorView } from "./components/views/MentorView";
import { JobPrepView } from "./components/views/JobPrepView";
import { AchievementsView } from "./components/views/AchievementsView";
import { ProfileView } from "./components/views/ProfileView";
import { SettingsView } from "./components/views/SettingsView";
import type {
  AuthSession,
  BubbluMood,
  ChatMessage,
  LabBubbluContext,
  CustomVideoSource,
  LabState,
  NavSection,
  PortfolioItem,
  ResumeData,
  UserProgressState,
  UserSettings,
} from "./types/cloudverse";

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "learn", label: "Academy", icon: BookOpen },
  { id: "daily", label: "Daily Plan", icon: CalendarCheck },
  { id: "roadmap", label: "Cloud Roadmap", icon: Map },
  { id: "lab", label: "Virtual Lab", icon: FlaskConical },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "mentor", label: "AI Mentor", icon: MessageCircle },
  { id: "jobs", label: "Job-Ready Tracker", icon: Briefcase },
  { id: "achievements", label: "Achievements", icon: Award },
  { id: "profile", label: "Profile", icon: User },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function App() {
  const [state, setState] = useState<UserProgressState>(() => createInitialState(null));
  const [authReady, setAuthReady] = useState(false);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [section, setSection] = useState<NavSection>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bubbluMood, setBubbluMood] = useState<BubbluMood>("happy");
  const [bubbluLine, setBubbluLine] = useState("Hiii! Ready to learn something new today?");
  const [toast, setToast] = useState<string | null>(null);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [labBubbluContext, setLabBubbluContext] = useState<LabBubbluContext | null>(null);

  const pendingProfileMetaRef = useRef<{
    displayName: string;
    background: string;
    targetGoal: string;
  } | null>(null);
  const loadedUidRef = useRef<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3600);
  }, []);

  // Firebase Auth-ONLY session listener (no Firestore or database)
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    void authPersistenceReady.finally(() => {
      if (!active) return;
      unsubscribe = onAuthStateChanged(auth, (fbUser) => {
        if (!fbUser) {
          loadedUidRef.current = null;
          setState((prev) => ({ ...prev, auth: null }));
          setAuthReady(true);
          return;
        }

        const pending = pendingProfileMetaRef.current;
        pendingProfileMetaRef.current = null;

        const session: AuthSession = {
          mode: "firebase",
          uid: fbUser.uid,
          email: fbUser.email || "",
          displayName:
            pending?.displayName ||
            fbUser.displayName ||
            (fbUser.email || "Student").split("@")[0].replace(/[._-]/g, " "),
          background: pending?.background || "B.Com Student",
          targetGoal: pending?.targetGoal || "Cloud Support Associate",
          signedInAt: new Date().toISOString(),
          emailVerified: fbUser.emailVerified,
          providerLabel: "Email & Password",
        };

        const local = loadProgressState(fbUser.uid);
        const studentName = session.displayName || local.studentName;
        const studentBackground = pending?.background || local.studentBackground || session.background;
        const studentGoal = pending?.targetGoal || local.studentGoal || session.targetGoal;

        loadedUidRef.current = fbUser.uid;
        setState({
          ...local,
          auth: {
            ...session,
            background: studentBackground,
            targetGoal: studentGoal,
          },
          studentName,
          studentBackground,
          studentGoal,
          resume: {
            ...local.resume,
            fullName: studentName,
            degree: studentBackground,
            targetRole: studentGoal,
            email: session.email,
          },
          settings: {
            ...local.settings,
            learnerBackground: studentBackground,
          },
        });
        setBubbluMood("cheering");
        setBubbluLine(`Hiii ${studentName}! Welcome back to CloudVerse AI!`);
        setAuthReady(true);
      });
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  // Persist learning progress locally per authenticated UID (zero auth credentials, zero database)
  useEffect(() => {
    if (!state.auth || loadedUidRef.current !== state.auth.uid) return;
    saveProgressState(state, state.auth.uid);
  }, [state]);

  // Automatically unlock achievement badges
  useEffect(() => {
    if (!state.auth) return;
    const newlyUnlocked = ACHIEVEMENTS.filter(
      (a) => !state.unlockedAchievementIds.includes(a.id) && a.check(state)
    );
    if (newlyUnlocked.length > 0) {
      const bonusXp = newlyUnlocked.reduce((sum, a) => sum + a.xpReward, 0);
      setState((prev) => ({
        ...prev,
        xp: prev.xp + bonusXp,
        unlockedAchievementIds: [...prev.unlockedAchievementIds, ...newlyUnlocked.map((a) => a.id)],
      }));
      setBubbluMood("cheering");
      const msg = `Badge unlocked: ${newlyUnlocked[0].title}! (+${bonusXp} XP)`;
      setBubbluLine(`Yayyy! ${msg}`);
      showToast(msg);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    state.auth,
    state.completedLessonIds.length,
    state.lab.servers.length,
    state.lab.buckets.length,
    state.lab.sites.length,
    state.checkedSkillIds.length,
    state.streakDays,
    state.completedProjectSteps,
  ]);

  const handleRegisterProfileMeta = (meta: {
    displayName: string;
    background: string;
    targetGoal: string;
  }) => {
    pendingProfileMetaRef.current = meta;
  };

  const handleAuthenticated = (session: AuthSession) => {
    setSection("dashboard");
    setBubbluMood("cheering");
    setBubbluLine(`Hiii ${session.displayName}! Welcome to CloudVerse AI!`);
  };

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    loadedUidRef.current = null;
    await signOut(auth).catch(() => {});
    setState((prev) => ({ ...prev, auth: null }));
    setSection("dashboard");
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setVerificationBusy(true);
    try {
      await sendEmailVerification(auth.currentUser);
      showToast("Verification email sent! Please check your inbox and spam folder.");
    } catch {
      showToast("Please wait a moment before requesting another verification email.");
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    setVerificationBusy(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      if (auth.currentUser.emailVerified) {
        setState((prev) =>
          prev.auth ? { ...prev, auth: { ...prev.auth, emailVerified: true } } : prev
        );
        showToast("Email verified! Welcome to CloudVerse AI.");
      } else {
        showToast("Not verified yet — please click the link in your inbox first.");
      }
    } catch {
      showToast("Could not refresh verification status right now.");
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleNavigate = (next: NavSection) => {
    setSection(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenLesson = (courseId: string, lessonId: string) => {
    setState((prev) => ({ ...prev, activeCourseId: courseId, activeLessonId: lessonId }));
    handleNavigate("learn");
  };

  const handleWatchedVideo = useCallback((lessonId: string) => {
    setState((prev) => {
      if (prev.watchedVideoIds.includes(lessonId)) return prev;
      return {
        ...prev,
        xp: prev.xp + 20,
        watchedVideoIds: [...prev.watchedVideoIds, lessonId],
      };
    });
    setBubbluMood("cheering");
    setBubbluLine("Yayyy! You finished the classroom video! (+20 XP)");
  }, []);

  const handleSaveVideoProgress = useCallback((lessonId: string, sec: number) => {
    setState((prev) => ({
      ...prev,
      lastWatchedLessonId: lessonId,
      videoProgress: { ...prev.videoProgress, [lessonId]: sec },
    }));
  }, []);

  const handleAddBookmark = useCallback((lessonId: string, timestampSec: number, note: string) => {
    const newBookmark = {
      id: `bm-${Date.now()}`,
      lessonId,
      timestampSec,
      note,
      createdAt: "Today",
    };
    setState((prev) => ({
      ...prev,
      bookmarks: [newBookmark, ...prev.bookmarks],
    }));
    showToast("Moment bookmarked!");
  }, [showToast]);

  const handleDeleteBookmark = useCallback((bookmarkId: string) => {
    setState((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.filter((b) => b.id !== bookmarkId),
    }));
  }, []);

  const handleSaveCustomVideo = useCallback((lessonId: string, source: CustomVideoSource | null) => {
    setState((prev) => {
      const next = { ...prev.customVideos };
      if (!source) delete next[lessonId];
      else next[lessonId] = source;
      return { ...prev, customVideos: next };
    });
    showToast(source ? "Video source updated!" : "Switched back to Demo Classroom.");
  }, [showToast]);

  const handleCheckpointAnswered = useCallback((checkpointId: string) => {
    setState((prev) => ({
      ...prev,
      xp: prev.answeredCheckpoints[checkpointId] ? prev.xp : prev.xp + 15,
      answeredCheckpoints: { ...prev.answeredCheckpoints, [checkpointId]: true },
    }));
  }, []);

  const handleSaveReflection = useCallback((lessonId: string, text: string) => {
    setState((prev) => ({
      ...prev,
      reflectionNotes: { ...prev.reflectionNotes, [lessonId]: text },
    }));
    showToast("Reflection saved for PDF notes!");
  }, [showToast]);

  const handlePassModuleTest = useCallback((moduleKey: string) => {
    setState((prev) => ({
      ...prev,
      xp: prev.passedModuleTests.includes(moduleKey) ? prev.xp : prev.xp + 40,
      passedModuleTests: prev.passedModuleTests.includes(moduleKey)
        ? prev.passedModuleTests
        : [...prev.passedModuleTests, moduleKey],
    }));
    showToast("Module Check passed! Next module unlocked!");
  }, [showToast]);

  const handleUnlockModuleOverride = useCallback((moduleKey: string) => {
    setState((prev) => ({
      ...prev,
      unlockedModulesOverride: prev.unlockedModulesOverride.includes(moduleKey)
        ? prev.unlockedModulesOverride
        : [...prev.unlockedModulesOverride, moduleKey],
    }));
  }, []);

  const handleCompleteLesson = (lessonId: string, xp: number, quizPct: number) => {
    setState((prev) => {
      const alreadyDone = prev.completedLessonIds.includes(lessonId);
      const nextCompleted = alreadyDone ? prev.completedLessonIds : [...prev.completedLessonIds, lessonId];
      const bestScore = Math.max(prev.quizScores[lessonId] || 0, quizPct);
      const updatedWeek = [...prev.weeklyMinutes];
      updatedWeek[updatedWeek.length - 1] = updatedWeek[updatedWeek.length - 1] + 5;
      return {
        ...prev,
        xp: alreadyDone ? prev.xp : prev.xp + xp,
        completedLessonIds: nextCompleted,
        quizScores: { ...prev.quizScores, [lessonId]: bestScore },
        weeklyMinutes: updatedWeek,
      };
    });
    setBubbluMood("cheering");
    setBubbluLine("Yayyy! You completed your lesson!");
    showToast("Yayyy! Lesson progress saved locally!");
  };

  const handleCompleteMission = (missionId: string, xp: number) => {
    setState((prev) => {
      const done = prev.completedDailyMissions.includes(missionId);
      return done
        ? { ...prev, completedDailyMissions: prev.completedDailyMissions.filter((id) => id !== missionId) }
        : { ...prev, xp: prev.xp + xp, completedDailyMissions: [...prev.completedDailyMissions, missionId] };
    });
  };

  const handleToggleDailyStep = (stepId: string, xp: number) => {
    setState((prev) => {
      const exists = prev.daily.completedStepIds.includes(stepId);
      return {
        ...prev,
        xp: exists ? prev.xp : prev.xp + xp,
        daily: {
          ...prev.daily,
          completedStepIds: exists
            ? prev.daily.completedStepIds.filter((s) => s !== stepId)
            : [...prev.daily.completedStepIds, stepId],
        },
      };
    });
  };

  const handleUpdateLab = (
    updater: (prev: LabState) => LabState,
    feedbackMessage: string,
    xpGain = 0
  ) => {
    setState((prev) => ({
      ...prev,
      xp: prev.xp + xpGain,
      lab: updater(prev.lab),
    }));
    if (xpGain > 0) {
      setBubbluMood("cheering");
      setBubbluLine(feedbackMessage);
      showToast(feedbackMessage);
    }
  };

  const handleCompleteLabChallenge = (labId: string, score: number, xp: number) => {
    setState((prev) => {
      const alreadyPassed = prev.completedLabIds.includes(labId);
      return {
        ...prev,
        xp: alreadyPassed ? prev.xp : prev.xp + xp,
        completedLabIds: alreadyPassed ? prev.completedLabIds : [...prev.completedLabIds, labId],
        labScores: { ...prev.labScores, [labId]: Math.max(prev.labScores[labId] || 0, score) },
      };
    });
    setBubbluMood("cheering");
    setBubbluLine(`Woohoo! Lab passed with ${score}/100!`);
  };

  const handleSaveWorkshopResult = (payload: VmWorkshopUpdatePayload) => {
    setState((prev) => {
      const prevMap = prev.lab.workshopResults || {};
      const existing = prevMap[payload.workshopId] || {
        workshopId: payload.workshopId,
        demoCompleted: false,
        practiceCompleted: false,
        challengePassed: false,
        bestChallengeScore: 0,
        attempts: 0,
        demonstratedSkillIds: [],
        lastUpdated: new Date().toISOString(),
      };

      const mergedSkills = Array.from(
        new Set([...existing.demonstratedSkillIds, ...(payload.demonstratedSkillIds || [])])
      );
      const nextBestScore = Math.max(existing.bestChallengeScore, payload.challengeScore ?? 0);
      const nextChallengePassed = existing.challengePassed || Boolean(payload.challengePassed);
      const nextRecord = {
        workshopId: payload.workshopId,
        demoCompleted: existing.demoCompleted || Boolean(payload.demoCompleted),
        practiceCompleted: existing.practiceCompleted || Boolean(payload.practiceCompleted),
        challengePassed: nextChallengePassed,
        bestChallengeScore: nextBestScore,
        attempts: existing.attempts + (payload.incrementAttempt ? 1 : 0),
        demonstratedSkillIds: mergedSkills,
        lastUpdated: new Date().toISOString(),
      };

      const nextServers = [...prev.lab.servers];
      if (payload.verifiedVm) {
        const matchIdx = nextServers.findIndex(
          (s) => s.name.trim().toLowerCase() === payload.verifiedVm!.name.trim().toLowerCase()
        );
        if (matchIdx >= 0) {
          nextServers[matchIdx] = { ...nextServers[matchIdx], ...payload.verifiedVm };
        } else {
          nextServers.unshift(payload.verifiedVm);
        }
      }

      const qualifiesForVmSkill =
        nextChallengePassed || mergedSkills.includes("vm-stop-cost");
      const nextCheckedSkills =
        qualifiesForVmSkill && !prev.checkedSkillIds.includes("sk-vm")
          ? [...prev.checkedSkillIds, "sk-vm"]
          : prev.checkedSkillIds;

      const nextCompletedLabIds =
        nextChallengePassed && !prev.completedLabIds.includes(VM_LINKED_LAB_ID)
          ? [...prev.completedLabIds, VM_LINKED_LAB_ID]
          : prev.completedLabIds;

      const nextLabScores =
        payload.challengeScore !== undefined
          ? {
              ...prev.labScores,
              [VM_LINKED_LAB_ID]: Math.max(prev.labScores[VM_LINKED_LAB_ID] || 0, payload.challengeScore),
            }
          : prev.labScores;

      return {
        ...prev,
        xp: prev.xp + (payload.xpAward || 0),
        checkedSkillIds: nextCheckedSkills,
        completedLabIds: nextCompletedLabIds,
        labScores: nextLabScores,
        lab: {
          ...prev.lab,
          servers: nextServers,
          workshopResults: {
            ...prevMap,
            [payload.workshopId]: nextRecord,
          },
        },
      };
    });

    if (payload.toastMessage) {
      setBubbluMood(payload.challengePassed === false ? "thinking" : "cheering");
      setBubbluLine(payload.toastMessage);
      showToast(payload.toastMessage);
    }
  };

  const handleToggleProjectStep = (projectId: string, stepId: string, xpReward: number) => {
    setState((prev) => {
      const current = prev.completedProjectSteps[projectId] || [];
      const exists = current.includes(stepId);
      const nextSteps = exists ? current.filter((id) => id !== stepId) : [...current, stepId];
      return {
        ...prev,
        xp: exists ? prev.xp : prev.xp + xpReward,
        completedProjectSteps: { ...prev.completedProjectSteps, [projectId]: nextSteps },
      };
    });
    setBubbluMood("cheering");
    setBubbluLine("Step checked off! You're building real cloud skills!");
  };

  const handleAddChatMessage = (msg: ChatMessage, awardXp = 0) => {
    setState((prev) => ({
      ...prev,
      xp: prev.xp + awardXp,
      chatMessages: [...prev.chatMessages, msg],
    }));
  };

  const handleQuickAskBubblu = (prompt: string) => {
    setPendingPrompt(prompt);
    handleNavigate("mentor");
  };

  const handleClearChat = () => {
    setState((prev) => ({
      ...prev,
      chatMessages: [
        {
          id: `msg-${Date.now()}`,
          role: "assistant",
          mood: "happy",
          content: "Fresh cloud canvas! What would you like to explore together?",
          timestamp: "Just now",
        },
      ],
    }));
  };

  const handleToggleSkill = (skillId: string) => {
    setState((prev) => {
      const exists = prev.checkedSkillIds.includes(skillId);
      return {
        ...prev,
        xp: exists ? prev.xp : prev.xp + 20,
        checkedSkillIds: exists
          ? prev.checkedSkillIds.filter((id) => id !== skillId)
          : [...prev.checkedSkillIds, skillId],
      };
    });
  };

  const handleUpdateResume = (resume: ResumeData) => {
    setState((prev) => ({ ...prev, resume }));
  };

  const handleAddPortfolio = (item: PortfolioItem) => {
    setState((prev) => ({
      ...prev,
      xp: prev.xp + 40,
      portfolioItems: [item, ...prev.portfolioItems],
    }));
    showToast("Saved portfolio project! (+40 XP)");
  };

  const handleUpdatePortfolioStatus = (id: string, status: PortfolioItem["status"]) => {
    setState((prev) => ({
      ...prev,
      portfolioItems: prev.portfolioItems.map((p) => (p.id === id ? { ...p, status } : p)),
    }));
  };

  const handleDeletePortfolio = (id: string) => {
    setState((prev) => ({
      ...prev,
      portfolioItems: prev.portfolioItems.filter((p) => p.id !== id),
    }));
  };

  const handleUpdateProfile = (studentName: string, studentBackground: string) => {
    setState((prev) => ({
      ...prev,
      studentName,
      studentBackground,
      resume: {
        ...prev.resume,
        fullName: studentName,
        degree: studentBackground,
      },
      settings: { ...prev.settings, learnerBackground: studentBackground },
    }));
    showToast("Profile updated!");
  };

  const handleUpdateSettings = (settings: UserSettings) => {
    setState((prev) => ({ ...prev, settings }));
  };

  const handleResetProgress = () => {
    const uid = state.auth?.uid || null;
    const fresh = clearProgressState(state.auth, uid);
    setState(fresh);
    setBubbluMood("happy");
    setBubbluLine("Fresh start! Ready to learn cloud together?");
    showToast("Progress reset to starter defaults.");
  };

  // Auth Readiness Gate while Firebase Authentication restores persistent session
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#050814] text-[#F1F5F9] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#A78BFA]" />
        <p className="text-[13.5px] text-[#94A3B8]">Restoring your CloudVerse AI session...</p>
      </div>
    );
  }

  // Strictly protect all learning views from unauthenticated access
  if (!state.auth) {
    return (
      <LoginScreen
        onAuthenticated={handleAuthenticated}
        onRegisterProfileMeta={handleRegisterProfileMeta}
      />
    );
  }

  const level = getLevelFromXp(state.xp);

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 pt-6 pb-5 border-b border-[#1A223D]">
        <button
          type="button"
          onClick={() => handleNavigate("dashboard")}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.35)] shrink-0">
            <Cloud className="w-5 h-5 text-white" />
          </span>
          <span className="font-display text-[18px] font-bold text-white tracking-tight whitespace-nowrap">
            CloudVerse AI
          </span>
        </button>
        <p className="text-[11.5px] text-[#94A3B8] mt-2 leading-snug">
          Learn Cloud. Build Skills. Launch Your Future.
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNavigate(id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? "bg-[#1A2146] text-white border border-[#A78BFA]/30"
                  : "text-[#94A3B8] hover:text-white hover:bg-[#121830] border border-transparent"
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#C4B5FD]" : ""}`} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#1A223D] space-y-2">
        <button
          type="button"
          onClick={() => handleNavigate("profile")}
          className="w-full rounded-xl bg-[#11172E] hover:bg-[#172040] border border-[#1F2847] p-3 text-left transition-colors"
        >
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="font-semibold text-white truncate">{state.studentName}</span>
            <span className="font-mono text-[#C4B5FD] tabular-nums">Lv {level}</span>
          </div>
          <div className="mt-1 flex items-center gap-3 text-[11.5px] text-[#94A3B8] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Zap className="w-3 h-3 text-[#38BDF8]" /> {state.xp} XP
            </span>
            <span className="inline-flex items-center gap-1">
              <Flame className="w-3 h-3 text-[#FB923C]" /> {state.streakDays}d
            </span>
          </div>
          <p className="text-[10.5px] text-[#64748B] mt-1">{state.auth?.providerLabel}</p>
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#0E1326] hover:bg-[#1F1528] border border-[#1F2847] text-[12px] text-[#94A3B8] hover:text-[#FDA4AF] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070914] text-[#F1F5F9] flex">
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0B0F1F] border-r border-[#1A223D] z-30">
        {renderSidebarContent()}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[82vw] bg-[#0B0F1F] border-r border-[#1F2847] z-10 flex flex-col">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-4 p-2 rounded-lg text-[#94A3B8] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <div className="flex-1 lg:pl-64 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-[#0B0F1F]/90 backdrop-blur-md border-b border-[#1A223D]">
          <button type="button" onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation menu" className="p-2 rounded-lg text-[#CBD5E1] hover:bg-white/5">
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-display text-[17px] font-bold text-white whitespace-nowrap">CloudVerse AI</span>
          <span className="font-mono text-[12px] text-[#7DD3FC] tabular-nums">{state.xp} XP</span>
        </header>

        {toast && (
          <div className="fixed top-4 right-4 z-50 cv-glass rounded-xl border border-[#A78BFA]/40 px-4 py-3 shadow-2xl flex items-center gap-3 animate-fade-up max-w-sm">
            <BubbluAvatar mood="cheering" size="sm" animate={!state.settings.reducedMotion} />
            <p className="text-[13px] font-medium text-white">{toast}</p>
          </div>
        )}

        <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24">
          {!state.auth.emailVerified && (
            <div className="mb-5 rounded-xl bg-[#1A203B] border border-[#FBBF24]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-[#FEF3C7]">
              <div className="flex items-center gap-2.5">
                <MailCheck className="w-4 h-4 text-[#FBBF24] shrink-0" />
                <span>
                  Please verify <strong className="text-white">{state.auth.email}</strong> via the link sent to your inbox.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={verificationBusy}
                  onClick={() => void handleResendVerification()}
                  className="px-3 py-1 rounded-lg bg-[#2A3359] hover:bg-[#364173] text-white text-[12px] font-medium disabled:opacity-50"
                >
                  Resend Email
                </button>
                <button
                  type="button"
                  disabled={verificationBusy}
                  onClick={() => void handleRefreshVerification()}
                  className="px-3 py-1 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[12px] font-semibold disabled:opacity-50"
                >
                  I&apos;ve Verified
                </button>
              </div>
            </div>
          )}

          {section === "dashboard" && (
            <DashboardView
              state={state}
              onNavigate={handleNavigate}
              onOpenLesson={handleOpenLesson}
              onCompleteMission={handleCompleteMission}
            />
          )}
          {section === "daily" && (
            <DailyLearningView
              state={state}
              onOpenLesson={handleOpenLesson}
              onNavigate={handleNavigate}
              onToggleDailyStep={handleToggleDailyStep}
              onCompleteDailyActivity={() => {
                setState((prev) => ({
                  ...prev,
                  xp: prev.daily.activityMatched ? prev.xp : prev.xp + 30,
                  daily: { ...prev.daily, activityMatched: true },
                }));
              }}
              onAnswerDailyQuiz={(correct) => {
                setState((prev) => ({
                  ...prev,
                  xp: prev.daily.dailyQuizAnswered ? prev.xp : prev.xp + (correct ? 25 : 10),
                  daily: { ...prev.daily, dailyQuizAnswered: true, dailyQuizCorrect: correct },
                }));
              }}
            />
          )}
          {section === "roadmap" && (
            <RoadmapView state={state} onOpenLesson={handleOpenLesson} />
          )}
          {section === "learn" && (
            <LearnView
              state={state}
              onSelectLesson={(courseId, lessonId) =>
                setState((prev) => ({ ...prev, activeCourseId: courseId, activeLessonId: lessonId }))
              }
              onWatchedVideo={handleWatchedVideo}
              onSaveVideoProgress={handleSaveVideoProgress}
              onAddBookmark={handleAddBookmark}
              onDeleteBookmark={handleDeleteBookmark}
              onSaveCustomVideo={handleSaveCustomVideo}
              onCheckpointAnswered={handleCheckpointAnswered}
              onSaveReflection={handleSaveReflection}
              onPassModuleTest={handlePassModuleTest}
              onUnlockModuleOverride={handleUnlockModuleOverride}
              onCompleteLesson={handleCompleteLesson}
              onNavigate={handleNavigate}
            />
          )}
          {section === "lab" && (
            <VirtualLabView
              lab={state.lab}
              completedLabIds={state.completedLabIds}
              labScores={state.labScores}
              completedLessonIds={state.completedLessonIds}
              bubbluVoiceEnabled={state.settings.bubbluVoiceEnabled}
              onUpdateLab={handleUpdateLab}
              onCompleteLabChallenge={handleCompleteLabChallenge}
              onOpenLesson={(courseId, lessonId) => {
                setState((prev) => ({ ...prev, activeCourseId: courseId, activeLessonId: lessonId }));
                handleNavigate("learn");
              }}
              onSaveWorkshopResult={handleSaveWorkshopResult}
              onLabContextChange={setLabBubbluContext}
            />
          )}
          {section === "projects" && (
            <ProjectsView
              state={state}
              onToggleStep={handleToggleProjectStep}
              onNavigate={handleNavigate}
              onAskBubblu={handleQuickAskBubblu}
            />
          )}
          {section === "mentor" && (
            <MentorView
              state={state}
              pendingPrompt={pendingPrompt}
              onConsumePendingPrompt={() => setPendingPrompt(null)}
              onAddMessage={handleAddChatMessage}
              onClearChat={handleClearChat}
              onMoodChange={(mood, line) => {
                setBubbluMood(mood);
                if (line) setBubbluLine(line);
              }}
              onToggleHintFirst={() =>
                setState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, hintFirstMode: !prev.settings.hintFirstMode },
                }))
              }
            />
          )}
          {section === "jobs" && (
            <JobPrepView
              state={state}
              onToggleSkill={handleToggleSkill}
              onUpdateResume={handleUpdateResume}
              onAddPortfolio={handleAddPortfolio}
              onUpdatePortfolioStatus={handleUpdatePortfolioStatus}
              onDeletePortfolio={handleDeletePortfolio}
              onMockInterviewDone={() =>
                setState((prev) => ({ ...prev, mockInterviewCount: prev.mockInterviewCount + 1 }))
              }
              onAwardXp={(xp, msg) => {
                setState((prev) => ({ ...prev, xp: prev.xp + xp }));
                setBubbluMood("cheering");
                setBubbluLine(msg);
                showToast(msg);
              }}
              onNavigate={handleNavigate}
            />
          )}
          {section === "achievements" && <AchievementsView state={state} />}
          {section === "profile" && (
            <ProfileView state={state} onUpdateProfile={handleUpdateProfile} />
          )}
          {section === "settings" && (
            <SettingsView
              settings={state.settings}
              authSession={state.auth}
              verificationBusy={verificationBusy}
              onResendVerification={() => void handleResendVerification()}
              onRefreshVerification={() => void handleRefreshVerification()}
              onUpdateSettings={handleUpdateSettings}
              onResetProgress={handleResetProgress}
            />
          )}
        </main>
      </div>

      {section !== "mentor" && (
        <FloatingBubblu
          mood={bubbluMood}
          message={bubbluLine}
          voiceEnabled={state.settings.bubbluVoiceEnabled}
          activeSection={section}
          studentBackground={state.studentBackground}
          hintFirstMode={state.settings.hintFirstMode}
          labContext={section === "lab" ? labBubbluContext : null}
          onNavigate={handleNavigate}
          onQuickPrompt={handleQuickAskBubblu}
          animate={!state.settings.reducedMotion}
        />
      )}
    </div>
  );
}
