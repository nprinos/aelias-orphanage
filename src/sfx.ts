import { playEffect } from "./audio";
import type { SettingsState } from "./types";

export type SfxLogEntry = { src: string; via: string; volume: number; at: number };

declare global {
  interface Window {
    __aeliaSfxLog?: SfxLogEntry[];
  }
}

/** All sound effects go through the gesture-unlocked Web Audio context (iPad Safari safe). */
export function playSfx(src: string, settings: SettingsState, gainScale = 1): void {
  void playEffect(src, settings, gainScale).then((via) => {
    if (typeof window === "undefined") return;
    const log = (window.__aeliaSfxLog ??= []);
    log.push({ src, via, volume: settings.soundOn ? settings.volume * gainScale : 0, at: Date.now() });
    if (log.length > 50) log.shift();
  });
}

/** Subtle kid laugh gain so it never overpowers the music or the wind chimes. */
export const KID_LAUGH_GAIN = 1;

/** Really subtle gender-matched kid giggle (girl / boy), through the shared Web Audio SFX path. */
export function playKidLaugh(gender: "Boy" | "Girl" | undefined, settings: SettingsState): void {
  playSfx(gender === "Boy" ? "./audio/kid_laugh_boy.mp3" : "./audio/kid_laugh_girl.mp3", settings, KID_LAUGH_GAIN);
}

/** Clearly audible SFX gain (files are normalized to about -1.5 dBFS peak, so 1.0 never clips). */
export const KID_CRY_GAIN = 1;
export const STAR_LOSS_GAIN = 1;

/** Gender-matched gentle kid cry (girl / boy), through the shared Web Audio SFX path. */
export function playKidCry(gender: "Boy" | "Girl" | undefined, settings: SettingsState): void {
  playSfx(gender === "Boy" ? "./audio/kid_cry_boy.mp3" : "./audio/kid_cry_girl.mp3", settings, KID_CRY_GAIN);
}
