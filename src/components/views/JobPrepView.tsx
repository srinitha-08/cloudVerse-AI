import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Copy,
  Download,
  Loader2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Info,
} from "lucide-react";
import {
  BEGINNER_PROJECT_IDEAS,
  CAREER_ROLES,
  GUIDED_PROJECTS,
  INTERVIEW_QUESTIONS,
  SKILLS_CHECKLIST,
} from "../../data/content";
import { ACADEMY_LESSONS } from "../../data/academy";
import { LAB_CHALLENGES } from "../../data/labChallenges";
import { VM_WORKSHOP_ID, VM_WORKSHOP_META } from "../../data/vmWorkshop";
import { BubbluAvatar } from "../BubbluAvatar";
import type { InterviewEvaluation, NavSection, PortfolioItem, ResumeData, UserProgressState } from "../../types/cloudverse";

interface JobPrepViewProps {
  state: UserProgressState;
  onToggleSkill: (skillId: string) => void;
  onUpdateResume: (resume: ResumeData) => void;
  onAddPortfolio: (item: PortfolioItem) => void;
  onUpdatePortfolioStatus: (id: string, status: PortfolioItem["status"]) => void;
  onDeletePortfolio: (id: string) => void;
  onAwardXp: (xp: number, message: string) => void;
  onMockInterviewDone: () => void;
  onNavigate?: (section: NavSection) => void;
}

type JobTab = "tracker" | "roles" | "checklist" | "interview" | "resume" | "portfolio" | "ideas";

