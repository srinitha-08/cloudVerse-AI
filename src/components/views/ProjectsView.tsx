import { useState } from "react";
import { CheckCircle2, Circle, MessageCircle, ArrowRight } from "lucide-react";
import { GUIDED_PROJECTS } from "../../data/content";
import { BubbluAvatar } from "../BubbluAvatar";
import type { NavSection, UserProgressState } from "../../types/cloudverse";

interface ProjectsViewProps {
  state: UserProgressState;
  onToggleStep: (projectId: string, stepId: string, xpReward: number) => void;
  onNavigate: (section: NavSection) => void;
  onAskBubblu: (prompt: string) => void;
}

export function ProjectsView({ state, onToggleStep, onNavigate, onAskBubblu }: ProjectsViewProps) {
  const [selectedId, setSelectedId] = useState(GUIDED_PROJECTS[0].id);
  const project = GUIDED_PROJECTS.find((p) => p.id === selectedId) || GUIDED_PROJECTS[0];
  const doneSteps = state.completedProjectSteps[project.id] || [];
  const pct = Math.round((doneSteps.length / project.steps.length) * 100);
  const xpPerStep = Math.round(project.xp / project.steps.length);

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Guided Project Playground</h1>
        <p className="text-[14px] text-[#94A3B8] mt-1">
          Build real portfolio-worthy cloud projects one calm step at a time, with Bubblu cheering beside you.
        </p>
      </div>

      {/* Project Selector Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {GUIDED_PROJECTS.map((proj) => {
          const completed = (state.completedProjectSteps[proj.id] || []).length;
          const active = proj.id === project.id;
          return (
            <button
              key={proj.id}
              type="button"
              onClick={() => setSelectedId(proj.id)}
              className={`text-left rounded-2xl p-4 border transition-colors flex flex-col justify-between gap-3 ${
                active
                  ? "bg-[#171F40] border-[#A78BFA]/60"
                  : "bg-[#0E1326] border-[#1F2847] hover:border-[#2E3A66]"
              }`}
            >
              <div>
                <p className="text-[12px] text-[#7DD3FC]">
                  {proj.difficulty} · {proj.duration}
                </p>
                <h2 className="font-display text-[15.5px] font-semibold text-white mt-1 leading-snug">
                  {proj.title}
                </h2>
              </div>
              <div className="flex items-center justify-between text-[12px] text-[#94A3B8] tabular-nums">
                <span>{completed}/{proj.steps.length} steps</span>
                <span className="text-[#C4B5FD]">+{proj.xp} XP</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Project Guide */}
      <section className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[12.5px] text-[#7DD3FC]">
              {project.difficulty} · {project.duration} · +{project.xp} XP total
            </p>
            <h3 className="font-display text-2xl font-bold text-white mt-1">{project.title}</h3>
            <p className="text-[14px] text-[#CBD5E1] mt-2 leading-relaxed">{project.description}</p>
            <p className="text-[13px] text-[#94A3B8] mt-1">
              <strong className="text-white font-medium">Outcome:</strong> {project.outcome}
            </p>
          </div>

          <div className="w-full md:w-48 shrink-0">
            <div className="flex items-center justify-between text-[12.5px] text-[#CBD5E1] tabular-nums">
              <span>Project Progress</span>
              <span className="font-mono text-[#7DD3FC]">{pct}%</span>
            </div>
            <div className="mt-2 h-2.5 rounded-full bg-[#1C2545] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#A78BFA] to-[#22D3EE] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {project.steps.map((step, i) => {
            const checked = doneSteps.includes(step.id);
            return (
              <div
                key={step.id}
                className={`rounded-xl p-4 sm:p-5 border transition-colors ${
                  checked ? "bg-[#121D38] border-[#34D399]/35" : "bg-[#0B0F1F] border-[#1F2847]"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onToggleStep(project.id, step.id, xpPerStep)}
                    className="flex items-start gap-3.5 text-left flex-1"
                  >
                    {checked ? (
                      <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#475569] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-[12px] font-mono text-[#94A3B8]">Step {i + 1}</p>
                      <h4 className={`text-[15px] font-semibold mt-0.5 ${checked ? "text-[#CBD5E1] line-through" : "text-white"}`}>
                        {step.title}
                      </h4>
                      <p className="text-[13.5px] text-[#94A3B8] mt-1">{step.instruction}</p>
                      <div className="mt-3 flex items-start gap-2.5 text-[12.5px] text-[#C4B5FD]">
                        <BubbluAvatar mood="happy" size="sm" animate={false} className="!w-6 !h-6" />
                        <span>Bubblu says: {step.bubbluTip}</span>
                      </div>
                    </div>
                  </button>

                  <div className="flex flex-wrap sm:flex-col items-stretch gap-2 shrink-0">
                    {step.labHint && (
                      <button
                        type="button"
                        onClick={() => onNavigate(step.labHint!)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12px] font-medium text-[#7DD3FC] whitespace-nowrap"
                      >
                        Open Tool
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onAskBubblu(`I'm working on the project "${project.title}", Step ${i + 1}: "${step.title}". ${step.instruction} Can you guide me gently step by step?`)
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12px] font-medium text-[#CBD5E1] whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Need Help?
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {pct === 100 && (
          <div className="rounded-xl bg-[#131C3A] border border-[#A78BFA]/35 p-4 flex items-center gap-3.5">
            <BubbluAvatar mood="cheering" size="md" animate={!state.settings.reducedMotion} />
            <div>
              <p className="font-display text-[16px] font-semibold text-white">Yayyy! Project complete!</p>
              <p className="text-[13px] text-[#CBD5E1]">
                You finished every step of {project.title}. Consider adding it to your Job Preparation Portfolio Tracker!
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
