import { useEffect, useRef } from "react";

const STAGE_WIDTH = 1366;
const STAGE_HEIGHT = 1024;

/** Option 2 Game Over: exterior cottage artwork with the Baby-Sitters Club style card on the flagstone path. */
export default function GameOverScreen({ onTryAgain }: { onTryAgain: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const fit = () => {
      // Cover the viewport with the 4:3 stage so the artwork is always edge to edge.
      const scale = Math.max(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
      stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <div className="story-screen gameover-screen">
      <div className="go-stage" ref={stageRef}>
        <img className="go-art" src="./assets/v4/images/gameover_ext_2.webp" alt="" draggable={false} />
        <div className="go-card" role="dialog" aria-labelledby="gameover-title">
          <svg className="paper" viewBox="0 0 640 250" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M24 10 C 200 4, 420 14, 560 8 C 600 6, 622 10, 628 16 C 634 70, 630 170, 632 226 C 630 238, 626 240, 612 240 C 460 246, 300 236, 160 242 C 90 245, 36 240, 16 236 C 10 170, 16 80, 12 28 C 12 16, 18 11, 24 10 Z"
              fill="#fff4dc"
              stroke="#4b3322"
              strokeWidth="6"
              strokeLinejoin="round"
            />
          </svg>
          <div className="go-tape l" aria-hidden="true" />
          <div className="go-tape r" aria-hidden="true" />
          <div className="go-title" id="gameover-title">
            Game Over
          </div>
          <p className="go-msg">The stars ran out. You can try running the orphanage again.</p>
          <button type="button" className="go-btn" onClick={onTryAgain}>
            Try Again
          </button>
        </div>
      </div>
    </div>
  );
}
