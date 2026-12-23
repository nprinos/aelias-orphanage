import type { RoomId } from "./types";

export type NeedType = "home" | "hungry" | "play" | "bathroom" | "story" | "sleep";

export type Personality = "happy" | "shy" | "curious" | "playful" | "calm";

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

export const KID_PROFILES: KidProfile[] = [LUCY_PROFILE];

/** Room where each need can be helped. "home" has no room yet (its follow-up comes later). */
export const NEED_ROOM: Partial<Record<NeedType, RoomId>> = {
  hungry: "kitchen",
  play: "playroom",
  bathroom: "bathroom",
  story: "library",
  sleep: "bedroom",
};

/** Fixed Living Room spot (x, feet y) for each kid; index fallback for future kids. */
export const LIVING_SPOTS: Record<string, number> = { lucy: 0.68 };
export const CHECKIN_SPOT = 0.62;

export function livingSpotX(kidId: string, index: number): number {
  return LIVING_SPOTS[kidId] ?? Math.min(0.86, 0.58 + index * 0.1);
}

/** Fixed spot for a kid in a need-fulfillment room. */
export function fulfillmentSpotX(index: number): number {
  return Math.min(0.84, 0.64 + index * 0.08);
}

export const DAYTIME_NEEDS: NeedType[] = ["hungry", "play", "bathroom", "story"];

/** Every newly accepted kid starts with this preset need. */
export const ARRIVAL_NEED: NeedType = "home";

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
    ninePmDone: false,
    elevenPmDone: false,
    dayComplete: false,
    letterDone: false,
    levelGlowUntil: 0,
    excludedKidIds: [],
  };
}

export function arrivalMinute(day: number): number | null {
  if (day < 1 || day > 10 || day === 4 || day === 8) return null;
  return day === 1 ? 7 * 60 + 30 : 10 * 60;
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
  if (play.kids.some((kid) => kid.id === LUCY_PROFILE.id)) return play;
  if ((play.excludedKidIds ?? []).includes(LUCY_PROFILE.id)) return play;
  return { ...play, waitingKid: LUCY_PROFILE, nextKidIndex: 1 };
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
  const at = arrivalMinute(play.day);
  if (at === null || play.minutes < at) return play;
  return spawnArrival(play);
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
    ninePmDone: false,
    elevenPmDone: false,
    dayComplete: false,
    levelGlowUntil: 0,
  };
}

export function resetRun(letterDone = true): PlayState {
  return { ...defaultPlay(), letterDone };
}
