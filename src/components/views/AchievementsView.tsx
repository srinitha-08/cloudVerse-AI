import { Award, Flame, Lock, Trophy } from "lucide-react";
import { ACHIEVEMENTS, LEADERBOARD_SAMPLE } from "../../data/content";
import type { UserProgressState } from "../../types/cloudverse";

export function AchievementsView({ state }: { state: UserProgressState }) {
  const board = [
    ...LEADERBOARD_SAMPLE,
    { name: `${state.studentName} (You)`, background: state.studentBackground, xp: state.xp, streak: state.streakDays },
  ].sort((a, b) => b.xp - a.xp);

  const earnedCount = ACHIEVEMENTS.filter((a) => state.unlockedAchievementIds.includes(a.id) || a.check(state)).length;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Achievements & Leaderboard</h1>
          <p className="text-[14px] text-[#94A3B8] mt-1">
            Celebrate every small cloud win and climb gently alongside fellow beginners.
          </p>
        </div>
        <div className="text-[13.5px] text-[#CBD5E1] tabular-nums">
          <span className="text-[#7DD3FC] font-semibold">{earnedCount}</span> / {ACHIEVEMENTS.length} badges unlocked ·{" "}
          <span className="text-[#C4B5FD] font-semibold">{state.xp} XP</span>
        </div>
      </div>

      {/* Badges Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = state.unlockedAchievementIds.includes(ach.id) || ach.check(state);
          return (
            <div
              key={ach.id}
              className={`rounded-2xl p-5 border transition-colors ${
                unlocked
                  ? "bg-[#131B38] border-[#A78BFA]/45"
                  : "bg-[#0E1326] border-[#1F2847] opacity-75"
              }`}
            >
              <div className="flex items-center justify-between">
                {unlocked ? (
                  <Award className="w-6 h-6 text-[#A78BFA]" />
                ) : (
                  <Lock className="w-5 h-5 text-[#475569]" />
                )}
                <span className="text-[11.5px] font-mono text-[#7DD3FC] tabular-nums">+{ach.xpReward} XP</span>
              </div>
              <h2 className="font-display text-[15.5px] font-semibold text-white mt-3">{ach.title}</h2>
              <p className="text-[12.5px] text-[#94A3B8] mt-1 leading-relaxed">{ach.description}</p>
              <p className="text-[11.5px] mt-3 text-[#CBD5E1]">
                {ach.category} · {unlocked ? "Unlocked" : "Keep going"}
              </p>
            </div>
          );
        })}
      </section>

      {/* Friendly Leaderboard */}
      <section className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="w-5 h-5 text-[#FDE047]" />
          <h2 className="font-display text-lg font-semibold text-white">Weekly Community Leaderboard</h2>
        </div>
        <p className="text-[12.5px] text-[#94A3B8] mb-4">Sample peer learners from diverse college degrees (simulated locally).</p>

        <div className="divide-y divide-[#1A223D]">
          {board.map((row, idx) => {
            const isMe = row.name.endsWith("(You)");
            return (
              <div
                key={`${row.name}-${idx}`}
                className={`py-3 px-3 rounded-xl flex items-center justify-between gap-4 ${
                  isMe ? "bg-[#172044] text-white" : ""
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono text-[13px] text-[#94A3B8] w-6 tabular-nums">#{idx + 1}</span>
                  <div className="min-w-0">
                    <p className={`text-[14px] font-semibold truncate ${isMe ? "text-[#C4B5FD]" : "text-white"}`}>
                      {row.name}
                    </p>
                    <p className="text-[12px] text-[#94A3B8]">{row.background}</p>
                  </div>
                </div>
                <div className="flex items-center gap-5 shrink-0 text-[13px] tabular-nums">
                  <span className="hidden sm:inline-flex items-center gap-1 text-[#FB923C]">
                    <Flame className="w-3.5 h-3.5" /> {row.streak}d
                  </span>
                  <span className="font-mono font-semibold text-[#7DD3FC]">{row.xp.toLocaleString()} XP</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
