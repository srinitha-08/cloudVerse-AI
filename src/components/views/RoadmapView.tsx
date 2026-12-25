import { CheckCircle2, Lock, ArrowRight, PlayCircle } from "lucide-react";
import { ACADEMY_LESSONS, COURSES } from "../../data/academy";
import { getLevelFromXp } from "../../lib/storage";
import type { UserProgressState } from "../../types/cloudverse";

interface RoadmapViewProps {
  state: UserProgressState;
  onOpenLesson: (courseId: string, lessonId: string) => void;
}

export function RoadmapView({ state, onOpenLesson }: RoadmapViewProps) {
  const userLevel = getLevelFromXp(state.xp);

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Cloud Computing Roadmap</h1>
        <p className="text-[14px] text-[#94A3B8] mt-1.5 max-w-2xl">
          Follow all 8 courses from absolute computer basics to AWS, Azure, Google Cloud, DevOps, and career launch. Every lesson includes an animated video!
        </p>
      </div>

      <div className="space-y-5">
        {COURSES.map((course) => {
          const cLessons = ACADEMY_LESSONS.filter((l) => l.courseId === course.id);
          const doneCount = cLessons.filter((l) => state.completedLessonIds.includes(l.id)).length;
          const pct = cLessons.length ? Math.round((doneCount / cLessons.length) * 100) : 0;
          const unlocked = state.xp >= course.unlockXp || course.number <= userLevel;
          const accentBar =
            course.accent === "lavender"
              ? "from-[#A78BFA] to-[#8B5CF6]"
              : course.accent === "sky"
                ? "from-[#38BDF8] to-[#0EA5E9]"
                : "from-[#22D3EE] to-[#06B6D4]";

          return (
            <section
              key={course.id}
              className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 sm:p-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#94A3B8]">
                    <span className="font-mono text-[#C4B5FD]">Course {course.number}</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.badgeName}</span>
                    <span aria-hidden="true">·</span>
                    {unlocked ? (
                      <span className="text-[#34D399]">Unlocked</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#94A3B8]">
                        <Lock className="w-3 h-3" /> Recommended at {course.unlockXp} XP
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-xl font-semibold text-white mt-1">{course.title}</h2>
                  <p className="text-[13.5px] text-[#94A3B8] mt-1">{course.description}</p>
                </div>

                <div className="w-full sm:w-44 shrink-0">
                  <div className="flex items-center justify-between text-[12px] text-[#CBD5E1] tabular-nums">
                    <span>{doneCount}/{cLessons.length} lessons</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-[#1C2545] overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${accentBar} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {cLessons.map((lesson) => {
                  const done = state.completedLessonIds.includes(lesson.id);
                  const watched = state.watchedVideoIds.includes(lesson.id);
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => onOpenLesson(lesson.courseId, lesson.id)}
                      className={`group text-left rounded-xl p-4 border transition-colors flex flex-col justify-between gap-3 ${
                        done
                          ? "bg-[#121C36] border-[#34D399]/35 hover:border-[#34D399]/60"
                          : "bg-[#0B0F1F] border-[#1F2847] hover:border-[#A78BFA]/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-[13.5px] font-semibold text-white leading-snug">{lesson.title}</p>
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                        ) : (
                          <PlayCircle className="w-4 h-4 text-[#64748B] group-hover:text-[#A78BFA] shrink-0 mt-0.5 transition-colors" />
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[12px] text-[#94A3B8] tabular-nums">
                        <span>{lesson.duration} · +{lesson.xp} XP {watched ? "· Watched" : ""}</span>
                        <span className="inline-flex items-center gap-1 text-[#7DD3FC] group-hover:text-white transition-colors">
                          {done ? "Review" : "Open"}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
