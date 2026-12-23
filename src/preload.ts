import { ROOMS } from "./rooms";
import { afternoonSrc, nightSrc } from "./roomLighting";
import { CHARACTER_COUNT, characterSrc, portraitSrc, roomSrc } from "./types";

let preloadPromise: Promise<void> | null = null;

function loadImage(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve();
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

export function preloadGameArt(): Promise<void> {
  if (!preloadPromise) {
    const sources = [
      "./title/title_norays.png",
      // Starry night exterior (frame 1 of the midnight video), decoded before midnight so it never pops.
      "./video/midnight_transition_poster.jpg",
      "./avatar/bg_bedroom.jpg",
      "./map/map_icon_opt2.png",
      "./map/map_expanded_bg.png",
      "./map/pink_pin.png",
      "./assets/v4/images/clock_3.jpg",
      "./assets/v4/images/clock_3_face.png",
      "./assets/v4/images/letter_3.jpg",
      "./assets/v4/images/form_3.jpg",
      "./assets/v4/images/gameover_ext_2.webp",
      "./assets/v4/images/day10_congrats.jpg",
      "./assets/v4/images/lucy_opt3_transparent.png",
      "./assets/v4/images/lucy_sleep_3.jpg",
      ...Array.from({ length: CHARACTER_COUNT }, (_, index) => characterSrc(index + 1)),
      ...Array.from({ length: CHARACTER_COUNT }, (_, index) => portraitSrc(index + 1)),
      ...ROOMS.map((room) => roomSrc(room.id)),
      // Option 2 Afternoon + Night lighting for every room, decoded before play so the clock fades never pop.
      ...ROOMS.map((room) => afternoonSrc(room.id)),
      ...ROOMS.map((room) => nightSrc(room.id)),
    ];
    preloadPromise = Promise.all(sources.map((src) => loadImage(src))).then(() => undefined);
  }
  // Warm the browser cache with the midnight-to-morning video (~10 MB) so it starts on its first frame.
  void fetch("./video/midnight_transition.mp4").catch(() => undefined);
  // Warm the owl sound for the dark starry night.
  void fetch("./audio/night_owl.mp3").catch(() => undefined);
  return preloadPromise;
}
