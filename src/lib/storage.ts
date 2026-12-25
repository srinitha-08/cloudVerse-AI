import type { AuthSession, UserProgressState } from "../types/cloudverse";

const STORAGE_KEY = "cloudverse_ai_state_v2";

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createInitialState(auth: AuthSession | null = null): UserProgressState {
  const now = new Date().toISOString();
  return {
    auth,
    studentName: auth?.displayName || "Aarav",
    studentBackground: auth?.background || "B.Com Student",
    studentGoal: auth?.targetGoal || "Cloud Support Associate",
    xp: 310,
    streakDays: 5,
    weeklyMinutes: [22, 35, 18, 42, 30, 50, 28],
    completedLessonIds: ["c1-computer", "c1-internet", "c2-what-is-cloud"],
    watchedVideoIds: ["c1-computer", "c1-internet"],
    videoProgress: {
      "c2-what-is-cloud": 18,
    },
    lastWatchedLessonId: "c2-what-is-cloud",
    bookmarks: [
      {
        id: "bm-starter-1",
        lessonId: "c2-what-is-cloud",
        timestampSec: 12,
        note: "Key analogy: cloud works like a shared electricity grid.",
        createdAt: "Today",
      },
    ],
    customVideos: {},
    passedModuleTests: [],
    unlockedModulesOverride: [],
    reflectionNotes: {},
    answeredCheckpoints: {},
    quizScores: {
      "c1-computer": 100,
      "c1-internet": 100,
      "c2-what-is-cloud": 50,
    },
    completedLabIds: ["lab-1-first-vm"],
    labScores: {
      "lab-1-first-vm": 100,
    },
    completedProjectSteps: {
      "proj-first-website": ["pw-1"],
    },
    completedDailyMissions: ["dm-lesson"],
    checkedSkillIds: ["sk-cloud-basics", "sk-internet"],
    mockInterviewCount: 0,
    portfolioItems: [
      {
        id: "pf-1",
        title: "Personal Cloud Study Notes (Sample)",
        repoUrl: "https://github.com/example/cloud-notes",
        techStack: "Markdown · Visual Diagrams",
        status: "In Progress",
      },
    ],
    resume: {
      fullName: auth?.displayName || "Aarav Sharma",
      degree: auth?.background || "B.Com (Honours)",
      targetRole: auth?.targetGoal || "Cloud Support Associate / FinOps Analyst",
      email: auth?.email || "aarav.student@example.com",
      location: "Bengaluru, India",
      summary:
        "Curious student transitioning into cloud computing from zero coding background. Comfortable explaining cloud fundamentals, organizing storage safely, and tracking cloud budgets.",
      skills: "Cloud Fundamentals, DNS & HTTPS, Virtual Machines, Object Storage, Firewall Basics, Excel & Cost Tracking, Linux Intro",
      projectHighlight:
        "Deployed a static student portfolio inside CloudVerse Virtual Lab with public bucket hosting, HTTPS rules, and clear step-by-step documentation.",
    },
    lab: {
      networks: [
        {
          id: "net-default",
          name: "starter-vpc",
          cidr: "10.0.0.0/16",
          firewallHttp: true,
          firewallHttps: true,
          firewallSsh: false,
        },
      ],
      servers: [
        {
          id: "vm-welcome",
          name: "learning-server-01",
          region: "Asia South (Mumbai)",
          size: "Small (1 CPU, 1 GB)",
          os: "Ubuntu Linux",
          status: "Running",
          ipAddress: "10.0.1.14",
          connectedNetworkId: "net-default",
          createdAt: "Today",
        },
      ],
      buckets: [
        {
          id: "bkt-portfolio",
          name: "my-portfolio-site",
          region: "Asia South (Mumbai)",
          visibility: "Public Read",
          files: [
            {
              id: "file-index",
              name: "index.html",
              sizeLabel: "4.2 KB",
              kind: "HTML",
              uploadedAt: "Today",
            },
          ],
        },
      ],
      sites: [],
      connections: [{ fromId: "vm-welcome", toId: "net-default" }],
      canvasBlocks: [
        { uid: "blk-start-1", type: "internet", label: "Internet", x: 18, y: 42 },
        { uid: "blk-start-2", type: "firewall", label: "Firewall", x: 42, y: 42 },
      ],
      workshopResults: {},
    },
    chatMessages: [
      {
        id: "msg-welcome",
        role: "assistant",
        mood: "cheering",
        content:
          "Hiii! I'm **Bubblu**, your cozy cloud buddy! Ready to learn something new today? You can ask me anything in plain English, speak with your mic, upload a screenshot if you ever get stuck, or toggle **Hint First** mode so I guide you gently before giving answers!",
        timestamp: "Just now",
      },
    ],
    unlockedAchievementIds: ["ach-first-step", "ach-first-vm", "ach-streak-5"],
    activeLessonId: "c2-what-is-cloud",
    activeCourseId: "course-2",
    daily: {
      dateKey: getTodayKey(),
      completedStepIds: ["daily-explain"],
      activityMatched: false,
      dailyQuizAnswered: false,
      dailyQuizCorrect: false,
    },
    settings: {
      bubbluVoiceEnabled: true,
      bubbluAutoGreet: true,
      dailyGoalMinutes: 25,
      reducedMotion: false,
      learnerBackground: auth?.background || "B.Com Student",
      hintFirstMode: true,
    },
    lastUpdated: now,
  };
}

