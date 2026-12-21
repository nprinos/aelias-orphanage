import type { SettingsState } from "./types";

const LOOP_PAD = 0.03;
// The background music is the original mix split into its two stems (piano + distant morning birds),
// played as two sample-synced loops. Together they reproduce ./audio/morning-theme.mp3 exactly.
const PIANO_URL = "./audio/morning-piano.mp3";
const BIRDS_URL = "./audio/morning-birds.mp3";
/** Game Over: only the piano stem fades to 0 over 5 s; the birds keep playing. */
export const GAMEOVER_PIANO_FADE_S = 5;
const PIANO_RESTORE_S = 0.8;

let settings: SettingsState = { soundOn: true, volume: 0.7 };
let context: AudioContext | null = null;
let pianoBuffer: AudioBuffer | null = null;
let birdsBuffer: AudioBuffer | null = null;
let masterGain: GainNode | null = null;
let pianoGain: GainNode | null = null;
let birdsGain: GainNode | null = null;
let pianoSource: AudioBufferSourceNode | null = null;
let birdsSource: AudioBufferSourceNode | null = null;
let pianoFallback: HTMLAudioElement | null = null;
let birdsFallback: HTMLAudioElement | null = null;
let decodePromise: Promise<void> | null = null;
let usingFallback = false;
let pianoMuted = false; // true while on (or fading into) Game Over
let fallbackFadeTimer: number | null = null;

function targetGain(): number {
  return settings.soundOn ? settings.volume : 0;
}

function pianoLevel(): number {
  return pianoMuted ? 0 : 1;
}

function applyGain(): void {
  const level = targetGain();
  if (masterGain && context) {
    masterGain.gain.setTargetAtTime(level, context.currentTime, 0.01);
  }
  if (pianoFallback) {
    pianoFallback.volume = level * pianoLevel();
    pianoFallback.muted = level * pianoLevel() <= 0;
  }
  if (birdsFallback) {
    birdsFallback.volume = level;
    birdsFallback.muted = level <= 0;
  }
}

function ensureContext(): AudioContext {
  if (!context) {
    const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) throw new Error("Web Audio unavailable");
    context = new Ctor();
  }
  if (!masterGain) {
    masterGain = context.createGain();
    masterGain.gain.value = targetGain();
    masterGain.connect(context.destination);
    pianoGain = context.createGain();
    pianoGain.gain.value = pianoLevel();
    pianoGain.connect(masterGain);
    birdsGain = context.createGain();
    birdsGain.gain.value = 1;
    birdsGain.connect(masterGain);
  }
  return context;
}

async function fetchBuffer(ctx: AudioContext, url: string): Promise<AudioBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not load music");
  const data = await response.arrayBuffer();
  return ctx.decodeAudioData(data.slice(0));
}

async function decodeTrack(): Promise<void> {
  if (pianoBuffer && birdsBuffer) return;
  if (!decodePromise) {
    decodePromise = (async () => {
      const ctx = ensureContext();
      const [piano, birds] = await Promise.all([fetchBuffer(ctx, PIANO_URL), fetchBuffer(ctx, BIRDS_URL)]);
      pianoBuffer = piano;
      birdsBuffer = birds;
    })().catch((error) => {
      decodePromise = null;
      throw error;
    });
  }
  await decodePromise;
}

function makeLoop(ctx: AudioContext, buf: AudioBuffer, dest: AudioNode): AudioBufferSourceNode {
  const node = ctx.createBufferSource();
  node.buffer = buf;
  node.loop = true;
  node.loopStart = LOOP_PAD;
  node.loopEnd = Math.max(LOOP_PAD + 0.05, buf.duration - LOOP_PAD);
  node.connect(dest);
  return node;
}

