import { useState } from "react";
import { ArrowRight, CheckCircle2, Flame, Trophy, BookOpen, Zap, FlaskConical, FolderKanban, CalendarCheck } from "lucide-react";
import { ASSETS } from "../../lib/assets";
import { ACADEMY_LESSONS, COURSES } from "../../data/academy";
import { DAILY_MISSIONS } from "../../data/content";
import { getLevelFromXp, getXpToNextLevel } from "../../lib/storage";
import { BubbluAvatar } from "../BubbluAvatar";
import type { NavSection, UserProgressState } from "../../types/cloudverse";

interface DashboardViewProps {
  state: UserProgressState;
  onNavigate: (section: NavSection) => void;
  onOpenLesson: (courseId: string, lessonId: string) => void;
  onCompleteMission: (missionId: string, xp: number) => void;
}

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function DashboardView({
  state,
  onNavigate,
  onOpenLesson,
  onCompleteMission,
}: DashboardViewProps) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const currentLevel = getLevelFromXp(state.xp);
  const courseInfo = COURSES.find((c) => c.number === currentLevel) || COURSES[0];
  const xpProgress = getXpToNextLevel(state.xp);
  const completedCount = state.completedLessonIds.length;
  const totalLessons = ACADEMY_LESSONS.length;
  const overallPct = Math.round((completedCount / totalLessons) * 100);

  const resumeLesson =
    (state.lastWatchedLessonId
      ? ACADEMY_LESSONS.find((l) => l.id === state.lastWatchedLessonId)
      : null) ||
    ACADEMY_LESSONS.find((l) => !state.completedLessonIds.includes(l.id)) ||
    ACADEMY_LESSONS[0];
  const resumeSec = state.videoProgress[resumeLesson.id] || 0;
  const resumeFormatted =
    resumeSec > 1 ? `${Math.floor(resumeSec / 60)}:${Math.floor(resumeSec % 60).toString().padStart(2, "0")}` : null;

  const maxMinutes = Math.max(40, state.settings.dailyGoalMinutes, ...state.weeklyMinutes);
  const totalWeekMinutes = state.weeklyMinutes.reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Welcome Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden border border-[#242E52] bg-[#0B0F1F]">
        <img
          src={ASSETS.heroBg}
          alt="CloudVerse AI midnight sky"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#070914]/95 via-[#090D1F]/80 to-[#090D1F]/55"
        />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <BubbluAvatar
              mood="happy"
              size="lg"
              animate={!state.settings.reducedMotion}
              className="hidden sm:inline-flex mt-0.5"
            />
            <div>
              <p className="text-[12.5px] text-[#7DD3FC] font-medium">
                Welcome back, {state.studentName} · {state.studentBackground}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1 leading-tight">
                Hiii! Ready to learn something new today?
              </h1>
              <p className="text-[14.5px] text-[#CBD5E1] mt-2 leading-relaxed">
                {resumeFormatted ? "Continue watching: " : "Next classroom lesson: "}
                <span className="text-white font-medium">{resumeLesson.title}</span>
                {resumeFormatted ? ` (paused at ${resumeFormatted})` : ` (${resumeLesson.duration} · +${resumeLesson.xp} XP)`}
                . Dr. Maya &amp; Bubblu are ready!
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenLesson(resumeLesson.courseId, resumeLesson.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[13.5px] font-semibold shadow-[0_0_24px_rgba(139,92,246,0.35)] transition-colors whitespace-nowrap"
                >
                  {resumeFormatted ? `Continue Watching (${resumeFormatted})` : "Start Classroom Lesson"}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("daily")}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#11172E]/85 hover:bg-[#192244] border border-[#2E3A66] text-[#E2E8F0] text-[13.5px] font-medium transition-colors whitespace-nowrap"
                >
                  <CalendarCheck className="w-4 h-4 text-[#7DD3FC]" />
                  Open Daily Plan
                </button>
              </div>
            </div>
          </div>

          <div className="w-full md:w-56 shrink-0 rounded-2xl bg-[#0D1226]/85 border border-[#283359] p-4">
            <div className="flex items-center justify-between text-[12px] text-[#94A3B8]">
              <span>Academy Progress</span>
              <span className="font-mono text-[#7DD3FC] tabular-nums">{overallPct}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-[#1C2545] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#A78BFA] to-[#38BDF8] transition-all duration-300"
                style={{ width: `${overallPct}%` }}
              />
            </div>
            <p className="mt-3 text-[12px] text-[#CBD5E1] tabular-nums">
              {completedCount} of {totalLessons} lessons done
            </p>
            <p className="text-[11.5px] text-[#94A3B8] mt-1 tabular-nums">
              {state.watchedVideoIds.length} videos · {state.completedLabIds.length} labs passed
            </p>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5">
          <div className="flex items-center justify-between text-[#94A3B8] text-[12.5px]">
            <span>Daily Streak</span>
            <Flame className="w-4 h-4 text-[#FB923C]" />
          </div>
          <p className="font-display text-2xl font-bold text-white mt-2 tabular-nums">
            {state.streakDays} days
          </p>
          <p className="text-[12px] text-[#94A3B8] mt-1">Keep the flame bright</p>
        </div>

        <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5">
          <div className="flex items-center justify-between text-[#94A3B8] text-[12.5px]">
            <span>Current Level</span>
            <Trophy className="w-4 h-4 text-[#A78BFA]" />
          </div>
          <p className="font-display text-2xl font-bold text-white mt-2 tabular-nums">
            Level {currentLevel}
          </p>
          <p className="text-[12px] text-[#94A3B8] mt-1 truncate">{courseInfo.badgeName}</p>
        </div>

        <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5">
          <div className="flex items-center justify-between text-[#94A3B8] text-[12.5px]">
            <span>XP Points</span>
            <Zap className="w-4 h-4 text-[#38BDF8]" />
          </div>
          <p className="font-display text-2xl font-bold text-white mt-2 tabular-nums">
            {state.xp.toLocaleString()} XP
          </p>
          <p className="text-[12px] text-[#94A3B8] mt-1 tabular-nums">
            {xpProgress.nextTarget - state.xp > 0
              ? `${xpProgress.nextTarget - state.xp} XP to next level`
              : "Top level reached!"}
          </p>
        </div>

        <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5">
          <div className="flex items-center justify-between text-[#94A3B8] text-[12.5px]">
            <span>Completed Lessons</span>
            <BookOpen className="w-4 h-4 text-[#22D3EE]" />
          </div>
          <p className="font-display text-2xl font-bold text-white mt-2 tabular-nums">
            {completedCount} / {totalLessons}
          </p>
          <p className="text-[12px] text-[#94A3B8] mt-1 tabular-nums">
            {state.unlockedAchievementIds.length} badges earned
          </p>
        </div>
      </section>

      {/* Main Grid: Today's Learning Mission + Weekly Progress Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 flex flex-col">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">Today's Learning Mission</h2>
            <span className="text-[12px] text-[#7DD3FC] tabular-nums">
              {state.completedDailyMissions.length}/{DAILY_MISSIONS.length} done
            </span>
          </div>
          <p className="text-[13px] text-[#94A3B8] mt-1">
            Small daily wins add up to job-ready cloud confidence.
          </p>

          <div className="mt-5 space-y-2.5 flex-1">
            {DAILY_MISSIONS.map((mission) => {
              const done = state.completedDailyMissions.includes(mission.id);
              return (
                <div
                  key={mission.id}
                  className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 border transition-colors ${
                    done
                      ? "bg-[#131C38] border-[#2E3A66]"
                      : "bg-[#0B0F1F] border-[#1F2847] hover:border-[#2E3A66]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onCompleteMission(mission.id, mission.xp)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1"
                  >
                    <CheckCircle2
                      className={`w-5 h-5 shrink-0 transition-colors ${
                        done ? "text-[#34D399]" : "text-[#475569] hover:text-[#A78BFA]"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className={`text-[13.5px] font-medium truncate ${done ? "text-[#94A3B8] line-through" : "text-white"}`}>
                        {mission.title}
                      </p>
                      <p className="text-[12px] text-[#7DD3FC] tabular-nums">+{mission.xp} XP</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(mission.target)}
                    className="text-[12px] font-medium text-[#C4B5FD] hover:text-white whitespace-nowrap shrink-0"
                  >
                    Go
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 flex flex-col">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Weekly Learning Minutes</h2>
              <p className="text-[13px] text-[#94A3B8] mt-0.5 tabular-nums">
                {totalWeekMinutes} minutes this week · Goal: {state.settings.dailyGoalMinutes} min/day
              </p>
            </div>
            {hoveredDay !== null && (
              <span className="text-[12.5px] font-mono text-[#7DD3FC] tabular-nums">
                {WEEK_DAYS[hoveredDay]}: {state.weeklyMinutes[hoveredDay]} min
              </span>
            )}
          </div>

          <div className="mt-6 flex-1 flex flex-col justify-end">
            <div className="relative h-48 pt-4">
              <div
                className="absolute left-0 right-0 border-t border-dashed border-[#A78BFA]/45 flex justify-end"
                style={{ bottom: `${(state.settings.dailyGoalMinutes / maxMinutes) * 82 + 12}%` }}
              >
                <span className="text-[10.5px] text-[#C4B5FD] -mt-4 bg-[#0E1326] px-1 tabular-nums">
                  Goal {state.settings.dailyGoalMinutes}m
                </span>
              </div>

              <div className="relative h-full grid grid-cols-7 gap-2 sm:gap-4 items-end pb-6">
                {state.weeklyMinutes.map((mins, idx) => {
                  const pct = Math.max(8, Math.round((mins / maxMinutes) * 82));
                  const metGoal = mins >= state.settings.dailyGoalMinutes;
                  return (
                    <button
                      key={WEEK_DAYS[idx]}
                      type="button"
                      onMouseEnter={() => setHoveredDay(idx)}
                      onMouseLeave={() => setHoveredDay(null)}
                      onFocus={() => setHoveredDay(idx)}
                      onBlur={() => setHoveredDay(null)}
                      className="h-full flex flex-col items-center justify-end gap-2 group focus:outline-none"
                    >
                      <span className="text-[11px] font-mono text-[#94A3B8] group-hover:text-white tabular-nums">{mins}</span>
                      <div
                        className={`w-full max-w-[44px] rounded-t-xl transition-all duration-200 ${
                          metGoal
                            ? "bg-gradient-to-t from-[#8B5CF6] to-[#38BDF8]"
                            : "bg-[#253058] group-hover:bg-[#38487E]"
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                      <span className="text-[12px] text-[#94A3B8]">{WEEK_DAYS[idx]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Action Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate("learn")}
          className="text-left rounded-2xl bg-[#0E1326] hover:bg-[#141B34] border border-[#1F2847] hover:border-[#A78BFA]/40 p-5 transition-colors"
        >
          <BookOpen className="w-5 h-5 text-[#A78BFA]" />
          <h3 className="font-display text-[16px] font-semibold text-white mt-3">8-Course Academy</h3>
          <p className="text-[13px] text-[#94A3B8] mt-1">
            Watch animated video lessons from computer basics to AWS, Azure, GCP & Docker.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("lab")}
          className="text-left rounded-2xl bg-[#0E1326] hover:bg-[#141B34] border border-[#1F2847] hover:border-[#38BDF8]/40 p-5 transition-colors"
        >
          <FlaskConical className="w-5 h-5 text-[#38BDF8]" />
          <h3 className="font-display text-[16px] font-semibold text-white mt-3">Virtual Cloud Lab</h3>
          <p className="text-[13px] text-[#94A3B8] mt-1">
            Complete scored 7-part labs and sketch cloud systems with drag-and-drop blocks.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("jobs")}
          className="text-left rounded-2xl bg-[#0E1326] hover:bg-[#141B34] border border-[#1F2847] hover:border-[#22D3EE]/40 p-5 transition-colors"
        >
          <FolderKanban className="w-5 h-5 text-[#22D3EE]" />
          <h3 className="font-display text-[16px] font-semibold text-white mt-3">Job-Ready Tracker</h3>
          <p className="text-[13px] text-[#94A3B8] mt-1">
            Track real hands-on labs, projects, resume strength, and mock interview practice.
          </p>
        </button>
      </section>
    </div>
  );
}
