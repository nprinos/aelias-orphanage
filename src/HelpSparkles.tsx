/** Bright celebratory hand-drawn golden/pastel sparkles (3 s), shown after Help and for the Entrance Easter egg. */
const SPARKLES = [
  { x: 50, y: 40, size: 64, delay: 0, tone: "gold" },
  { x: 30, y: 26, size: 52, delay: 0.12, tone: "gold" },
  { x: 70, y: 24, size: 56, delay: 0.06, tone: "gold" },
  { x: 18, y: 46, size: 44, delay: 0.24, tone: "pink" },
  { x: 82, y: 44, size: 46, delay: 0.18, tone: "pink" },
  { x: 38, y: 58, size: 42, delay: 0.3, tone: "gold" },
  { x: 62, y: 60, size: 44, delay: 0.27, tone: "lilac" },
  { x: 24, y: 14, size: 36, delay: 0.36, tone: "lilac" },
  { x: 76, y: 12, size: 38, delay: 0.33, tone: "pink" },
  { x: 12, y: 68, size: 34, delay: 0.42, tone: "gold" },
  { x: 88, y: 66, size: 36, delay: 0.4, tone: "gold" },
  { x: 44, y: 16, size: 34, delay: 0.45, tone: "pink" },
  { x: 57, y: 72, size: 32, delay: 0.48, tone: "gold" },
];

/** Bright celebratory hand-drawn golden/pastel sparkles shown only after Help is clicked in the fulfillment room (3s). */
export default function HelpSparkles() {
  return (
    <div className="help-sparkles" aria-hidden="true" data-sparkles="help">
      {SPARKLES.map((sp, i) => (
        <svg
          key={i}
          className={"help-sparkle tone-" + sp.tone}
          viewBox="0 0 40 40"
          style={{ left: "" + sp.x + "%", top: "" + sp.y + "%", width: sp.size, height: sp.size, animationDelay: "" + sp.delay + "s" }}
        >
          <path
            d="M20 3 C21.5 13, 24 17.5, 37 20 C24 22.5, 21.5 27, 20 37 C18.5 27, 16 22.5, 3 20 C16 17.5, 18.5 13, 20 3 Z"
            fill="currentColor"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  );
}