function startSource(): void {
  if (!context || !pianoBuffer || !birdsBuffer || !pianoGain || !birdsGain || pianoSource || birdsSource) return;
  const piano = makeLoop(context, pianoBuffer, pianoGain);
  const birds = makeLoop(context, birdsBuffer, birdsGain);
  // Start both stems at the exact same audio-clock time so they stay sample-synced.
  const when = context.currentTime + 0.05;
  piano.start(when, 0);
  birds.start(when, 0);
  pianoSource = piano;
  birdsSource = birds;
}

function makeFallback(url: string): HTMLAudioElement {
  const el = new Audio(url);
  el.loop = true;
  el.preload = "auto";
  el.setAttribute("playsinline", "true");
  return el;
}

async function startFallback(): Promise<void> {
  usingFallback = true;
  if (!pianoFallback) pianoFallback = makeFallback(PIANO_URL);
  if (!birdsFallback) birdsFallback = makeFallback(BIRDS_URL);
  applyGain();
  await Promise.all([pianoFallback.play(), birdsFallback.play()]);
}

function rampPiano(to: number, seconds: number): void {
  if (pianoGain && context) {
    const g = pianoGain.gain;
    const now = context.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(to, now + seconds);
  }
  if (pianoFallback) {
    if (fallbackFadeTimer !== null) window.clearInterval(fallbackFadeTimer);
    const start = pianoFallback.volume;
    const target = targetGain() * to;
    const t0 = performance.now();
    fallbackFadeTimer = window.setInterval(() => {
      if (!pianoFallback) return;
      const k = Math.min(1, (performance.now() - t0) / (seconds * 1000));
      const v = start + (target - start) * k;
      pianoFallback.volume = Math.max(0, Math.min(1, v));
      pianoFallback.muted = pianoFallback.volume <= 0;
      if (k >= 1 && fallbackFadeTimer !== null) {
        window.clearInterval(fallbackFadeTimer);
        fallbackFadeTimer = null;
      }
    }, 50);
  }
}

/** Game Over appeared: fade only the piano stem to 0 over 5 s; birds keep their normal level. */
export function fadeOutPianoForGameOver(): void {
  if (pianoMuted) return;
  pianoMuted = true;
  rampPiano(0, GAMEOVER_PIANO_FADE_S);
  logMusic("gameover-piano-fade-start");
}

/** Try Again / New Game / leaving Game Over: bring the piano stem back to its normal level. */
export function restorePiano(): void {
  if (!pianoMuted) return;
  pianoMuted = false;
  rampPiano(1, PIANO_RESTORE_S);
  logMusic("piano-restore");
}

function logMusic(event: string): void {
  if (typeof window === "undefined") return;
  const log = (window.__aeliaMusicLog ??= []);
  log.push({ event, at: Math.round(performance.now()) });
}

declare global {
  interface Window {
    __aeliaMusicLog?: { event: string; at: number }[];
    __aeliaMusicState?: () => unknown;
  }
}

function installDebug(): void {
  if (typeof window === "undefined" || window.__aeliaMusicState) return;
  window.__aeliaMusicState = () => ({
    pianoGain: pianoGain ? +pianoGain.gain.value.toFixed(4) : null,
    birdsGain: birdsGain ? +birdsGain.gain.value.toFixed(4) : null,
    masterGain: masterGain ? +masterGain.gain.value.toFixed(4) : null,
    pianoMuted,
    usingFallback,
    playing: isAudioPlaying(),
    pianoTime: context && pianoSource ? +(context.currentTime).toFixed(3) : null,
    fallbackPianoVolume: pianoFallback ? +pianoFallback.volume.toFixed(4) : null,
    fallbackBirdsVolume: birdsFallback ? +birdsFallback.volume.toFixed(4) : null,
  });
}

export function configureAudio(next: SettingsState): void {
  settings = next;
  applyGain();
}

export function isAudioPlaying(): boolean {
  if (usingFallback) return !!birdsFallback && !birdsFallback.paused;
  return !!pianoSource && !!birdsSource && context?.state === "running";
}

export async function tryStartAudio(): Promise<void> {
  installDebug();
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
  const volume = Math.min(1, Math.max(0, s.volume)) * Math.max(0, gainScale);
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
