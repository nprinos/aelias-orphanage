import { KID_PROFILES } from "./game";
import { ROOMS } from "./rooms";
import { afternoonSrc, nightSrc } from "./roomLighting";
import { isWidePhoneViewport } from "./widePhone";
import { CHARACTER_COUNT, characterRoomSrc, portraitSrc, roomSrc } from "./types";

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
    const wide = isWidePhoneViewport();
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
      ...KID_PROFILES.map((kid) => kid.sprite),
      // Night Bedroom with 1..8 kids tucked in, decoded before bedtime so the tuck-in crossfade never flashes.
      ...Array.from({ length: 8 }, (_, index) => (wide ? `./rooms/wide/night/bedroom_${index + 1}.webp` : `./rooms/night/bedroom_${index + 1}.webp`)),
      // Same choice as the room walker: 1x sprite on standard screens, full sprite on Retina.
      ...Array.from({ length: CHARACTER_COUNT }, (_, index) => characterRoomSrc(index + 1)),
      ...Array.from({ length: CHARACTER_COUNT }, (_, index) => portraitSrc(index + 1)),
      ...ROOMS.map((room) => roomSrc(room.id, wide)),
      // Option 2 Afternoon + Night lighting for every room, decoded before play so the clock fades never pop.
      ...ROOMS.map((room) => afternoonSrc(room.id, wide)),
      ...ROOMS.map((room) => nightSrc(room.id, wide)),
    ];
    preloadPromise = Promise.all(sources.map((src) => loadImage(src))).then(() => undefined);
  }
  // Warm the browser cache with the midnight-to-morning video (~10 MB) so it starts on its first frame.
  void fetch("./video/midnight_transition.mp4").catch(() => undefined);
  // Warm the owl sound for the dark starry night.
  void fetch("./audio/night_owl.mp3").catch(() => undefined);
  return preloadPromise;
}
