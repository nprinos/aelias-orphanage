import type { RoomId } from "./types";

export type NeedType = "home" | "hungry" | "play" | "bathroom" | "story" | "sleep";

export type Personality =
  | "happy"
  | "shy"
  | "curious"
  | "playful"
  | "calm"
  | "excited"
  | "mad"
  | "sad"
  | "bored"
  | "funny"
  | "stressed";

export type KidProfile = {
  id: string;
  name: string;
  age: number;
  loves: string;
  notes: string;
  personality: Personality;
  /** Kid-Form fields (Option 1 spiral notebook form). */
  gender: "Boy" | "Girl";
  character: string;
  likes: string;
  allergies: string;
  /** Full-body sprite shown in the rooms and used for the dialogue close-up portrait. */
  sprite: string;
};

export type KidState = KidProfile & {
  bed: number;
  need: NeedType | null;
  nextNeedAt: number;
  asleep: boolean;
  daytimeFailed: boolean;
  sleepFailed: boolean;
  /** Room the kid is fixed in. Kids never follow Aelia. */
  room: RoomId;
  /** Accepted at check-in and still fading out there before appearing in the Living Room. */
  settling?: boolean;
  /**
   * After Help: "stay" = kid stays with Aelia in the fulfillment room for 3s,
   * "fade" = kid slowly fades out there (1.6s, same as Reject) before returning to the Living Room
   * (a tucked-in kid instead stays asleep in bed in the Bedroom until morning).
   */
  helpPhase?: "stay" | "fade";
  /** Wrong-room message dismissed: kid slowly fades out there (1.6s) and returns to the Living Room with the need still active. */
  wrongFade?: boolean;
};

export type PlayState = {
  day: number;
  minutes: number;
  stars: number;
  level: number;
  kids: KidState[];
  waitingKid: KidProfile | null;
  nextKidIndex: number;
  arrivalResolvedToday: boolean;
  /** Persisted arrival minute for the current day (Day 1 = 7:30 AM; Days 2/3/5/6/7/9/10 = random 7:30 AM–6:00 PM; Days 4/8/11+ = null). */
  arrivalMinuteToday?: number | null;
  ninePmDone: boolean;
  elevenPmDone: boolean;
  dayComplete: boolean;
  letterDone: boolean;
  levelGlowUntil: number;
  /** Kids rejected or missed at midnight; they never come back in this playthrough. */
  excludedKidIds: string[];
};

export const DAY_START = 7 * 60;
export const MIDNIGHT = 24 * 60;
export const EIGHT_PM = 20 * 60;
export const NINE_PM = 21 * 60;
export const ELEVEN_PM = 23 * 60;
/** From 11:30 PM until midnight, an accepted kid who still isn't tucked in shows the non-interactive sad-face bubble. */
export const ELEVEN_THIRTY_PM = 23 * 60 + 30;
/** Random daytime arrival window for Days 2, 3, 5, 6, 7, 9, and 10: strictly 7:30 AM–6:00 PM inclusive (450–1080 min). */
export const ARRIVAL_WINDOW_START = 7 * 60 + 30;
export const ARRIVAL_WINDOW_END = 18 * 60;
export const KID_CAP = 8;
export const GAME_MINUTES_PER_REAL_SECOND = 1;

export const LUCY_SPRITE = "./assets/v4/images/lucy_opt3_transparent.png";

export const LUCY_PROFILE: KidProfile = {
  id: "lucy",
  name: "Lucy",
  age: 7,
  loves: "Yellow shoes & stories",
  notes: "Curious and kind",
  personality: "happy",
  gender: "Girl",
  character: "Happy",
  likes: "Dolls",
  allergies: "None",
  sprite: LUCY_SPRITE,
};

export const MIKE_PROFILE: KidProfile = {
  id: "mike",
  name: "Mike",
  age: 9,
  loves: "Cars",
  notes: "Full of energy",
  personality: "excited",
  gender: "Boy",
  character: "Excited",
  likes: "Cars",
  allergies: "None",
  sprite: "./assets/v4/images/mike_transparent.png",
};

export const BYRON_PROFILE: KidProfile = {
  id: "byron",
  name: "Byron",
  age: 10,
  loves: "Nothing",
  notes: "Grumpy on the outside",
  personality: "mad",
  gender: "Boy",
  character: "Mad",
  likes: "Nothing",
  allergies: "Fun",
  sprite: "./assets/v4/images/byron_transparent.png",
};

