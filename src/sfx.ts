import { playEffect } from "./audio";
import type { SettingsState } from "./types";

export type SfxLogEntry = { src: string; via: string; volume: number; at: number };

declare global {
  interface Window {
    __aeliaSfxLog?: SfxLogEntry[];
  }
}

/** All sound effects go through the gesture-unlocked Web Audio context (iPad Safari safe). */
export function playSfx(src: string, settings: SettingsState): void {
  void playEffect(src, settings).then((via) => {
    if (typeof window === "undefined") return;
    const log = (window.__aeliaSfxLog ??= []);
    log.push({ src, via, volume: settings.soundOn ? settings.volume : 0, at: Date.now() });
    if (log.length > 50) log.shift();
  });
}
