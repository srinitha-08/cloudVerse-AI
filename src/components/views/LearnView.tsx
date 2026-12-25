import { useState, useEffect, useMemo } from "react";
import {
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Download,
  Lock,
  Unlock,
  Play,
  Bookmark,
  Trash2,
  FlaskConical,
  Award,
  AlertTriangle,
  Lightbulb,
  FileText,
  Layers,
  Video,
  MessageCircle,
} from "lucide-react";
import { ACADEMY_LESSONS, COURSES } from "../../data/academy";
import { getClassroomPlan } from "../../data/classroomPlans";
import { LAB_CHALLENGES } from "../../data/labChallenges";
import { downloadLessonNotesPdf } from "../../lib/pdfNotes";
import { ASSETS } from "../../lib/assets";
import { ClassroomVideoPlayer, formatVideoTime } from "../video/ClassroomVideoPlayer";
import { SceneCanvas } from "../video/SceneCanvas";
import { VideoCmsPanel } from "../classroom/VideoCmsPanel";
import { ClassroomBubbluPanel } from "../classroom/ClassroomBubbluPanel";
import { BubbluAvatar } from "../BubbluAvatar";
import { MarkdownText } from "../MarkdownText";
import type { CustomVideoSource, NavSection, UserProgressState } from "../../types/cloudverse";

interface LearnViewProps {
  state: UserProgressState;
  onSelectLesson: (courseId: string, lessonId: string) => void;
  onWatchedVideo: (lessonId: string) => void;
  onSaveVideoProgress: (lessonId: string, sec: number) => void;
  onAddBookmark: (lessonId: string, timestampSec: number, note: string) => void;
  onDeleteBookmark: (bookmarkId: string) => void;
  onSaveCustomVideo: (lessonId: string, source: CustomVideoSource | null) => void;
  onCheckpointAnswered: (checkpointId: string, lessonId: string) => void;
  onSaveReflection: (lessonId: string, text: string) => void;
  onPassModuleTest: (moduleKey: string) => void;
  onUnlockModuleOverride: (moduleKey: string) => void;
  onCompleteLesson: (lessonId: string, xp: number, quizPct: number) => void;
  onNavigate: (section: NavSection) => void;
}

type ClassroomTab = "notes" | "diagram" | "transcript" | "bookmarks" | "quiz" | "cms";
type SidebarMode = "curriculum" | "bubblu";