export const MARGO_PROFILE: KidProfile = {
  id: "margo",
  name: "Margo",
  age: 8,
  loves: "Hugs",
  notes: "Needs extra hugs",
  personality: "sad",
  gender: "Girl",
  character: "Sad",
  likes: "Hugs",
  allergies: "Milk",
  sprite: "./assets/v4/images/margo_transparent.png",
};

export const LAYLA_PROFILE: KidProfile = {
  id: "layla",
  name: "Layla",
  age: 6,
  loves: "Quiet",
  notes: "Gentle and quiet",
  personality: "shy",
  gender: "Girl",
  character: "Shy",
  likes: "Quiet",
  allergies: "Peanuts",
  sprite: "./assets/v4/images/layla_transparent.png",
};

export const TOM_PROFILE: KidProfile = {
  id: "tom",
  name: "Tom",
  age: 8,
  loves: "Moaning",
  notes: "Always unimpressed",
  personality: "bored",
  gender: "Boy",
  character: "Bored",
  likes: "Moaning",
  allergies: "None",
  sprite: "./assets/v4/images/tom_transparent.png",
};

export const SAMANTHA_PROFILE: KidProfile = {
  id: "samantha",
  name: "Samantha",
  age: 9,
  loves: "Pranks",
  notes: "Loves jokes and pranks",
  personality: "funny",
  gender: "Girl",
  character: "Funny",
  likes: "Pranks",
  allergies: "Strawberries",
  sprite: "./assets/v4/images/samantha_transparent.png",
};

export const NICKY_PROFILE: KidProfile = {
  id: "nicky",
  name: "Nicky",
  age: 7,
  loves: "Sleeping",
  notes: "Worries a lot",
  personality: "stressed",
  gender: "Boy",
  character: "Stressed",
  likes: "Sleeping",
  allergies: "Salad",
  sprite: "./assets/v4/images/nicky_transparent.png",
};

export const KID_PROFILES: KidProfile[] = [
  LUCY_PROFILE,
  MIKE_PROFILE,
  BYRON_PROFILE,
  MARGO_PROFILE,
  LAYLA_PROFILE,
  TOM_PROFILE,
  SAMANTHA_PROFILE,
  NICKY_PROFILE,
];

export const KID_PROFILE_BY_ID: Record<string, KidProfile> = Object.fromEntries(
  KID_PROFILES.map((kid) => [kid.id, kid]),
);

/**
 * 10-day arrival schedule:
 * Day 1 Lucy (7:30 AM), Day 2 Mike, Day 3 Byron, Day 4 none, Day 5 Margo,
 * Day 6 Layla, Day 7 Tom, Day 8 none, Day 9 Samantha, Day 10 Nicky.
 */
export const DAY_ARRIVAL_KID: Partial<Record<number, KidProfile>> = {
  1: LUCY_PROFILE,
  2: MIKE_PROFILE,
  3: BYRON_PROFILE,
  5: MARGO_PROFILE,
  6: LAYLA_PROFILE,
  7: TOM_PROFILE,
  9: SAMANTHA_PROFILE,
  10: NICKY_PROFILE,
};

/** Room where each need can be helped. "home" has no room yet (its follow-up comes later). */
export const NEED_ROOM: Partial<Record<NeedType, RoomId>> = {
  hungry: "kitchen",
  play: "playroom",
  bathroom: "bathroom",
  story: "library",
  sleep: "bedroom",
};

export type LivingSpot = { x: number; y: number };

/**
 * Fixed non-overlapping Living Room spots (x, feet y) for all 8 kids in two staggered rows
 * within the Living Room floor. Lucy keeps her original spot (0.68, 0.86).
 */
export const LIVING_SPOT_COORDS: Record<string, LivingSpot> = {
  // Back row (y = 0.77) — 4 kids evenly spaced
  mike: { x: 0.24, y: 0.77 },
  byron: { x: 0.42, y: 0.77 },
  margo: { x: 0.60, y: 0.77 },
  nicky: { x: 0.78, y: 0.77 },
  // Front row (y = 0.88, Lucy at her original 0.68, 0.86) — staggered halfway between back-row kids
  layla: { x: 0.16, y: 0.88 },
  tom: { x: 0.33, y: 0.88 },
  samantha: { x: 0.51, y: 0.88 },
  lucy: { x: 0.68, y: 0.86 },
};

