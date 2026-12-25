import { useEffect, useState } from "react";

/**
 * Wide landscape phone detection (aspect ratio >= 1.95:1 in landscape).
 * Strictly excludes iPad 4:3 (1.33), iPad Air/Pro (1.43), and standard 16:9 (1.78),
 * while matching wide landscape iPhones (e.g. 956x440 = 2.17, 932x430 = 2.17, 844x390 = 2.16).
 * Mirrors CSS `@media (orientation: landscape) and (min-aspect-ratio: 195/100)`.
 */
export const WIDE_ASPECT_THRESHOLD = 1.95;

export function isWidePhoneViewport(
  w = typeof window !== "undefined" ? window.innerWidth : 0,
  h = typeof window !== "undefined" ? window.innerHeight : 0,
): boolean {
  return w > h && h > 0 && w / h >= WIDE_ASPECT_THRESHOLD;
}

/**
 * Horizontal scale of the original 16:9 room frame centered inside the 1280x589 (2.17:1) wide art:
 * (1280 * 589 / 720) / 1280 = 589 / 720 ~= 0.818056.
 */
export const WIDE_CENTER_16_9_SCALE = 589 / 720;

export function toWideCenteredX(origX: number): number {
  return 0.5 + (origX - 0.5) * WIDE_CENTER_16_9_SCALE;
}

export function useWidePhone(): boolean {
  const [wide, setWide] = useState<boolean>(() => isWidePhoneViewport());
  useEffect(() => {
    const update = () => setWide(isWidePhoneViewport());
    update();
    window.addEventListener("resize", update);
    const mq =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(orientation: landscape) and (min-aspect-ratio: 195/100)")
        : null;
    mq?.addEventListener?.("change", update);
    return () => {
      window.removeEventListener("resize", update);
      mq?.removeEventListener?.("change", update);
    };
  }, []);
  return wide;
}
