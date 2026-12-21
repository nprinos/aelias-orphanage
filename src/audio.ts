import type { SettingsState } from "./types";

const LOOP_PAD = 0.03;
const TRACK_URL = "./audio/morning-theme.mp3";

let settings: SettingsState = { soundOn: true, volume: 0.7 };
let context: AudioContext | null = null;
let buffer: AudioBuffer | null = null;
let gain: GainNode | null = null;
let source: AudioBufferSourceNode | null = null;
let fallback: HTMLAudioElement | null = null;
let decodePromise: Promise<void> | null = null;
let usingFallback = false;

function targetGain(): number {
  return settings.soundOn ? settings.volume : 0;
}

function applyGain(): void {
  const level = targetGain();
  if (gain && context) {
    gain.gain.setTargetAtTime(level, context.currentTime, 0.01);
  }
  if (fallback) {
    fallback.volume = level;
    fallback.muted = level <= 0;
  }
}

function ensureContext(): AudioContext {
  if (!context) {
    const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) throw new Error("Web Audio unavailable");
    context = new Ctor();
  }
  if (!gain) {
    gain = context.createGain();
    gain.gain.value = targetGain();
    gain.connect(context.destination);
  }
  return context;
}

async function decodeTrack(): Promise<void> {
  if (buffer) return;
  if (!decodePromise) {
    decodePromise = (async () => {
      const ctx = ensureContext();
      const response = await fetch(TRACK_URL);
      if (!response.ok) throw new Error("Could not load music");
      const data = await response.arrayBuffer();
      buffer = await ctx.decodeAudioData(data.slice(0));
    })().catch((error) => {
      decodePromise = null;
      throw error;
    });
  }
  await decodePromise;
}

function startSource(): void {
  if (!context || !buffer || !gain || source) return;
  const node = context.createBufferSource();
  node.buffer = buffer;
  node.loop = true;
  node.loopStart = LOOP_PAD;
  node.loopEnd = Math.max(LOOP_PAD + 0.05, buffer.duration - LOOP_PAD);
  node.connect(gain);
  node.start(0);
  source = node;
}

function fallbackElement(): HTMLAudioElement {
  if (!fallback) {
    fallback = new Audio(TRACK_URL);
    fallback.loop = true;
    fallback.preload = "auto";
    fallback.setAttribute("playsinline", "true");
  }
  return fallback;
}

async function startFallback(): Promise<void> {
  usingFallback = true;
  const element = fallbackElement();
  applyGain();
  await element.play();
}

export function configureAudio(next: SettingsState): void {
  settings = next;
  applyGain();
}

export function isAudioPlaying(): boolean {
  if (usingFallback) return !!fallback && !fallback.paused;
  return !!source && context?.state === "running";
}

export async function tryStartAudio(): Promise<void> {
  applyGain();
  try {
    const ctx = ensureContext();
    await decodeTrack();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    if (ctx.state === "running") {
      startSource();
      applyGain();
      return;
    }
  } catch {
    /* Fall through to the audio element when Web Audio cannot start. */
  }

  if (!settings.soundOn) return;
  try {
    await startFallback();
  } catch {
    /* Autoplay can stay blocked until the first gesture. */
  }
}

export function unlockAudioFromGesture(): void {
  void tryStartAudio();
}

// ---- Sound effects via the shared, gesture-unlocked Web Audio context ----
// iPad/iOS Safari silently blocks `new Audio().play()` when it is not started from a user
// gesture (e.g. the doorbell fired by the game clock). Buffers played through an AudioContext
// that was resumed on the first tap keep working from timers.
const sfxBuffers = new Map<string, Promise<AudioBuffer | null>>();
let sfxUnlocked = false;

function loadSfxBuffer(src: string): Promise<AudioBuffer | null> {
  let pending = sfxBuffers.get(src);
  if (!pending) {
    pending = (async () => {
      try {
        const ctx = ensureContext();
        const response = await fetch(src);
        if (!response.ok) return null;
        const data = await response.arrayBuffer();
        return await ctx.decodeAudioData(data.slice(0));
      } catch {
        return null;
      }
    })();
    sfxBuffers.set(src, pending);
  }
  return pending;
}

/** Call from a user gesture: resume the context and decode the given effects ahead of time. */
export function unlockSfx(sources: string[]): void {
  try {
    const ctx = ensureContext();
    if (ctx.state !== "running") {
      void ctx.resume().then(() => {
        if (ctx.state === "running") sfxUnlocked = true;
      }).catch(() => undefined);
    } else {
      sfxUnlocked = true;
    }
    // Playing a silent 1-sample buffer inside the gesture helps older iOS unlock audio.
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const node = ctx.createBufferSource();
      node.buffer = silent;
      node.connect(ctx.destination);
      node.start(0);
    } catch {
      /* ignore */
    }
    sources.forEach((src) => void loadSfxBuffer(src));
  } catch {
    /* Web Audio unavailable: HTMLAudio fallback is used. */
  }
}

export function sfxContextState(): string {
  return context ? context.state : "none";
}

function playElementFallback(src: string, volume: number): void {
  try {
    const audio = new Audio(src);
    audio.volume = volume;
    void audio.play().catch(() => undefined);
  } catch {
    /* ignore */
  }
}

/** Play a sound effect respecting the Sound toggle and Volume slider. Resolves to how it played. */
export async function playEffect(
  src: string,
  s: SettingsState,
  gainScale = 1,
): Promise<"webaudio" | "element" | "muted"> {
  if (!s.soundOn || s.volume <= 0) return "muted";
  const volume = Math.min(1, Math.max(0, s.volume)) * Math.min(1, Math.max(0, gainScale));
  try {
    const ctx = ensureContext();
    if (ctx.state !== "running") {
      try {
        await ctx.resume();
      } catch {
        /* ignore */
      }
    }
    const buffer = await loadSfxBuffer(src);
    if (buffer && ctx.state === "running") {
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      const g = ctx.createGain();
      g.gain.value = volume;
      node.connect(g);
      g.connect(ctx.destination);
      node.start(0);
      void sfxUnlocked;
      return "webaudio";
    }
  } catch {
    /* fall through */
  }
  playElementFallback(src, volume);
  return "element";
}
