import { useEffect, useState } from "react";
import { preloadGameArt } from "./preload";
import { CHARACTER_COUNT, characterSrc } from "./types";

type CharacterSelectProps = {
  characterId: number;
  interactive: boolean;
  onReady: () => void;
  onChange: (characterId: number) => void;
  onBack: () => void;
  onDone: () => void;
};

const CHARACTER_IDS = Array.from({ length: CHARACTER_COUNT }, (_, index) => index + 1);

export default function CharacterSelect({
  characterId,
  interactive,
  onReady,
  onChange,
  onBack,
  onDone,
}: CharacterSelectProps) {
  const [ready, setReady] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    let cancelled = false;
    preloadGameArt()
      .then(() => {
        if (!cancelled) {
          setReady(true);
          onReady();
        }
      })
      .catch(() => {
        if (!cancelled) setReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, [onReady]);

  useEffect(() => {
    if (!savedFlash) return;
    const timer = window.setTimeout(() => setSavedFlash(false), 1400);
    return () => window.clearTimeout(timer);
  }, [savedFlash]);

  const choose = (id: number) => {
    if (!interactive) return;
    onChange(id);
  };

  const handleDone = () => {
    if (!interactive) return;
    onDone();
    setSavedFlash(true);
  };

  return (
    <div className="character-screen">
      <div className="character-stage">
        <img className="character-bg" src="./avatar/bg_bedroom.jpg" alt="" draggable={false} />
        <div className="character-shadow" aria-hidden="true" />
        {CHARACTER_IDS.map((id) => (
          <img
            key={id}
            className={`character-figure ${id === characterId ? "is-shown" : ""}`}
            src={characterSrc(id)}
            alt={id === characterId ? `Character ${id}` : ""}
            draggable={false}
          />
        ))}
        <button type="button" className="story-btn back-btn" onClick={onBack} disabled={!interactive}>
          Back
        </button>
      </div>

      <aside className="character-panel">
        <h1 className="characters-heading">Characters</h1>
        <div className="character-grid">
          {CHARACTER_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={`character-pick ${characterId === id ? "selected" : ""}`}
              aria-label={`Character ${id}`}
              aria-pressed={characterId === id}
              disabled={!interactive || !ready}
              onClick={() => choose(id)}
            >
              <img src={characterSrc(id)} alt="" draggable={false} />
            </button>
          ))}
        </div>
        <div className="character-done">
          {savedFlash ? (
            <span className="saved-pill" role="status">
              Saved
            </span>
          ) : null}
          <button type="button" className="story-btn play done-btn" onClick={handleDone} disabled={!interactive}>
            Done
          </button>
        </div>
      </aside>
    </div>
  );
}
