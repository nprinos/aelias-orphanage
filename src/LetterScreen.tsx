import { useEffect, useRef } from "react";

type LetterScreenProps = {
  onStart: () => void;
};

const STAGE_WIDTH = 1366;
const STAGE_HEIGHT = 1024;

export default function LetterScreen({ onStart }: LetterScreenProps) {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const fit = () => {
      const scale = Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
      stage.style.transform = `scale(${scale})`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <div className="story-screen letter-screen">
      <div className="letter-stage" ref={stageRef}>
        <div className="letter-artwrap">
          <img src="./assets/v4/images/letter_3.jpg" alt="" draggable={false} />
          <div className="letter-txt">
            <p className="sal">Dear Aelia,</p>
            <p className="body">
              We need to go to Florida for 10 days for work. We leave you in charge of our orphanage in our absence. Good
              luck and thank you,
            </p>
            <p className="sig">Mom and Dad</p>
          </div>
        </div>
        <svg className="letter-frame" viewBox="0 0 1032 790" width="984" height="754" aria-hidden="true">
          <defs>
            <linearGradient id="letter-wood" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f3c98a" />
              <stop offset=".45" stopColor="#d9974f" />
              <stop offset="1" stopColor="#c07f3c" />
            </linearGradient>
            <pattern id="letter-grain" width="120" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M0 12 C 30 8 60 16 120 10 M0 30 C 40 26 80 34 120 28"
                stroke="#a86a2e"
                strokeWidth="1.2"
                fill="none"
                opacity=".35"
              />
            </pattern>
          </defs>
          <path
            d="M37 7 H995 A30 30 0 0 1 1025 37 V753 A30 30 0 0 1 995 783 H37 A30 30 0 0 1 7 753 V37 A30 30 0 0 1 37 7 Z M40 31 H992 A9 9 0 0 1 1001 40 V750 A9 9 0 0 1 992 759 H40 A9 9 0 0 1 31 750 V40 A9 9 0 0 1 40 31 Z"
            fillRule="evenodd"
            fill="url(#letter-wood)"
            stroke="#4a3322"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M37 7 H995 A30 30 0 0 1 1025 37 V753 A30 30 0 0 1 995 783 H37 A30 30 0 0 1 7 753 V37 A30 30 0 0 1 37 7 Z M40 31 H992 A9 9 0 0 1 1001 40 V750 A9 9 0 0 1 992 759 H40 A9 9 0 0 1 31 750 V40 A9 9 0 0 1 40 31 Z"
            fillRule="evenodd"
            fill="url(#letter-grain)"
          />
          <rect x="18" y="18" width="996" height="754" rx="20" fill="none" stroke="#fff1d2" strokeWidth="2.5" opacity=".8" />

          <g transform="translate(30 30) rotate(135)">
            <path d="M0 0 C -26 8 -44 4 -58 -6" stroke="#5b7a3a" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M-30 4 C -36 -6 -44 -8 -50 -12 C -44 -2 -38 2 -30 4Z" fill="#8fb56a" stroke="#4f6b33" strokeWidth="2" />
            <path d="M-40 2 C -44 12 -52 14 -58 16 C -52 8 -47 4 -40 2Z" fill="#8fb56a" stroke="#4f6b33" strokeWidth="2" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" fill="#f6a8bb" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(72)" fill="#f6a8bb" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(144)" fill="#f6a8bb" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(216)" fill="#f6a8bb" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(288)" fill="#f6a8bb" stroke="#4a3322" strokeWidth="2.4" />
            <circle r="6.5" fill="#ffd45c" stroke="#4a3322" strokeWidth="2.4" />
          </g>

          <g transform="translate(1002 30) rotate(225)">
            <path d="M0 0 C -26 8 -44 4 -58 -6" stroke="#5b7a3a" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M-30 4 C -36 -6 -44 -8 -50 -12 C -44 -2 -38 2 -30 4Z" fill="#8fb56a" stroke="#4f6b33" strokeWidth="2" />
            <path d="M-40 2 C -44 12 -52 14 -58 16 C -52 8 -47 4 -40 2Z" fill="#8fb56a" stroke="#4f6b33" strokeWidth="2" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" fill="#ffd27a" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(72)" fill="#ffd27a" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(144)" fill="#ffd27a" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(216)" fill="#ffd27a" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(288)" fill="#ffd27a" stroke="#4a3322" strokeWidth="2.4" />
            <circle r="6.5" fill="#ffd45c" stroke="#4a3322" strokeWidth="2.4" />
          </g>

          <g transform="translate(30 760) rotate(45)">
            <path d="M0 0 C -26 8 -44 4 -58 -6" stroke="#5b7a3a" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M-30 4 C -36 -6 -44 -8 -50 -12 C -44 -2 -38 2 -30 4Z" fill="#8fb56a" stroke="#4f6b33" strokeWidth="2" />
            <path d="M-40 2 C -44 12 -52 14 -58 16 C -52 8 -47 4 -40 2Z" fill="#8fb56a" stroke="#4f6b33" strokeWidth="2" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" fill="#ffd27a" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(72)" fill="#ffd27a" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(144)" fill="#ffd27a" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(216)" fill="#ffd27a" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(288)" fill="#ffd27a" stroke="#4a3322" strokeWidth="2.4" />
            <circle r="6.5" fill="#ffd45c" stroke="#4a3322" strokeWidth="2.4" />
          </g>

          <g transform="translate(1002 760) rotate(-45)">
            <path d="M0 0 C -26 8 -44 4 -58 -6" stroke="#5b7a3a" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M-30 4 C -36 -6 -44 -8 -50 -12 C -44 -2 -38 2 -30 4Z" fill="#8fb56a" stroke="#4f6b33" strokeWidth="2" />
            <path d="M-40 2 C -44 12 -52 14 -58 16 C -52 8 -47 4 -40 2Z" fill="#8fb56a" stroke="#4f6b33" strokeWidth="2" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" fill="#f6a8bb" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(72)" fill="#f6a8bb" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(144)" fill="#f6a8bb" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(216)" fill="#f6a8bb" stroke="#4a3322" strokeWidth="2.4" />
            <ellipse cx="0" cy="-13" rx="8.5" ry="12" transform="rotate(288)" fill="#f6a8bb" stroke="#4a3322" strokeWidth="2.4" />
            <circle r="6.5" fill="#ffd45c" stroke="#4a3322" strokeWidth="2.4" />
          </g>
          <path transform="translate(516 19)" d="M0 8 C -12 -2 -10 -14 0 -8 C 10 -14 12 -2 0 8Z" fill="#ef8aa2" stroke="#4a3322" strokeWidth="2.4" />
          <path
            transform="translate(516 771) rotate(180)"
            d="M0 8 C -12 -2 -10 -14 0 -8 C 10 -14 12 -2 0 8Z"
            fill="#ef8aa2"
            stroke="#4a3322"
            strokeWidth="2.4"
          />
        </svg>
        <button type="button" className="story-btn play letter-start" onClick={onStart}>
          Start Working
        </button>
      </div>
    </div>
  );
}
