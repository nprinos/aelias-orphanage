import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import AnalogClock from "./AnalogClock";
import AvatarHud from "./AvatarHud";
import KidDialogue from "./KidDialogue";
import KidForm from "./KidForm";
import NeedBubble from "./NeedBubble";
import OrphanageMap from "./OrphanageMap";
import { ARRIVAL_NEED, LUCY_SPRITE, NEED_ROOM, type KidProfile, type KidState, type NeedType } from "./game";
import { kidLine } from "./kidDialogue";
import { characterSrc, roomSrc, type RoomId, type SettingsState } from "./types";

type Pose = {
  x: number;
  y: number;
  facing: 1 | -1;
};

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
};

const FLOOR_TOP = 0.7;
const FLOOR_BOTTOM = 0.94;
const WALK_SPEED = 0.28;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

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
  return clamp(next, 0.08, 0.92);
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
}: RoomViewProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const poseRef = useRef(pose);
  const targetRef = useRef<{ x: number; y: number } | null>(null);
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
      if (dx !== 0 || dy !== 0) targetRef.current = null;
      let current = poseRef.current;
      const clearedX = keepClearOfChrome(stageRef.current, current.x, current.y);
      if (Math.abs(clearedX - current.x) > 0.001) {
        current = { ...current, x: clearedX };
        poseRef.current = current;
        setRenderPose(current);
      }
      if (targetRef.current) {
        dx = targetRef.current.x - current.x;
        dy = targetRef.current.y - current.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.008) {
          targetRef.current = null;
          dx = 0;
          dy = 0;
        } else {
          dx /= dist;
          dy /= dist;
        }
      }
      const moving = dx !== 0 || dy !== 0;
      if (moving && interactive && !mapOpen && !settingsOpen && !formOpen) {
        const nextY = clamp(current.y + dy * WALK_SPEED * dt, FLOOR_TOP + 0.08, FLOOR_BOTTOM);
        const next: Pose = {
          x: keepClearOfChrome(
            stageRef.current,
            clamp(poseRef.current.x + dx * WALK_SPEED * dt, 0.08, 0.92),
            nextY,
          ),
          y: nextY,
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
    if (y < FLOOR_TOP) return;
    const nextY = clamp(y, FLOOR_TOP + 0.08, FLOOR_BOTTOM);
    targetRef.current = {
      x: keepClearOfChrome(stage, clamp(x, 0.08, 0.92), nextY),
      y: nextY,
    };
  };

  const chooseRoom = (next: RoomId) => {
    setMapOpen(false);
    if (next !== room) onRoomChange(next);
  };

  const visibleKids = [
    ...(waitingKid && room === "checkin" ? [{ ...waitingKid, waiting: true as const, need: ARRIVAL_NEED, asleep: false, bed: -1 }] : []),
    ...kids
      .filter((kid) => (kid.asleep ? room === "bedroom" : true))
      .map((kid) => ({ ...kid, waiting: false as const })),
  ];

  // Tapping a kid (never the thought bubble) opens the Option 4 dialogue with a need x personality line.
  const talkToKid = (kid: KidProfile & { waiting: boolean; need: NeedType | null; asleep: boolean }) => {
    // Arriving (waiting) kids talk too: their need is the preset home need.
    if (kid.waiting) {
      openSpeech({ kidId: kid.id, text: kidLine(kid, ARRIVAL_NEED), canHelp: false });
      return;
    }
    if (kid.asleep) {
      openSpeech({ kidId: kid.id, text: kidLine(kid, null, "asleep"), canHelp: false });
      return;
    }
    const line = kidLine(kid, kid.need);
    const helpRoom = kid.need ? NEED_ROOM[kid.need] : undefined;
    const canHelp = !!helpRoom && room === helpRoom;
    openSpeech({ kidId: kid.id, text: line, canHelp });
  };

  const helpKid = () => {
    if (!speech?.canHelp) return;
    const kid = kids.find((item) => item.id === speech.kidId);
    if (!kid?.need) return;
    onFulfillNeed(kid.id);
    openSpeech({ kidId: kid.id, text: kidLine(kid, null, "thanks"), canHelp: false });
  };

  const sleeping = room === "bedroom" && kids.some((kid) => kid.asleep);

  return (
    <div className="room-screen" ref={stageRef} onPointerDown={walkToPointer}>
      <img className="room-bg" src={sleeping && shownRoom === "bedroom" ? "./assets/v4/images/lucy_sleep_3.jpg" : roomSrc(shownRoom)} alt="" draggable={false} />
      {fadingRoom ? (
        <img
          key={fadeToken}
          className="room-bg room-bg-fade"
          src={fadingRoom === "bedroom" && kids.some((kid) => kid.asleep) ? "./assets/v4/images/lucy_sleep_3.jpg" : roomSrc(fadingRoom)}
          alt=""
          draggable={false}
          onAnimationEnd={() => setFadingRoom(null)}
        />
      ) : null}
      {sleeping ? <div className="sleep-wash" aria-hidden="true" /> : null}
      <div
        className={`room-walker ${walking ? "is-walking" : ""} ${room === "bedroom" ? "is-bedroom" : ""}`}
        style={{
          left: `${renderPose.x * 100}%`,
          top: `${renderPose.y * 100}%`,
          transform: `translate(-50%, -100%) scaleX(${renderPose.facing})`,
        }}
      >
        <img src={characterSrc(characterId)} alt="" draggable={false} />
      </div>

      {visibleKids.map((kid, index) => {
        if (kid.asleep) return null;
        const left = kid.waiting ? 0.62 : Math.min(0.86, renderPose.x + 0.16 + index * 0.08);
        return (
          <div
            key={kid.id}
            className={`kid-actor ${room === "bedroom" ? "is-bedroom" : ""}`}
            style={{ left: `${left * 100}%`, top: "86%" }}
            onPointerDown={(event) => event.stopPropagation()}
          >
            {kid.need ? (
              (() => {
                // Only the home bubble of an arriving kid who is waiting for acceptance opens the Accept/Reject form.
                const opensForm = kid.waiting && kid.need === "home" && !!waitingKid;
                return (
                  <div
                    className={"need-bubble-hit" + (opensForm ? " opens-form" : "")}
                    data-kid={kid.id}
                    role={opensForm ? "button" : undefined}
                    aria-label={opensForm ? "Open " + kid.name + "'s arrival form" : undefined}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      // Bubble taps never open the kid dialogue.
                      event.stopPropagation();
                      if (!opensForm) return;
                      openSpeech(null);
                      setFormOpen(true);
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
          onClose={() => setMapOpen(false)}
          onChoose={chooseRoom}
        />
      ) : null}

      {formOpen && waitingKid ? (
        <KidForm
          kid={waitingKid}
          onAccept={() => {
            setFormOpen(false);
            openSpeech(null);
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