function getStorageKey(uid?: string | null): string {
  return uid ? `${STORAGE_KEY}_${uid}` : STORAGE_KEY;
}

export function loadProgressState(uid?: string | null): UserProgressState {
  try {
    const raw = window.localStorage.getItem(getStorageKey(uid));
    if (!raw) return createInitialState(null);
    const parsed = JSON.parse(raw) as Partial<UserProgressState>;
    const fallback = createInitialState(null);
    const todayKey = getTodayKey();
    const daily =
      parsed.daily && parsed.daily.dateKey === todayKey
        ? { ...fallback.daily, ...parsed.daily }
        : fallback.daily;
    return {
      ...fallback,
      ...parsed,
      auth: null,
      videoProgress:
        parsed.videoProgress && typeof parsed.videoProgress === "object"
          ? parsed.videoProgress
          : fallback.videoProgress,
      lastWatchedLessonId: parsed.lastWatchedLessonId ?? fallback.lastWatchedLessonId,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : fallback.bookmarks,
      customVideos:
        parsed.customVideos && typeof parsed.customVideos === "object"
          ? parsed.customVideos
          : {},
      passedModuleTests: Array.isArray(parsed.passedModuleTests) ? parsed.passedModuleTests : [],
      unlockedModulesOverride: Array.isArray(parsed.unlockedModulesOverride)
        ? parsed.unlockedModulesOverride
        : [],
      reflectionNotes:
        parsed.reflectionNotes && typeof parsed.reflectionNotes === "object"
          ? parsed.reflectionNotes
          : {},
      answeredCheckpoints:
        parsed.answeredCheckpoints && typeof parsed.answeredCheckpoints === "object"
          ? parsed.answeredCheckpoints
          : {},
      lab: {
        ...fallback.lab,
        ...(parsed.lab || {}),
        canvasBlocks: Array.isArray(parsed.lab?.canvasBlocks)
          ? parsed.lab!.canvasBlocks
          : fallback.lab.canvasBlocks,
        workshopResults:
          parsed.lab?.workshopResults && typeof parsed.lab.workshopResults === "object"
            ? parsed.lab.workshopResults
            : {},
      },
      resume: {
        ...fallback.resume,
        ...(parsed.resume || {}),
      },
      settings: {
        ...fallback.settings,
        ...(parsed.settings || {}),
      },
      daily,
    };
  } catch {
    return createInitialState(null);
  }
}

export function saveProgressState(state: UserProgressState, uid?: string | null): void {
  try {
    const persistedVideos: UserProgressState["customVideos"] = {};
    for (const [lessonId, video] of Object.entries(state.customVideos)) {
      if (video.kind !== "upload") {
        persistedVideos[lessonId] = video;
      }
    }
    // Never persist auth session objects in localStorage — Firebase Auth manages persistence directly.
    const payload: UserProgressState = {
      ...state,
      auth: null,
      customVideos: persistedVideos,
      lastUpdated: new Date().toISOString(),
    };
    window.localStorage.setItem(getStorageKey(uid), JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function clearProgressState(keepAuth: AuthSession | null = null, uid?: string | null): UserProgressState {
  try {
    window.localStorage.removeItem(getStorageKey(uid));
  } catch {
    // ignore
  }
  return createInitialState(keepAuth);
}

export function getLevelFromXp(xp: number): number {
  if (xp >= 2400) return 8;
  if (xp >= 1950) return 7;
  if (xp >= 1550) return 6;
  if (xp >= 1200) return 5;
  if (xp >= 850) return 4;
  if (xp >= 550) return 3;
  if (xp >= 250) return 2;
  return 1;
}

export function getXpToNextLevel(xp: number): { currentFloor: number; nextTarget: number; pct: number } {
  const milestones = [0, 250, 550, 850, 1200, 1550, 1950, 2400, 3000];
  let idx = 0;
  for (let i = 0; i < milestones.length - 1; i++) {
    if (xp >= milestones[i]) idx = i;
  }
  const currentFloor = milestones[idx];
  const nextTarget = milestones[Math.min(idx + 1, milestones.length - 1)];
  const pct =
    nextTarget > currentFloor
      ? Math.min(100, Math.round(((xp - currentFloor) / (nextTarget - currentFloor)) * 100))
      : 100;
  return { currentFloor, nextTarget, pct };
}
