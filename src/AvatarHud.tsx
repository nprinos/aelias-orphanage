import { useEffect, useRef, useState } from "react";
import { MAX_STARS, portraitSrc } from "./types";

const STAR_PATH =
  "M12 1.8 L15.1 8.3 L22.2 9.2 L17 14.1 L18.3 21.2 L12 17.8 L5.7 21.2 L7 14.1 L1.8 9.2 L8.9 8.3 Z";

type AvatarHudProps = {
  characterId: number;
  level: number;
  stars: number;
  illuminated?: boolean;
  starFlash?: boolean;
};

function Star({ filled, index }: { filled: boolean; index: number }) {
  const gradientId = `star-fill-${index}`;
  return (
    <svg className="hud-star" width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
      {filled ? (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe38a" />
            <stop offset=".55" stopColor="#f8bf3f" />
            <stop offset="1" stopColor="#ee9d25" />
          </linearGradient>
        </defs>
      ) : null}
      <path
        d={STAR_PATH}
        fill={filled ? `url(#${gradientId})` : "#f6e6c8"}
        stroke={filled ? "#8a5320" : "#c9a272"}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function AvatarHud({ characterId, level, stars, illuminated = false }: AvatarHudProps) {
  // Gentle left-right wobble whenever stars change (gained or lost), never on mount/load/Continue.
  const prevStars = useRef<number | null>(null);
  const [wobble, setWobble] = useState(0);
  useEffect(() => {
    if (prevStars.current !== null && prevStars.current !== stars) setWobble((n) => n + 1);
    prevStars.current = stars;
  }, [stars]);
  return (
    <div
      className={`avatar-hud ${illuminated ? "is-illuminated" : ""} ${wobble > 0 ? (wobble % 2 ? "is-star-wobble-a" : "is-star-wobble-b") : ""}`}
      data-wobble={wobble}      aria-label={`Level ${level}, ${stars} of ${MAX_STARS} stars`}
    >
      <div className="hud-tape" aria-hidden="true" />
      {illuminated ? (
        <div className="hud-sparkles" aria-hidden="true">
          <span>✦</span>
          <span>✧</span>
          <span>✦</span>
        </div>
      ) : null}
      <div className="hud-portrait">
        <div className="hud-portrait-bg" />
        <img src={portraitSrc(characterId)} alt="" draggable={false} />
      </div>
      <div className="hud-info">
        <div className="hud-level">Level {level}</div>
        <div className="hud-stars">
          {Array.from({ length: MAX_STARS }, (_, index) => (
            <Star key={index} index={index} filled={index < stars} />
          ))}
        </div>
      </div>
    </div>
  );
}