const LIVING_FALLBACK_SPOTS: LivingSpot[] = [
  { x: 0.68, y: 0.86 },
  { x: 0.24, y: 0.77 },
  { x: 0.42, y: 0.77 },
  { x: 0.60, y: 0.77 },
  { x: 0.16, y: 0.88 },
  { x: 0.33, y: 0.88 },
  { x: 0.51, y: 0.88 },
  { x: 0.78, y: 0.77 },
];

/** Legacy x-only lookup kept for compatibility. */
export const LIVING_SPOTS: Record<string, number> = Object.fromEntries(
  Object.entries(LIVING_SPOT_COORDS).map(([id, spot]) => [id, spot.x]),
);
export const CHECKIN_SPOT = 0.62;

export function livingSpot(kidId: string, index: number): LivingSpot {
  return LIVING_SPOT_COORDS[kidId] ?? LIVING_FALLBACK_SPOTS[index % LIVING_FALLBACK_SPOTS.length];
}

export function livingSpotX(kidId: string, index: number): number {
  return livingSpot(kidId, index).x;
}

/** Fixed spot for a kid in a need-fulfillment room (1 kid per room at a time, same spot Lucy uses). */
export function fulfillmentSpotX(index: number): number {
  return Math.min(0.84, 0.64 + index * 0.08);
}

export const DAYTIME_NEEDS: NeedType[] = ["hungry", "play", "bathroom", "story"];

/** Every newly accepted kid starts with this preset need. */
export const ARRIVAL_NEED: NeedType = "home";

/** Roll the arrival minute for a given day. Day 1 is strictly 7:30 AM; Days 2/3/5/6/7/9/10 are 7:30 AM–6:00 PM inclusive. */
export function rollArrivalMinute(day: number): number | null {
  if (!DAY_ARRIVAL_KID[day]) return null;
  if (day === 1) return ARRIVAL_WINDOW_START;
  return ARRIVAL_WINDOW_START + Math.floor(Math.random() * (ARRIVAL_WINDOW_END - ARRIVAL_WINDOW_START + 1));
}

export function defaultPlay(): PlayState {
  return {
    day: 1,
    minutes: DAY_START,
    stars: 3,
    level: 1,
    kids: [],
    waitingKid: null,
    nextKidIndex: 0,
    arrivalResolvedToday: false,
    arrivalMinuteToday: rollArrivalMinute(1),
    ninePmDone: false,
    elevenPmDone: false,
    dayComplete: false,
    letterDone: false,
    levelGlowUntil: 0,
    excludedKidIds: [],
  };
}

export function arrivalMinute(day: number, persisted?: number | null): number | null {
  if (!DAY_ARRIVAL_KID[day]) return null;
  if (day === 1) return ARRIVAL_WINDOW_START;
  if (typeof persisted === "number" && Number.isFinite(persisted)) {
    return Math.max(ARRIVAL_WINDOW_START, Math.min(ARRIVAL_WINDOW_END, Math.round(persisted)));
  }
  return null;
}

export function formatClock(minutes: number): { label: string; badge: string; hourAngle: number; minuteAngle: number } {
  const wrapped = ((minutes % MIDNIGHT) + MIDNIGHT) % MIDNIGHT;
  const hour24 = Math.floor(wrapped / 60);
  const minute = Math.floor(wrapped % 60);
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const badge = hour24 >= 12 && hour24 < 24 ? "PM" : "AM";
  return {
    label: `${hour12}:${String(minute).padStart(2, "0")}`,
    badge: minutes >= MIDNIGHT ? "AM" : badge,
    hourAngle: ((hour24 % 12) + minute / 60) * 30,
    minuteAngle: minute * 6,
  };
}

function randomNeedDelay(): number {
  return 90 + Math.random() * 90;
}

function scheduleNeed(kid: KidState, minutes: number): KidState {
  return { ...kid, need: null, nextNeedAt: minutes + randomNeedDelay(), asleep: false };
}

export function spawnArrival(play: PlayState): PlayState {
  if (play.waitingKid || play.kids.length >= KID_CAP || play.arrivalResolvedToday) return play;
  const scheduled = DAY_ARRIVAL_KID[play.day];
  if (!scheduled) return play;
  if (play.kids.some((kid) => kid.id === scheduled.id)) return play;
  if ((play.excludedKidIds ?? []).includes(scheduled.id)) return play;
  const profileIndex = KID_PROFILES.findIndex((p) => p.id === scheduled.id);
  return {
    ...play,
    waitingKid: scheduled,
    nextKidIndex: Math.max(play.nextKidIndex, profileIndex + 1),
  };
}

