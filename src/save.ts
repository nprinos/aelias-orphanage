import {
  DAY_ARRIVAL_KID,
  KID_PROFILE_BY_ID,
  LUCY_PROFILE,
  LUCY_SPRITE,
  defaultPlay,
  rollArrivalMinute,
  type KidProfile,
  type KidState,
  type PlayState,
} from "./game";
import { isRoomId } from "./rooms";
import {
  CHARACTER_COUNT,
  DEFAULT_CHARACTER_ID,
  DEFAULT_LEVEL,
  DEFAULT_ROOM,
  DEFAULT_SETTINGS,
  DEFAULT_STARS,
  MAX_STARS,
  type SaveData,
  type Screen,
  type SettingsState,
} from "./types";

export const SAVE_KEY = "aelia-orphanage-save";
export const SETTINGS_KEY = "aelia-orphanage-settings";

function clampCharacterId(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value)) return DEFAULT_CHARACTER_ID;
  if (value < 1 || value > CHARACTER_COUNT) return DEFAULT_CHARACTER_ID;
  return value;
}

function clampUnit(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

function readScreen(value: unknown): Screen {
  if (value === "room" || value === "letter" || value === "gameover" || value === "congrats" || value === "night") {
    return value;
  }
  if (value === "characters" || value === "avatar") return "characters";
  return "title";
}

function hydrateProfile(raw: KidProfile): KidProfile {
  const base = KID_PROFILE_BY_ID[raw.id] ?? LUCY_PROFILE;
  return {
    ...base,
    ...raw,
    personality: raw.personality ?? base.personality,
    sprite: base.sprite ?? raw.sprite ?? LUCY_SPRITE,
    gender: raw.gender ?? base.gender,
    character: raw.character ?? base.character,
    likes: raw.likes ?? base.likes,
    allergies: base.allergies ?? raw.allergies,
  };
}

function readPlay(value: unknown, stars: number, level: number): PlayState {
  const fallback = defaultPlay();
  if (!value || typeof value !== "object") {
    return { ...fallback, stars, level, letterDone: true };
  }
  const parsed = value as Partial<PlayState>;
  const day = typeof parsed.day === "number" ? parsed.day : fallback.day;
  const arrivalMinuteToday =
    parsed.arrivalMinuteToday === null
      ? null
      : typeof parsed.arrivalMinuteToday === "number" && Number.isFinite(parsed.arrivalMinuteToday)
        ? parsed.arrivalMinuteToday
        : DAY_ARRIVAL_KID[day]
          ? rollArrivalMinute(day)
          : null;
  return {
    ...fallback,
    ...parsed,
    day,
    minutes: typeof parsed.minutes === "number" ? parsed.minutes : fallback.minutes,
    stars,
    level,
    arrivalMinuteToday,
    kids: Array.isArray(parsed.kids)
      ? parsed.kids
          .filter((kid): kid is KidState => !!kid && typeof kid.id === "string" && kid.id in KID_PROFILE_BY_ID)
          .map((kid) => ({
            ...kid,
            ...hydrateProfile(kid),
            // Older saves had no kid room: accepted kids live in the Living Room.
            settling: false,
            // Reload during the post-Help stay/fade: the kid lands in the Living Room.
            // Tucked-in kids stay in the Bedroom (asleep in bed) until morning.
            room: kid.asleep ? "bedroom" : kid.helpPhase || kid.wrongFade ? "living" : !kid.room || kid.room === "checkin" ? "living" : kid.room,
            helpPhase: undefined,
            wrongFade: undefined,
          }))
      : [],
    waitingKid:
      parsed.waitingKid && typeof parsed.waitingKid.id === "string" && parsed.waitingKid.id in KID_PROFILE_BY_ID
        ? hydrateProfile(parsed.waitingKid)
        : null,
    letterDone: parsed.letterDone !== false,
    excludedKidIds: Array.isArray(parsed.excludedKidIds)
      ? parsed.excludedKidIds.filter((id): id is string => typeof id === "string")
      : [],
  };
}

export function defaultSave(characterId = DEFAULT_CHARACTER_ID): SaveData {
  return {
    version: 4,
    characterId: clampCharacterId(characterId),
    screen: "characters",
    room: DEFAULT_ROOM,
    level: DEFAULT_LEVEL,
    stars: DEFAULT_STARS,
    x: 0.42,
    y: 0.86,
    facing: 1,
    play: defaultPlay(),
  };
}

export function readSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveData> & { screen?: unknown };
    if (!parsed || typeof parsed !== "object") return null;
    const stars =
      typeof parsed.stars === "number" && Number.isInteger(parsed.stars)
        ? Math.min(MAX_STARS, Math.max(0, parsed.stars))
        : DEFAULT_STARS;
    const level =
      typeof parsed.level === "number" && Number.isInteger(parsed.level) && parsed.level > 0
        ? parsed.level
        : DEFAULT_LEVEL;
    const play = readPlay(parsed.play, stars, level);
    return {
      version: 4,
      characterId: clampCharacterId(parsed.characterId),
      screen: readScreen(parsed.screen),
      room: isRoomId(parsed.room) ? parsed.room : DEFAULT_ROOM,
      level: play.level,
      stars: play.stars,
      x: clampUnit(parsed.x, 0.42),
      y: clampUnit(parsed.y, 0.86),
      facing: parsed.facing === -1 ? -1 : 1,
      play,
    };
  } catch {
    return null;
  }
}

export function hasSave(): boolean {
  return readSave() !== null;
}

export function writeSave(partial: Partial<SaveData> & { characterId: number }): SaveData {
  const current = readSave() ?? defaultSave(partial.characterId);
  const data: SaveData = {
    ...current,
    ...partial,
    version: 4,
    characterId: clampCharacterId(partial.characterId ?? current.characterId),
    room: isRoomId(partial.room) ? partial.room : current.room,
    screen: partial.screen ?? current.screen,
    level: partial.play?.level ?? partial.level ?? current.level,
    stars: partial.play?.stars ?? partial.stars ?? current.stars,
    x: clampUnit(partial.x ?? current.x, current.x),
    y: clampUnit(partial.y ?? current.y, current.y),
    facing: partial.facing === -1 ? -1 : partial.facing === 1 ? 1 : current.facing,
    play: partial.play ?? current.play,
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  return data;
}

export function readSettings(): SettingsState {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SettingsState>;
    const volume =
      typeof parsed.volume === "number" && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0, parsed.volume))
        : DEFAULT_SETTINGS.volume;
    return {
      soundOn: parsed.soundOn !== false,
      volume,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function writeSettings(settings: SettingsState): void {
  localStorage.setItem(
    SETTINGS_KEY,
    JSON.stringify({
      soundOn: settings.soundOn,
      volume: Math.min(1, Math.max(0, settings.volume)),
    }),
  );
}
