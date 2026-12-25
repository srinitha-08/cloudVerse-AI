import { useState } from "react";
import {
  Cloud,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  CheckCircle2,
  ArrowRight,
  Loader2,
  ShieldCheck,
  AlertCircle,
  MailCheck,
  ArrowLeft,
} from "lucide-react";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { auth, authPersistenceReady, formatFirebaseAuthError } from "../../lib/firebaseAuth";
import { BubbluAvatar } from "../BubbluAvatar";
import type { AuthSession } from "../../types/cloudverse";

interface LoginScreenProps {
  onAuthenticated: (session: AuthSession) => void;
  onRegisterProfileMeta?: (meta: {
    displayName: string;
    background: string;
    targetGoal: string;
  }) => void;
}

type AuthMode = "login" | "register" | "forgot";

const BACKGROUNDS = [
  "B.Com Student",
  "B.Sc Student",
  "B.A. Student",
  "BBA / Management",
  "Engineering Student",
  "Career Switcher",
];

const TARGET_GOALS = [
  "Cloud Support Associate",
  "Cloud FinOps Analyst",
  "Junior Cloud Engineer",
  "Junior DevOps / SRE",
  "Exploring Cloud Basics",
];

export function LoginScreen({ onAuthenticated, onRegisterProfileMeta }: LoginScreenProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [background, setBackground] = useState(BACKGROUNDS[0]);
  const [targetGoal, setTargetGoal] = useState(TARGET_GOALS[0]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setInfoMsg(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setBusy(true);
    try {
      await authPersistenceReady;
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const u = cred.user;
      onAuthenticated({
        mode: "firebase",
        uid: u.uid,
        email: u.email || cleanEmail,
        displayName: u.displayName || cleanEmail.split("@")[0].replace(/[._-]/g, " "),
        background,
        targetGoal,
        signedInAt: new Date().toISOString(),
        emailVerified: u.emailVerified,
        providerLabel: "Email & Password",
      });
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    const cleanName = displayName.trim();
    const cleanEmail = email.trim();

    if (!cleanName) {
      setError("Please enter your full name to create your CloudVerse AI account.");
      return;
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Please choose a password with at least 6 characters.");
      return;
    }

    setBusy(true);
    try {
      await authPersistenceReady;
      onRegisterProfileMeta?.({
        displayName: cleanName,
        background,
        targetGoal,
      });
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await updateProfile(cred.user, { displayName: cleanName });
      await sendEmailVerification(cred.user).catch(() => {});

      onAuthenticated({
        mode: "firebase",
        uid: cred.user.uid,
        email: cred.user.email || cleanEmail,
        displayName: cleanName,
        background,
        targetGoal,
        signedInAt: new Date().toISOString(),
        emailVerified: cred.user.emailVerified,
        providerLabel: "Email & Password",
      });
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter the email address registered with your account.");
      return;
    }

    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setInfoMsg(
        `Password reset email sent to ${cleanEmail}. Check your inbox (and spam folder) to choose a new password.`
      );
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050814] text-[#F1F5F9] flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Deep Navy & Purple Gradient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_20%_15%,rgba(124,58,237,0.28),transparent_60%),radial-gradient(ellipse_70%_55%_at_85%_80%,rgba(56,189,248,0.18),transparent_60%),linear-gradient(135deg,#050814_0%,#0A0E24_48%,#130D2E_100%)]"
      />

      {/* Soft Aurora Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-[#7C3AED]/25 blur-[110px] animate-aurora-pulse"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 w-[500px] h-[500px] rounded-full bg-[#4F46E5]/22 blur-[120px] animate-aurora-pulse"
      />

      {/* Animated Translucent Cloud Silhouettes */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <svg
          viewBox="0 0 600 220"
          className="absolute top-[8%] left-[-6%] w-[520px] sm:w-[680px] text-[#A78BFA]/10 animate-cloud-drift-slow"
          fill="currentColor"
        >
          <path d="M120 185h360c52 0 92-36 92-80 0-41-31-75-72-79-14-42-55-72-104-72-44 0-83 24-101 60-11-4-23-6-36-6-45 0-84 31-94 74-35 7-61 36-61 72 0 18 7 31 16 31z" />
        </svg>

        <svg
          viewBox="0 0 600 220"
          className="absolute top-[42%] right-[-10%] w-[460px] sm:w-[620px] text-[#818CF8]/10 animate-cloud-drift-reverse"
          fill="currentColor"
        >
          <path d="M135 190h330c54 0 96-37 96-83 0-43-34-78-77-81-17-37-55-62-99-62-47 0-87 28-103 68-14-6-30-9-46-9-52 0-95 36-103 84-30 9-52 36-52 67 0 9 20 16 54 16z" />
        </svg>

        <svg
          viewBox="0 0 600 220"
          className="absolute bottom-[-6%] left-[18%] w-[560px] sm:w-[760px] text-[#38BDF8]/8 animate-cloud-drift-slow"
          fill="currentColor"
        >
          <path d="M90 198h420c48 0 86-33 86-74 0-38-31-69-70-72-16-40-56-68-102-68-42 0-79 22-98 56-16-9-34-14-54-14-53 0-97 36-105 83-42 4-77 35-77 73 0 9 0 16 0 16z" />
        </svg>

        {/* Subtle Star / Grid Texture */}
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: "radial-gradient(rgba(196,181,253,0.45) 1px, transparent 1px)",
            backgroundSize: "34px 34px",
          }}
        />
      </div>

      {/* Modern Glassmorphism Auth Card */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-[28px] overflow-hidden border border-white/12 bg-[#0B1026]/65 backdrop-blur-2xl shadow-[0_32px_100px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.10)] animate-fade-up">
        {/* Left Branding & Welcome Column */}
        <div className="lg:col-span-5 p-7 sm:p-9 bg-gradient-to-br from-[#141A3B]/80 via-[#0E132F]/75 to-[#170F38]/75 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#8B5CF6] via-[#7C3AED] to-[#38BDF8] flex items-center justify-center shadow-[0_0_28px_rgba(139,92,246,0.45)]">
                <Cloud className="w-5 h-5 text-white" />
              </span>
              <div>
                <h1 className="font-display text-xl font-bold text-white tracking-tight leading-none">
                  CloudVerse AI
                </h1>
                <p className="text-[11.5px] text-[#C4B5FD] mt-1 font-medium">
                  Learn Cloud. Build Skills. Launch Your Future.
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start gap-4 pt-1">
              <BubbluAvatar mood="cheering" size="xl" animate={true} />
              <div>
                <h2 className="font-display text-2xl sm:text-[28px] font-bold text-white leading-tight">
                  Your private cloud classroom awaits.
                </h2>
                <p className="text-[13.5px] text-[#CBD5E1] mt-2.5 leading-relaxed">
                  Master cloud computing from zero with animated lessons, hands-on virtual workshops, and Bubblu — your cheerful AI mentor beside you every step of the way.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 text-[12.5px] text-[#E2E8F0]">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#A78BFA] shrink-0" />
              <span>Interactive courses &amp; animated classroom videos</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#818CF8] shrink-0" />
              <span>Hands-on simulated Virtual Lab &amp; VM Workshop</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
              <span>Protected student access with persistent login</span>
            </div>
          </div>
        </div>

        {/* Right Email/Password Form Column */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center space-y-5">
          {/* Header & Mode Switcher */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h3 className="font-display text-2xl font-bold text-white">
                  {mode === "login"
                    ? "Welcome back"
                    : mode === "register"
                    ? "Create your account"
                    : "Reset your password"}
                </h3>
                <p className="text-[13px] text-[#94A3B8] mt-1">
                  {mode === "login"
                    ? "Sign in with your email and password to open your dashboard."
                    : mode === "register"
                    ? "Start learning with a verified CloudVerse AI student account."
                    : "We'll send a secure Firebase password reset link to your email."}
                </p>
              </div>
            </div>

            {mode !== "forgot" && (
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 p-1 rounded-xl bg-[#070B1D]/80 border border-white/10 w-full max-w-xs"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "login"}
                  onClick={() => switchMode("login")}
                  className={`px-4 py-2 rounded-lg text-[13px] font-semibold transition-all ${
                    mode === "login"
                      ? "bg-gradient-to-r from-[#7C3AED] to-[#6366F1] text-white shadow-[0_4px_18px_rgba(124,58,237,0.4)]"
                      : "text-[#94A3B8] hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "register"}
                  onClick={() => switchMode("register")}
                  className={`px-4 py-2 rounded-lg text-[13px] font-semibold transition-all ${
                    mode === "register"
                      ? "bg-gradient-to-r from-[#7C3AED] to-[#6366F1] text-white shadow-[0_4px_18px_rgba(124,58,237,0.4)]"
                      : "text-[#94A3B8] hover:text-white"
                  }`}
                >
                  Register
                </button>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#2B1420]/90 border border-[#FB7185]/45 px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#FECDD3]"
            >
              <AlertCircle className="w-4 h-4 text-[#FB7185] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="rounded-xl bg-[#102630]/90 border border-[#38BDF8]/40 px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#E0F2FE]"
            >
              <MailCheck className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* SIGN IN FORM */}
          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <label className="block space-y-1.5 text-[12.5px] font-medium text-[#CBD5E1]">
                Email Address
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#818CF8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl bg-[#070B1D]/75 border border-white/12 pl-10 pr-3.5 py-2.5 text-[14px] text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/25 focus:outline-none transition-all"
                  />
                </div>
              </label>

              <label className="block space-y-1.5 text-[12.5px] font-medium text-[#CBD5E1]">
                Password
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#818CF8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl bg-[#070B1D]/75 border border-white/12 pl-10 pr-11 py-2.5 text-[14px] text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/25 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-white p-1 rounded-md transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-[#94A3B8]">Session stays signed in on this device</span>
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="text-[#C4B5FD] hover:text-white font-medium transition-colors"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#6366F1] hover:brightness-110 disabled:opacity-60 text-white text-[14px] font-semibold shadow-[0_8px_28px_rgba(124,58,237,0.42)] transition-all"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Sign In
                {!busy && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          )}

          {/* REGISTER FORM */}
          {mode === "register" && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3.5">
                <label className="block space-y-1 text-[12.5px] font-medium text-[#CBD5E1]">
                  Full Name
                  <div className="relative">
                    <User className="w-4 h-4 text-[#818CF8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoComplete="name"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Ananya Rao"
                      className="w-full rounded-xl bg-[#070B1D]/75 border border-white/12 pl-10 pr-3 py-2.5 text-[13.5px] text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/25 focus:outline-none transition-all"
                    />
                  </div>
                </label>

                <label className="block space-y-1 text-[12.5px] font-medium text-[#CBD5E1]">
                  Email Address
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#818CF8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl bg-[#070B1D]/75 border border-white/12 pl-10 pr-3 py-2.5 text-[13.5px] text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/25 focus:outline-none transition-all"
                    />
                  </div>
                </label>
              </div>

              <label className="block space-y-1 text-[12.5px] font-medium text-[#CBD5E1]">
                Password
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#818CF8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl bg-[#070B1D]/75 border border-white/12 pl-10 pr-11 py-2.5 text-[13.5px] text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/25 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-white p-1 rounded-md transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <label className="block space-y-1 text-[12.5px] font-medium text-[#CBD5E1]">
                  Background
                  <select
                    value={background}
                    onChange={(e) => setBackground(e.target.value)}
                    className="w-full rounded-xl bg-[#070B1D]/90 border border-white/12 px-3 py-2.5 text-[13.5px] text-white focus:border-[#A78BFA] focus:outline-none"
                  >
                    {BACKGROUNDS.map((b) => (
                      <option key={b} value={b} className="bg-[#0B1026]">
                        {b}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-[12.5px] font-medium text-[#CBD5E1]">
                  Target Goal
                  <select
                    value={targetGoal}
                    onChange={(e) => setTargetGoal(e.target.value)}
                    className="w-full rounded-xl bg-[#070B1D]/90 border border-white/12 px-3 py-2.5 text-[13.5px] text-white focus:border-[#A78BFA] focus:outline-none"
                  >
                    {TARGET_GOALS.map((g) => (
                      <option key={g} value={g} className="bg-[#0B1026]">
                        {g}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#6366F1] hover:brightness-110 disabled:opacity-60 text-white text-[14px] font-semibold shadow-[0_8px_28px_rgba(124,58,237,0.42)] transition-all"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Create Account &amp; Verify Email
                {!busy && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD FORM */}
          {mode === "forgot" && (
            <form onSubmit={handleForgot} className="space-y-4">
              <label className="block space-y-1.5 text-[12.5px] font-medium text-[#CBD5E1]">
                Registered Email Address
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#818CF8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl bg-[#070B1D]/75 border border-white/12 pl-10 pr-3.5 py-2.5 text-[14px] text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/25 focus:outline-none transition-all"
                  />
                </div>
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#6366F1] hover:brightness-110 disabled:opacity-60 text-white text-[14px] font-semibold shadow-[0_8px_28px_rgba(124,58,237,0.42)] transition-all"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Send Password Reset Email
              </button>

              <button
                type="button"
                onClick={() => switchMode("login")}
                className="inline-flex items-center gap-1.5 text-[13px] text-[#C4B5FD] hover:text-white font-medium transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Sign In
              </button>
            </form>
          )}

          {/* Security Footer Note */}
          <div className="pt-4 border-t border-white/10 flex items-start gap-2.5 text-[12px] text-[#94A3B8]">
            <ShieldCheck className="w-4 h-4 text-[#A78BFA] shrink-0 mt-0.5" />
            <span>
              Protected by <strong className="text-[#E2E8F0] font-medium">Firebase Authentication</strong> (Email/Password only). Passwords are never stored in browser storage or application code.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
