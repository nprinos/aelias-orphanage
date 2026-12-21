import type { PointerEvent as ReactPointerEvent } from "react";
import type { SettingsState } from "./types";

type TitleScreenProps = {
  hasSave: boolean;
  settings: SettingsState;
  settingsOpen: boolean;
  warningOpen: boolean;
  onPlay: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
  onSettingsChange: (settings: SettingsState) => void;
  onCancelNewGame: () => void;
  onConfirmNewGame: () => void;
};

export default function TitleScreen({
  hasSave,
  settings,
  settingsOpen,
  warningOpen,
  onPlay,
  onContinue,
  onOpenSettings,
  onCloseSettings,
  onSettingsChange,
  onCancelNewGame,
  onConfirmNewGame,
}: TitleScreenProps) {
  const handleContinue = () => {
    if (!hasSave) return;
    onContinue();
  };

  const closeSettingsFromBackdrop = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onCloseSettings();
  };

  const closeWarningFromBackdrop = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onCancelNewGame();
  };

  return (
    <div className="title-screen">
      <div className="title-bg-static">
        <img src="./title/title_norays.png" alt="" draggable={false} />
      </div>
      <div className="title-rays" aria-hidden="true">
        <span className="shaft-glow" />
        <span className="shaft shaft-1" />
        <span className="shaft shaft-2" />
        <span className="shaft shaft-3" />
        <span className="shaft shaft-4" />
      </div>

      <div className="title-copy">
        <h1 className="game-logo">
          <span className="logo-aelia">Aelia&apos;s</span>
          <span className="logo-orphanage">Orphanage</span>
        </h1>
      </div>

      <div className="title-actions">
        <button type="button" className="story-btn play" onClick={onPlay}>
          Play
        </button>
        <button
          type="button"
          className="story-btn cont"
          disabled={!hasSave}
          aria-disabled={!hasSave}
          onClick={handleContinue}
        >
          Continue
        </button>
        <button type="button" className="story-btn gear" aria-label="Settings" onClick={onOpenSettings}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.2 7.2 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 2h-3.8a.5.5 0 0 0-.5.42l-.36 2.54c-.59.24-1.13.55-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.7 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.82 14.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.23.4.32.64.22l2.39-.96c.5.39 1.04.7 1.63.94l.36 2.54c.05.24.26.42.5.42h3.8c.24 0 .45-.18.5-.42l.36-2.54c.59-.24 1.13-.55 1.63-.94l2.39.96c.24.1.51 0 .64-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"
            />
          </svg>
        </button>
      </div>

      {settingsOpen ? (
        <div className="modal-backdrop" onPointerDown={closeSettingsFromBackdrop}>
          <div
            className="story-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            onPointerDown={(event) => event.stopPropagation()}
          >
            <h2 id="settings-title">Settings</h2>
            <div className="setting-row">
              <span>Sound</span>
              <button
                type="button"
                className={`sound-toggle ${settings.soundOn ? "on" : "off"}`}
                aria-pressed={settings.soundOn}
                onClick={() => onSettingsChange({ ...settings, soundOn: !settings.soundOn })}
              >
                {settings.soundOn ? "On" : "Off"}
              </button>
            </div>
            <label className="setting-row volume-row">
              <span>Volume</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volume * 100)}
                onInput={(event) =>
                  onSettingsChange({
                    ...settings,
                    volume: Number(event.currentTarget.value) / 100,
                  })
                }
                onChange={(event) =>
                  onSettingsChange({
                    ...settings,
                    volume: Number(event.target.value) / 100,
                  })
                }
              />
            </label>
            <button type="button" className="story-btn play modal-done" onClick={onCloseSettings}>
              Done
            </button>
          </div>
        </div>
      ) : null}

      {warningOpen ? (
        <div className="modal-backdrop" onPointerDown={closeWarningFromBackdrop}>
          <div
            className="story-modal warning"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-game-title"
            onPointerDown={(event) => event.stopPropagation()}
          >
            <h2 id="new-game-title">Start a New Game?</h2>
            <p>Are you sure you want to start a new game? This will replace your saved orphanage.</p>
            <div className="modal-actions">
              <button type="button" className="story-btn cont" onClick={onCancelNewGame}>
                Cancel
              </button>
              <button type="button" className="story-btn play" onClick={onConfirmNewGame}>
                Start New Game
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
