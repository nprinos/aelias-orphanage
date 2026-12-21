import { useEffect, useState } from "react";

type KidDialogueProps = {
  name: string;
  sprite: string;
  text: string;
  canHelp: boolean;
  onHelp: () => void;
  onClose: () => void;
  /** Show an OK button (same spot/style as Help) that simply closes the pop-up. */
  showOk?: boolean;
};

/** Natural size of every kid sprite, used to crop the close-up portrait. */
type SpriteSize = { w: number; h: number };

/**
 * Option 4: Baby-Sitters Club Graphix comic close-up portrait + speech panel.
 * The portrait crops the top of the tapped kid's own sprite (head and shoulders)
 * so it works for every kid, not just Lucy.
 */
export default function KidDialogue({ name, sprite, text, canHelp, onHelp, onClose, showOk = false }: KidDialogueProps) {
  const [size, setSize] = useState<SpriteSize | null>(null);

  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.onload = () => {
      if (alive) setSize({ w: img.naturalWidth || 236, h: img.naturalHeight || 678 });
    };
    img.onerror = () => {
      if (alive) setSize({ w: 236, h: 678 });
    };
    img.src = sprite;
    return () => {
      alive = false;
    };
  }, [sprite]);

  // Design reference: Lucy's 236x678 sprite drawn 640px tall, 6px from the frame top.
  const ratio = size ? size.h / size.w : 678 / 236;
  const imgHeight = 640 * (size ? size.h / 678 : 1);
  const imgWidth = imgHeight / ratio;

  const long = text.length > 110;

  return (
    <div
      className="kid-dialogue-layer"
      onPointerDown={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="kid-dialogue"
        role="dialog"
        aria-modal="false"
        aria-label={`${name} says`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("button")) return;
          onClose();
        }}
      >
        <div className="kd-box">
          <svg className="kd-shape" viewBox="0 0 740 246" width="740" height="246" aria-hidden="true">
            <path
              d="M24 10 C 220 4, 440 14, 620 8 C 680 6, 716 10, 726 16 C 734 70, 728 160, 730 224 C 728 236, 720 238, 706 238 C 540 244, 340 234, 180 240 C 100 243, 40 238, 18 234 C 12 170, 18 80, 14 28 C 14 16, 18 11, 24 10 Z"
              fill="#fff4dc"
              stroke="#4b3322"
              strokeWidth="6"
              strokeLinejoin="round"
            />
          </svg>
          <p className={`kd-text ${long ? "is-long" : ""}`}>{text}</p>
          {canHelp ? (
            <button type="button" className="kd-help" onClick={onHelp}>
              Help
            </button>
          ) : null}
          {showOk && !canHelp ? (
            <button type="button" className="kd-help kd-ok" onClick={onClose}>
              OK
            </button>
          ) : null}
          <button type="button" className="kd-close" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 7l10 10M17 7L7 17" stroke="#6b2c48" strokeWidth="3.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="kd-portrait">
          <div className="kd-frame">
            <svg className="kd-burst" viewBox="0 0 262 262" aria-hidden="true">
              <rect width="262" height="262" fill="#c9e6f7" />
              <g fill="#fdeec2" opacity=".95">
                <polygon points="131,131 131,0 160,0" />
                <polygon points="131,131 200,0 230,0" />
                <polygon points="131,131 262,40 262,80" />
                <polygon points="131,131 262,140 262,180" />
                <polygon points="131,131 230,262 190,262" />
                <polygon points="131,131 120,262 80,262" />
                <polygon points="131,131 10,262 0,230" />
                <polygon points="131,131 0,140 0,100" />
                <polygon points="131,131 0,30 30,0" />
                <polygon points="131,131 70,0 100,0" />
              </g>
            </svg>
            <img
              className="kd-face"
              src={sprite}
              alt=""
              draggable={false}
              style={{ height: `${imgHeight}px`, width: `${imgWidth}px` }}
            />
          </div>
          <div className="kd-inner" />
        </div>
        <div className="kd-name">{name}</div>
      </div>
    </div>
  );
}
