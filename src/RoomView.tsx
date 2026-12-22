import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import AnalogClock from "./AnalogClock";
import AvatarHud from "./AvatarHud";
import KidDialogue from "./KidDialogue";
import WrongRoomNotice from "./WrongRoomNotice";
import KidForm from "./KidForm";
import NeedBubble from "./NeedBubble";
import OrphanageMap from "./OrphanageMap";
import {
  ARRIVAL_NEED,
  CHECKIN_SPOT,
  LUCY_SPRITE,
  NEED_ROOM,
  fulfillmentSpotX,
  livingSpotX,
  type KidProfile,
  type KidState,
  type NeedType,
} from "./game";
import { kidIdleLine, kidLine } from "./kidDialogue";
import { playKidLaugh, playSfx } from "./sfx";
import { characterSrc, roomSrc, type RoomId, type SettingsState } from "./types";
import { afternoonSrc, nightSrc, roomLightingAt, type RoomLighting } from "./roomLighting";
import { WalkArea, zoneFor, type Pt } from "./walkable";
import {
  ANCHOR_FX,
  ANCHOR_FY,
  CELL_H,
  CELL_W,
  FRAMES_PER_SHEET,
  IDLE_FRAME,
  SHEET_COLS,
  SHEET_ROWS,
  WALK_DIRS,
  WALK_FPS,
  WALK_FRAMES,
  preloadWalkSheets,
  walkMeta,
  walkSheetSrc,
  type WalkDir,
} from "./walkSprites";

type Pose = {
  x: number;
  y: number;
  facing: 1 | -1;
};


const SLEEP_BEDROOM_SRC = "./assets/v4/images/lucy_sleep_3.jpg";

/**
 * Room background with clock-driven lighting: the Day art underneath, the Option 2 Afternoon art
 * faded in by opacity from 5 to 6 PM, and the Option 2 Night art faded in by opacity from 8 to 9 PM.
 * Opacity only (GPU-composited), re-rendered every animation frame with the fractional game clock,
 * so the one-game-hour fades are smooth at 60 FPS and a room switch mid-fade shows the exact current blend.
 * The bedroom sleep artwork (shown while kids sleep) keeps its existing look and gets no lighting layers.
 */
