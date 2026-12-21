import type { SettingsState } from "./types";

export function playSfx(src: string, settings: SettingsState): void {
  if (!settings.soundOn) return;
  try {
    const audio = new Audio(src);
    audio.volume = Math.min(1, Math.max(0, settings.volume));
    void audio.play().catch(() => undefined);
  } catch {
    /* Ignore playback failures so a missing effect never breaks the game. */
  }
}
