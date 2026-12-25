export type SettingsState = {
  soundOn: boolean;
  volume: number;
};

export type RoomId =
  | "checkin"
  | "living"
  | "kitchen"
  | "bedroom"
  | "bathroom"
  | "library"
  | "playroom";

export type Screen = "title" | "characters" | "letter" | "room" | "gameover" | "congrats" | "night";

export type SaveData = {
  version: 4;
  characterId: number;
  screen: Screen;
  room: RoomId;
  level: number;
  stars: number;
  x: number;
  y: number;
  facing: 1 | -1;
  play: import("./game").PlayState;
};

export const CHARACTER_COUNT = 10;
export const DEFAULT_CHARACTER_ID = 1;
export const DEFAULT_ROOM: RoomId = "living";
export const DEFAULT_LEVEL = 1;
export const DEFAULT_STARS = 3;
export const MAX_STARS = 5;

export const DEFAULT_SETTINGS: SettingsState = {
  soundOn: true,
  volume: 0.7,
};

export function characterSrc(id: number): string {
  const safe = Math.min(CHARACTER_COUNT, Math.max(1, id));
  return `./chars/char_${String(safe).padStart(2, "0")}.png`;
}

/** 1x (526 px tall) Lanczos downscale of the sharpened sprite, for standard non-Retina screens. */
export function characterSrc1x(id: number): string {
  const safe = Math.min(CHARACTER_COUNT, Math.max(1, id));
  return `./chars/char_${String(safe).padStart(2, "0")}_1x.png`;
}

/** Room walker sprite chosen directly by devicePixelRatio (no srcset, which Chrome can swap to the cached 2x on reload):
 *  standard screens (DPR <= 1.25) get the 526 px 1x sprite, Retina gets the full sharpened sprite. */
export function characterRoomSrc(id: number, dpr?: number): string {
  const ratio = dpr ?? (typeof window !== "undefined" ? window.devicePixelRatio : 1);
  return ratio > 1.25 ? characterSrc(id) : characterSrc1x(id);
}

export function portraitSrc(id: number): string {
  const safe = Math.min(CHARACTER_COUNT, Math.max(1, id));
  return `./chars/portrait_${String(safe).padStart(2, "0")}.png`;
}

export function roomSrc(room: RoomId, wide = false): string {
  return wide ? `./rooms/wide/${room}.webp` : `./rooms/${room}.png`;
}
