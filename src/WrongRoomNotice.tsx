type WrongRoomNoticeProps = {
  text: string;
  onClose: () => void;
};

/**
 * Wrong-room notice: a clean, centered Baby-Sitters Club style card in the warm cream
 * speech-panel look (hand-inked border, Patrick Hand). No portrait, no nameplate, no Help: OK only.
 */
export default function WrongRoomNotice({ text, onClose }: WrongRoomNoticeProps) {
  return (
    <div
      className="kid-dialogue-layer wrong-notice-layer"
      onPointerDown={(event) => {
        event.stopPropagation();
      }}
      onClick={(event) => event.stopPropagation()}
    >
      <div
        className="wrong-notice"
        role="dialog"
        aria-modal="false"
        aria-label={text}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          if ((event.target as HTMLElement).closest("button")) return;
          onClose();
        }}
      >
        <svg className="kd-shape" viewBox="0 0 740 246" width="740" height="246" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M24 10 C 220 4, 440 14, 620 8 C 680 6, 716 10, 726 16 C 734 70, 728 160, 730 224 C 728 236, 720 238, 706 238 C 540 244, 340 234, 180 240 C 100 243, 40 238, 18 234 C 12 170, 18 80, 14 28 C 14 16, 18 11, 24 10 Z"
            fill="#fff4dc"
            stroke="#4b3322"
            strokeWidth="6"
            strokeLinejoin="round"
          />
        </svg>
        <p className="wrong-notice-text">{text}</p>
        <button type="button" className="kd-help kd-ok wrong-notice-ok" onClick={onClose}>
          OK
        </button>
        <button type="button" className="kd-close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 7l10 10M17 7L7 17" stroke="#6b2c48" strokeWidth="3.2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
