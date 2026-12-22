/**
 * 60 FPS, 4-direction walking sprite sheets for the 10 playable avatars.
 *
 * Each avatar/direction has 72 frames (60 fps, 1.2 s per two-step cycle), packed into two
 * WebP sheets of 36 frames each (6 columns x 6 rows, 280x528 px cells => 1680x3168 sheets,
 * safely under iPad Safari's 4096 px texture limit). Frames are cropped from the original
 * 480x640 renders at native resolution (crop origin 100,76), so the character stays crisp.
 *
 * Alignment with the existing standing art (public/chars/char_XX.png):
 * - scale: the standing height of the walk art (top of head to the ground line y=584) is
 *   matched to the standing height of the avatar's own char_XX.png, relative to the walker height.
 * - feet: the ground line y=584 sits exactly where the soles of char_XX.png sit.
 * - horizontal: the walk frames' centre line x=240 sits on the walker's centre line.
 */

export type WalkDir = "down" | "up" | "left" | "right";
export const WALK_DIRS: WalkDir[] = ["down", "up", "left", "right"];

export const WALK_FRAMES = 72;
export const WALK_FPS = 60;
export const SHEET_COLS = 6;
export const SHEET_ROWS = 6;
export const FRAMES_PER_SHEET = SHEET_COLS * SHEET_ROWS;
export const CELL_W = 280;
export const CELL_H = 528;
const CROP_X0 = 100;
const CROP_Y0 = 76;
const GROUND_Y = 584;
const ANCHOR_X = 240;

/** Anchor point inside a cell, as a fraction of the cell size. */
export const ANCHOR_FX = (ANCHOR_X - CROP_X0) / CELL_W;
export const ANCHOR_FY = (GROUND_Y - CROP_Y0) / CELL_H;

type AvatarWalkMeta = {
  /** char_XX.png natural size. */
  imgW: number;
  imgH: number;
  /** Transparent padding below the soles in char_XX.png, px. */
  footPad: number;
  /** Sprite pixels per source pixel, as a fraction of the walker height. */
  scale: number;
};

const META: Record<number, AvatarWalkMeta> = {
  1: { imgW: 333, imgH: 1169, footPad: 12, scale: 0.001991 },
  2: { imgW: 346, imgH: 1153, footPad: 12, scale: 0.002002 },
  3: { imgW: 352, imgH: 1181, footPad: 11, scale: 0.002039 },
  4: { imgW: 436, imgH: 1191, footPad: 12, scale: 0.002033 },
  5: { imgW: 330, imgH: 1135, footPad: 12, scale: 0.001998 },
  6: { imgW: 334, imgH: 1212, footPad: 12, scale: 0.002029 },
  7: { imgW: 319, imgH: 1195, footPad: 12, scale: 0.001996 },
  8: { imgW: 345, imgH: 1167, footPad: 12, scale: 0.001991 },
  9: { imgW: 350, imgH: 1186, footPad: 12, scale: 0.002 },
  10: { imgW: 354, imgH: 1233, footPad: 12, scale: 0.002022 },
};

/** Clean standing pose per direction (side views use the feet-together passing pose). */
export const IDLE_FRAME: Record<WalkDir, number> = { down: 0, up: 0, left: 53, right: 53 };

export function walkMeta(id: number): AvatarWalkMeta {
  return META[id] ?? META[1];
}

export function walkSheetSrc(id: number, dir: WalkDir, sheet: number): string {
  const safe = Math.min(10, Math.max(1, id));
  return `./chars/walk/walk_${String(safe).padStart(2, "0")}_${dir}_${sheet}.webp`;
}

const decoded = new Map<string, Promise<HTMLImageElement>>();

function decodeSheet(src: string): Promise<HTMLImageElement> {
  let pending = decoded.get(src);
  if (!pending) {
    pending = new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        if (typeof image.decode === "function") {
          image.decode().then(() => resolve(image), () => resolve(image));
        } else {
          resolve(image);
        }
      };
      image.onerror = () => {
        decoded.delete(src);
        reject(new Error(`Could not load ${src}`));
      };
      image.src = src;
    });
    decoded.set(src, pending);
  }
  return pending;
}

/** Loads and decodes all 8 sheets (4 directions x 2) of one avatar before it is shown walking. */
export function preloadWalkSheets(id: number): Promise<void> {
  const jobs: Promise<HTMLImageElement>[] = [];
  for (const dir of WALK_DIRS) {
    for (let sheet = 0; sheet < 2; sheet += 1) jobs.push(decodeSheet(walkSheetSrc(id, dir, sheet)));
  }
  return Promise.all(jobs).then(() => undefined);
}