export function acceptWaitingKid(play: PlayState): PlayState {
  if (!play.waitingKid || play.kids.length >= KID_CAP) return play;
  const bed = play.kids.length;
  const kid: KidState = {
    ...play.waitingKid,
    personality: play.waitingKid.personality ?? "happy",
    sprite: play.waitingKid.sprite ?? LUCY_SPRITE,
    bed,
    need: null,
    nextNeedAt: play.minutes + randomNeedDelay(),
    asleep: false,
    daytimeFailed: false,
    sleepFailed: false,
    // Stays in the Check-in Entrance while fading out; then moves to the Living Room.
    room: "checkin",
    settling: true,
  };
  return {
    ...play,
    kids: [...play.kids, kid],
    waitingKid: null,
    arrivalResolvedToday: true,
  };
}

/** Finish the accept fade: the accepted kid appears at their fixed Living Room spot. */
export function settleAcceptedKids(play: PlayState): PlayState {
  if (!play.kids.some((kid) => kid.settling)) return play;
  return {
    ...play,
    kids: play.kids.map((kid) => (kid.settling ? { ...kid, settling: false, room: "living" as RoomId } : kid)),
  };
}

/** Reject, or midnight expiry: the waiting kid leaves and never returns in this playthrough. */
export function rejectWaitingKid(play: PlayState): PlayState {
  if (!play.waitingKid) return play;
  const excluded = play.excludedKidIds ?? [];
  const id = play.waitingKid.id;
  return {
    ...play,
    waitingKid: null,
    arrivalResolvedToday: true,
    excludedKidIds: excluded.includes(id) ? excluded : [...excluded, id],
  };
}

export const expireWaitingKid = rejectWaitingKid;

/** Move an accepted kid to a room (need travel / return to Living Room). */
export function moveKid(play: PlayState, kidId: string, room: RoomId): PlayState {
  return { ...play, kids: play.kids.map((kid) => (kid.id === kidId ? { ...kid, room } : kid)) };
}

/** Start the slow post-Help fade-out in the fulfillment room. */
export function beginHelpFade(play: PlayState): PlayState {
  if (!play.kids.some((kid) => kid.helpPhase === "stay")) return play;
  return { ...play, kids: play.kids.map((kid) => (kid.helpPhase === "stay" ? { ...kid, helpPhase: "fade" as const } : kid)) };
}

/** Post-Help fade finished (or reload mid-sequence): kid is back at their fixed Living Room spot. */
export function finishHelpReturn(play: PlayState): PlayState {
  if (!play.kids.some((kid) => kid.helpPhase)) return play;
  return {
    ...play,
    kids: play.kids.map((kid) =>
      kid.helpPhase
        ? // Tucked-in kids stay asleep in the Bedroom until morning; everyone else returns to the Living Room.
          { ...kid, helpPhase: undefined, room: (kid.asleep ? "bedroom" : "living") as RoomId }
        : kid,
    ),
  };
}

/** Start the slow fade of an escorted kid in a wrong room (need stays active). */
export function beginWrongRoomFade(play: PlayState, kidId: string): PlayState {
  return {
    ...play,
    kids: play.kids.map((kid) =>
      kid.id === kidId && kid.need && !kid.helpPhase && (kid.room ?? "living") !== "living" ? { ...kid, wrongFade: true } : kid,
    ),
  };
}

/** Wrong-room fade finished (or reload mid-fade): kid is back in the Living Room, need unchanged. */
export function finishWrongRoomFade(play: PlayState): PlayState {
  if (!play.kids.some((kid) => kid.wrongFade)) return play;
  return {
    ...play,
    kids: play.kids.map((kid) => (kid.wrongFade ? { ...kid, wrongFade: undefined, room: "living" as RoomId } : kid)),
  };
}

export function fulfillNeed(play: PlayState, kidId: string): PlayState {
  const kids = play.kids.map((kid) => {
    if (kid.id !== kidId || !kid.need) return kid;
    // Every daytime need fulfilled via Help sends the kid back to their fixed Living Room spot.
    // Sleep keeps asleep=true so the 11 PM bedtime check still counts it as done.
    // The kid stays in the fulfillment room with Aelia for 3s, then fades out; daytime needs return to the
    // Living Room, while a tucked-in kid stays asleep in bed in the Bedroom until the next morning.
    if (kid.need === "sleep") return { ...kid, need: null, asleep: true, sleepFailed: false, helpPhase: "stay" as const };
    return { ...scheduleNeed({ ...kid, daytimeFailed: false }, play.minutes), helpPhase: "stay" as const };
  });
  const fulfilled = play.kids.some((kid) => kid.id === kidId && kid.need);
  return {
    ...play,
    kids,
    stars: fulfilled ? Math.min(5, play.stars + 1) : play.stars,
  };
}

