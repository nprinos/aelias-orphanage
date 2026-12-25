import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import HelpSparkles from "./HelpSparkles";
import type { RoomLighting } from "./roomLighting";
import { CoverMap } from "./walkable";
import { useWidePhone } from "./widePhone";

/**
 * Check-in Entrance frame Easter egg.
 * Tapping the small picture frame on the shelf, just right of the white plant pot, 20 times fades the
 * screen to Niko's family photo, framed in the same Baby-Sitters Club storybook style, with Day /
 * Afternoon / Night lighting that follows the in-game clock exactly like the 7 rooms.
 */
export const EASTER_DAY_SRC = "./rooms/easter/day.webp";
export const EASTER_AFTERNOON_SRC = "./rooms/easter/afternoon.webp";
export const EASTER_NIGHT_SRC = "./rooms/easter/night.webp";
/** 100% untouched original family photo (1200x1600), drawn on top of all 3 lighting layers. */
export const EASTER_PHOTO_SRC = "./rooms/easter/family_photo.jpg";
export const EASTER_EGG_SOURCES = [EASTER_DAY_SRC, EASTER_AFTERNOON_SRC, EASTER_NIGHT_SRC, EASTER_PHOTO_SRC];
export const WIDE_EASTER_DAY_SRC = "./rooms/wide/easter/day.webp";
export const WIDE_EASTER_AFTERNOON_SRC = "./rooms/wide/easter/afternoon.webp";
export const WIDE_EASTER_NIGHT_SRC = "./rooms/wide/easter/night.webp";
export function easterEggSources(wide = false): string[] {
  return wide
    ? [WIDE_EASTER_DAY_SRC, WIDE_EASTER_AFTERNOON_SRC, WIDE_EASTER_NIGHT_SRC, EASTER_PHOTO_SRC]
    : EASTER_EGG_SOURCES;
}

// Easter egg art: 1920x1080; photo window px (700, 163)-(1233, 874) = 533x711 (exact 3:4, no crop).
const ART_W = 1920;
const ART_H = 1080;
const PHOTO = { x: 700, y: 163, w: 533, h: 711 };
// Wide 2.17:1 Easter egg art: 1280x589; photo window px (498, 89)-(788, 476) = 291x388 (exact 3:4, no crop).
const WIDE_ART_W = 1280;
const WIDE_ART_H = 589;
const WIDE_PHOTO = { x: 498, y: 89, w: 291, h: 388 };

// Entrance art public/rooms/checkin.png is 1280x720. Generous tap area around the shelf frame:
// px (838, 4)-(926, 78) (the frame itself is px (853, 17)-(910, 67)).
const ENTRANCE_W = 1280;
const ENTRANCE_H = 720;
const FRAME_TAP = { x0: 838 / ENTRANCE_W, y0: 4 / ENTRANCE_H, x1: 926 / ENTRANCE_W, y1: 78 / ENTRANCE_H };
// Wide Entrance art public/rooms/wide/checkin.webp is 1280x589. Frame is px (811, 33)-(857, 74).
const WIDE_ENTRANCE_W = 1280;
const WIDE_ENTRANCE_H = 589;
const WIDE_FRAME_TAP = { x0: 799 / WIDE_ENTRANCE_W, y0: 23 / WIDE_ENTRANCE_H, x1: 869 / WIDE_ENTRANCE_W, y1: 84 / WIDE_ENTRANCE_H };

export const EASTER_FADE_MS = 700;

/** Photo shade colours (multiply): Day untouched, Aft Medium, Night Balanced. */
const PHOTO_SHADE_DAY = [255, 255, 255] as const;
const PHOTO_SHADE_AFTERNOON = [217, 199, 173] as const;
const PHOTO_SHADE_NIGHT = [143, 148, 184] as const;

/** Multiply tint for the family photo from roomLightingAt: mix Day -> Afternoon by lighting.afternoon,
 *  then mix that result -> Night by lighting.night (afternoon stays 1 during 8-9 PM, so no dip back to Day). */
export function photoShadeAt(lighting: RoomLighting): string {
  const a = Math.max(0, Math.min(1, lighting.afternoon));
  const n = Math.max(0, Math.min(1, lighting.night));
  const rgb = PHOTO_SHADE_DAY.map((day, i) => {
    const aft = day + (PHOTO_SHADE_AFTERNOON[i] - day) * a;
    return Math.round(aft + (PHOTO_SHADE_NIGHT[i] - aft) * n);
  });
  return "rgb(" + rgb.join(", ") + ")";
}

/** Invisible tap target over the Entrance shelf frame, mapped with the same object-fit: cover math
 *  (CoverMap) as the room art, so it sits on the frame on 16:9 desktop and 4:3 iPad alike. */
