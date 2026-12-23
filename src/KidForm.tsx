import { useEffect, useState } from "react";
import { LUCY_SPRITE, type KidProfile } from "./game";

type KidFormProps = {
  kid: KidProfile;
  onAccept: () => void;
  onReject: () => void;
  onClose: () => void;
};

function computeFitScale(): number {
  if (typeof window === "undefined") return 1;
  return Math.min(window.innerWidth / 1366, window.innerHeight / 1024);
}

const RINGS = [70, 134, 198, 262, 326, 390, 454, 518, 582, 646, 710, 774, 838];

function cap(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

/**
 * Option 1 (revised, approved): Classic Baby-Sitters Club spiral notebook "New Kid Form".
 * Designed on a 1366x1024 stage. Two small sellotape pieces hold the top corners of the
 * kid's Polaroid, and there is no star doodle beside the title.
 */
export default function KidForm({ kid, onAccept, onReject, onClose }: KidFormProps) {
  // Compute the fitted scale synchronously so the form opens at its final size on the very first frame.
  const [scale, setScale] = useState(() => computeFitScale());
  const [ratio, setRatio] = useState(678 / 236);

  useEffect(() => {
    const update = () => setScale(computeFitScale());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const sprite = kid.sprite ?? LUCY_SPRITE;
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.onload = () => {
      if (alive && img.naturalWidth) setRatio(img.naturalHeight / img.naturalWidth);
    };
    img.src = sprite;
    return () => {
      alive = false;
    };
  }, [sprite]);

  // Close-up crop: match Lucy's exact 861.86px reference height (300 * 678/236) so every kid's head and shoulders frame identically.
  const imgHeight = 300 * (678 / 236);
  const imgWidth = imgHeight / ratio;

  const fields: [string, string][] = [
    ["Name", kid.name],
    ["Age", String(kid.age)],
    ["Gender", kid.gender ?? ""],
    ["Character", kid.character ?? cap(kid.personality ?? "")],
    ["Likes", kid.likes ?? kid.loves ?? ""],
    ["Allergies", kid.allergies ?? "None"],
  ];

  return (
    <div
      className="modal-backdrop kid-form-backdrop"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      <div className="nkf-stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        <div className="nkf" role="dialog" aria-modal="true" aria-label={`${kid.name} arrival form`}>
          <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
            <defs>
              <filter id="nkf-paper">
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="2" />
                <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0 0.2  0 0 0 0.09 0" />
              </filter>
            </defs>
          </svg>

          <div className="nkf-nb" data-nkf="page">
            <div className="nkf-lines" />
            <div className="nkf-margin" />
            {RINGS.map((top) => (
              <div key={`h${top}`} className="nkf-hole" style={{ top }} />
            ))}
            {RINGS.map((top) => (
              <div key={`r${top}`} className="nkf-ring" style={{ top: top - 9 }} />
            ))}
            <div className="nkf-title" data-nkf="title">
              <span>New Kid Form</span>
            </div>
            {fields.map(([label, value], i) => (
              <div key={label} className="nkf-field" data-nkf-field={label} style={{ top: 196 + i * 88 }}>
                <span className="l">{label}</span>
                <span className="dots">····</span>
                <span className="v" data-nkf-value={label}>
                  {value}
                </span>
              </div>
            ))}
            <svg
              className="nkf-heart"
              style={{ position: "absolute", left: 600, top: 742 }}
              width="80"
              height="72"
              viewBox="0 0 90 80"
              aria-hidden="true"
            >
              <path
                d="M45 70 C10 45 8 20 26 14 C36 10 43 18 45 24 C47 18 54 10 64 14 C82 20 80 45 45 70Z"
                fill="#f7b6c4"
                stroke="#5a3a24"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
            </svg>
            <div className="nkf-grain" />
          </div>

          <div className="nkf-pol" data-nkf="polaroid">
            <div className="nkf-ph">
              <img
                src={sprite}
                alt=""
                draggable={false}
                data-nkf="photo"
                style={{ width: `${imgWidth}px`, height: `${imgHeight}px`, top: "4px" }}
              />
            </div>
            <div className="nkf-chin" data-nkf="chin">
              {kid.name}
            </div>
            <div className="nkf-tape tl" data-nkf="tape-left" aria-hidden="true">
              <div className="shine" />
            </div>
            <div className="nkf-tape tr" data-nkf="tape-right" aria-hidden="true">
              <div className="shine" />
            </div>
          </div>

          <button type="button" className="nkf-close" aria-label="Close" data-nkf="close" onClick={onClose}>
            ×
          </button>
          <div className="nkf-btns">
            <button type="button" className="nkf-btn acc" onClick={onAccept}>
              ✓ Accept
            </button>
            <button type="button" className="nkf-btn rej" onClick={onReject}>
              ✕ Reject
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
