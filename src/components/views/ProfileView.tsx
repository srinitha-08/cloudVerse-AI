import { useState } from "react";
import { ASSETS } from "../../lib/assets";
import { getLevelFromXp } from "../../lib/storage";
import { COURSES } from "../../data/academy";
import { Download } from "lucide-react";
import type { UserProgressState } from "../../types/cloudverse";

interface ProfileViewProps {
  state: UserProgressState;
  onUpdateProfile: (name: string, background: string) => void;
}

const BACKGROUNDS = [
  "B.Com Student",
  "B.Sc Student",
  "B.A. Student",
  "BBA / Management",
  "Engineering Student",
  "Career Switcher",
];

export function ProfileView({ state, onUpdateProfile }: ProfileViewProps) {
  const [name, setName] = useState(state.studentName);
  const [bg, setBg] = useState(state.studentBackground);
  const [saved, setSaved] = useState(false);

  const level = getLevelFromXp(state.xp);
  const courseObj = COURSES.find((c) => c.number === level) || COURSES[0];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(name.trim() || "Student", bg);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cloudverse-progress.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-up max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Student Profile</h1>
        <p className="text-[14px] text-[#94A3B8] mt-1">
          Personalize your degree background so Bubblu tailors analogies just for you.
        </p>
      </div>

      <section className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={ASSETS.studentAvatar}
            alt={state.studentName}
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-2xl object-cover border border-[#A78BFA]/35"
          />
          <div>
            <h2 className="font-display text-2xl font-bold text-white">{state.studentName}</h2>
            <p className="text-[13.5px] text-[#7DD3FC] mt-0.5">{state.studentBackground}</p>
            <p className="text-[12.5px] text-[#94A3B8] mt-1 tabular-nums">
              Level {level} · {courseObj.badgeName} · {state.xp.toLocaleString()} XP
            </p>
            {state.auth?.providerLabel && (
              <p className="text-[11.5px] text-[#64748B] mt-0.5">{state.auth.providerLabel}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[13px] font-medium text-white whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          Export Progress
        </button>
      </section>

      <form onSubmit={handleSave} className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-white">Edit Learner Details</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5 text-[12.5px] text-[#CBD5E1]">
            Display Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[14px] text-white focus:border-[#A78BFA] focus:outline-none"
            />
          </label>
          <label className="block space-y-1.5 text-[12.5px] text-[#CBD5E1]">
            Educational Background
            <select
              value={bg}
              onChange={(e) => setBg(e.target.value)}
              className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[14px] text-white focus:border-[#A78BFA] focus:outline-none"
            >
              {BACKGROUNDS.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[13.5px] font-semibold transition-colors"
          >
            Save Profile
          </button>
          {saved && <span className="text-[13px] text-[#34D399]">Saved!</span>}
        </div>
      </form>
    </div>
  );
}
