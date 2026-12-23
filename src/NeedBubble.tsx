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
    // Chicken leg (drumstick): plump golden-brown meat tapering to a white bone with two rounded knobs.
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <g transform="rotate(42 32 32)">
          {/* bone: one filled silhouette (shaft + two knobs), outlined underneath */}
          <path
            d="M29.3 30 H34.7 V49.4 A4.3 4.3 0 1 1 32 53.6 A4.3 4.3 0 1 1 29.3 49.4 Z"
            fill="#fff6e6"
            stroke="#8a5320"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M30.9 51.6 Q32 52.6 33.1 51.6" fill="none" stroke="#8a5320" strokeWidth="1.5" strokeLinecap="round" />
          {/* meat: rounded top, tapering down into the bone */}
          <path
            d="M32 4 C42.4 4 48.6 11.4 48.2 20.2 C47.9 26.4 44.4 30.4 39.4 33 C36.9 34.3 35 35.4 34.7 37.6 H29.3 C29 35.4 27.1 34.3 24.6 33 C19.6 30.4 16.1 26.4 15.8 20.2 C15.4 11.4 21.6 4 32 4 Z"
            fill="#e8954a"
            stroke="#8a5320"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M41.6 11.6 C44.3 14.3 45.3 17.8 44.7 21.6 C44.2 25 42.4 27.8 39.6 29.8"
            fill="none"
            stroke="#c9702f"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M22.8 13 C24.2 10.3 26.7 8.6 29.4 8.2"
            fill="none"
            stroke="#f9d293"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* bone end tucked into the meat: cover the meat edge and redraw the shaft sides */}
          <path d="M29.6 34 H34.4 V38 H29.6 Z" fill="#fff6e6" />
          <path d="M29.3 33.6 V38.6" stroke="#8a5320" strokeWidth="2.8" />
          <path d="M34.7 33.6 V38.6" stroke="#8a5320" strokeWidth="2.8" />
        </g>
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

/** Approved sad face (11:30 PM missed bedtime): same hand-drawn style, stroke weight and palette as the need icons. */
function SadFaceIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="33" r="21" fill="#f6c98a" stroke="#8a5320" strokeWidth="3" />
      <ellipse cx="20" cy="42.5" rx="3.6" ry="2.1" fill="#ee8aa6" opacity="0.75" />
      <ellipse cx="42.5" cy="43" rx="3.6" ry="2.1" fill="#ee8aa6" opacity="0.75" />
      <path d="M19.5 24 Q23.5 21.8 27.5 24.8" fill="none" stroke="#6b3f1d" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M44.5 24 Q40.5 21.8 36.5 24.8" fill="none" stroke="#6b3f1d" strokeWidth="2.8" strokeLinecap="round" />
      <ellipse cx="24" cy="31.5" rx="2.8" ry="3.3" fill="#5a3921" />
      <ellipse cx="40" cy="31.5" rx="2.8" ry="3.3" fill="#5a3921" />
      <circle cx="25" cy="30.4" r="0.9" fill="#fffdf8" />
      <circle cx="41" cy="30.4" r="0.9" fill="#fffdf8" />
      <path
        d="M47 33.5 c-2.2 3.1-3 4.6-3 5.9 a3 3 0 0 0 6 0 c0-1.3-0.8-2.8-3-5.9z"
        fill="#8fcbe8"
        stroke="#3d6f86"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M25.5 48 Q32 42 38.5 48" fill="none" stroke="#6b3f1d" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function NeedBubble({ need, sad = false }: { need: NeedType; sad?: boolean }) {
  if (sad) {
    return (
      <div className="need-bubble need-sad" aria-label="Missed bedtime">
        <SadFaceIcon />
        <span className="need-dot dot-a" />
        <span className="need-dot dot-b" />
      </div>
    );
  }
  return (
    <div className={`need-bubble need-${need}`} aria-label={LABELS[need]}>
      <NeedIcon need={need} />
      <span className="need-dot dot-a" />
      <span className="need-dot dot-b" />
    </div>
  );
}