export function EntranceFrameHotspot({
  stageRef,
  wide,
  onTap,
}: {
  stageRef: RefObject<HTMLDivElement | null>;
  wide?: boolean;
  onTap: () => void;
}) {
  const wideHook = useWidePhone();
  const isWide = wide ?? wideHook;
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const tap = isWide ? WIDE_FRAME_TAP : FRAME_TAP;
      const cover = new CoverMap(
        rect.width,
        rect.height,
        isWide ? WIDE_ENTRANCE_W : ENTRANCE_W,
        isWide ? WIDE_ENTRANCE_H : ENTRANCE_H,
      );
      const [x0, y0] = cover.toStage(tap.x0, tap.y0);
      const [x1, y1] = cover.toStage(tap.x1, tap.y1);
      setBox({
        left: x0 * rect.width,
        top: y0 * rect.height,
        width: (x1 - x0) * rect.width,
        height: (y1 - y0) * rect.height,
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [stageRef, isWide]);
  if (!box) return null;
  return (
    <div
      className="entrance-frame-hotspot"
      data-easter-hotspot="entrance-frame"
      aria-hidden="true"
      style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
      onPointerDown={(event) => {
        // Never let Aelia walk toward the shelf when the frame is tapped.
        event.stopPropagation();
        event.preventDefault();
        onTap();
      }}
    />
  );
}

type EasterEggProps = {
  phase: "in" | "open" | "out";
  lighting: RoomLighting;
  sparkleToken: number;
  wide?: boolean;
  onTap: () => void;
  onFadedIn: () => void;
  onFadedOut: () => void;
};

export default function EasterEgg({ phase, lighting, sparkleToken, wide, onTap, onFadedIn, onFadedOut }: EasterEggProps) {
  const wideHook = useWidePhone();
  const isWide = wide ?? wideHook;
  const artW = isWide ? WIDE_ART_W : ART_W;
  const artH = isWide ? WIDE_ART_H : ART_H;
  const photo = isWide ? WIDE_PHOTO : PHOTO;
  const daySrc = isWide ? WIDE_EASTER_DAY_SRC : EASTER_DAY_SRC;
  const afternoonSrc = isWide ? WIDE_EASTER_AFTERNOON_SRC : EASTER_AFTERNOON_SRC;
  const nightSrc = isWide ? WIDE_EASTER_NIGHT_SRC : EASTER_NIGHT_SRC;
  const [shown, setShown] = useState(false);
  const [sparklesDone, setSparklesDone] = useState(false);
  useEffect(() => {
    // Two frames at opacity 0 so the 700 ms fade-in transition always runs.
    let second = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => setShown(true));
    });
    return () => {
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
    };
  }, []);
  const fadedOutRef = useRef(onFadedOut);
  fadedOutRef.current = onFadedOut;
  useEffect(() => {
    if (phase !== "out") return;
    setShown(false);
    // Fallback in case transitionend is missed (the parent re-renders every frame, so use a ref).
    const timer = window.setTimeout(() => fadedOutRef.current(), EASTER_FADE_MS + 60);
    return () => window.clearTimeout(timer);
  }, [phase]);
  useEffect(() => {
    if (!sparkleToken) return;
    setSparklesDone(false);
    const timer = window.setTimeout(() => setSparklesDone(true), 3000);
    return () => window.clearTimeout(timer);
  }, [sparkleToken]);
  const fadedInRef = useRef(onFadedIn);
  fadedInRef.current = onFadedIn;
  return (
    <div
      className={"easter-egg" + (shown ? " is-shown" : "")}
      data-easter-egg={phase}
      onPointerDown={(event) => {
        event.stopPropagation();
        onTap();
      }}
      onTransitionEnd={(event) => {
        if (event.target !== event.currentTarget || event.propertyName !== "opacity") return;
        if (phase === "in" && shown) fadedInRef.current();
        if (phase === "out" && !shown) onFadedOut();
      }}
    >
      <div className="easter-egg-canvas">
        {/* Same lighting stack as the rooms: Day underneath, Option 2-matched Afternoon faded in 5-6 PM,
            Night faded in 8-9 PM (opacity only, from roomLightingAt). The photo is identical in all 3. */}
        <img className="easter-egg-bg" src={daySrc} alt="" draggable={false} />
        <img
          className="easter-egg-bg easter-egg-light"
          src={afternoonSrc}
          style={{ opacity: lighting.afternoon }}
          alt=""
          draggable={false}
        />
        <img
          className="easter-egg-bg easter-egg-light"
          src={nightSrc}
          style={{ opacity: lighting.night }}
          alt=""
          draggable={false}
        />
        {/* Photo window: the untouched photo plus one multiply shade that follows roomLightingAt
            (Day white, Afternoon rgb(217,199,173) 6-8 PM, Night rgb(143,148,184) 9 PM-midnight).
            The wrap isolates the multiply so it only tints the photo, never the wood frame. */}
        <div
          className="easter-egg-photo-wrap"
          style={{
            left: (photo.x / artW) * 100 + "%",
            top: (photo.y / artH) * 100 + "%",
            width: (photo.w / artW) * 100 + "%",
            height: (photo.h / artH) * 100 + "%",
          }}
        >
          <img className="easter-egg-photo" src={EASTER_PHOTO_SRC} alt="" draggable={false} />
          <div className="easter-egg-photo-shade" style={{ backgroundColor: photoShadeAt(lighting) }} />
        </div>
      </div>
      {sparkleToken && !sparklesDone ? <HelpSparkles key={sparkleToken} /> : null}
    </div>
  );
}
