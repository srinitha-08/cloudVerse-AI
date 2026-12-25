import { useState } from "react";
import { RotateCcw, ShieldCheck, MailCheck, CheckCircle2, Loader2 } from "lucide-react";
import { getBackendStatusSummary } from "../../lib/backend/adapters";
import type { AuthSession, UserSettings } from "../../types/cloudverse";

interface SettingsViewProps {
  settings: UserSettings;
  authSession: AuthSession;
  verificationBusy: boolean;
  onResendVerification: () => void;
  onRefreshVerification: () => void;
  onUpdateSettings: (next: UserSettings) => void;
  onResetProgress: () => void;
}

export function SettingsView({
  settings,
  authSession,
  verificationBusy,
  onResendVerification,
  onRefreshVerification,
  onUpdateSettings,
  onResetProgress,
}: SettingsViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const backend = getBackendStatusSummary();

  return (
    <div className="space-y-6 animate-fade-up max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Settings</h1>
        <p className="text-[14px] text-[#94A3B8] mt-1">
          Customize Bubblu's voice, daily goal, motion comfort, and account verification status.
        </p>
      </div>

      {/* Learning Preferences */}
      <section className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-5">
        <h2 className="font-display text-lg font-semibold text-white">Companion &amp; Study Preferences</h2>

        <label className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[14px] font-medium text-white">Bubblu Voice Responses</p>
            <p className="text-[12.5px] text-[#94A3B8]">Enable cheerful voice playback in mentor chat and floating companion.</p>
          </div>
          <input
            type="checkbox"
            checked={settings.bubbluVoiceEnabled}
            onChange={(e) => onUpdateSettings({ ...settings, bubbluVoiceEnabled: e.target.checked })}
            className="w-5 h-5 accent-[#8B5CF6]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 pt-3 border-t border-[#1A223D]">
          <div>
            <p className="text-[14px] font-medium text-white">Hint-First Tutoring Mode</p>
            <p className="text-[12.5px] text-[#94A3B8]">Have Bubblu share a gentle guiding hint before revealing full answers or fixes.</p>
          </div>
          <input
            type="checkbox"
            checked={settings.hintFirstMode}
            onChange={(e) => onUpdateSettings({ ...settings, hintFirstMode: e.target.checked })}
            className="w-5 h-5 accent-[#8B5CF6]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 pt-3 border-t border-[#1A223D]">
          <div>
            <p className="text-[14px] font-medium text-white">Reduce Floating Animations</p>
            <p className="text-[12.5px] text-[#94A3B8]">Keep Bubblu calm and still for low-motion comfort.</p>
          </div>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => onUpdateSettings({ ...settings, reducedMotion: e.target.checked })}
            className="w-5 h-5 accent-[#8B5CF6]"
          />
        </label>

        <div className="pt-3 border-t border-[#1A223D] space-y-2">
          <div className="flex items-center justify-between text-[13.5px]">
            <span className="font-medium text-white">Daily Learning Goal</span>
            <span className="font-mono text-[#7DD3FC] tabular-nums">{settings.dailyGoalMinutes} min/day</span>
          </div>
          <input
            type="range"
            min={10}
            max={90}
            step={5}
            value={settings.dailyGoalMinutes}
            onChange={(e) => onUpdateSettings({ ...settings, dailyGoalMinutes: Number(e.target.value) })}
            className="w-full accent-[#A78BFA]"
          />
        </div>
      </section>

      {/* Account & Storage Status */}
      <section className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#A78BFA]" />
          <h2 className="font-display text-lg font-semibold text-white">Authentication &amp; Storage</h2>
        </div>

        <p className="text-[13.5px] text-[#CBD5E1]">
          Signed in as <span className="font-semibold text-white">{authSession.email}</span> ·{" "}
          <span className="text-[#C4B5FD]">{backend.label}</span>
        </p>

        {authSession.emailVerified ? (
          <p className="inline-flex items-center gap-1.5 text-[12.5px] text-[#34D399]">
            <CheckCircle2 className="w-4 h-4" />
            Email address verified.
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#1A203B] border border-[#FBBF24]/30 px-4 py-3 text-[12.5px] text-[#FEF3C7]">
            <span className="inline-flex items-center gap-2">
              <MailCheck className="w-4 h-4 text-[#FBBF24] shrink-0" />
              Your email is not verified yet.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={verificationBusy}
                onClick={onResendVerification}
                className="px-3 py-1 rounded-lg bg-[#2A3359] hover:bg-[#364173] text-white text-[12px] font-medium disabled:opacity-50"
              >
                {verificationBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Resend Email"}
              </button>
              <button
                type="button"
                disabled={verificationBusy}
                onClick={onRefreshVerification}
                className="px-3 py-1 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[12px] font-semibold disabled:opacity-50"
              >
                I&apos;ve Verified
              </button>
            </div>
          </div>
        )}

        <p className="text-[13px] text-[#94A3B8] leading-relaxed">{backend.description}</p>
      </section>

      {/* Reset Progress */}
      <section className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">Reset Browser Learning Progress</h2>
          <p className="text-[13px] text-[#94A3B8] mt-0.5">
            Restore starter lessons, XP, and virtual lab defaults for your account on this browser.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#141B34] hover:bg-[#2C1620] border border-[#242E52] text-[13px] font-medium text-[#FDA4AF] whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Progress
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-2 rounded-xl bg-[#141B34] text-[12.5px] text-[#CBD5E1]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onResetProgress();
                setConfirmReset(false);
              }}
              className="px-4 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-[12.5px] font-semibold text-white"
            >
              Confirm Reset
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
