import type { RoomId } from "./types";

/**
 * Room lighting driven by the in-game clock (Option 2 Afternoon + Option 2 Night for all 7 rooms).
 *  - Day until 5:00 PM.
 *  - 5:00 PM -> 6:00 PM: Day fades continuously into Afternoon (0% -> 100% over one game hour).
 *  - 6:00 PM -> 8:00 PM: full Afternoon.
 *  - 8:00 PM -> 9:00 PM: Afternoon fades continuously into Night (0% -> 100% over one game hour).
 *  - 9:00 PM -> midnight: full Night.
 *  - Next morning (clock reset to 7:00 AM after the midnight-to-morning video): Day again.
 * minutes is the fractional game clock updated every animation frame, so the blends move smoothly at 60 FPS.
 */
export const AFTERNOON_FADE_START = 17 * 60;
export const AFTERNOON_FULL = 18 * 60;
export const NIGHT_FADE_START = 20 * 60;
export const NIGHT_FULL = 21 * 60;

export type RoomLighting = { afternoon: number; night: number };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function roomLightingAt(minutes: number): RoomLighting {
  return {
    afternoon: clamp01((minutes - AFTERNOON_FADE_START) / (AFTERNOON_FULL - AFTERNOON_FADE_START)),
    night: clamp01((minutes - NIGHT_FADE_START) / (NIGHT_FULL - NIGHT_FADE_START)),
  };
}

export function afternoonSrc(room: RoomId, wide = false): string {
  return (wide ? "./rooms/wide/afternoon/" : "./rooms/afternoon/") + room + ".webp";
}

export function nightSrc(room: RoomId, wide = false): string {
  return (wide ? "./rooms/wide/night/" : "./rooms/night/") + room + ".webp";
}
