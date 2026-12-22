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
// Singleton registry of every music loop node / fallback element ever started (shared across module
// instances), so any stray duplicate can be found and stopped.
type MusicRegistry = {
  sources: Set<AudioBufferSourceNode>;
  elements: Set<HTMLAudioElement>;
  pianoStarted: number;
  birdsStarted: number;
  fallbackPianoStarted: number;
  fallbackBirdsStarted: number;
};
const registry: MusicRegistry = ((window as typeof window & { __aeliaMusicRegistry?: MusicRegistry }).__aeliaMusicRegistry ??= {
  sources: new Set(),
  elements: new Set(),
  pianoStarted: 0,
  birdsStarted: 0,
  fallbackPianoStarted: 0,
  fallbackBirdsStarted: 0,
});
let pianoMuted = false; // true while on (or fading into) Game Over
// True while the midnight-to-morning video plays: it carries its own piano/birds soundtrack,
// so both game music stems are held silent to avoid a doubled piano (echo).
let nightVideoHold = false;
let fallbackFadeTimer: number | null = null;
let fallbackFadeUsesRaf = false;
// Bumped whenever the fallback elements are stopped. A fallback play() that was still pending
// (iPad Safari can defer it until the next tap) and resolves later must not start playing.
let fallbackEpoch = 0;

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
    pianoFallback.volume = nightVideoHold ? 0 : level * pianoLevel();
    pianoFallback.muted = nightVideoHold || level * pianoLevel() <= 0;
  }
  if (birdsFallback) {
    birdsFallback.volume = nightVideoHold ? 0 : level;
    birdsFallback.muted = nightVideoHold || level <= 0;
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
  if (!context || !pianoBuffer || !birdsBuffer || !pianoGain || !birdsGain) return;
  // Web Audio is running: the <audio> fallback must never play at the same time (that doubled the
  // piano and sounded like an echo on iPad Safari).
  if (usingFallback || registry.elements.size) stopFallbackElements();
  if (pianoSource && birdsSource) return;
  // Remove any half-started or stray loop before creating the single piano + birds pair.
  stopAllSources();
  const piano = makeLoop(context, pianoBuffer, pianoGain);
  const birds = makeLoop(context, birdsBuffer, birdsGain);
  registry.sources.add(piano);
  registry.sources.add(birds);
  registry.pianoStarted++;
  registry.birdsStarted++;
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

/** Stop and release every fallback <audio> element (including any stray duplicate). */
function stopFallbackElements(): void {
  for (const el of registry.elements) {
    try {
      el.pause();
    } catch {
      /* ignore */
    }
  }
  registry.elements.clear();
  fallbackEpoch++;
  pianoFallback = null;
  birdsFallback = null;
  usingFallback = false;
}

/** Stop and disconnect every music loop node (including any stray duplicate). */
function stopAllSources(): void {
  for (const node of registry.sources) {
    try {
      node.stop();
    } catch {
      /* already stopped or never started */
    }
    try {
      node.disconnect();
    } catch {
      /* ignore */
    }
  }
  registry.sources.clear();
  pianoSource = null;
  birdsSource = null;
}

async function startFallback(): Promise<void> {
  // Never let the <audio> fallback play on top of the Web Audio loops.
  if (pianoSource || birdsSource) return;
  if (usingFallback && pianoFallback && birdsFallback && !pianoFallback.paused && !birdsFallback.paused) return;
  stopFallbackElements();
  usingFallback = true;
  pianoFallback = makeFallback(PIANO_URL);
  birdsFallback = makeFallback(BIRDS_URL);
  registry.elements.add(pianoFallback);
  registry.elements.add(birdsFallback);
  registry.fallbackPianoStarted++;
  registry.fallbackBirdsStarted++;
  applyGain();
  const epoch = fallbackEpoch;
  const pianoEl = pianoFallback;
  const birdsEl = birdsFallback;
  const guardLateStart = () => {
    // The play request resolved after the fallback was stopped (e.g. Web Audio took over on the tap).
    if (epoch !== fallbackEpoch || pianoSource || birdsSource) {
      for (const el of [pianoEl, birdsEl]) {
        try {
          el.pause();
        } catch {
          /* ignore */
        }
      }
    }
  };
  try {
    await Promise.all([pianoEl.play(), birdsEl.play()]);
  } finally {
    guardLateStart();
  }
}

function stopFallbackFade(): void {
  if (fallbackFadeTimer === null) return;
  if (fallbackFadeUsesRaf) window.cancelAnimationFrame(fallbackFadeTimer);
  else window.clearTimeout(fallbackFadeTimer);
  fallbackFadeTimer = null;
}

function rampPiano(to: number, seconds: number): void {
  if (pianoGain && context) {
    const g = pianoGain.gain;
    const now = context.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(nightVideoHold ? 0 : to, now + seconds);
  }
  if (pianoFallback) {
    stopFallbackFade();
    const start = pianoFallback.volume;
    const target = nightVideoHold ? 0 : targetGain() * to;
    const t0 = performance.now();
    // Frame-synced (60 FPS) volume ramp instead of a 50 ms (20 Hz) interval, with the same linear curve and duration.
    const step = () => {
      fallbackFadeTimer = null;
      if (!pianoFallback) return;
      const k = Math.min(1, (performance.now() - t0) / (seconds * 1000));
      const v = start + (target - start) * k;
      pianoFallback.volume = Math.max(0, Math.min(1, v));
      pianoFallback.muted = pianoFallback.volume <= 0;
      if (k < 1) scheduleFallbackFadeStep();
    };
    const scheduleFallbackFadeStep = () => {
      if (typeof window.requestAnimationFrame === "function") {
        fallbackFadeUsesRaf = true;
        fallbackFadeTimer = window.requestAnimationFrame(step);
      } else {
        fallbackFadeUsesRaf = false;
        fallbackFadeTimer = window.setTimeout(step, 16);
      }
    };
    scheduleFallbackFadeStep();
  }
}

function setStemGain(node: GainNode | null, value: number, seconds: number): void {
  if (!node || !context) return;
  const g = node.gain;
  const now = context.currentTime;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  if (seconds <= 0) g.setValueAtTime(value, now);
  else g.linearRampToValueAtTime(value, now + seconds);
}

/**
 * Midnight video started playing: silence the game's piano AND birds stems right away (the video
 * soundtrack already contains the piano + birds fade-out). The loops keep running silently, so they
 * resume in sync afterwards.
 */
export function holdBackgroundMusicForNightVideo(): void {
  if (nightVideoHold) return;
  nightVideoHold = true;
  stopFallbackFade();
  setStemGain(pianoGain, 0, 0);
  setStemGain(birdsGain, 0, 0);
  applyGain();
  logMusic("night-video-music-hold");
}

/**
 * Midnight video finished and morning begins: bring the game music back (piano at its normal level
 * unless Game Over muted it, birds at normal level) with a short 0.4 s fade so there is no jump.
 * The master gain still follows the Sound toggle and Volume slider.
 */
export function releaseBackgroundMusicAfterNightVideo(): void {
  stopNightVideoSoundtrackFallback();
  if (!nightVideoHold) return;
  nightVideoHold = false;
  setStemGain(pianoGain, pianoLevel(), 0.4);
  setStemGain(birdsGain, 1, 0.4);
  applyGain();
  logMusic("night-video-music-release");
}

// Fallback only: if the browser refused to play the video with sound, play the video's own soundtrack
// through the unlocked Web Audio context, aligned to the video clock.
let nightSoundtrackBuffer: AudioBuffer | null = null;
let nightSoundtrackSource: AudioBufferSourceNode | null = null;

export async function playNightVideoSoundtrackFallback(src: string, volume: number, offsetS = 0): Promise<void> {
  try {
    const ctx = ensureContext();
    if (!nightSoundtrackBuffer) {
      const response = await fetch(src);
      if (!response.ok) return;
      nightSoundtrackBuffer = await ctx.decodeAudioData((await response.arrayBuffer()).slice(0));
    }
    if (!nightVideoHold || nightSoundtrackSource) return;
    const node = ctx.createBufferSource();
    node.buffer = nightSoundtrackBuffer;
    const g = ctx.createGain();
    g.gain.value = Math.max(0, Math.min(1, volume));
    node.connect(g);
    g.connect(ctx.destination);
    node.start(0, Math.max(0, offsetS));
    nightSoundtrackSource = node;
    logMusic("night-video-soundtrack-fallback");
  } catch {
    /* ignore */
  }
}

export function stopNightVideoSoundtrackFallback(): void {
  if (!nightSoundtrackSource) return;
  try {
    nightSoundtrackSource.stop();
  } catch {
    /* ignore */
  }
  try {
    nightSoundtrackSource.disconnect();
  } catch {
    /* ignore */
  }
  nightSoundtrackSource = null;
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
    nightVideoHold,
    usingFallback,
    playing: isAudioPlaying(),
    pianoTime: context && pianoSource ? +(context.currentTime).toFixed(3) : null,
    fallbackPianoVolume: pianoFallback ? +pianoFallback.volume.toFixed(4) : null,
    fallbackBirdsVolume: birdsFallback ? +birdsFallback.volume.toFixed(4) : null,
    liveLoopNodes: registry.sources.size,
    liveFallbackElements: registry.elements.size,
    playingFallbackElements: [...registry.elements].filter((el) => !el.paused).length,
    started: {
      piano: registry.pianoStarted,
      birds: registry.birdsStarted,
      fallbackPiano: registry.fallbackPianoStarted,
      fallbackBirds: registry.fallbackBirdsStarted,
    },
    contextState: context ? context.state : "none",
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

async function startAudioOnce(): Promise<void> {
  installDebug();
  applyGain();
  try {
    const ctx = ensureContext();
    await decodeTrack();
    if ((ctx.state as string) !== "running") {
      try {
        await ctx.resume();
      } catch {
        /* ignore */
      }
    }
    if ((ctx.state as string) === "running") {
      startSource();
      applyGain();
      return;
    }
  } catch {
    /* Fall through to the audio element when Web Audio cannot start. */
  }

  // Web Audio loops already exist (just silent while the context is suspended): never add the fallback.
  if (pianoSource || birdsSource) return;
  // Web Audio is available but still locked until the first tap: wait for that tap instead of
  // starting the <audio> fallback, which could otherwise begin playing alongside the Web Audio loops.
  if (context && pianoBuffer && birdsBuffer && (context.state as string) !== "closed") return;
  if (!settings.soundOn) return;
  try {
    await startFallback();
  } catch {
    /* Autoplay can stay blocked until the first gesture. */
  }
}

// Serialize every start request (initial load, settings changes, touchstart + pointerdown + click on
// one iPad tap, Try Again). Only one request runs at a time, and requests that arrive while one is
// still awaiting decode/resume are merged into a single follow-up run, so overlapping calls can never
// each start their own copy of the music.
let startInFlight: Promise<void> | null = null;
let startQueued = false;

export function tryStartAudio(): Promise<void> {
  if (startInFlight) {
    startQueued = true;
    return startInFlight;
  }
  startInFlight = (async () => {
    try {
      await startAudioOnce();
      while (startQueued) {
        startQueued = false;
        await startAudioOnce();
      }
    } finally {
      startInFlight = null;
    }
  })();
  return startInFlight;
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
