import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import AnalogClock from "./AnalogClock";
import HelpSparkles from "./HelpSparkles";
import AvatarHud from "./AvatarHud";
import KidDialogue from "./KidDialogue";
import WrongRoomNotice from "./WrongRoomNotice";
import KidForm from "./KidForm";
import NeedBubble from "./NeedBubble";
import OrphanageMap from "./OrphanageMap";
import {
  ARRIVAL_NEED,
  CHECKIN_SPOT,
  ELEVEN_THIRTY_PM,
  LUCY_SPRITE,
  NEED_ROOM,
  fulfillmentSpotX,
  livingSpot,
  type KidProfile,
  type KidState,
  type NeedType,
} from "./game";
import { kidIdleLine, kidLine, kidMissedBedtimeLine } from "./kidLines";
import { playKidLaugh, playSfx } from "./sfx";
import { characterRoomSrc, roomSrc, type RoomId, type SettingsState } from "./types";
import { afternoonSrc, nightSrc, roomLightingAt, type RoomLighting } from "./roomLighting";
import { WalkArea, zoneFor, type Pt } from "./walkable";
import EasterEgg, { easterEggSources, EntranceFrameHotspot } from "./EasterEgg";
import { isWidePhoneViewport, toWideCenteredX, useWidePhone } from "./widePhone";

type Pose = {
  x: number;
  y: number;
  facing: 1 | -1;
};


/** Night Bedroom with n tucked-in kids asleep in bed (0 = the empty night Bedroom). */
export function nightBedroomSrc(count: number, wide = false): string {
  const n = Math.max(0, Math.min(8, Math.round(count)));
  if (n === 0) return nightSrc("bedroom", wide);
  return wide ? `./rooms/wide/night/bedroom_${n}.webp` : `./rooms/night/bedroom_${n}.webp`;
}

/**
 * Room background with clock-driven lighting: the Day art underneath, the Option 2 Afternoon art
 * faded in by opacity from 5 to 6 PM, and the Option 2 Night art faded in by opacity from 8 to 9 PM.
 * Opacity only (GPU-composited), re-rendered every animation frame with the fractional game clock,
 * so the one-game-hour fades are smooth at 60 FPS and a room switch mid-fade shows the exact current blend.
 * Night Bedroom: the night layer shows bedroom_${n}.webp for the n kids tucked in. While a tucked-in kid
 * fades out after Help, bedCrossfadeTo (> 0) adds the next filled image on top, fading 0 -> 1 over the
 * same 1.6 s ease-in-out as the kid's fade-out (both images preloaded, so there is never a flash).
 */
function RoomBackdrop({
  room,
  lighting,
  wide = false,
  bedCount = 0,
  bedCrossfadeTo = 0,
  className,
  animKey,
  onAnimationEnd,
}: {
  room: RoomId;
  lighting: RoomLighting;
  wide?: boolean;
  bedCount?: number;
  bedCrossfadeTo?: number;
  className?: string;
  animKey?: number;
  onAnimationEnd?: () => void;
}) {
  const bedroom = room === "bedroom";
  return (
    <div
      key={animKey}
      className={"room-bg-stack" + (className ? " " + className : "")}
      data-room={room}
      data-wide={wide ? "true" : undefined}
      data-bed-count={bedroom ? bedCount : undefined}
      onAnimationEnd={onAnimationEnd}
    >
      <img className="room-bg" src={roomSrc(room, wide)} alt="" draggable={false} />
      <img
        className="room-bg room-light room-light-afternoon"
        src={afternoonSrc(room, wide)}
        style={{ opacity: lighting.afternoon }}
        alt=""
        draggable={false}
      />
      <img
        className="room-bg room-light room-light-night"
        src={bedroom ? nightBedroomSrc(bedCount, wide) : nightSrc(room, wide)}
        style={{ opacity: lighting.night }}
        alt=""
        draggable={false}
        data-night-src={bedroom ? nightBedroomSrc(bedCount, wide) : undefined}
      />
      {bedroom && bedCrossfadeTo > bedCount ? (
        <img
          key={"bed-fade-" + bedCrossfadeTo}
          className="room-bg room-light room-light-night bedroom-bed-crossfade"
          src={nightBedroomSrc(bedCrossfadeTo, wide)}
          alt=""
          draggable={false}
          data-night-src={nightBedroomSrc(bedCrossfadeTo, wide)}
        />
      ) : null}
    </div>
  );
}

type RoomViewProps = {
  room: RoomId;
  characterId: number;
  level: number;
  stars: number;
  pose: Pose;
  interactive: boolean;
  settings: SettingsState;
  minutes: number;
  kids: KidState[];
  waitingKid: KidProfile | null;
  arrivalAlert: boolean;
  illuminated: boolean;
  starFlash: boolean;
  onPoseChange: (pose: Pose) => void;
  onRoomChange: (room: RoomId) => void;
  onSettingsChange: (settings: SettingsState) => void;
  onBackToTitle: () => void;
  onModalChange: (open: boolean) => void;
  onAcceptKid: () => void;
  onRejectKid: () => void;
  onFulfillNeed: (kidId: string) => void;
  onWrongRoomDismiss: (kidId: string) => void;
  onWrongRoomPenalty: () => void;
  onTravelToNeed: (kidId: string, room: RoomId) => void;
};

const WALK_SPEED = 0.28;

/** Living Room fade-in after a completed need (same 1.6 s as the post-Help fade-out). */
const LIVING_RETURN_FADE_MS = 1600;