function RoomBackdrop({
  room,
  sleepArt,
  lighting,
  className,
  animKey,
  onAnimationEnd,
}: {
  room: RoomId;
  sleepArt: boolean;
  lighting: RoomLighting;
  className?: string;
  animKey?: number;
  onAnimationEnd?: () => void;
}) {
  return (
    <div
      key={animKey}
      className={"room-bg-stack" + (className ? " " + className : "")}
      data-room={room}
      onAnimationEnd={onAnimationEnd}
    >
      <img className="room-bg" src={sleepArt ? SLEEP_BEDROOM_SRC : roomSrc(room)} alt="" draggable={false} />
      {sleepArt ? null : (
        <>
          <img
            className="room-bg room-light room-light-afternoon"
            src={afternoonSrc(room)}
            style={{ opacity: lighting.afternoon }}
            alt=""
            draggable={false}
          />
          <img
            className="room-bg room-light room-light-night"
            src={nightSrc(room)}
            style={{ opacity: lighting.night }}
            alt=""
            draggable={false}
          />
        </>
      )}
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

function keepClearOfChrome(stage: HTMLDivElement | null, x: number, y: number): number {
  if (!stage) return x;
  const walker = stage.querySelector(".room-walker");
  if (!(walker instanceof HTMLElement)) return x;
  const stageBox = stage.getBoundingClientRect();
  const walkerBox = walker.getBoundingClientRect();
  if (stageBox.width <= 0 || walkerBox.width <= 0) return x;
  const half = walkerBox.width / 2;
  const feet = y * stageBox.height;
  const top = feet - walkerBox.height;
  const gap = 8;
  const overlapsY = (box: DOMRect) => top < box.bottom - stageBox.top && feet > box.top - stageBox.top;

  let next = x;
  const hud = stage.querySelector(".avatar-hud");
  if (hud instanceof HTMLElement) {
    const box = hud.getBoundingClientRect();
    if (overlapsY(box)) {
      next = Math.max(next, (box.right - stageBox.left + half + gap) / stageBox.width);
    }
  }
  const gear = stage.querySelector(".room-gear");
  if (gear instanceof HTMLElement) {
    const box = gear.getBoundingClientRect();
    if (overlapsY(box)) {
      next = Math.max(next, (box.right - stageBox.left + half + gap) / stageBox.width);
    }
  }
  for (const selector of [".analog-clock", ".map-button"]) {
    const control = stage.querySelector(selector);
    if (!(control instanceof HTMLElement)) continue;
    const box = control.getBoundingClientRect();
    if (!overlapsY(box)) continue;
    next = Math.min(next, (box.left - stageBox.left - half - gap) / stageBox.width);
  }
  return next;
}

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
  const areaRef = useRef<{ key: string; area: WalkArea } | null>(null);
  const keysRef = useRef({ left: false, right: false, up: false, down: false });
  const [renderPose, setRenderPose] = useState(pose);
  const [walking, setWalking] = useState(false);
  const walkingRef = useRef(false);
  // 4-direction 60 FPS walk sprites: driven directly on the DOM from the movement rAF loop.
  const spriteBoxRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sheetsReadyRef = useRef(0);
  const [sheetsReadyId, setSheetsReadyId] = useState(0);
  const walkDirRef = useRef<WalkDir>(pose.facing === -1 ? "left" : "down");
  const walkClockRef = useRef(0);
  const shownFrameRef = useRef("");
  const characterIdRef = useRef(characterId);
  characterIdRef.current = characterId;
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


  // Leaving the room (Settings → Back to Title → New Game) must close Settings and the map
  // so they are not still open when the player returns to the Living Room.
  useEffect(() => {
    if (interactive) return;
    setSettingsOpen(false);
    setMapOpen(false);
    setFormOpen(false);
    setSpeech(null);
  }, [interactive]);

  const wasInteractive = useRef(false);
  const roomSeen = useRef(room);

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
    if (roomSeen.current === room) return;
    roomSeen.current = room;
    const spawn = { x: 0.42, y: 0.86, facing: 1 as const };
    poseRef.current = spawn;
    setRenderPose(spawn);
    targetRef.current = null;
    pathRef.current = [];
    onPoseChange(spawn);
  }, [room, onPoseChange]);

  useEffect(() => {
    if (room === shownRoom) return;
    fadeKey.current += 1;
    setFadeToken(fadeKey.current);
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

  // Preload + decode the selected avatar's 8 walk sheets (4 directions x 2) before showing them,
  // so the first step never flashes or shows a blank frame.
  useEffect(() => {
    let cancelled = false;
    setSheetsReadyId(0);
    sheetsReadyRef.current = 0;
    shownFrameRef.current = "";
    preloadWalkSheets(characterId)
      .then(() => {
        if (cancelled) return;
        sheetsReadyRef.current = characterId;
        shownFrameRef.current = "";
        setSheetsReadyId(characterId);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [characterId]);

  const sleepingRef = useRef(false);
  sleepingRef.current = room === "bedroom" && kids.some((kid) => kid.asleep && kid.room === "bedroom");

  const getArea = (): WalkArea | null => {
    const stage = stageRef.current;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const key = room + "|" + sleepingRef.current + "|" + Math.round(rect.width) + "|" + Math.round(rect.height);
    if (!areaRef.current || areaRef.current.key !== key) {
      areaRef.current = { key, area: new WalkArea(zoneFor(room, sleepingRef.current), rect.width, rect.height) };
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
      const before = poseRef.current;
      const keys = keysRef.current;
      let dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      let dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (dx !== 0 || dy !== 0) {
        targetRef.current = null;
        pathRef.current = [];
      }
      let current = poseRef.current;
      const clearedX = keepClearOfChrome(stageRef.current, current.x, current.y);
      if (Math.abs(clearedX - current.x) > 0.001) {
        current = { ...current, x: clearedX };
        poseRef.current = current;
        setRenderPose(current);
      }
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
        const cleared = keepClearOfChrome(stageRef.current, nx, ny);
        if (area && !area.stageWalkable(cleared, ny)) {
          pathRef.current = [];
          targetRef.current = null;
        } else {
          nx = cleared;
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
      // Facing direction from the actual displacement this frame (dominant axis only, 4 directions).
      const movedX = (poseRef.current.x - before.x) * sw;
      const movedY = (poseRef.current.y - before.y) * sh;
      const moved = walkingRef.current && Math.hypot(movedX, movedY) > 0.05;
      if (moved) {
        const ax = Math.abs(movedX);
        const ay = Math.abs(movedY);
        const wasHorizontal = walkDirRef.current === "left" || walkDirRef.current === "right";
        // Small hysteresis so near-diagonal paths do not flicker between two directions.
        const horizontal = wasHorizontal ? ax * 1.2 >= ay : ax > ay * 1.2;
        walkDirRef.current = horizontal ? (movedX < 0 ? "left" : "right") : movedY < 0 ? "up" : "down";
        walkClockRef.current += dt;
      }
      paintWalkSprite(moved);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [interactive, mapOpen, settingsOpen, formOpen, onPoseChange]);

  const paintWalkSprite = (moving: boolean) => {
    const id = characterIdRef.current;
    if (sheetsReadyRef.current !== id) return;
    const dir = walkDirRef.current;
    const dirIndex = WALK_DIRS.indexOf(dir);
    // Cycle starts on the standing pose of the current direction, then advances one frame per 1/60 s.
    const frame = moving
      ? (IDLE_FRAME[dir] + Math.floor(walkClockRef.current * WALK_FPS + 1e-6)) % WALK_FRAMES
      : IDLE_FRAME[dir];
    if (!moving) walkClockRef.current = 0;
    const sheet = Math.floor(frame / FRAMES_PER_SHEET);
    const local = frame % FRAMES_PER_SHEET;
    const key = `${id}|${dir}|${frame}`;
    if (key === shownFrameRef.current) return;
    shownFrameRef.current = key;
    const active = dirIndex * 2 + sheet;
    const col = local % SHEET_COLS;
    const row = Math.floor(local / SHEET_COLS);
    const position = `${(col / (SHEET_COLS - 1)) * 100}% ${(row / (SHEET_ROWS - 1)) * 100}%`;
    layerRefs.current.forEach((layer, index) => {
      if (!layer) return;
      if (index === active) {
        layer.style.backgroundPosition = position;
        layer.style.opacity = "1";
      } else if (layer.style.opacity !== "0") {
        layer.style.opacity = "0";
      }
    });
    const box = spriteBoxRef.current;
    if (box) {
      box.dataset.dir = dir;
      box.dataset.frame = String(frame);
    }
  };

  // Paint the standing pose as soon as the sprite layers are mounted (no blank first frame).
  useLayoutEffect(() => {
    shownFrameRef.current = "";
    paintWalkSprite(walkingRef.current);
  }, [sheetsReadyId, characterId]);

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
    const goal: Pt = [keepClearOfChrome(stage, x, y), y];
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
      .filter((kid) => (kid.room ?? "living") === room)
      .map((kid) => ({ ...kid, waiting: false as const, leaving: false, arriving: false })),
  ];

  const kidSpotX = (kid: { id: string; waiting: boolean; room?: RoomId }, index: number): number => {
    if (kid.waiting || kid.room === "checkin") return CHECKIN_SPOT;
    if ((kid.room ?? "living") === "living") return livingSpotX(kid.id, index);
    return fulfillmentSpotX(index);
  };

  // Tapping a kid (never the thought bubble) opens the Option 4 dialogue, never with a Help button.
  const talkToKid = (kid: KidProfile & { id: string; waiting: boolean; need: NeedType | null; asleep: boolean }) => {
    if (kid.waiting) {
      openSpeech({ kidId: kid.id, text: kidLine(kid, ARRIVAL_NEED), canHelp: false });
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

  const sleeping = room === "bedroom" && kids.some((kid) => kid.asleep && kid.room === "bedroom");
  const lighting = roomLightingAt(minutes);

  return (
    <div className="room-screen" ref={stageRef} onPointerDown={walkToPointer}>
      <RoomBackdrop
        room={shownRoom}
        sleepArt={sleeping && shownRoom === "bedroom"}
        lighting={lighting}
      />
      {fadingRoom ? (
        <RoomBackdrop
          room={fadingRoom}
          sleepArt={fadingRoom === "bedroom" && kids.some((kid) => kid.asleep)}
          lighting={lighting}
          className="room-bg-fade"
          animKey={fadeToken}
          onAnimationEnd={() => setFadingRoom(null)}
        />
      ) : null}
      {sleeping ? <div className="sleep-wash" aria-hidden="true" /> : null}
      {sparkleToken ? <HelpSparkles key={sparkleToken} /> : null}
      {/* Position via a full-stage anchor moved with a GPU-composited transform (percentages of the stage),
          instead of per-frame left/top layout, so walking renders smoothly at the display's 60 FPS. */}
      <div
        className="room-walker-anchor"
        style={{ transform: `translate3d(${renderPose.x * 100}%, ${renderPose.y * 100}%, 0)` }}
        aria-hidden="true"
      >
        <div
          className={`room-walker ${walking ? "is-walking" : ""} ${room === "bedroom" ? "is-bedroom" : ""}`}
          style={{
            left: 0,
            top: 0,
            transform: sheetsReadyId === characterId ? "translate(-50%, -100%)" : `translate(-50%, -100%) scaleX(${renderPose.facing})`,
            aspectRatio: `${walkMeta(characterId).imgW} / ${walkMeta(characterId).imgH}`,
          }}
        >
          <img
            src={characterSrc(characterId)}
            alt=""
            draggable={false}
            style={sheetsReadyId === characterId ? { visibility: "hidden" } : undefined}
          />
          {sheetsReadyId === characterId ? (
            <div
              className="room-walk-anchor"
              ref={spriteBoxRef}
              data-avatar={characterId}
              style={{
                height: `${CELL_H * walkMeta(characterId).scale * 100}%`,
                aspectRatio: `${CELL_W} / ${CELL_H}`,
                bottom: `${(walkMeta(characterId).footPad / walkMeta(characterId).imgH) * 100}%`,
                transform: `translate(${-ANCHOR_FX * 100}%, ${(1 - ANCHOR_FY) * 100}%)`,
              }}
            >
            <div className="room-walk-sprite">
              {WALK_DIRS.flatMap((dir) =>
                [0, 1].map((sheet) => {
                  const index = WALK_DIRS.indexOf(dir) * 2 + sheet;
                  return (
                    <div
                      key={`${characterId}-${dir}-${sheet}`}
                      ref={(el) => {
                        layerRefs.current[index] = el;
                      }}
                      className="room-walk-layer"
                      data-sheet={`${dir}-${sheet}`}
                      style={{ backgroundImage: `url("${walkSheetSrc(characterId, dir, sheet)}")`, opacity: 0 }}
                    />
                  );
                }),
              )}
            </div>
            </div>
          ) : null}
        </div>
      </div>

      {visibleKids.map((kid, index) => {
        const left = kidSpotX(kid, index);
        const fadeClass = kid.leaving || kid.helpPhase === "fade" || kid.wrongFade
          ? " is-leaving-slow"
          : kid.settling
            ? " is-settling"
            : kid.arriving
              ? " is-arriving-in"
              : "";
        return (
          <div
            key={kid.id}
            className={`kid-actor ${room === "bedroom" ? "is-bedroom" : ""}${fadeClass}`}
            data-kid={kid.id}
            data-kid-room={kid.room ?? "living"}
            style={{ left: `${left * 100}%`, top: "86%" }}
            onPointerDown={(event) => event.stopPropagation()}
          >
            {kid.need && !kid.leaving && !kid.helpPhase && !kid.wrongFade ? (
              (() => {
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

const SPARKLES = [
  { x: 50, y: 40, size: 64, delay: 0, tone: "gold" },
  { x: 30, y: 26, size: 52, delay: 0.12, tone: "gold" },
  { x: 70, y: 24, size: 56, delay: 0.06, tone: "gold" },
  { x: 18, y: 46, size: 44, delay: 0.24, tone: "pink" },
  { x: 82, y: 44, size: 46, delay: 0.18, tone: "pink" },
  { x: 38, y: 58, size: 42, delay: 0.3, tone: "gold" },
  { x: 62, y: 60, size: 44, delay: 0.27, tone: "lilac" },
  { x: 24, y: 14, size: 36, delay: 0.36, tone: "lilac" },
  { x: 76, y: 12, size: 38, delay: 0.33, tone: "pink" },
  { x: 12, y: 68, size: 34, delay: 0.42, tone: "gold" },
  { x: 88, y: 66, size: 36, delay: 0.4, tone: "gold" },
  { x: 44, y: 16, size: 34, delay: 0.45, tone: "pink" },
  { x: 57, y: 72, size: 32, delay: 0.48, tone: "gold" },
];

/** Bright celebratory hand-drawn golden/pastel sparkles shown only after Help is clicked in the fulfillment room (3s). */
function HelpSparkles() {
  return (
    <div className="help-sparkles" aria-hidden="true" data-sparkles="help">
      {SPARKLES.map((sp, i) => (
        <svg
          key={i}
          className={"help-sparkle tone-" + sp.tone}
          viewBox="0 0 40 40"
          style={{ left: "" + sp.x + "%", top: "" + sp.y + "%", width: sp.size, height: sp.size, animationDelay: "" + sp.delay + "s" }}
        >
          <path
            d="M20 3 C21.5 13, 24 17.5, 37 20 C24 22.5, 21.5 27, 20 37 C18.5 27, 16 22.5, 3 20 C16 17.5, 18.5 13, 20 3 Z"
            fill="currentColor"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  );
}