export function JobPrepView({
  state,
  onToggleSkill,
  onUpdateResume,
  onAddPortfolio,
  onUpdatePortfolioStatus,
  onDeletePortfolio,
  onAwardXp,
  onMockInterviewDone,
  onNavigate,
}: JobPrepViewProps) {
  const [tab, setTab] = useState<JobTab>("tracker");

  // Mock Interview state
  const [selectedQId, setSelectedQId] = useState(INTERVIEW_QUESTIONS[0].id);
  const [answer, setAnswer] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<InterviewEvaluation | null>(null);

  // Resume feedback
  const [copied, setCopied] = useState(false);

  // Portfolio form
  const [pfTitle, setPfTitle] = useState("");
  const [pfUrl, setPfUrl] = useState("");
  const [pfStack, setPfStack] = useState("");

  const activeQuestion = INTERVIEW_QUESTIONS.find((q) => q.id === selectedQId) || INTERVIEW_QUESTIONS[0];

  // Honest Job-Ready Metrics (NEVER counts videos alone!)
  const skillsAcquired = state.checkedSkillIds.length;
  const skillsTotal = SKILLS_CHECKLIST.length;
  const skillsRemaining = Math.max(0, skillsTotal - skillsAcquired);

  const labsCompleted = state.completedLabIds.length;
  const labsTotal = LAB_CHALLENGES.length;
  const avgLabScore =
    labsCompleted > 0
      ? Math.round(
          state.completedLabIds.reduce((s, id) => s + (state.labScores[id] || 0), 0) / labsCompleted
        )
      : 0;

  const projectsCompleted = GUIDED_PROJECTS.filter(
    (p) => (state.completedProjectSteps[p.id] || []).length === p.steps.length
  ).length;
  const publishedPortfolio = state.portfolioItems.filter((p) => p.status === "Published").length;
  const coursePct = Math.round((state.completedLessonIds.length / ACADEMY_LESSONS.length) * 100);
  const watchedPct = Math.round((state.watchedVideoIds.length / ACADEMY_LESSONS.length) * 100);

  // Strict practical readiness requirements
  const practicalCriteria = [
    { label: "Skills checked off", done: skillsAcquired >= 8, progress: `${skillsAcquired} / 8 min` },
    { label: "Practical Virtual Labs passed", done: labsCompleted >= 4, progress: `${labsCompleted} / 4 min` },
    { label: "Guided projects fully finished", done: projectsCompleted >= 2, progress: `${projectsCompleted} / 2 min` },
    { label: "Published portfolio items", done: publishedPortfolio >= 2, progress: `${publishedPortfolio} / 2 min` },
    { label: "Mock interviews practiced", done: state.mockInterviewCount >= 2, progress: `${state.mockInterviewCount} / 2 min` },
  ];
  const metCriteriaCount = practicalCriteria.filter((c) => c.done).length;
  const isJobReady = metCriteriaCount === practicalCriteria.length;
  const practicalScorePct = Math.round((metCriteriaCount / practicalCriteria.length) * 100);

  const handleEvaluate = async () => {
    if (!answer.trim() || evaluating) return;
    setEvaluating(true);
    setEvalError(null);
    setEvaluation(null);
    try {
      const res = await fetch("/api/job/evaluate-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: activeQuestion.role,
          question: activeQuestion.question,
          answer: answer.trim(),
        }),
      });
      const data = (await res.json()) as InterviewEvaluation & { error?: string };
      if (!res.ok) {
        setEvalError(data.error || "Could not evaluate your answer right now.");
        return;
      }
      setEvaluation(data);
      onMockInterviewDone();
      onAwardXp(40, "Great job practicing a mock interview answer! (+40 XP)");
    } catch {
      setEvalError("Network error while contacting Bubblu interview coach.");
    } finally {
      setEvaluating(false);
    }
  };

  const buildResumeText = (r: ResumeData) =>
    `${r.fullName}\n${r.degree} | Target: ${r.targetRole}\n${r.email} | ${r.location}\n\nSUMMARY\n${r.summary}\n\nCLOUD & CORE SKILLS\n${r.skills}\n\nHANDS-ON PROJECT HIGHLIGHT\n- ${r.projectHighlight}\n`;

  const handleCopyResume = async () => {
    await navigator.clipboard.writeText(buildResumeText(state.resume));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadResume = () => {
    const blob = new Blob([buildResumeText(state.resume)], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${state.resume.fullName.toLowerCase().replace(/\s+/g, "-")}-cloud-resume.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddPf = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pfTitle.trim()) return;
    onAddPortfolio({
      id: `pf-${Date.now()}`,
      title: pfTitle.trim(),
      repoUrl: pfUrl.trim() || "https://github.com/example/my-cloud-project",
      techStack: pfStack.trim() || "Cloud Storage · HTML",
      status: "In Progress",
    });
    setPfTitle("");
    setPfUrl("");
    setPfStack("");
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Job-Ready Tracker & Career Hub</h1>
        <p className="text-[14px] text-[#94A3B8] mt-1">
          Honest readiness tracking measured by practical labs, finished projects, portfolio work, and interview practice — never videos alone.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0E1326] border border-[#1F2847] overflow-x-auto max-w-full w-fit">
        {(
          [
            { id: "tracker", label: "Job-Ready Tracker" },
            { id: "roles", label: "Career Roadmap" },
            { id: "checklist", label: `Skills (${skillsAcquired}/${skillsTotal})` },
            { id: "interview", label: "Mock Interview" },
            { id: "resume", label: "Resume Builder" },
            { id: "portfolio", label: "Portfolio Tracker" },
            { id: "ideas", label: "Project Ideas" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-lg text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              tab === t.id ? "bg-[#8B5CF6] text-white" : "text-[#94A3B8] hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* HONEST JOB-READY TRACKER */}
      {tab === "tracker" && (
        <div className="space-y-5">
          {/* Status Banner */}
          <div className={`rounded-2xl p-6 border flex flex-col md:flex-row md:items-center justify-between gap-5 ${
            isJobReady ? "bg-[#0D2B24] border-[#34D399]/45" : "bg-[#0E1326] border-[#283359]"
          }`}>
            <div className="flex items-start gap-4">
              <ShieldCheck className={`w-7 h-7 shrink-0 mt-0.5 ${isJobReady ? "text-[#34D399]" : "text-[#A78BFA]"}`} />
              <div>
                <p className="text-[12px] text-[#7DD3FC] font-medium">
                  Practical Readiness Verdict · {metCriteriaCount} of {practicalCriteria.length} milestones met
                </p>
                <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                  {isJobReady ? "Ready to Apply for Entry-Level Roles!" : "Building Real Practical Proof"}
                </h2>
                <p className="text-[13.5px] text-[#CBD5E1] mt-1.5 max-w-2xl leading-relaxed">
                  {isJobReady
                    ? "You completed hands-on labs, real projects, published portfolio items, and mock interviews. Keep applying warmly and sharing your live work!"
                    : "Watching animated lessons builds understanding, but CloudVerse AI only marks you Job-Ready after you complete practical labs, full projects, a published portfolio, and mock interviews."}
                </p>
              </div>
            </div>
            <div className="text-left md:text-right shrink-0">
              <p className="text-[12px] text-[#94A3B8]">Practical Score</p>
              <p className="font-display text-3xl font-bold text-[#7DD3FC] tabular-nums">{practicalScorePct}%</p>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5">
              <p className="text-[12px] text-[#94A3B8]">Skills Acquired</p>
              <p className="font-display text-2xl font-bold text-white mt-1.5 tabular-nums">{skillsAcquired} / {skillsTotal}</p>
              <p className="text-[12px] text-[#7DD3FC] mt-1 tabular-nums">{skillsRemaining} remaining</p>
            </div>
            <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5">
              <p className="text-[12px] text-[#94A3B8]">Completed Practical Labs</p>
              <p className="font-display text-2xl font-bold text-white mt-1.5 tabular-nums">{labsCompleted} / {labsTotal}</p>
              <p className="text-[12px] text-[#34D399] mt-1 tabular-nums">Avg score: {avgLabScore}/100</p>
            </div>
            <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5">
              <p className="text-[12px] text-[#94A3B8]">Completed Projects</p>
              <p className="font-display text-2xl font-bold text-white mt-1.5 tabular-nums">{projectsCompleted} / {GUIDED_PROJECTS.length}</p>
              <p className="text-[12px] text-[#C4B5FD] mt-1 tabular-nums">{publishedPortfolio} published in portfolio</p>
            </div>
            <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5">
              <p className="text-[12px] text-[#94A3B8]">Interview Readiness</p>
              <p className="font-display text-2xl font-bold text-white mt-1.5 tabular-nums">{state.mockInterviewCount} practiced</p>
              <p className="text-[12px] text-[#94A3B8] mt-1 tabular-nums">Courses: {coursePct}% · Videos: {watchedPct}%</p>
            </div>
          </div>

          {/* Practical Requirements Checklist */}
          <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-4">
            <div className="flex items-center gap-2 text-[13px] text-[#7DD3FC]">
              <Info className="w-4 h-4 shrink-0" />
              <span>Requirements evaluated for Job-Ready status (videos alone never unlock this):</span>
            </div>
            <div className="divide-y divide-[#1A223D]">
              {practicalCriteria.map((item) => (
                <div key={item.label} className="py-3 flex items-center justify-between gap-4 text-[13.5px]">
                  <div className="flex items-center gap-3">
                    {item.done ? (
                      <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#475569] shrink-0" />
                    )}
                    <span className={item.done ? "text-white font-medium" : "text-[#CBD5E1]"}>{item.label}</span>
                  </div>
                  <span className="font-mono text-[12.5px] text-[#7DD3FC] tabular-nums">{item.progress}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Hands-On Workshop Skills vs Skills Needing Practice */}
          {(() => {
            const vmRecord = state.lab.workshopResults?.[VM_WORKSHOP_ID];
            const provedSet = new Set(vmRecord?.demonstratedSkillIds || []);
            const provedSkills = VM_WORKSHOP_META.skills.filter((sk) => provedSet.has(sk.id));
            const needsPracticeSkills = VM_WORKSHOP_META.skills.filter((sk) => !provedSet.has(sk.id));

            return (
              <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      Hands-On Workshop Skills (Independent from Videos)
                    </h3>
                    <p className="text-[12.5px] text-[#94A3B8] mt-0.5">
                      Workshop 1: {VM_WORKSHOP_META.title} · {provedSkills.length}/{VM_WORKSHOP_META.skills.length} skills demonstrated
                      {vmRecord?.bestChallengeScore ? ` · Best challenge score: ${vmRecord.bestChallengeScore}/100` : ""}
                    </p>
                  </div>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate("lab")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1A2244] hover:bg-[#242F5E] border border-[#38BDF8]/35 text-[12.5px] font-medium text-[#7DD3FC]"
                    >
                      {needsPracticeSkills.length > 0 ? "Practice in Virtual Lab" : "Review VM Workshop"}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl bg-[#0B0F1F] border border-[#34D399]/25 p-4 space-y-2.5">
                    <p className="text-[12px] font-semibold text-[#34D399]">
                      Demonstrated Skills ({provedSkills.length})
                    </p>
                    {provedSkills.length === 0 ? (
                      <p className="text-[12.5px] text-[#94A3B8]">
                        None demonstrated yet. Complete Guided Practice or pass the Job-Style Challenge in the VM Workshop.
                      </p>
                    ) : (
                      provedSkills.map((sk) => (
                        <div key={sk.id} className="flex items-start gap-2 text-[13px]">
                          <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                          <span className="text-white">{sk.label}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="rounded-xl bg-[#0B0F1F] border border-[#FBBF24]/25 p-4 space-y-2.5">
                    <p className="text-[12px] font-semibold text-[#FDE047]">
                      Needs Practice ({needsPracticeSkills.length})
                    </p>
                    {needsPracticeSkills.length === 0 ? (
                      <p className="text-[12.5px] text-[#6EE7B7]">
                        All VM Workshop skills demonstrated! Ready for the next cloud workshop module.
                      </p>
                    ) : (
                      needsPracticeSkills.map((sk) => (
                        <div key={sk.id} className="flex items-start gap-2 text-[13px]">
                          <Circle className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
                          <span className="text-[#CBD5E1]">{sk.label}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* CAREER ROADMAP */}
      {tab === "roles" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CAREER_ROLES.map((role) => (
            <div key={role.title} className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-2.5">
              <p className="text-[12px] text-[#7DD3FC]">{role.salaryRange} · {role.fit}</p>
              <h2 className="font-display text-xl font-semibold text-white">{role.title}</h2>
              <p className="text-[13.5px] text-[#CBD5E1] leading-relaxed">{role.focus}</p>
              <p className="text-[12.5px] text-[#C4B5FD] pt-1">Starter cert: {role.firstCert}</p>
            </div>
          ))}
        </div>
      )}

      {/* SKILLS CHECKLIST */}
      {tab === "checklist" && (
        <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-white">Practical Skills Checklist</h2>
            <span className="font-mono text-[13px] text-[#7DD3FC] tabular-nums">{skillsAcquired}/{skillsTotal} acquired · {skillsRemaining} remaining</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {SKILLS_CHECKLIST.map((skill) => {
              const checked = state.checkedSkillIds.includes(skill.id);
              return (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => onToggleSkill(skill.id)}
                  className={`flex items-start gap-3 text-left rounded-xl p-3.5 border transition-colors ${
                    checked ? "bg-[#121D38] border-[#34D399]/35" : "bg-[#0B0F1F] border-[#1F2847] hover:border-[#2E3A66]"
                  }`}
                >
                  {checked ? <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0 mt-0.5" /> : <Circle className="w-5 h-5 text-[#475569] shrink-0 mt-0.5" />}
                  <div>
                    <p className="text-[11.5px] text-[#7DD3FC]">{skill.group}</p>
                    <p className="text-[13.5px] text-white mt-0.5">{skill.label}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MOCK INTERVIEW */}
      {tab === "interview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 rounded-2xl bg-[#0E1326] border border-[#1F2847] p-4 space-y-2">
            <p className="px-2 pb-1 text-[12px] text-[#7DD3FC] font-medium">Practice Questions</p>
            {INTERVIEW_QUESTIONS.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setSelectedQId(q.id);
                  setAnswer("");
                  setEvaluation(null);
                  setEvalError(null);
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                  q.id === selectedQId ? "bg-[#1A2244] border-[#A78BFA]/50 text-white" : "bg-[#0B0F1F] border-transparent hover:border-[#242E52] text-[#CBD5E1]"
                }`}
              >
                <p className="text-[11.5px] text-[#94A3B8]">{q.role}</p>
                <p className="text-[13.5px] font-medium mt-1 leading-snug">{q.question}</p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-4">
            <div>
              <p className="text-[12px] text-[#C4B5FD]">{activeQuestion.role}</p>
              <h2 className="font-display text-xl font-semibold text-white mt-1">{activeQuestion.question}</h2>
              <p className="text-[12.5px] text-[#94A3B8] mt-1.5">Hint: {activeQuestion.hint}</p>
            </div>
            <textarea rows={5} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Write your answer simply..." className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] p-3.5 text-[14px] text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:outline-none" />
            <button type="button" onClick={handleEvaluate} disabled={evaluating || !answer.trim()} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-45 text-white text-[13.5px] font-semibold">
              {evaluating && <Loader2 className="w-4 h-4 animate-spin" />}
              {evaluating ? "Bubblu is reviewing..." : "Get AI Feedback (+40 XP)"}
            </button>
            {evalError && (
              <div className="rounded-xl bg-[#2B1420] border border-[#FB7185]/45 px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#FECDD3]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FB7185]" />
                <span>{evalError}</span>
              </div>
            )}
            {evaluation && (
              <div className="rounded-xl bg-[#131B36] border border-[#A78BFA]/30 p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <BubbluAvatar mood="cheering" size="sm" animate={false} />
                    <div>
                      <p className="font-display text-[16px] font-semibold text-white">{evaluation.verdict}</p>
                      <p className="text-[12px] text-[#94A3B8]">Bubblu Interview Coach</p>
                    </div>
                  </div>
                  <span className="font-mono text-xl font-bold text-[#7DD3FC] tabular-nums">{evaluation.score}/10</span>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 text-[13px]">
                  <div>
                    <p className="font-semibold text-[#34D399] mb-1.5">What went well</p>
                    <ul className="list-disc pl-4 space-y-1 text-[#CBD5E1]">{evaluation.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  </div>
                  <div>
                    <p className="font-semibold text-[#FDE047] mb-1.5">Gentle tips</p>
                    <ul className="list-disc pl-4 space-y-1 text-[#CBD5E1]">{evaluation.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#242E52]">
                  <p className="text-[12px] font-semibold text-[#C4B5FD] mb-1">Example strong answer</p>
                  <p className="text-[13.5px] text-[#E2E8F0] leading-relaxed">{evaluation.sampleAnswer}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RESUME BUILDER */}
      {tab === "resume" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-3.5">
            <h2 className="font-display text-lg font-semibold text-white">Edit Resume Details</h2>
            {([
              { key: "fullName", label: "Full Name" },
              { key: "degree", label: "Degree / Background" },
              { key: "targetRole", label: "Target Cloud Role" },
              { key: "email", label: "Email" },
              { key: "location", label: "Location" },
            ] as const).map(({ key, label }) => (
              <label key={key} className="block space-y-1 text-[12.5px] text-[#CBD5E1]">
                {label}
                <input value={state.resume[key]} onChange={(e) => onUpdateResume({ ...state.resume, [key]: e.target.value })} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white" />
              </label>
            ))}
            {([
              { key: "summary", label: "Short Summary", rows: 3 },
              { key: "skills", label: "Skills", rows: 2 },
              { key: "projectHighlight", label: "Top Project Highlight", rows: 3 },
            ] as const).map(({ key, label, rows }) => (
              <label key={key} className="block space-y-1 text-[12.5px] text-[#CBD5E1]">
                {label}
                <textarea rows={rows} value={state.resume[key]} onChange={(e) => onUpdateResume({ ...state.resume, [key]: e.target.value })} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white" />
              </label>
            ))}
          </div>

          <div className="lg:col-span-6 rounded-2xl bg-[#0E1326] border border-[#242E52] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] text-[#7DD3FC]">Clean ATS-Friendly Preview</span>
              <div className="flex gap-2">
                <button type="button" onClick={handleCopyResume} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141B34] border border-[#242E52] text-[12px] text-white">
                  <Copy className="w-3.5 h-3.5" /> {copied ? "Copied!" : "Copy"}
                </button>
                <button type="button" onClick={handleDownloadResume} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#8B5CF6] text-[12px] font-semibold text-white">
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
              </div>
            </div>
            <div className="rounded-xl bg-[#0B0F1F] border border-[#1F2847] p-6 space-y-4">
              <div className="border-b border-[#1F2847] pb-3">
                <h3 className="font-display text-2xl font-bold text-white">{state.resume.fullName || "Your Name"}</h3>
                <p className="text-[13px] text-[#C4B5FD] mt-0.5">{state.resume.degree} · {state.resume.targetRole}</p>
                <p className="text-[12px] text-[#94A3B8] mt-1">{state.resume.email} · {state.resume.location}</p>
              </div>
              <div><p className="text-[12px] font-semibold text-[#7DD3FC]">Summary</p><p className="text-[13.5px] text-[#CBD5E1] mt-1">{state.resume.summary}</p></div>
              <div><p className="text-[12px] font-semibold text-[#7DD3FC]">Skills</p><p className="text-[13.5px] text-[#E2E8F0] mt-1">{state.resume.skills}</p></div>
              <div><p className="text-[12px] font-semibold text-[#7DD3FC]">Project Highlight</p><p className="text-[13.5px] text-[#CBD5E1] mt-1">{state.resume.projectHighlight}</p></div>
            </div>
          </div>
        </div>
      )}

      {/* PORTFOLIO TRACKER */}
      {tab === "portfolio" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleAddPf} className="lg:col-span-4 rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 space-y-3.5">
            <h2 className="font-display text-lg font-semibold text-white">Add Portfolio Project</h2>
            <input value={pfTitle} onChange={(e) => setPfTitle(e.target.value)} placeholder="Project title" className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white" />
            <input value={pfUrl} onChange={(e) => setPfUrl(e.target.value)} placeholder="GitHub or live link" className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white" />
            <input value={pfStack} onChange={(e) => setPfStack(e.target.value)} placeholder="Tools used" className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white" />
            <button type="submit" className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#8B5CF6] text-white text-[13.5px] font-semibold">
              <Plus className="w-4 h-4" /> Save Project
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            {state.portfolioItems.map((item) => (
              <div key={item.id} className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-white">{item.title}</h3>
                  <p className="text-[12.5px] text-[#94A3B8] mt-0.5">{item.techStack}</p>
                  <a href={item.repoUrl.startsWith("http") ? item.repoUrl : "#"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12px] text-[#7DD3FC] hover:underline mt-1 break-all">
                    {item.repoUrl} <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select value={item.status} onChange={(e) => onUpdatePortfolioStatus(item.id, e.target.value as PortfolioItem["status"])} className="rounded-lg bg-[#0B0F1F] border border-[#242E52] px-2.5 py-1.5 text-[12px] text-white">
                    <option value="Idea">Idea</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Published">Published</option>
                  </select>
                  <button type="button" onClick={() => onDeletePortfolio(item.id)} aria-label={`Delete ${item.title}`} className="p-2 rounded-lg bg-[#141B34] border border-[#242E52] text-[#94A3B8] hover:text-[#FB7185]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PROJECT IDEAS */}
      {tab === "ideas" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {BEGINNER_PROJECT_IDEAS.map((idea) => (
            <div key={idea.title} className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-2">
              <p className="text-[12px] text-[#7DD3FC]">{idea.effort}</p>
              <h3 className="font-display text-lg font-semibold text-white">{idea.title}</h3>
              <p className="text-[13.5px] text-[#CBD5E1] leading-relaxed">{idea.summary}</p>
              <p className="text-[12px] text-[#C4B5FD] pt-1">{idea.skills}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