export function applyStarLoss(play: PlayState, amount: number): PlayState {
  if (amount <= 0) return play;
  return { ...play, stars: Math.max(0, play.stars - amount) };
}

function evaluateNine(play: PlayState): PlayState {
  if (play.ninePmDone) return play;
  let lost = 0;
  const kids = play.kids.map((kid) => {
    if (kid.asleep) return kid;
    const failed = kid.need !== null && kid.need !== "sleep" && kid.need !== "home";
    if (failed) lost += 1;
    return {
      ...kid,
      need: "sleep" as const,
      daytimeFailed: failed || kid.daytimeFailed,
      asleep: false,
    };
  });
  return applyStarLoss({ ...play, kids, ninePmDone: true }, lost);
}

function evaluateEleven(play: PlayState): PlayState {
  if (play.elevenPmDone) return play;
  let lost = 0;
  const kids = play.kids.map((kid) => {
    if (kid.asleep || kid.need !== "sleep") return kid;
    lost += 1;
    return { ...kid, sleepFailed: true };
  });
  return applyStarLoss({ ...play, kids, elevenPmDone: true }, lost);
}

function maybeArrive(play: PlayState): PlayState {
  if (!DAY_ARRIVAL_KID[play.day]) return play;
  let next = play;
  let at = arrivalMinute(next.day, next.arrivalMinuteToday);
  if (at === null) {
    at = rollArrivalMinute(next.day);
    next = { ...next, arrivalMinuteToday: at };
  }
  if (at === null || next.minutes < at) return next;
  return spawnArrival(next);
}

function maybeNeeds(play: PlayState): PlayState {
  // From 8:00 PM no new daytime needs are created; needs already active stay until the 9:00 PM check.
  if (play.minutes >= EIGHT_PM) return play;
  let changed = false;
  const kids = play.kids.map((kid) => {
    if (kid.asleep || kid.need || play.minutes < kid.nextNeedAt) return kid;
    changed = true;
    const need = DAYTIME_NEEDS[Math.floor(Math.random() * DAYTIME_NEEDS.length)];
    return { ...kid, need };
  });
  return changed ? { ...play, kids } : play;
}

export function advancePlay(play: PlayState, deltaMinutes: number): PlayState {
  if (deltaMinutes <= 0 || play.dayComplete) return play;
  let next = { ...play, minutes: Math.min(MIDNIGHT, play.minutes + deltaMinutes) };
  next = maybeArrive(next);
  next = maybeNeeds(next);
  if (next.minutes >= NINE_PM) next = evaluateNine(next);
  if (next.minutes >= ELEVEN_PM) next = evaluateEleven(next);
  if (next.minutes >= MIDNIGHT) {
    next = { ...next, minutes: MIDNIGHT, dayComplete: true };
    // Neither accepted nor rejected by midnight: same outcome as Reject.
    if (next.waitingKid) next = expireWaitingKid(next);
  }
  return next;
}

export function setPlayHour(play: PlayState, hour: number): PlayState {
  const target = Math.max(DAY_START, Math.min(MIDNIGHT, Math.round(hour * 60)));
  if (target <= play.minutes) {
    return { ...play, minutes: target, dayComplete: target >= MIDNIGHT };
  }
  return advancePlay(play, target - play.minutes);
}

export function beginNextDay(play: PlayState): PlayState {
  const day = play.day + 1;
  return {
    ...play,
    day,
    minutes: DAY_START,
    level: day,
    kids: play.kids.map((kid) => ({
      ...scheduleNeed({ ...kid, daytimeFailed: false, sleepFailed: false }, DAY_START),
      room: "living" as RoomId,
      settling: false,
      helpPhase: undefined,
      wrongFade: undefined,
    })),
    waitingKid: null,
    arrivalResolvedToday: false,
    arrivalMinuteToday: rollArrivalMinute(day),
    ninePmDone: false,
    elevenPmDone: false,
    dayComplete: false,
    levelGlowUntil: 0,
  };
}

export function resetRun(letterDone = true): PlayState {
  return { ...defaultPlay(), letterDone };
}
