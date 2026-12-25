import { useState } from "react";
import { ASSETS } from "../lib/assets";
import type { BubbluMood } from "../types/cloudverse";

interface BubbluAvatarProps {
  mood?: BubbluMood;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  animate?: boolean;
}

const SIZE_CLASSES = {
  sm: "w-9 h-9",
  md: "w-14 h-14",
  lg: "w-20 h-20",
  xl: "w-28 h-28",
};

export function BubbluAvatar({
  mood = "happy",
  size = "md",
  className = "",
  animate = true,
}: BubbluAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const animClass = !animate
    ? ""
    : mood === "cheering"
      ? "animate-bubblu-cheer"
      : "animate-bubblu-float";

  const glowColor =
    mood === "cheering"
      ? "from-[#A78BFA]/60 via-[#22D3EE]/50 to-[#38BDF8]/40"
      : mood === "helping"
        ? "from-[#38BDF8]/55 via-[#A78BFA]/45 to-[#22D3EE]/35"
        : mood === "thinking"
          ? "from-[#8B5CF6]/55 via-[#6366F1]/40 to-[#38BDF8]/30"
          : "from-[#A78BFA]/45 via-[#38BDF8]/35 to-[#22D3EE]/30";

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 ${SIZE_CLASSES[size]} ${className}`}>
      <div
        aria-hidden="true"
        className={`absolute inset-0 rounded-full bg-gradient-to-br ${glowColor} blur-md ${
          animate ? "animate-bubblu-glow" : ""
        }`}
      />
      <div
        className={`relative w-full h-full rounded-full overflow-hidden border border-[#A78BFA]/30 bg-[#0B0F1F] flex items-center justify-center shadow-[0_0_24px_rgba(167,139,250,0.22)] ${animClass}`}
      >
        {!imgFailed ? (
          <img
            src={ASSETS.bubblu}
            alt="Bubblu, your friendly cloud mascot"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover scale-110"
          />
        ) : (
          <svg viewBox="0 0 80 80" className="w-[82%] h-[82%]" aria-label="Bubblu cloud mascot">
            <defs>
              <linearGradient id="bubbluFallback" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="100%" stopColor="#DDD6FE" />
              </linearGradient>
            </defs>
            <path
              d="M22 54h37a12 12 0 0 0 2-23.8A16 16 0 0 0 30.5 26 11 11 0 0 0 22 54Z"
              fill="url(#bubbluFallback)"
            />
            <circle cx="33" cy="39" r="3.2" fill="#1E1B4B" />
            <circle cx="47" cy="39" r="3.2" fill="#1E1B4B" />
            <circle cx="34" cy="38" r="1" fill="#FFFFFF" />
            <circle cx="48" cy="38" r="1" fill="#FFFFFF" />
            <ellipse cx="27" cy="43.5" rx="3.2" ry="1.8" fill="#FDA4AF" opacity="0.7" />
            <ellipse cx="53" cy="43.5" rx="3.2" ry="1.8" fill="#FDA4AF" opacity="0.7" />
            {mood === "thinking" ? (
              <circle cx="40" cy="45" r="2.1" fill="#1E1B4B" />
            ) : (
              <path
                d="M35.5 44.5c1.6 2.8 7.4 2.8 9 0"
                stroke="#1E1B4B"
                strokeWidth="2.2"
                strokeLinecap="round"
                fill="none"
              />
            )}
          </svg>
        )}
      </div>
    </div>
  );
}
