import type { NeedType } from "./game";

const LABELS: Record<NeedType, string> = {
  home: "Home",
  hungry: "Hungry",
  play: "Play",
  bathroom: "Bathroom",
  story: "Story",
  sleep: "Sleepy",
};

function NeedIcon({ need }: { need: NeedType }) {
  if (need === "home") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="20" y="43" width="7" height="9" rx="1.5" fill="#b9773f" stroke="#6b3f1d" strokeWidth="2.5" />
        <path d="M15 31 L32 16 L49 31 V51 Q49 52 48 52 H16 Q15 52 15 51 Z" fill="#f6c98a" stroke="#6b3f1d" strokeWidth="3" strokeLinejoin="round" />
        <path d="M10 33 L32 12 L54 33" fill="#e8786a" stroke="#6b3f1d" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <rect x="37" y="17" width="5" height="8" fill="#e8786a" stroke="#6b3f1d" strokeWidth="2.2" />
        <rect x="27" y="42" width="9" height="10" rx="2" fill="#c9854f" stroke="#6b3f1d" strokeWidth="2.5" />
        <circle cx="33.5" cy="47" r="1" fill="#ffe9b0" />
        <rect x="19" y="35" width="6.5" height="6.5" rx="1.2" fill="#bfe3f2" stroke="#6b3f1d" strokeWidth="2.2" />
        <rect x="38.5" y="35" width="6.5" height="6.5" rx="1.2" fill="#bfe3f2" stroke="#6b3f1d" strokeWidth="2.2" />
        <path d="M30 8.5 c-1.6-2.4-5-1.2-5 1.2 0 1.8 2.6 3.4 5 5 2.4-1.6 5-3.2 5-5 0-2.4-3.4-3.6-5-1.2z" fill="#ee8aa6" stroke="#8a3d5c" strokeWidth="1.6" />
      </svg>
    );
  }
  if (need === "hungry") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="24" cy="36" r="14" fill="#f2c14e" stroke="#8a5320" strokeWidth="3" />
        <circle cx="20" cy="32" r="2.2" fill="#8a5320" />
        <circle cx="28" cy="34" r="2.2" fill="#8a5320" />
        <circle cx="23" cy="41" r="2.2" fill="#8a5320" />
        <path d="M42 22c8 2 12 10 10 18-6-2-12-8-10-18z" fill="#e85d4c" stroke="#8a5320" strokeWidth="3" />
        <path d="M46 20c2-6 8-8 10-6" fill="none" stroke="#3f8f4a" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (need === "play") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="10" y="34" width="16" height="16" rx="3" fill="#7ec8e3" stroke="#3d6f86" strokeWidth="3" />
        <rect x="24" y="22" width="16" height="16" rx="3" fill="#f2a33c" stroke="#8a5320" strokeWidth="3" />
        <rect x="38" y="36" width="16" height="16" rx="3" fill="#e58bb0" stroke="#8a3d5c" strokeWidth="3" />
        <circle cx="46" cy="18" r="8" fill="#f6d36b" stroke="#8a5320" strokeWidth="3" />
      </svg>
    );
  }
  if (need === "bathroom") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="14" y="34" width="36" height="16" rx="8" fill="#d7eef8" stroke="#3d6f86" strokeWidth="3" />
        <path d="M32 14v16" stroke="#3d6f86" strokeWidth="3" strokeLinecap="round" />
        <circle cx="24" cy="22" r="5" fill="#fff" stroke="#7eb6d6" strokeWidth="2" />
        <circle cx="38" cy="18" r="6" fill="#fff" stroke="#7eb6d6" strokeWidth="2" />
        <circle cx="44" cy="28" r="4" fill="#fff" stroke="#7eb6d6" strokeWidth="2" />
      </svg>
    );
  }
  if (need === "story") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M10 18h20c4 0 6 3 6 6v26c-4-3-8-4-12-4H10z" fill="#fff6e6" stroke="#5a3921" strokeWidth="3" />
        <path d="M54 18H34c-4 0-6 3-6 6v26c4-3 8-4 12-4h14z" fill="#ffe7b8" stroke="#5a3921" strokeWidth="3" />
        <path d="M16 28h10M16 36h10M40 28h10M40 36h8" stroke="#c9844a" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M38 14a18 18 0 1 0 12 30 16 16 0 1 1-12-30z" fill="#f6d36b" stroke="#8a5320" strokeWidth="3" />
      <text x="40" y="28" fill="#6a4a78" fontSize="12" fontFamily="Bubblegum Sans, sans-serif">
        z
      </text>
      <text x="48" y="20" fill="#6a4a78" fontSize="10" fontFamily="Bubblegum Sans, sans-serif">
        z
      </text>
    </svg>
  );
}

export default function NeedBubble({ need }: { need: NeedType }) {
  return (
    <div className={`need-bubble need-${need}`} aria-label={LABELS[need]}>
      <NeedIcon need={need} />
      <span className="need-dot dot-a" />
      <span className="need-dot dot-b" />
    </div>
  );
}
