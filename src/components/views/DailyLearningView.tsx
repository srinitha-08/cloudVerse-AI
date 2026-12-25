import { useState } from "react";
import { CheckCircle2, Circle, Play, FlaskConical, Lightbulb, Target, Award } from "lucide-react";
import { ACADEMY_LESSONS } from "../../data/academy";
import { BubbluAvatar } from "../BubbluAvatar";
import type { NavSection, UserProgressState } from "../../types/cloudverse";

interface DailyLearningViewProps {
  state: UserProgressState;
  onOpenLesson: (courseId: string, lessonId: string) => void;
  onNavigate: (section: NavSection) => void;
  onToggleDailyStep: (stepId: string, xp: number) => void;
  onCompleteDailyActivity: () => void;
  onAnswerDailyQuiz: (correct: boolean) => void;
}

const MATCH_ITEMS = [
  { id: "m1", service: "Gmail", answer: "SaaS" },
  { id: "m2", service: "AWS EC2", answer: "IaaS" },
  { id: "m3", service: "Google Cloud Run", answer: "PaaS" },
];

export function DailyLearningView({
  state,
  onOpenLesson,
  onNavigate,
  onToggleDailyStep,
  onCompleteDailyActivity,
  onAnswerDailyQuiz,
}: DailyLearningViewProps) {
  const dailyLesson =
    ACADEMY_LESSONS.find((l) => !state.completedLessonIds.includes(l.id)) || ACADEMY_LESSONS[0];

  const [picks, setPicks] = useState<Record<string, string>>({});
  const [activityMsg, setActivityMsg] = useState<string | null>(null);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);

  const checkActivity = () => {
    const right = MATCH_ITEMS.filter((item) => picks[item.id] === item.answer).length;
    if (right === MATCH_ITEMS.length) {
      setActivityMsg("Yayyy! 3/3 matched cleanly! (+30 XP)");
      onCompleteDailyActivity();
    } else {
      setActivityMsg(`You matched ${right}/3. Hint: Gmail is ready-to-use (SaaS), EC2 rents VMs (IaaS), Cloud Run runs your code (PaaS)!`);
    }
  };

  const dailySteps = [
    { id: "daily-video", title: "1. Today's Animated Lesson", done: state.watchedVideoIds.includes(dailyLesson.id) || state.daily.completedStepIds.includes("daily-video") },
    { id: "daily-explain", title: "2. Easy Analogy Read", done: state.daily.completedStepIds.includes("daily-explain") },
    { id: "daily-activity", title: "3. Interactive Activity", done: state.daily.activityMatched },
    { id: "daily-quiz", title: "4. Daily Quick Quiz", done: state.daily.dailyQuizAnswered },
    { id: "daily-lab", title: "5. Practical Lab Challenge", done: state.completedLabIds.length >= 1 && state.daily.completedStepIds.includes("daily-lab") },
    { id: "daily-mission", title: "6. Daily Mission Check-In", done: state.daily.completedStepIds.includes("daily-mission") },
  ];

  const doneCount = dailySteps.filter((s) => s.done).length;
  const pct = Math.round((doneCount / dailySteps.length) * 100);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[12px] text-[#7DD3FC] font-mono">Today · {state.daily.dateKey}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">Daily Learning System</h1>
          <p className="text-[14px] text-[#94A3B8] mt-1">
            Just 20 calm minutes a day: one video, one analogy, one game, one quiz, one lab, and one mission.
          </p>
        </div>

        <div className="rounded-xl bg-[#0E1326] border border-[#1F2847] px-4 py-3 min-w-[200px]">
          <div className="flex items-center justify-between text-[12px] text-[#CBD5E1] tabular-nums">
            <span>Today's Progress</span>
            <span className="font-mono text-[#7DD3FC]">{doneCount}/6 ({pct}%)</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-[#1C2545] overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-[#A78BFA] to-[#38BDF8]" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      {/* 1 & 2: Animated Lesson + Easy Explanation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-[#A78BFA] font-medium">1. Animated Lesson</span>
            {dailySteps[0].done ? <CheckCircle2 className="w-5 h-5 text-[#34D399]" /> : <Circle className="w-5 h-5 text-[#475569]" />}
          </div>
          <h2 className="font-display text-xl font-bold text-white">{dailyLesson.title}</h2>
          <p className="text-[13.5px] text-[#CBD5E1]">{dailyLesson.summary}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenLesson(dailyLesson.courseId, dailyLesson.id)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[13px] font-semibold"
            >
              <Play className="w-4 h-4" /> Watch Video Lesson
            </button>
            <button
              type="button"
              onClick={() => onToggleDailyStep("daily-video", 20)}
              className="px-3.5 py-2 rounded-xl bg-[#141B34] border border-[#242E52] text-[12.5px] text-[#CBD5E1]"
            >
              Mark Watched
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#FDE047] font-medium">
              <Lightbulb className="w-4 h-4" /> 2. Easy Explanation
            </span>
            <button type="button" onClick={() => onToggleDailyStep("daily-explain", 15)}>
              {dailySteps[1].done ? <CheckCircle2 className="w-5 h-5 text-[#34D399]" /> : <Circle className="w-5 h-5 text-[#475569]" />}
            </button>
          </div>
          <h2 className="font-display text-xl font-bold text-white">{dailyLesson.analogyTitle}</h2>
          <p className="text-[14px] text-[#CBD5E1] leading-relaxed">{dailyLesson.analogyText}</p>
          <p className="text-[12px] text-[#94A3B8]">Tap the circle above once this clicks!</p>
        </div>
      </div>

      {/* 3 & 4: Interactive Matching Activity + Daily Quiz */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-[#7DD3FC] font-medium">3. Interactive Activity: Match Cloud Model</span>
            {state.daily.activityMatched && <CheckCircle2 className="w-5 h-5 text-[#34D399]" />}
          </div>
          <div className="space-y-3">
            {MATCH_ITEMS.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#0B0F1F] border border-[#1F2847] p-3">
                <span className="text-[13.5px] font-semibold text-white">{item.service}</span>
                <select
                  value={picks[item.id] || ""}
                  onChange={(e) => setPicks((prev) => ({ ...prev, [item.id]: e.target.value }))}
                  className="rounded-lg bg-[#141B34] border border-[#242E52] px-3 py-1.5 text-[12.5px] text-white"
                >
                  <option value="">Choose...</option>
                  <option value="IaaS">IaaS (Rent VMs)</option>
                  <option value="PaaS">PaaS (Host Code)</option>
                  <option value="SaaS">SaaS (Ready App)</option>
                </select>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={checkActivity}
            className="px-4 py-2 rounded-xl bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070914] text-[13px] font-semibold"
          >
            Check Matches (+30 XP)
          </button>
          {activityMsg && <p className="text-[12.5px] text-[#CBD5E1]">{activityMsg}</p>}
        </div>

        <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-[#C4B5FD] font-medium">4. Daily Quick Quiz</span>
            {state.daily.dailyQuizAnswered && <CheckCircle2 className="w-5 h-5 text-[#34D399]" />}
          </div>
          <p className="text-[14.5px] font-medium text-white">
            Which security habit adds a second check after your password so thieves can't sign in easily?
          </p>
          <div className="grid sm:grid-cols-2 gap-2">
            {["Public Buckets", "Multi-Factor Auth (MFA)", "No Firewall", "Using 123456"].map((opt, idx) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setQuizChoice(idx);
                  onAnswerDailyQuiz(idx === 1);
                }}
                className={`text-left px-3.5 py-2.5 rounded-xl border text-[13px] transition-colors ${
                  quizChoice === idx
                    ? idx === 1
                      ? "bg-[#0D2B24] border-[#34D399] text-white"
                      : "bg-[#2C1620] border-[#FB7185] text-white"
                    : "bg-[#0B0F1F] border-[#1F2847] text-[#CBD5E1] hover:border-[#2E3A66]"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
          {quizChoice !== null && (
            <p className="text-[12.5px] text-[#94A3B8]">
              {quizChoice === 1
                ? "Spot on! MFA adds an extra verification step like an OTP or authenticator app."
                : "Oopsie, close! Hint: banks use OTPs for a second layer of protection."}
            </p>
          )}
        </div>
      </div>

      {/* 5 & 6: Practical Lab Challenge + Daily Mission */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 flex items-start justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#38BDF8] font-medium">
              <FlaskConical className="w-4 h-4" /> 5. Practical Lab Challenge
            </span>
            <h3 className="font-display text-lg font-semibold text-white">Try one Virtual Cloud Lab task</h3>
            <p className="text-[13px] text-[#94A3B8]">Build on the drag-and-drop canvas or secure a firewall rule.</p>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => onNavigate("lab")} className="px-4 py-2 rounded-xl bg-[#141B34] border border-[#2E3A66] text-[13px] text-white">
                Open Lab
              </button>
              <button type="button" onClick={() => onToggleDailyStep("daily-lab", 35)} className="px-3.5 py-2 rounded-xl bg-[#0B0F1F] border border-[#1F2847] text-[12.5px] text-[#7DD3FC]">
                Mark Done
              </button>
            </div>
          </div>
          {dailySteps[4].done ? <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0" /> : <Circle className="w-5 h-5 text-[#475569] shrink-0" />}
        </div>

        <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 flex items-start justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#A78BFA] font-medium">
              <Target className="w-4 h-4" /> 6. Daily Mission
            </span>
            <h3 className="font-display text-lg font-semibold text-white">Explain one concept aloud to Bubblu</h3>
            <p className="text-[13px] text-[#94A3B8]">Teaching a concept in simple words locks it into memory forever.</p>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => onNavigate("mentor")} className="px-4 py-2 rounded-xl bg-[#8B5CF6] text-white text-[13px] font-semibold">
                Chat with Bubblu
              </button>
              <button type="button" onClick={() => onToggleDailyStep("daily-mission", 30)} className="px-3.5 py-2 rounded-xl bg-[#0B0F1F] border border-[#1F2847] text-[12.5px] text-[#C4B5FD]">
                Complete
              </button>
            </div>
          </div>
          {dailySteps[5].done ? <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0" /> : <Circle className="w-5 h-5 text-[#475569] shrink-0" />}
        </div>
      </div>

      {doneCount === 6 && (
        <div className="rounded-2xl bg-[#131C3A] border border-[#A78BFA]/35 p-5 flex items-center gap-4">
          <BubbluAvatar mood="cheering" size="md" animate={!state.settings.reducedMotion} />
          <div>
            <p className="font-display text-lg font-bold text-white inline-flex items-center gap-2">
              <Award className="w-5 h-5 text-[#FDE047]" /> Today's full learning plan complete!
            </p>
            <p className="text-[13.5px] text-[#CBD5E1]">Come back tomorrow to keep your streak shining bright!</p>
          </div>
        </div>
      )}
    </div>
  );
}