export function LearnView({
  state,
  onSelectLesson,
  onWatchedVideo,
  onSaveVideoProgress,
  onAddBookmark,
  onDeleteBookmark,
  onSaveCustomVideo,
  onCheckpointAnswered,
  onSaveReflection,
  onPassModuleTest,
  onUnlockModuleOverride,
  onCompleteLesson,
  onNavigate,
}: LearnViewProps) {
  const activeIdx = Math.max(0, ACADEMY_LESSONS.findIndex((l) => l.id === state.activeLessonId));
  const lesson = ACADEMY_LESSONS[activeIdx];
  const prevLesson = activeIdx > 0 ? ACADEMY_LESSONS[activeIdx - 1] : null;
  const nextLesson = activeIdx < ACADEMY_LESSONS.length - 1 ? ACADEMY_LESSONS[activeIdx + 1] : null;
  const isCompleted = state.completedLessonIds.includes(lesson.id);
  const isWatched = state.watchedVideoIds.includes(lesson.id);

  const [courseId, setCourseId] = useState(lesson.courseId);
  const [tab, setTab] = useState<ClassroomTab>("notes");
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>("curriculum");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [reflectionDraft, setReflectionDraft] = useState(state.reflectionNotes[lesson.id] || "");
  const [diagramSceneIdx, setDiagramSceneIdx] = useState(0);
  const [seekRequest, setSeekRequest] = useState<{ sec: number; nonce: number } | null>(null);
  const [activeModTest, setActiveModTest] = useState<string | null>(null);
  const [modTestChoice, setModTestChoice] = useState<number | null>(null);
  const [modTestResult, setModTestResult] = useState<"pass" | "retry" | null>(null);
  const [liveContext, setLiveContext] = useState({
    timestampSec: 0,
    currentSubtitle: lesson.scenes[0].subtitle,
    currentAnnotation: lesson.scenes[0].highlight,
    currentChapter: lesson.scenes[0].title,
    chapterNarration: lesson.scenes[0].narration,
  });

  useEffect(() => {
    const nextPlan = getClassroomPlan(lesson);
    const firstCh = nextPlan.chapters[0];
    setAnswers({});
    setQuizSubmitted(false);
    setCourseId(lesson.courseId);
    setReflectionDraft(state.reflectionNotes[lesson.id] || "");
    setDiagramSceneIdx(0);
    setLiveContext({
      timestampSec: state.videoProgress[lesson.id] || 0,
      currentSubtitle: firstCh.narration.split(/(?<=[.!?])\s+/)[0] || firstCh.title,
      currentAnnotation: firstCh.annotation,
      currentChapter: `Step 1: ${firstCh.title}`,
      chapterNarration: firstCh.narration,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  const plan = useMemo(() => getClassroomPlan(lesson), [lesson]);
  const activeCourse = COURSES.find((c) => c.id === courseId) || COURSES[0];
  const courseLessons = ACADEMY_LESSONS.filter((l) => l.courseId === courseId);
  const customVideo = state.customVideos[lesson.id];
  const lessonBookmarks = state.bookmarks.filter((b) => b.lessonId === lesson.id);
  const linkedLab = LAB_CHALLENGES.find((lc) => lc.id === plan.labChallengeId) || LAB_CHALLENGES[0];

  const modules = Array.from(new Set(courseLessons.map((l) => l.moduleTitle))).map((modTitle, idx) => {
    const mLessons = courseLessons.filter((l) => l.moduleTitle === modTitle);
    const modKey = `${courseId}::${modTitle}`;
    const doneCount = mLessons.filter((ml) => state.completedLessonIds.includes(ml.id)).length;
    const testPassed = state.passedModuleTests.includes(modKey);
    return { title: modTitle, modKey, index: idx, lessons: mLessons, doneCount, testPassed };
  });

  const isModuleUnlocked = (modIndex: number): boolean => {
    if (modIndex === 0) return true;
    const curr = modules[modIndex];
    const prev = modules[modIndex - 1];
    if (state.unlockedModulesOverride.includes(curr.modKey)) return true;
    return prev.doneCount >= prev.lessons.length || prev.testPassed;
  };

  const correctCount = lesson.quiz.reduce(
    (sum, q, i) => sum + (answers[i] === q.correctIndex ? 1 : 0),
    0
  );
  const quizPct = lesson.quiz.length > 0 ? Math.round((correctCount / lesson.quiz.length) * 100) : 100;

  const handleJump = (sec: number) => {
    setSeekRequest({ sec, nonce: Date.now() });
    window.scrollTo({ top: 140, behavior: "smooth" });
  };

  const handleSubmitQuiz = () => {
    setQuizSubmitted(true);
    onCompleteLesson(lesson.id, lesson.xp, quizPct);
  };

  const handleSaveReflection = () => {
    onSaveReflection(lesson.id, reflectionDraft.trim());
  };

  const handleDownloadPdf = () => {
    downloadLessonNotesPdf(activeCourse, lesson, plan, reflectionDraft);
  };

  const activeModTestObj = modules.find((m) => m.modKey === activeModTest);
  const modTestQuestion = activeModTestObj?.lessons[0]?.quiz[0] || lesson.quiz[0];

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Academy Header + 8-Course Switcher */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Virtual Classroom & Academy</h1>
            <p className="text-[13.5px] text-[#94A3B8] mt-1">
              Instructor-led lessons · 8 university-style courses · {ACADEMY_LESSONS.length} interactive video classes
            </p>
          </div>
          <div className="flex items-center gap-3 text-[12px] text-[#CBD5E1]">
            <img
              src={ASSETS.instructorMaya}
              alt={customVideo?.instructorName || plan.instructorName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-[#A78BFA]/50"
            />
            <div>
              <p className="font-semibold text-white leading-tight">
                {customVideo?.instructorName || plan.instructorName}
              </p>
              <p className="text-[11px] text-[#94A3B8]">{plan.instructorRole}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#0E1326] border border-[#1F2847] overflow-x-auto max-w-full">
          {COURSES.map((course) => {
            const cLessons = ACADEMY_LESSONS.filter((l) => l.courseId === course.id);
            const cDone = cLessons.filter((l) => state.completedLessonIds.includes(l.id)).length;
            const active = course.id === courseId;
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => {
                  setCourseId(course.id);
                  if (cLessons[0]) onSelectLesson(course.id, cLessons[0].id);
                }}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active ? "bg-[#8B5CF6] text-white" : "text-[#94A3B8] hover:text-white"
                }`}
              >
                Course {course.number} ({cDone}/{cLessons.length})
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Classroom: Video + Study Workspace (8) | Curriculum / Bubblu TA (4) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-5 min-w-0">
          {/* Course Context Line */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[12px] text-[#94A3B8]">
                <span className="text-[#7DD3FC] font-medium">Course {activeCourse.number}</span> · {lesson.moduleTitle} · ~{plan.estimatedMinutes} min complete class ·{" "}
                <span className="tabular-nums">+{lesson.xp} XP</span>
                {isCompleted && <span className="text-[#34D399] font-medium"> · Completed</span>}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">{lesson.title}</h2>
            </div>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#141B34] hover:bg-[#1E274A] border border-[#2E3A66] text-[12.5px] font-medium text-white transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#7DD3FC]" />
              Download PDF Notes
            </button>
          </div>

          {/* YouTube-Style Classroom Video Player */}
          <ClassroomVideoPlayer
            lessonId={lesson.id}
            title={lesson.title}
            plan={plan}
            customVideo={customVideo}
            savedProgressSec={state.videoProgress[lesson.id] || 0}
            isWatched={isWatched}
            defaultVoice={state.settings.bubbluVoiceEnabled}
            bookmarks={lessonBookmarks}
            answeredCheckpoints={state.answeredCheckpoints}
            onSaveProgress={onSaveVideoProgress}
            onWatchedComplete={onWatchedVideo}
            onAddBookmark={onAddBookmark}
            onCheckpointAnswered={onCheckpointAnswered}
            onContextChange={setLiveContext}
            seekRequest={seekRequest}
          />

          {/* Classroom Tabs */}
          <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] overflow-hidden">
            <div className="flex items-center gap-1 p-1.5 bg-[#0B0F1F] border-b border-[#1F2847] overflow-x-auto">
              {(
                [
                  { id: "notes", label: "12-Step Notes", icon: FileText },
                  { id: "diagram", label: "Diagram", icon: Layers },
                  { id: "transcript", label: "Transcript", icon: BookOpen },
                  { id: "bookmarks", label: `Bookmarks (${lessonBookmarks.length})`, icon: Bookmark },
                  { id: "quiz", label: "Quiz & Lab", icon: FlaskConical },
                  { id: "cms", label: "Video CMS", icon: Video },
                ] as { id: ClassroomTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      active ? "bg-[#1A2146] text-white" : "text-[#94A3B8] hover:text-white"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="p-5 sm:p-6">
              {/* TAB 1: Complete 12-Step Lecture Notes */}
              {tab === "notes" && (
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <h3 className="font-display text-[15.5px] font-semibold text-[#C4B5FD]">
                      1. Friendly Introduction
                    </h3>
                    <p className="text-[13.5px] text-[#E2E8F0] leading-relaxed">{plan.introduction}</p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-[#1A223D]">
                    <div className="space-y-1.5">
                      <h3 className="font-display text-[15px] font-semibold text-white">
                        2. What We Are Learning Today
                      </h3>
                      <p className="text-[13.5px] text-[#CBD5E1] leading-relaxed">{plan.whatWeLearn}</p>
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-display text-[15px] font-semibold text-[#7DD3FC]">
                        3. Why This Concept Matters
                      </h3>
                      <p className="text-[13.5px] text-[#CBD5E1] leading-relaxed">{plan.whyItMatters}</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#1A223D] space-y-2">
                    <h3 className="font-display text-[15px] font-semibold text-white">
                      4. Explained From Absolute Zero
                    </h3>
                    <p className="text-[13.5px] text-[#E2E8F0] leading-relaxed">{plan.basicExplanation}</p>
                  </div>

                  <div className="pt-4 border-t border-[#1A223D] space-y-2">
                    <h3 className="font-display text-[15px] font-semibold text-white">
                      5. How It Works Step by Step
                    </h3>
                    <ol className="list-decimal list-inside space-y-2 text-[13.5px] text-[#CBD5E1] leading-relaxed">
                      {plan.stepByStepHowItWorks.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="pt-4 border-t border-[#1A223D] space-y-2">
                    <h3 className="font-display text-[15px] font-semibold text-[#FDE047] flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4" />
                      6. Real-World Example
                    </h3>
                    <p className="text-[13.5px] text-[#CBD5E1] leading-relaxed">{plan.realWorldExample}</p>
                  </div>

                  <div className="pt-4 border-t border-[#1A223D] space-y-2">
                    <h3 className="font-display text-[15px] font-semibold text-white">
                      7. Visual Diagram Walkthrough
                    </h3>
                    <p className="text-[13.5px] text-[#CBD5E1] leading-relaxed">{plan.visualDemoNotes}</p>
                  </div>

                  <div className="pt-4 border-t border-[#1A223D] space-y-3">
                    <h3 className="font-display text-[15px] font-semibold text-white">
                      8. Technical Terminology Explained
                    </h3>
                    <p className="text-[13.5px] text-[#CBD5E1] leading-relaxed">{plan.technicalExplanation}</p>
                    <div className="grid sm:grid-cols-2 gap-3 pt-1">
                      {lesson.keyTerms.map((kt) => (
                        <div key={kt.term} className="rounded-xl bg-[#0B0F1F] border border-[#1F2847] p-3.5">
                          <p className="text-[12.5px] font-semibold text-[#7DD3FC]">{kt.term}</p>
                          <p className="text-[12.5px] text-[#CBD5E1] mt-0.5 leading-relaxed">{kt.definition}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-5 pt-4 border-t border-[#1A223D]">
                    <div className="space-y-2">
                      <h3 className="font-display text-[15px] font-semibold text-white">
                        9. Practical Demonstration Steps
                      </h3>
                      <ol className="list-decimal list-inside space-y-1.5 text-[13px] text-[#CBD5E1] leading-relaxed">
                        {plan.practicalDemoSteps.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ol>
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-display text-[15px] font-semibold text-[#FDA4AF] flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        10. Common Beginner Mistakes
                      </h3>
                      <ul className="space-y-1.5 text-[13px] text-[#CBD5E1] leading-relaxed">
                        {plan.commonMistakes.map((m) => (
                          <li key={m}>• {m}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#1A223D] space-y-2">
                    <h3 className="font-display text-[15px] font-semibold text-[#34D399]">
                      11. Detailed Lesson Recap
                    </h3>
                    <ul className="space-y-1.5 text-[13px] text-[#CBD5E1] leading-relaxed">
                      {plan.quickRecap.map((r) => (
                        <li key={r} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                          <MarkdownText content={r} />
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-[#1A223D] space-y-2">
                    <h3 className="font-display text-[15px] font-semibold text-white">
                      12. Revision & Reflection Questions
                    </h3>
                    <ol className="list-decimal list-inside space-y-1.5 text-[13px] text-[#CBD5E1] leading-relaxed">
                      {plan.practiceQuestions.map((pq) => (
                        <li key={pq}>{pq}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="pt-4 border-t border-[#1A223D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-display text-[14.5px] font-semibold text-white">
                        Ready for Hands-On Practice?
                      </h3>
                      <p className="text-[13px] text-[#CBD5E1] mt-0.5">
                        <strong className="text-[#7DD3FC]">{lesson.assignment.title}:</strong> {lesson.assignment.instruction}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(lesson.assignment.targetSection)}
                      className="px-4 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[13px] font-semibold whitespace-nowrap shrink-0"
                    >
                      {lesson.assignment.actionLabel}
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: Interactive Classroom Diagram */}
              {tab === "diagram" && (
                <div className="space-y-4">
                  <p className="text-[13px] text-[#94A3B8]">
                    Step through each stage of the teacher's board diagram and ask Bubblu TA if any arrow feels fuzzy!
                  </p>
                  <div className="rounded-xl bg-[#070A18] border border-[#1F2847] p-4">
                    <SceneCanvas
                      visualKey={lesson.scenes[diagramSceneIdx].visualKey}
                      sceneIndex={diagramSceneIdx}
                      isPlaying={true}
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {lesson.scenes.map((sc, idx) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setDiagramSceneIdx(idx)}
                        className={`text-left px-3 py-2 rounded-xl border text-[12px] transition-colors ${
                          diagramSceneIdx === idx
                            ? "bg-[#1A2146] border-[#A78BFA]/60 text-white"
                            : "bg-[#0B0F1F] border-[#1F2847] text-[#94A3B8] hover:text-white"
                        }`}
                      >
                        <p className="font-mono text-[10.5px] text-[#7DD3FC]">Step {idx + 1}</p>
                        <p className="truncate font-medium">{sc.title}</p>
                      </button>
                    ))}
                  </div>
                  <p className="text-[13.5px] text-[#CBD5E1] bg-[#0B0F1F] border border-[#1F2847] rounded-xl p-3.5">
                    <strong className="text-white">Board Note:</strong> {lesson.scenes[diagramSceneIdx].narration}
                  </p>
                </div>
              )}

              {/* TAB 3: Clickable Transcript & Teacher Annotations */}
              {tab === "transcript" && (
                <div className="space-y-2.5">
                  <p className="text-[13px] text-[#94A3B8] mb-3">
                    Click any timestamp to jump the classroom video straight to that explanation.
                  </p>
                  {plan.transcriptSegments.map((seg, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleJump(seg.timeSec)}
                      className="w-full text-left rounded-xl bg-[#0B0F1F] hover:bg-[#141B34] border border-[#1F2847] p-3.5 flex items-start gap-3 transition-colors"
                    >
                      <span className="font-mono text-[12px] text-[#7DD3FC] tabular-nums shrink-0 mt-0.5">
                        {formatVideoTime(seg.timeSec)}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <p className="text-[13px] text-[#E2E8F0] leading-relaxed">{seg.text}</p>
                        <p className="text-[11.5px] text-[#C4B5FD]">Annotation: {seg.annotation}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* TAB 4: Saved Bookmarks */}
              {tab === "bookmarks" && (
                <div className="space-y-3">
                  {lessonBookmarks.length === 0 ? (
                    <p className="text-[13.5px] text-[#94A3B8] py-4">
                      No bookmarks on this lesson yet. Click <strong className="text-white">Bookmark</strong> below the video player to save key moments!
                    </p>
                  ) : (
                    lessonBookmarks.map((bm) => (
                      <div
                        key={bm.id}
                        className="rounded-xl bg-[#0B0F1F] border border-[#1F2847] p-3.5 flex items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => handleJump(bm.timestampSec)}
                          className="flex items-start gap-3 text-left min-w-0 flex-1"
                        >
                          <span className="font-mono text-[12px] text-[#38BDF8] tabular-nums shrink-0">
                            {formatVideoTime(bm.timestampSec)}
                          </span>
                          <span className="text-[13px] text-[#E2E8F0] truncate">{bm.note}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBookmark(bm.id)}
                          aria-label="Delete bookmark"
                          className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#FDA4AF]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 5: Knowledge Check, Short Reflection & Linked Practical Lab */}
              {tab === "quiz" && (
                <div className="space-y-6">
                  {/* Linked Practical Lab Card */}
                  <div className="rounded-xl bg-[#131C3A] border border-[#38BDF8]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-[11.5px] text-[#7DD3FC] font-medium">Connected Practical Lab</p>
                      <p className="text-[15px] font-semibold text-white mt-0.5">{linkedLab.title}</p>
                      <p className="text-[12.5px] text-[#CBD5E1] mt-0.5">{linkedLab.objective}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate("lab")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#38BDF8] text-[#070914] text-[12.5px] font-semibold whitespace-nowrap shrink-0"
                    >
                      <FlaskConical className="w-4 h-4" />
                      Open Practical Lab
                    </button>
                  </div>

                  {/* Knowledge Check Quiz */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-semibold text-white">Lesson Knowledge Check</h3>
                      {quizSubmitted && (
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#34D399] tabular-nums">
                          <Award className="w-4 h-4" /> {correctCount}/{lesson.quiz.length} ({quizPct}%)
                        </span>
                      )}
                    </div>

                    {lesson.quiz.map((q, qIdx) => (
                      <div key={qIdx} className="space-y-2">
                        <p className="text-[14px] font-medium text-white">{qIdx + 1}. {q.question}</p>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {q.options.map((opt, oIdx) => {
                            const picked = answers[qIdx] === oIdx;
                            const isCorrect = oIdx === q.correctIndex;
                            let cls = "bg-[#0B0F1F] border-[#1F2847] text-[#CBD5E1] hover:border-[#2E3A66]";
                            if (quizSubmitted) {
                              if (isCorrect) cls = "bg-[#0D2B24] border-[#34D399]/60 text-white";
                              else if (picked) cls = "bg-[#2C1620] border-[#FB7185]/60 text-white";
                            } else if (picked) {
                              cls = "bg-[#1A2145] border-[#A78BFA] text-white";
                            }
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => !quizSubmitted && setAnswers((p) => ({ ...p, [qIdx]: oIdx }))}
                                className={`text-left px-3.5 py-2.5 rounded-xl border text-[13px] transition-colors ${cls}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && <p className="text-[12.5px] text-[#94A3B8]">{q.explanation}</p>}
                      </div>
                    ))}

                    {!quizSubmitted ? (
                      <button
                        type="button"
                        onClick={handleSubmitQuiz}
                        className="px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[13.5px] font-semibold"
                      >
                        {isCompleted ? "Check Answers" : `Submit & Complete Lesson (+${lesson.xp} XP)`}
                      </button>
                    ) : (
                      <div className="rounded-xl bg-[#131C3A] border border-[#A78BFA]/30 p-3.5 flex items-center gap-3">
                        <BubbluAvatar mood="cheering" size="sm" animate={!state.settings.reducedMotion} />
                        <p className="text-[13px] text-[#E2E8F0]">
                          Yayyy! Now head over to <strong className="text-white">{linkedLab.title}</strong> to lock in this concept with your own hands!
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Short Answer Reflection */}
                  <div className="pt-4 border-t border-[#1A223D] space-y-2.5">
                    <h3 className="font-display text-[15px] font-semibold text-white">Short Reflection</h3>
                    <p className="text-[13px] text-[#94A3B8]">{plan.reflectionPrompt}</p>
                    <textarea
                      value={reflectionDraft}
                      onChange={(e) => setReflectionDraft(e.target.value)}
                      rows={3}
                      placeholder="Write your own simple explanation (included when you download PDF notes)..."
                      className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13px] text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveReflection}
                      className="px-4 py-2 rounded-xl bg-[#141B34] hover:bg-[#1E274A] border border-[#2E3A66] text-[12.5px] font-medium text-white"
                    >
                      Save Reflection Note
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 6: Honest Video CMS */}
              {tab === "cms" && (
                <VideoCmsPanel
                  lesson={lesson}
                  customVideo={customVideo}
                  onSaveVideo={onSaveCustomVideo}
                />
              )}
            </div>
          </div>

          {/* Prev / Next Lesson Navigation */}
          <div className="flex items-center justify-between gap-3">
            {prevLesson ? (
              <button
                type="button"
                onClick={() => onSelectLesson(prevLesson.courseId, prevLesson.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E1326] hover:bg-[#141B34] border border-[#1F2847] text-[13px] text-[#CBD5E1] hover:text-white"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">{prevLesson.title}</span>
                <span className="sm:hidden">Previous</span>
              </button>
            ) : <div />}

            {nextLesson && (
              <button
                type="button"
                onClick={() => onSelectLesson(nextLesson.courseId, nextLesson.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1A2244] hover:bg-[#232D5A] border border-[#A78BFA]/35 text-[13px] font-medium text-white"
              >
                <span className="hidden sm:inline">{nextLesson.title}</span>
                <span className="sm:hidden">Next Lesson</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right Docked Panel: Progressive Course Curriculum OR Bubblu TA */}
        <aside className="xl:col-span-4 xl:sticky xl:top-6 rounded-2xl bg-[#0E1326] border border-[#1F2847] overflow-hidden">
          <div className="grid grid-cols-2 p-1.5 bg-[#0B0F1F] border-b border-[#1F2847] gap-1">
            <button
              type="button"
              onClick={() => setSidebarMode("curriculum")}
              className={`py-2 rounded-lg text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5 ${
                sidebarMode === "curriculum" ? "bg-[#1A2146] text-white" : "text-[#94A3B8] hover:text-white"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Course Modules
            </button>
            <button
              type="button"
              onClick={() => setSidebarMode("bubblu")}
              className={`py-2 rounded-lg text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5 ${
                sidebarMode === "bubblu" ? "bg-[#8B5CF6] text-white" : "text-[#94A3B8] hover:text-white"
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Ask Bubblu TA
            </button>
          </div>

          <div className="p-4">
            {sidebarMode === "bubblu" ? (
              <ClassroomBubbluPanel
                lesson={lesson}
                studentBackground={state.studentBackground}
                hintFirstMode={state.settings.hintFirstMode}
                liveContext={liveContext}
                reducedMotion={state.settings.reducedMotion}
              />
            ) : (
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
                {/* Course Intro Card */}
                <div className="pb-3 border-b border-[#1F2847]">
                  <p className="text-[11.5px] text-[#7DD3FC]">Course {activeCourse.number} · {activeCourse.levelLabel}</p>
                  <p className="font-display text-[15px] font-bold text-white mt-0.5">{activeCourse.title}</p>
                  <p className="text-[12px] text-[#94A3B8] mt-1 leading-snug">{activeCourse.description}</p>
                </div>

                {/* Progressive Modules */}
                {modules.map((mod) => {
                  const unlocked = isModuleUnlocked(mod.index);
                  return (
                    <div key={mod.modKey} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 px-1">
                        <p className="text-[11.5px] font-semibold text-[#C4B5FD] flex items-center gap-1.5 truncate">
                          {unlocked ? <Unlock className="w-3 h-3 text-[#34D399]" /> : <Lock className="w-3 h-3 text-[#64748B]" />}
                          <span className="truncate">{mod.title}</span>
                        </p>
                        <span className="font-mono text-[10.5px] text-[#94A3B8] tabular-nums shrink-0">
                          {mod.doneCount}/{mod.lessons.length}
                        </span>
                      </div>

                      {unlocked ? (
                        <>
                          {mod.lessons.map((item) => {
                            const active = item.id === lesson.id;
                            const done = state.completedLessonIds.includes(item.id);
                            const saved = state.videoProgress[item.id] || 0;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => onSelectLesson(item.courseId, item.id)}
                                className={`w-full text-left px-3 py-2 rounded-xl transition-colors flex items-start justify-between gap-2 ${
                                  active
                                    ? "bg-[#1A2244] border border-[#A78BFA]/45 text-white"
                                    : "border border-transparent hover:bg-[#141B34] text-[#CBD5E1]"
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="text-[12.5px] font-medium leading-snug">{item.title}</p>
                                  <p className="text-[10.5px] text-[#94A3B8] mt-0.5 tabular-nums flex items-center gap-1.5">
                                    <Play className="w-2.5 h-2.5" />
                                    {item.duration}
                                    {saved > 2 && !done && (
                                      <span className="text-[#7DD3FC]">· {formatVideoTime(saved)}</span>
                                    )}
                                  </p>
                                </div>
                                {done && <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />}
                              </button>
                            );
                          })}

                          {/* Module Test Trigger */}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveModTest(mod.modKey);
                              setModTestChoice(null);
                              setModTestResult(null);
                            }}
                            className={`w-full text-left px-3 py-2 rounded-xl text-[11.5px] border transition-colors ${
                              mod.testPassed
                                ? "bg-[#0D2B24] border-[#34D399]/35 text-[#34D399]"
                                : "bg-[#0B0F1F] border-[#1F2847] text-[#7DD3FC] hover:border-[#38BDF8]/45"
                            }`}
                          >
                            {mod.testPassed ? "Module Check Passed ✓" : "Take Module Check Test →"}
                          </button>
                        </>
                      ) : (
                        <div className="rounded-xl bg-[#0B0F1F] border border-[#1F2847] p-3 text-[12px] text-[#94A3B8] space-y-2">
                          <p>Finish the previous module or pass its Module Check to unlock.</p>
                          <button
                            type="button"
                            onClick={() => onUnlockModuleOverride(mod.modKey)}
                            className="text-[11.5px] text-[#7DD3FC] hover:text-white underline underline-offset-2"
                          >
                            Unlock Preview
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Course Final Project Card */}
                <div className="pt-3 border-t border-[#1F2847]">
                  <button
                    type="button"
                    onClick={() => onNavigate("projects")}
                    className="w-full text-left rounded-xl bg-[#131934] hover:bg-[#1B244B] border border-[#A78BFA]/30 p-3.5 transition-colors"
                  >
                    <p className="text-[11px] text-[#C4B5FD]">Final Course Project</p>
                    <p className="text-[13px] font-semibold text-white mt-0.5">Open Guided Capstone Projects →</p>
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Inline Module Test Modal */}
      {activeModTest && activeModTestObj && modTestQuestion && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0E1326] border border-[#A78BFA]/50 p-6 space-y-4">
            <div>
              <p className="text-[11.5px] text-[#7DD3FC]">Module Check Test</p>
              <h3 className="font-display text-lg font-bold text-white mt-0.5">{activeModTestObj.title}</h3>
            </div>
            <p className="text-[13.5px] text-[#E2E8F0]">{modTestQuestion.question}</p>
            <div className="space-y-2">
              {modTestQuestion.options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setModTestChoice(idx)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-[13px] transition-colors ${
                    modTestChoice === idx
                      ? "bg-[#1A2146] border-[#A78BFA] text-white"
                      : "bg-[#0B0F1F] border-[#1F2847] text-[#CBD5E1]"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            {modTestResult === "pass" && (
              <p className="text-[13px] text-[#34D399]">Great job! The next module is now unlocked.</p>
            )}
            {modTestResult === "retry" && (
              <p className="text-[13px] text-[#FDA4AF]">Not quite — review the hint or try another option!</p>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveModTest(null)}
                className="px-4 py-2 rounded-xl bg-[#141B34] text-[12.5px] text-[#CBD5E1]"
              >
                Close
              </button>
              <button
                type="button"
                disabled={modTestChoice === null}
                onClick={() => {
                  if (modTestChoice === modTestQuestion.correctIndex) {
                    setModTestResult("pass");
                    onPassModuleTest(activeModTestObj.modKey);
                  } else {
                    setModTestResult("retry");
                  }
                }}
                className="px-4 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-45 text-white text-[12.5px] font-semibold"
              >
                Submit Answer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