export default function RoomView({
  room,
  characterId,
  level,
  stars,
  pose,
  interactive,
  settings,
  minutes,
  kids,
  waitingKid,
  arrivalAlert,
  illuminated,
  starFlash,
  onPoseChange,
  onRoomChange,
  onSettingsChange,
  onBackToTitle,
  onModalChange,
  onAcceptKid,
  onRejectKid,
  onFulfillNeed,
  onWrongRoomDismiss,
  onWrongRoomPenalty,
  onTravelToNeed,
}: RoomViewProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const poseRef = useRef(pose);
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  const pathRef = useRef<Pt[]>([]);
  const widePhone = useWidePhone();
  const areaRef = useRef<{ key: string; area: WalkArea } | null>(null);
  const keysRef = useRef({ left: false, right: false, up: false, down: false });
  const [renderPose, setRenderPose] = useState(pose);
  const [walking, setWalking] = useState(false);
  const walkingRef = useRef(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [speech, setSpeech] = useState<{ kidId: string; text: string; canHelp: boolean } | null>(null);
  const openSpeech = (next: { kidId: string; text: string; canHelp: boolean } | null) => {
    setSpeech(next);
  };
  const [shownRoom, setShownRoom] = useState(room);
  const [fadingRoom, setFadingRoom] = useState<RoomId | null>(null);
  const fadeKey = useRef(0);
  const [fadeToken, setFadeToken] = useState(0);
  const [sparkleToken, setSparkleToken] = useState(0);
  // Map-choice need travel: the kid being escorted via the Orphanage Map (pending pick or already escorted).
  const [escortKidId, setEscortKidId] = useState<string | null>(null);
  const [wrongRoomMsg, setWrongRoomMsg] = useState<string | null>(null);
  // Entrance frame Easter egg: "closed" -> "in" (fade-in) -> "open" -> "out" (fade-out) -> "closed".
  const [eggPhase, setEggPhase] = useState<"closed" | "in" | "open" | "out">("closed");
  const [eggSparkleToken, setEggSparkleToken] = useState(0);
  const eggTapsRef = useRef(0);
  const eggOpenedAtRef = useRef(0);
  useEffect(() => {
    if (!escortKidId) return;
    const escorted = kids.find((kid) => kid.id === escortKidId);
    if (!escorted || !escorted.need) setEscortKidId(null);
  }, [kids, escortKidId]);
  useEffect(() => {
    if (!interactive) {
      setEscortKidId(null);
      setWrongRoomMsg(null);
    }
  }, [interactive]);
  // Rejected or midnight-expired waiting kid: kept on screen briefly for the slow fade-out.
  const [leavingKid, setLeavingKid] = useState<KidProfile | null>(null);
  const prevWaitingRef = useRef<KidProfile | null>(waitingKid);
  const kidsRef = useRef(kids);
  kidsRef.current = kids;

  useEffect(() => {
    const prev = prevWaitingRef.current;
    prevWaitingRef.current = waitingKid;
    if (!prev || waitingKid) return;
    // Accepted kids stay in the kids list (settling in check-in); otherwise the kid was rejected or missed.
    if (kidsRef.current.some((kid) => kid.id === prev.id)) return;
    setLeavingKid(prev);
    const timer = window.setTimeout(() => setLeavingKid(null), 1700);
    return () => window.clearTimeout(timer);
  }, [waitingKid]);

  // Living Room return fade-in: after a kid's post-Help fade-out (1.6s) finishes, the kid is moved back to
  // the Living Room. Instead of popping in, they fade in there (same 1.6s ease-in-out as the fade-out).
  // Detected from the helpPhase -> cleared transition, so it only ever applies to a completed need.
  // The fade-in runs on the wall clock (performance.now()): its start time is recorded the moment the kid
  // is back in the Living Room, whichever room the player is in. If the player only enters the Living Room
  // later, the kid is drawn at the progress already reached (negative animation-delay), or fully visible
  // straight away once 1.6 s have passed, so the fade-in never waits for the player to come back.
  const helpPhaseSeen = useRef(new Map<string, KidState["helpPhase"]>());
  const minutesSeen = useRef(minutes);
  const [livingFadeIn, setLivingFadeIn] = useState<Record<string, number>>({});
  useEffect(() => {
    const seen = helpPhaseSeen.current;
    // Morning / new day (clock jumps back): kids wake up in the Living Room, which is not a need return.
    const newDay = minutes < minutesSeen.current;
    minutesSeen.current = minutes;
    const returned: string[] = [];
    const present = new Set<string>();
    for (const kid of kids) {
      present.add(kid.id);
      const before = seen.get(kid.id);
      seen.set(kid.id, kid.helpPhase);
      if (!newDay && before && !kid.helpPhase && !kid.asleep && (kid.room ?? "living") === "living") returned.push(kid.id);
    }
    for (const id of [...seen.keys()]) if (!present.has(id)) seen.delete(id);
    const now = performance.now();
    setLivingFadeIn((prev) => {
      let next = prev;
      if (newDay && Object.keys(prev).length) next = {};
      for (const id of Object.keys(next)) {
        const kid = kids.find((item) => item.id === id);
        // Drop the start time once the 1.6 s fade-in has run out (it can never re-trigger), or if the kid
        // left the Living Room again (escorted to a need) before the fade-in finished.
        if (!kid || (kid.room ?? "living") !== "living" || now - next[id] >= LIVING_RETURN_FADE_MS) {
          if (next === prev) next = { ...prev };
          delete next[id];
        }
      }
      if (returned.length) {
        if (next === prev) next = { ...prev };
        for (const id of returned) next[id] = now;
      }
      return next;
    });
  }, [kids, minutes]);
  // Expire the start times on the wall clock even if nothing else re-renders meanwhile.
  useEffect(() => {
    const starts = Object.values(livingFadeIn);
    if (!starts.length) return;
    const now = performance.now();
    const wait = Math.max(0, Math.min(...starts) + LIVING_RETURN_FADE_MS - now);
    const timer = window.setTimeout(() => {
      const t = performance.now();
      setLivingFadeIn((prev) => {
        const kept = Object.entries(prev).filter(([, started]) => t - started < LIVING_RETURN_FADE_MS);
        return kept.length === Object.keys(prev).length ? prev : Object.fromEntries(kept);
      });
    }, wait + 20);
    return () => window.clearTimeout(timer);
  }, [livingFadeIn]);
  const finishLivingFadeIn = (kidId: string) => {
    setLivingFadeIn((prev) => {
      if (prev[kidId] === undefined) return prev;
      const next = { ...prev };
      delete next[kidId];
      return next;
    });
  };
  // Stable callback ref (called once when the kid element is mounted): start the 1.6 s fade-in at the
  // wall-clock progress already reached, before the first paint, so there is no flash of full opacity.
  const livingFadeInRef = useRef(livingFadeIn);
  livingFadeInRef.current = livingFadeIn;
  const bindLivingReturnFade = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const started = livingFadeInRef.current[node.dataset.kid ?? ""];
    if (started === undefined) return;
    const elapsed = Math.max(0, performance.now() - started);
    node.style.animationDelay = String(-Math.min(elapsed, LIVING_RETURN_FADE_MS)) + "ms";
  }, []);


  // Leaving the room (Settings → Back to Title → New Game) must close Settings and the map
  // so they are not still open when the player returns to the Living Room.
  // The Entrance Easter egg photo is closed too, so it never stays open over the midnight-to-morning
  // transition or the next morning's Living Room.
  useEffect(() => {
    if (interactive) return;
    setEggPhase("closed");
    setEggSparkleToken(0);
    eggTapsRef.current = 0;
    setSettingsOpen(false);
    setMapOpen(false);
    setFormOpen(false);
    setSpeech(null);
  }, [interactive]);

  const wasInteractive = useRef(false);
  const roomSeen = useRef(room);
  // Midnight-to-morning: while the room is not interactive (night overlay up), the saved pose only changes
  // when morning resets the player to the Living Room spawn (0.42, 0.86). Apply that reset to the drawn
  // walker immediately, while the night overlay is still fully opaque, instead of waiting until the room
  // becomes interactive again (after the 1.4 s morning crossfade), which made the character stand at its
  // midnight spot through the reveal and then jump to the spawn.
  const poseWhileIdle = useRef(pose);

  useEffect(() => {
    if (interactive && !wasInteractive.current) {
      poseRef.current = pose;
      setRenderPose(pose);
      targetRef.current = null;
      pathRef.current = [];
    }
    wasInteractive.current = interactive;
  }, [interactive, pose]);

  useEffect(() => {
    const prev = poseWhileIdle.current;
    poseWhileIdle.current = pose;
    if (interactive) return;
    if (prev.x === pose.x && prev.y === pose.y && prev.facing === pose.facing) return;
    poseRef.current = pose;
    setRenderPose(pose);
    targetRef.current = null;
    pathRef.current = [];
  }, [interactive, pose]);

  useEffect(() => {
    if (roomSeen.current === room) return;
    roomSeen.current = room;
    const spawn = { x: 0.42, y: 0.86, facing: 1 as const };
    poseRef.current = spawn;
    setRenderPose(spawn);
    targetRef.current = null;
    pathRef.current = [];
    onPoseChange(spawn);
  }, [room, onPoseChange]);

  // Easter egg tap counter resets whenever the room changes.
  useEffect(() => {
    eggTapsRef.current = 0;
  }, [room]);

  // Gently decode the 3 Easter egg lighting pictures + the photo once the player is in the Entrance,
  // so the 20th tap fades straight into the picture with no flash.
  useEffect(() => {
    if (room !== "checkin") return;
    for (const src of easterEggSources(widePhone)) {
      const image = new Image();
      image.src = src;
      void image.decode?.().catch(() => undefined);
    }
  }, [room]);

  useEffect(() => {
    if (room === shownRoom) return;
    fadeKey.current += 1;
    setFadeToken(fadeKey.current);
    // Every room switch (2026-12-27): the previous room leaves as one composited outgoing scene over 0.5 s.
    setFadingRoom(shownRoom);
    setShownRoom(room);
  }, [room, shownRoom]);

  useEffect(() => {
    if (!fadingRoom) return;
    const timer = window.setTimeout(() => setFadingRoom(null), 500);
    return () => window.clearTimeout(timer);
  }, [fadingRoom, fadeToken]);

  useEffect(() => {
    if (!interactive || mapOpen || settingsOpen || formOpen) {
      keysRef.current = { left: false, right: false, up: false, down: false };
      return;
    }
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "arrowleft" || key === "a") keysRef.current.left = true;
      if (key === "arrowright" || key === "d") keysRef.current.right = true;
      if (key === "arrowup" || key === "w") keysRef.current.up = true;
      if (key === "arrowdown" || key === "s") keysRef.current.down = true;
      if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key) || key.startsWith("arrow")) {
        event.preventDefault();
      }
    };
    const up = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "arrowleft" || key === "a") keysRef.current.left = false;
      if (key === "arrowright" || key === "d") keysRef.current.right = false;
      if (key === "arrowup" || key === "w") keysRef.current.up = false;
      if (key === "arrowdown" || key === "s") keysRef.current.down = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [interactive, mapOpen, settingsOpen, formOpen]);

  useEffect(() => {
    onModalChange(settingsOpen || formOpen);
  }, [settingsOpen, formOpen, onModalChange]);

  const getArea = (): WalkArea | null => {
    const stage = stageRef.current;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const wide = isWidePhoneViewport(rect.width, rect.height);
    const key = room + "|" + (wide ? "w" : "s") + "|" + Math.round(rect.width) + "|" + Math.round(rect.height);
    if (!areaRef.current || areaRef.current.key !== key) {
      areaRef.current = { key, area: new WalkArea(zoneFor(room, wide), rect.width, rect.height) };
    }
    return areaRef.current.area;
  };

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    let saveAt = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const keys = keysRef.current;
      let dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      let dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (dx !== 0 || dy !== 0) {
        targetRef.current = null;
        pathRef.current = [];
      }
      let current = poseRef.current;
      const area = getArea();
      if (area && !area.stageWalkable(current.x, current.y)) {
        const [sx, sy] = area.nearest([current.x, current.y]);
        current = { ...current, x: sx, y: sy };
        poseRef.current = current;
      }
      let stepX = 0;
      let stepY = 0;
      const stageBox = stageRef.current?.getBoundingClientRect();
      const sw = stageBox?.width || 1;
      const sh = stageBox?.height || 1;
      let planned = false;
      if (pathRef.current.length) {
        planned = true;
        let budget = WALK_SPEED * dt * sh;
        while (pathRef.current.length && budget > 0) {
          const wp = pathRef.current[0];
          const vx = (wp[0] - current.x) * sw;
          const vy = (wp[1] - current.y) * sh;
          const dist = Math.hypot(vx, vy);
          if (dist <= budget || dist < 1) {
            stepX += vx;
            stepY += vy;
            budget -= dist;
            current = { ...current, x: wp[0], y: wp[1] };
            pathRef.current.shift();
          } else {
            stepX += (vx / dist) * budget;
            stepY += (vy / dist) * budget;
            current = { ...current, x: current.x + (vx / dist) * (budget / sw), y: current.y + (vy / dist) * (budget / sh) };
            budget = 0;
          }
        }
        if (!pathRef.current.length) targetRef.current = null;
        dx = stepX;
        dy = stepY;
      }
      const moving = dx !== 0 || dy !== 0;
      if (moving && interactive && !mapOpen && !settingsOpen && !formOpen) {
        let nx: number;
        let ny: number;
        if (planned) {
          nx = current.x;
          ny = current.y;
        } else {
          const from = poseRef.current;
          const moved = area
            ? area.move([from.x, from.y], (dx * WALK_SPEED * dt * sh) / sw, dy * WALK_SPEED * dt)
            : ([from.x + dx * WALK_SPEED * dt, from.y + dy * WALK_SPEED * dt] as Pt);
          nx = moved[0];
          ny = moved[1];
        }
        if (area && !area.stageWalkable(nx, ny)) {
          pathRef.current = [];
          targetRef.current = null;
        }
        const next: Pose = {
          x: nx,
          y: ny,
          facing: dx < 0 ? -1 : dx > 0 ? 1 : current.facing,
        };
        poseRef.current = next;
        setRenderPose(next);
        if (!walkingRef.current) {
          walkingRef.current = true;
          setWalking(true);
        }
        if (now - saveAt > 240) {
          saveAt = now;
          onPoseChange(next);
        }
      } else if (walkingRef.current) {
        walkingRef.current = false;
        setWalking(false);
        onPoseChange(poseRef.current);
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [interactive, mapOpen, settingsOpen, formOpen, onPoseChange]);

  const walkToPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || mapOpen || settingsOpen || formOpen) return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const area = getArea();
    if (!area) return;
    const from = poseRef.current;
    const goal: Pt = [x, y];
    const route = area.path([from.x, from.y], goal);
    pathRef.current = route;
    const end = route[route.length - 1] ?? goal;
    targetRef.current = { x: end[0], y: end[1] };
  };

  const chooseRoom = (next: RoomId) => {
    setMapOpen(false);
    const escortId = escortKidId;
    setEscortKidId(null);
    setWrongRoomMsg(null);
    if (escortId) {
      const kid = kids.find((item) => item.id === escortId);
      if (kid && kid.need && !kid.helpPhase) {
        // Choosing the current room (e.g. Living Room while in the Living Room) just closes the map.
        if (next === room) return;
        // Right or wrong room: kid and Aelia crossfade there together. Back in the Living Room the escort ends.
        onTravelToNeed(escortId, next);
        if (next !== "living") setEscortKidId(escortId);
        return;
      }
    }
    if (next !== room) onRoomChange(next);
  };

  // Kids never follow Aelia: each kid is only drawn in the room it is currently fixed in.
  const visibleKids = [
    ...(waitingKid && room === "checkin"
      ? [{ ...waitingKid, waiting: true as const, need: ARRIVAL_NEED, asleep: false, bed: -1, room: "checkin" as RoomId, settling: false, leaving: false, arriving: true, helpPhase: undefined, wrongFade: false }]
      : []),
    ...(leavingKid && !waitingKid && room === "checkin"
      ? [{ ...leavingKid, waiting: true as const, need: null, asleep: false, bed: -1, room: "checkin" as RoomId, settling: false, leaving: true, arriving: false, helpPhase: undefined, wrongFade: false }]
      : []),
    ...kids
      // Tucked-in kids stay asleep in bed for the rest of the night: never drawn standing anywhere once
      // their post-Help fade-out has finished (they wake up in the Living Room next morning).
      .filter((kid) => (kid.room ?? "living") === room && !(kid.asleep && !kid.helpPhase))
      .map((kid) => ({ ...kid, waiting: false as const, leaving: false, arriving: false })),
  ];

  // Depth by feet baseline Y (stage fraction): lower on screen = closer to the camera = drawn on top.
  // Values 1000..2000 stay inside the .room-actors layer (z-index 3), below the HUD (5) and dialogue (7).
  const depthZFor = (feetY: number) => 1000 + Math.round(Math.min(1, Math.max(0, feetY)) * 1000);
  const kidSpot = (kid: { id: string; waiting: boolean; room?: RoomId }, index: number): { x: number; y: number } => {
    if (kid.waiting || kid.room === "checkin") {
      return { x: widePhone ? toWideCenteredX(CHECKIN_SPOT) : CHECKIN_SPOT, y: 0.86 };
    }
    if ((kid.room ?? "living") === "living") {
      const spot = livingSpot(kid.id, index);
      return widePhone ? { x: toWideCenteredX(spot.x), y: spot.y } : spot;
    }
    const fx = fulfillmentSpotX(index);
    return { x: widePhone ? toWideCenteredX(fx) : fx, y: 0.86 };
  };

  // Room-switch kid fades (Niko, 2026-12-27): when the room changes, the kids that were standing in the
  // previous room are kept on screen as a non-interactive "outgoing" copy at their previous spots and fade
  // out over the same 0.5 s ease-in-out as the room crossfade. The kids of the new room stay invisible
  // during that 0.5 s and then fade in (0.45 s ease-in-out) at their exact spots in the new room, so no kid
  // is ever seen at its new need-room position on top of the still-fading previous room.
  type KidFadeSnapshot = {
    id: string;
    x: number;
    y: number;
    bedroom: boolean;
    sprite: string;
    bubble: NeedType | null;
    sad: boolean;
    fadeClass: string;
  };
  const paintedKids = useRef<{ room: RoomId; kids: KidFadeSnapshot[] } | null>(null);
  const outgoingKids = useRef<{ seq: number; kids: KidFadeSnapshot[] } | null>(null);
  const [kidFadeSeq, setKidFadeSeq] = useState(0);
  const roomKidsSnapshot = (forRoom: RoomId): KidFadeSnapshot[] =>
    visibleKids.map((kid, index) => {
      const spot = kidSpot(kid, index);
      const leaving = kid.leaving || kid.helpPhase === "fade" || kid.wrongFade;
      const missedBedtime = !kid.waiting && kid.need === "sleep" && !kid.asleep && minutes >= ELEVEN_THIRTY_PM;
      return {
        id: kid.id,
        x: spot.x,
        y: spot.y,
        bedroom: forRoom === "bedroom",
        sprite: kid.sprite ?? LUCY_SPRITE,
        bubble: kid.need && !leaving ? kid.need : null,
        sad: !!missedBedtime,
        fadeClass: leaving ? " is-leaving-slow" : kid.settling ? " is-settling" : "",
      };
    });
  const roomSwitchedNow = !!paintedKids.current && paintedKids.current.room !== room;
  // Every room switch: keep the previous room's kids (and Aelia) as an outgoing copy, drawn inside the
  // single composited outgoing scene layer together with the previous room's background.
  const outgoingWalker = useRef<{ seq: number; pose: Pose; bedroom: boolean; walking: boolean } | null>(null);
  if (roomSwitchedNow && paintedKids.current) {
    const seq = outgoingKids.current ? outgoingKids.current.seq + 1 : 1;
    outgoingKids.current = { seq, kids: paintedKids.current.kids };
    outgoingWalker.current = { seq, pose: { ...renderPose }, bedroom: paintedKids.current.room === "bedroom", walking };
  }
  // Active from the very first render of the new room (before the effect records the sequence).
  const kidFadeActive = roomSwitchedNow || kidFadeSeq > 0;
  paintedKids.current = { room, kids: roomKidsSnapshot(room) };
  useEffect(() => {
    if (!outgoingKids.current || outgoingKids.current.seq === kidFadeSeq) return;
    setKidFadeSeq(outgoingKids.current.seq);
  });
  useEffect(() => {
    if (!kidFadeSeq) return;
    // 0.5 s composited scene crossfade, plus a small margin.
    const timer = window.setTimeout(() => {
      if (outgoingKids.current && outgoingKids.current.seq === kidFadeSeq) outgoingKids.current = null;
      setKidFadeSeq(0);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [kidFadeSeq]);
  const outgoingSeq = kidFadeActive && outgoingKids.current ? outgoingKids.current.seq : 0;

  // Tapping a kid (never the thought bubble) opens the Option 4 dialogue, never with a Help button.
  const talkToKid = (kid: KidProfile & { id: string; waiting: boolean; need: NeedType | null; asleep: boolean }) => {
    if (kid.waiting) {
      openSpeech({ kidId: kid.id, text: kidLine(kid, ARRIVAL_NEED), canHelp: false });
      return;
    }
    // From 11:30 PM, an accepted kid who is still not tucked in has the sad-face bubble: tapping the kid
    // shows their personality's missed-bedtime line, with no Help button (tapping the bubble does the same).
    if (kid.need === "sleep" && !kid.asleep && minutes >= ELEVEN_THIRTY_PM) {
      openSpeech({ kidId: kid.id, text: kidMissedBedtimeLine(kid), canHelp: false });
      return;
    }
    if (kid.need) {
      // Has a need: a sentence about that need, based on the kid's character.
      openSpeech({ kidId: kid.id, text: kidLine(kid, kid.need), canHelp: false });
      return;
    }
    // No active need: one of 3 preset lines for this kid's character, picked at random.
    openSpeech({ kidId: kid.id, text: kidIdleLine(kid), canHelp: false });
  };

  // A single tap on an accepted kid's need bubble.
  const tapNeedBubble = (kid: KidState) => {
    if (!kid.need || kid.settling) return;
    // Safety guard: from 11:30 PM+ the sad-face bubble never opens the map, Help or the wrong-room notice.
    if (kid.need === "sleep" && !kid.asleep && minutes >= ELEVEN_THIRTY_PM) return;
    const helpRoom = NEED_ROOM[kid.need];
    if (!helpRoom) return;
    openSpeech(null);
    if (room === helpRoom && (kid.room ?? "living") === helpRoom) {
      // Already in the fulfillment room: Option 4 with the Help button.
      setWrongRoomMsg(null);
      openSpeech({ kidId: kid.id, text: kidLine(kid, kid.need), canHelp: true });
      return;
    }
    if (room === "living") {
      // In the Living Room: open the Orphanage Map so the player chooses where to take the kid.
      setEscortKidId(kid.id);
      setMapOpen(true);
      return;
    }
    // Wrong room: Baby-Sitters Club style notice, no Help button. The pop-up appearing costs 1 star.
    // Guard against double taps: only the tap that opens the pop-up deducts, and never while the kid is fading.
    if (wrongRoomMsg || kid.wrongFade || kid.helpPhase) return;
    setWrongRoomMsg(kid.id);
    onWrongRoomPenalty();
  };

  const helpKid = () => {
    if (!speech?.canHelp) return;
    const kid = kids.find((item) => item.id === speech.kidId);
    if (!kid?.need || kid.helpPhase) return;
    // Past 11:30 PM a missed bedtime can no longer be fulfilled (e.g. a Help panel opened just before 11:30).
    if (kid.need === "sleep" && minutes >= ELEVEN_THIRTY_PM) return;
    // 3s wind chimes + 3s celebratory sparkles. The kid stays here with Aelia for 3s, then slowly
    // fades out (1.6s, same as Reject) and returns to the Living Room; Aelia stays in this room.
    playSfx("./audio/wind_chimes.mp3", settings);
    // Subtle gender-matched giggle that blends in with the wind chimes and sparkles.
    playKidLaugh(kid.gender, settings);
    setSparkleToken((token) => token + 1);
    onFulfillNeed(kid.id);
    openSpeech(null);
    window.setTimeout(() => setSparkleToken(0), 3000);
  };

  // Night Bedroom beds: kids fully tucked in (post-Help fade finished) are counted in the background.
  const bedCount = Math.min(8, kids.filter((kid) => kid.asleep && !kid.helpPhase).length);
  // While a tucked-in kid fades out (1.6 s), the next filled-bed image crossfades in with it.
  const bedCrossfadeTo = kids.some((kid) => kid.asleep && kid.helpPhase === "fade") ? Math.min(8, bedCount + 1) : 0;
  const lighting = roomLightingAt(minutes);

  const eggBlocked =
    !interactive || mapOpen || settingsOpen || formOpen || !!speech || !!wrongRoomMsg;
  const tapEntranceFrame = () => {
    if (room !== "checkin" || eggBlocked || eggPhase !== "closed") return;
    eggTapsRef.current += 1;
    if (eggTapsRef.current < 20) return;
    eggTapsRef.current = 0;
    // Same celebration as completing a need: 3 s wind chimes + 3 s sparkles (no kid giggle).
    playSfx("./audio/wind_chimes.mp3", settings);
    eggOpenedAtRef.current = performance.now();
    setEggSparkleToken((token) => token + 1);
    setEggPhase("in");
  };
  const tapEasterEgg = () => {
    if (eggPhase !== "in" && eggPhase !== "open") return;
    // Exit taps are ignored while the wind chimes (3.03 s) are still playing.
    if (performance.now() - eggOpenedAtRef.current < 3050) return;
    setEggPhase("out");
  };

  // Composited 0.5 s crossfade for EVERY room switch (Niko, 2026-12-27: the old smooth half-second
  // transition, but without ghosting). The new room (background + its kids + Aelia) is drawn at full
  // opacity underneath from the very first frame. The previous room's background, its kids and Aelia are
  // wrapped together in ONE outgoing scene layer on top (below the HUD), which fades 1 -> 0 over 0.5 s.
  // Parent opacity flattens the whole old scene into one image first, so old kids never turn
  // semi-transparent over the old room, and new kids never appear late or pop onto the old room.
  // The new room's background follows the room prop in the same render (shownRoom only catches up in an
  // effect, one painted frame later), so the first frame of a switch is already correct.
  const switchPending = room !== shownRoom;
  const backdropRoom = room;
  const outgoingRoom = switchPending ? shownRoom : fadingRoom;
  const outgoingSceneSeq = outgoingSeq;

  return (
    <div className="room-screen" ref={stageRef} onPointerDown={walkToPointer}>
      <RoomBackdrop
        room={backdropRoom}
        lighting={lighting}
        wide={widePhone}
        bedCount={bedCount}
        bedCrossfadeTo={bedCrossfadeTo}
      />

      {sparkleToken ? <HelpSparkles key={sparkleToken} /> : null}
      {room === "checkin" && eggPhase === "closed" && !eggBlocked ? (
        <EntranceFrameHotspot stageRef={stageRef} wide={widePhone} onTap={tapEntranceFrame} />
      ) : null}
      {eggPhase !== "closed" ? (
        <EasterEgg
          phase={eggPhase}
          lighting={lighting}
          sparkleToken={eggSparkleToken}
          wide={widePhone}
          onTap={tapEasterEgg}
          onFadedIn={() => setEggPhase((phase) => (phase === "in" ? "open" : phase))}
          onFadedOut={() => {
            setEggPhase("closed");
            setEggSparkleToken(0);
            eggTapsRef.current = 0;
          }}
        />
      ) : null}
      {/* Front-to-back depth sorting layer: holds Aelia and every kid, so their feet-Y z-index values only
          compete with each other and never rise above the HUD, speech cards or modals. */}
      <div className="room-actors">
      {/* Position via a full-stage anchor moved with a GPU-composited transform (percentages of the stage),
          instead of per-frame left/top layout, so walking renders smoothly at the display's 60 FPS. */}
      <div
        className="room-walker-anchor"
        style={{ transform: `translate3d(${renderPose.x * 100}%, ${renderPose.y * 100}%, 0)`, zIndex: depthZFor(renderPose.y) }}
        aria-hidden="true"
      >
        <div
          className={`room-walker ${walking ? "is-walking" : ""} ${room === "bedroom" ? "is-bedroom" : ""}`}
          style={{
            left: 0,
            top: 0,
            transform: `translate(-50%, -100%) scaleX(${renderPose.facing})`,
          }}
        >
          <img src={characterRoomSrc(characterId)} alt="" draggable={false} />
        </div>
      </div>

      {visibleKids.map((kid, index) => {
        const spot = kidSpot(kid, index);
        const fadeClass = kid.leaving || kid.helpPhase === "fade" || kid.wrongFade
          ? " is-leaving-slow"
          : kid.settling
            ? " is-settling"
            : kid.arriving
              ? " is-arriving-in"
              : !kid.waiting &&
                  room === "living" &&
                  livingFadeIn[kid.id] !== undefined &&
                  performance.now() - livingFadeIn[kid.id] < LIVING_RETURN_FADE_MS
                ? " is-living-return-in"
                : "";
        const depthZ = depthZFor(spot.y);
        return (
          <div
            key={`${room}-${kid.id}`}
            className={`kid-actor ${room === "bedroom" ? "is-bedroom" : ""}${fadeClass}`}
            data-kid={kid.id}
            data-kid-room={kid.room ?? "living"}
            ref={fadeClass === " is-living-return-in" ? bindLivingReturnFade : undefined}
            onAnimationEnd={(event) => {
              // Only this element's own fade-in (never the img's breathing animation bubbling up).
              if (event.target !== event.currentTarget || event.animationName !== "kid-living-return-in") return;
              finishLivingFadeIn(kid.id);
            }}
            style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%`, zIndex: depthZ }}
            onPointerDown={(event) => event.stopPropagation()}
          >
            {kid.need && !kid.leaving && !kid.helpPhase && !kid.wrongFade ? (
              (() => {
                // From 11:30 PM until midnight, an accepted kid who still isn't tucked in shows the sad-face
                // bubble instead of Sleepy. Tapping it opens the same missed-bedtime speech line as tapping the kid.
                const missedBedtime =
                  !kid.waiting && kid.need === "sleep" && !kid.asleep && minutes >= ELEVEN_THIRTY_PM;
                if (missedBedtime) {
                  return (
                    <div
                      className="need-bubble-hit is-tappable is-missed-bedtime"
                      data-kid={kid.id}
                      data-missed-bedtime="true"
                      role="button"
                      aria-label={kid.name + " missed bedtime"}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        // Same text-only missed-bedtime line as tapping the kid; never Help, map, room change or stars.
                        event.stopPropagation();
                        openSpeech({ kidId: kid.id, text: kidMissedBedtimeLine(kid), canHelp: false });
                      }}
                    >
                      <NeedBubble need={kid.need} sad />
                    </div>
                  );
                }
                // Only the home bubble of an arriving kid who is waiting for acceptance opens the Accept/Reject form.
                const opensForm = kid.waiting && kid.need === "home" && !!waitingKid;
                return (
                  <div
                    className={"need-bubble-hit is-tappable" + (opensForm ? " opens-form" : "")}
                    data-kid={kid.id}
                    role="button"
                    aria-label={opensForm ? "Open " + kid.name + "'s arrival form" : kid.name + "'s need"}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      // A simple single tap/click (never a long press). Bubble taps never open the kid's own dialogue.
                      event.stopPropagation();
                      if (opensForm) {
                        openSpeech(null);
                        setFormOpen(true);
                        return;
                      }
                      if (!kid.waiting) tapNeedBubble(kid as unknown as KidState);
                    }}
                  >
                    <NeedBubble need={kid.need} />
                  </div>
                );
              })()
            ) : null}
            <button
              type="button"
              className="kid-body"
              aria-label={kid.waiting ? `${kid.name} is waiting at check-in` : `Talk to ${kid.name}`}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                talkToKid(kid);
              }}
            >
              <img src={kid.sprite ?? LUCY_SPRITE} alt="" draggable={false} />
            </button>
          </div>
        );
      })}
      </div>
      {outgoingRoom && outgoingSceneSeq && outgoingKids.current ? (
        <div
          className="room-scene-outgoing"
          key={"outgoing-scene-" + outgoingSceneSeq}
          data-outgoing-room={outgoingRoom}
          aria-hidden="true"
          onAnimationEnd={(event) => {
            if (event.target !== event.currentTarget) return;
            setFadingRoom(null);
          }}
        >
          <RoomBackdrop
            room={outgoingRoom}
            lighting={lighting}
            wide={widePhone}
            bedCount={bedCount}
            bedCrossfadeTo={bedCrossfadeTo}
          />
          <div className="room-actors room-actors-outgoing">
            {outgoingWalker.current && outgoingWalker.current.seq === outgoingKids.current.seq ? (
              <div
                className="room-walker-anchor"
                style={{
                  transform: "translate3d(" + (outgoingWalker.current.pose.x * 100) + "%, " + (outgoingWalker.current.pose.y * 100) + "%, 0)",
                  zIndex: depthZFor(outgoingWalker.current.pose.y),
                }}
              >
                <div
                  className={"room-walker " + (outgoingWalker.current.walking ? "is-walking" : "") + " " + (outgoingWalker.current.bedroom ? "is-bedroom" : "")}
                  style={{
                    left: 0,
                    top: 0,
                    transform: "translate(-50%, -100%) scaleX(" + outgoingWalker.current.pose.facing + ")",
                  }}
                >
                  <img src={characterRoomSrc(characterId)} alt="" draggable={false} />
                </div>
              </div>
            ) : null}
            {outgoingKids.current.kids.map((kid) => (
              <div
                key={kid.id}
                className={"kid-actor" + (kid.bedroom ? " is-bedroom" : "") + kid.fadeClass}
                data-kid={kid.id}
                data-kid-outgoing="true"
                style={{ left: kid.x * 100 + "%", top: kid.y * 100 + "%", zIndex: depthZFor(kid.y) }}
              >
                {kid.bubble ? (
                  <div className={"need-bubble-hit" + (kid.sad ? " is-missed-bedtime" : "")}>
                    <NeedBubble need={kid.bubble} sad={kid.sad || undefined} />
                  </div>
                ) : null}
                <span className="kid-body">
                  <img src={kid.sprite} alt="" draggable={false} />
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {wrongRoomMsg && !speech && !formOpen && !mapOpen
        ? (() => {
            const kid = kids.find((item) => item.id === wrongRoomMsg);
            if (!kid) return null;
            return (
              <WrongRoomNotice
                key={"wrong-" + kid.id}
                text={`That is not what ${kid.name} needs right now.`}
                onClose={() => {
                  // OK or close: kid slowly fades out here (1.6s, same as Reject) and returns to the
                  // Living Room with the need still active. Aelia stays in this room.
                  setWrongRoomMsg(null);
                  setEscortKidId(null);
                  onWrongRoomDismiss(kid.id);
                }}
              />
            );
          })()
        : null}

      {speech && !formOpen
        ? (() => {
            const speaker =
              kids.find((item) => item.id === speech.kidId) ??
              (waitingKid && waitingKid.id === speech.kidId ? waitingKid : undefined);
            if (!speaker) return null;
            return (
              <KidDialogue
                key={speech.kidId}
                name={speaker.name}
                sprite={speaker.sprite ?? LUCY_SPRITE}
                text={speech.text}
                canHelp={speech.canHelp}
                onHelp={helpKid}
                onClose={() => openSpeech(null)}
              />
            );
          })()
        : null}

      <AvatarHud characterId={characterId} level={level} stars={stars} illuminated={illuminated} starFlash={starFlash} />
      <AnalogClock minutes={minutes} />

      <button
        type="button"
        className="story-btn gear room-gear"
        aria-label="Settings"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => setSettingsOpen(true)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.2 7.2 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 2h-3.8a.5.5 0 0 0-.5.42l-.36 2.54c-.59.24-1.13.55-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.7 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.82 14.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.23.4.32.64.22l2.39-.96c.5.39 1.04.7 1.63.94l.36 2.54c.05.24.26.42.5.42h3.8c.24 0 .45-.18.5-.42l.36-2.54c.59-.24 1.13-.55 1.63-.94l2.39.96c.24.1.51 0 .64-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"
          />
        </svg>
      </button>

      <button
        type="button"
        className={`map-button ${arrivalAlert ? "is-arrival" : ""}`}
        aria-label="Orphanage Map"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => setMapOpen(true)}
      >
        <img src="./map/map_icon_opt2.png" alt="" draggable={false} />
        {arrivalAlert ? (
          <span className="map-notes" aria-hidden="true">
            <span>♪</span>
            <span>♫</span>
            <span>♪</span>
          </span>
        ) : null}
      </button>

      {mapOpen ? (
        <OrphanageMap
          room={room}
          arrivalWaiting={!!waitingKid}
          onClose={() => {
            setMapOpen(false);
            // Closing the map without choosing cancels a pending pick; an already escorted kid stays escorted.
            const escorted = escortKidId ? kids.find((item) => item.id === escortKidId) : undefined;
            if (!escorted || (escorted.room ?? "living") === "living") setEscortKidId(null);
          }}
          onChoose={chooseRoom}
        />
      ) : null}

      {formOpen && waitingKid ? (
        <KidForm
          kid={waitingKid}
          onAccept={() => {
            setFormOpen(false);
            openSpeech(null);
            // Subtle gender-matched giggle as the kid is welcomed in.
            playKidLaugh(waitingKid.gender, settings);
            onAcceptKid();
          }}
          onReject={() => {
            setFormOpen(false);
            openSpeech(null);
            onRejectKid();
          }}
          onClose={() => {
            setFormOpen(false);
          }}
        />
      ) : null}

      {settingsOpen ? (
        <div
          className="modal-backdrop"
          onPointerDown={(event) => {
            event.stopPropagation();
            if (event.target === event.currentTarget) setSettingsOpen(false);
          }}
        >
          <div
            className="story-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-settings-title"
            onPointerDown={(event) => event.stopPropagation()}
          >
            <h2 id="room-settings-title">Settings</h2>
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
            <div className="modal-actions">
              <button type="button" className="story-btn cont" onClick={onBackToTitle}>
                Back to Title
              </button>
              <button type="button" className="story-btn play modal-done" onClick={() => setSettingsOpen(false)}>
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
