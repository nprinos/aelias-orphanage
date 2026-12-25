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
// Midnight-to-morning: the live piano + birds loops keep running the whole time. Their own stem gains
// (0..1 multipliers) follow the Option 2 video clock: fade out over the first 5 s, silent through the
// dark night, birds back in with the morning, then the piano. Never stopped or restarted.
let nightPianoLevel = 1;
let nightBirdsLevel = 1;
let fallbackFadeTimer: number | null = null;
let fallbackFadeUsesRaf = false;
let fallbackDecodeRetry: number | null = null;
let fallbackRetryAttempt = 0;
// Bumped whenever the fallback elements are stopped. A fallback play() that was still pending
// (iPad Safari can defer it until the next tap) and resolves later must not start playing.
let fallbackEpoch = 0;

function webAudioAvailable(): boolean {
  if (typeof window === "undefined") return false;
  return !!(window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
}

let silentUnlockPlayed = false;

/**
 * iOS unlock, must run synchronously inside the user gesture (before any await): resume the shared
 * AudioContext and, the first time, play a 1-sample silent buffer. Any await before ctx.resume()
 * lets the iOS gesture token expire, leaving the context "suspended".
 */
function unlockContextSync(fromGesture = true): void {
  if (!webAudioAvailable()) return;
  try {
    const ctx = ensureContext();
    if ((ctx.state as string) !== "running") {
      void ctx.resume().then(() => startWebAudioLoopsIfReady()).catch(() => undefined);
    }
    // Only a real user gesture counts as the unlock; a load-time call must not use up the silent buffer.
    // Keep replaying the silent buffer on every gesture until the context is actually "running":
    // iOS WKWebView sometimes ignores pointerdown and only unlocks on the following touchend / click.
    if ((ctx.state as string) === "running") {
      if (fromGesture) silentUnlockPlayed = true;
    } else if (fromGesture && !silentUnlockPlayed) {
      try {
        const silent = ctx.createBuffer(1, 1, 22050);
        const node = ctx.createBufferSource();
        node.buffer = silent;
        node.connect(ctx.destination);
        node.start(0);
      } catch {
        /* ignore */
      }
    }
  } catch {
    /* ignore */
  }
}

let webAudioRetryTimer: number | null = null;
let webAudioRetryAttempt = 0;

/** Start the GainNode buffer loops once both stems are decoded and the context is running. */
function startWebAudioLoopsIfReady(): void {
  if (!context || !pianoBuffer || !birdsBuffer) return;
  if ((context.state as string) !== "running") return;
  if (pianoSource && birdsSource) return;
  startSource();
  applyGain();
  if (nightActive) {
    if (pianoGain) setGainNow(pianoGain.gain, pianoLevel() * nightPianoLevel);
    if (birdsGain) setGainNow(birdsGain.gain, nightBirdsLevel);
  }
  logMusic("webaudio-loops-started");
}

/** Decode both stems (retrying on transient failure) and start the loops when possible. */
function ensureWebAudioMusic(): void {
  if (!webAudioAvailable()) return;
  if (pianoBuffer && birdsBuffer) {
    startWebAudioLoopsIfReady();
    return;
  }
  void decodeTrack()
    .then(() => {
      webAudioRetryAttempt = 0;
      startWebAudioLoopsIfReady();
    })
    .catch(() => {
      if (webAudioRetryTimer !== null) return;
      const delay = Math.min(8000, 1000 * 2 ** Math.min(webAudioRetryAttempt, 3));
      webAudioRetryAttempt++;
      webAudioRetryTimer = window.setTimeout(() => {
        webAudioRetryTimer = null;
        ensureWebAudioMusic();
      }, delay);
    });
}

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
    pianoFallback.volume = level * pianoLevel() * nightPianoLevel;
    pianoFallback.muted = level * pianoLevel() * nightPianoLevel <= 0;
  }
  if (birdsFallback) {
    birdsFallback.volume = level * nightBirdsLevel;
    birdsFallback.muted = level * nightBirdsLevel <= 0;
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
  const data = await response.arrayBuffer();
  // Capacitor iOS serves .mp3 from capacitor://localhost as a plain URLResponse, so fetch reports status 0.
  if (!response.ok && !(response.status === 0 && data.byteLength > 0)) {
    throw new Error("Could not load music");
  }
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

/** Map a playback position of a fallback <audio> element onto the looping buffer timeline. */
function loopOffset(position: number, buf: AudioBuffer): number {
  const loopStart = LOOP_PAD;
  const loopEnd = Math.max(LOOP_PAD + 0.05, buf.duration - LOOP_PAD);
  if (!Number.isFinite(position) || position <= 0) return 0;
  if (position < loopEnd) return position;
  const span = loopEnd - loopStart;
  return loopStart + ((position - loopEnd) % span);
}

function startSource(): void {
  if (!context || !pianoBuffer || !birdsBuffer || !pianoGain || !birdsGain) return;
  // Web Audio is running: the <audio> fallback must never play at the same time (that doubled the
  // piano and sounded like an echo on iPad Safari).
  // Taking over from the fallback: continue from where the <audio> elements were, never restart.
  let pianoOffset = 0;
  let birdsOffset = 0;
  if ((usingFallback || registry.elements.size) && pianoFallback && birdsFallback) {
    pianoOffset = loopOffset(pianoFallback.currentTime, pianoBuffer);
    birdsOffset = loopOffset(birdsFallback.currentTime, birdsBuffer);
  }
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
  piano.start(when, pianoOffset);
  birds.start(when, birdsOffset);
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
  if (fallbackDecodeRetry !== null) {
    window.clearTimeout(fallbackDecodeRetry);
    fallbackDecodeRetry = null;
  }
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
  scheduleFallbackDecodeRetry();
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

/**
 * The <audio> fallback cannot fade on iPhone / iPad: iOS WebKit makes HTMLMediaElement.volume
 * read-only (always 1), so every fade written to element.volume is silently ignored there.
 * While the fallback plays, keep retrying to decode the music into Web Audio buffers. As soon as the
 * buffers are decoded and the shared AudioContext is running, the GainNode-controlled buffer loops
 * take over (startSource stops the fallback), so every fade goes through GainNode.gain.
 */
function scheduleFallbackDecodeRetry(): void {
  if (fallbackDecodeRetry !== null || !usingFallback) return;
  const delay = Math.min(8000, 1500 * 2 ** Math.min(fallbackRetryAttempt, 3));
  fallbackDecodeRetry = window.setTimeout(() => {
    fallbackDecodeRetry = null;
    fallbackRetryAttempt++;
    if (!usingFallback || pianoSource || birdsSource) return;
    void (async () => {
      try {
        await decodeTrack();
        const ctx = context;
        if (!ctx || !usingFallback || pianoSource || birdsSource) return;
        if ((ctx.state as string) !== "running") {
          try {
            await ctx.resume();
          } catch {
            /* ignore */
          }
        }
        if ((ctx.state as string) === "running" && usingFallback) {
          startSource();
          applyGain();
          logMusic("fallback-promoted-to-webaudio");
        }
      } catch {
        /* decode still failing: try again below */
      }
      scheduleFallbackDecodeRetry();
    })();
  }, delay);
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
    g.linearRampToValueAtTime(to, now + seconds);
  }
  if (pianoFallback) {
    stopFallbackFade();
    const start = pianoFallback.volume;
    const target = targetGain() * to * nightPianoLevel;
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

/** Option 2 (17.5 s) soundtrack timeline, measured from the approved video (seconds of video time). */
const NIGHT_FADE_OUT_END_S = 5.0; // piano + birds fade out over the first 5 s (dark starry night)
const NIGHT_OWL_AT_S = 5.2; // owl hoots in the dark night; the Great Horned Owl clip is 4.13 s, so it ends ~9.33 s, before the morning birds fade in at 10.5 s
const NIGHT_BIRDS_IN_START_S = 10.5; // morning birds fade back in as morning arrives
const NIGHT_BIRDS_IN_END_S = 12.5;
const NIGHT_PIANO_IN_START_S = 12.75; // piano fades back in during the morning
const NIGHT_PIANO_IN_END_S = 15.0;
/** Standalone owl sound for the dark starry night: Great Horned Owl (Option 1, chosen by Nikos). Credit: "Bubo virginianus - Great Horned Owl XC450919" by Michael & Katie LaTour, CC BY-SA 4.0 (see public/audio/CREDITS.txt). */
export const NIGHT_OWL_SRC = "./audio/night_owl.mp3";

let nightActive = false;
let nightOwlPlayed = false;
let nightOwlSource: AudioBufferSourceNode | null = null;
let nightOwlElement: HTMLAudioElement | null = null;
let owlBufferPromise: Promise<AudioBuffer | null> | null = null;

function loadOwlBuffer(): Promise<AudioBuffer | null> {
  if (!owlBufferPromise) {
    owlBufferPromise = (async () => {
      try {
        const ctx = ensureContext();
        const response = await fetch(NIGHT_OWL_SRC);
        const data = await response.arrayBuffer();
        if (!response.ok && !(response.status === 0 && data.byteLength > 0)) return null;
        return await ctx.decodeAudioData(data.slice(0));
      } catch {
        return null;
      }
    })();
  }
  return owlBufferPromise;
}

/** Decode the owl ahead of time so it plays exactly on its video timestamp. */
export function preloadNightOwl(): void {
  try {
    void loadOwlBuffer();
  } catch {
    /* ignore */
  }
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function nightLevelsAt(t: number): { piano: number; birds: number } {
  const birds =
    t < NIGHT_FADE_OUT_END_S
      ? 1 - clamp01(t / NIGHT_FADE_OUT_END_S)
      : clamp01((t - NIGHT_BIRDS_IN_START_S) / (NIGHT_BIRDS_IN_END_S - NIGHT_BIRDS_IN_START_S));
  const piano =
    t < NIGHT_FADE_OUT_END_S
      ? 1 - clamp01(t / NIGHT_FADE_OUT_END_S)
      : clamp01((t - NIGHT_PIANO_IN_START_S) / (NIGHT_PIANO_IN_END_S - NIGHT_PIANO_IN_START_S));
  return { piano, birds };
}

/**
 * Glide a stem gain toward its target on the audio thread (time constant 20 ms), the same way the
 * master gain is written. Smooth and click-free on iOS WebKit, including when the target is 0 or 1.
 */
function setGainNow(param: AudioParam, value: number): void {
  if (context && (context.state as string) !== "closed") {
    try {
      param.setTargetAtTime(value, context.currentTime, 0.02);
      return;
    } catch {
      /* fall through */
    }
  }
  param.value = value;
}

function applyNightLevels(piano: number, birds: number): void {
  nightPianoLevel = piano;
  nightBirdsLevel = birds;
  // Stem gains only: the loops themselves are never stopped, paused or seeked.
  if (pianoGain) setGainNow(pianoGain.gain, pianoLevel() * piano);
  if (birdsGain) setGainNow(birdsGain.gain, birds);
  if (pianoFallback || birdsFallback) applyGain();
}

function playNightOwl(): void {
  if (nightOwlPlayed) return;
  nightOwlPlayed = true;
  logMusic("night-owl");
  if (!settings.soundOn || settings.volume <= 0) return;
  if (context && masterGain && context.state === "running" && !usingFallback) {
    const ctx = context;
    const master = masterGain;
    void loadOwlBuffer().then((buffer) => {
      if (!buffer || !nightActive || ctx.state !== "running") return;
      stopNightOwl();
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      // Through the master gain, so the Sound toggle and Volume slider apply live.
      node.connect(master);
      node.start(0);
      nightOwlSource = node;
      node.onended = () => {
        if (nightOwlSource === node) nightOwlSource = null;
      };
    });
    return;
  }
  try {
    const el = new Audio(NIGHT_OWL_SRC);
    el.volume = targetGain();
    nightOwlElement = el;
    void el.play().catch(() => undefined);
  } catch {
    /* ignore */
  }
}

function stopNightOwl(): void {
  if (nightOwlSource) {
    try {
      nightOwlSource.stop();
    } catch {
      /* ignore */
    }
    try {
      nightOwlSource.disconnect();
    } catch {
      /* ignore */
    }
    nightOwlSource = null;
  }
  if (nightOwlElement) {
    try {
      nightOwlElement.pause();
    } catch {
      /* ignore */
    }
    nightOwlElement = null;
  }
}

/**
 * Midnight-to-morning video reached its first frame: the live piano and birds keep playing from their
 * current position and follow the video clock (see updateNightMusic).
 */
export function beginNightMusic(): void {
  nightActive = true;
  nightOwlPlayed = false;
  preloadNightOwl();
  applyNightLevels(1, 1);
  logMusic("night-music-begin");
}

/** Called every animation frame with the muted video's currentTime while it plays. */
export function updateNightMusic(videoTimeS: number): void {
  if (!nightActive) return;
  const { piano, birds } = nightLevelsAt(Math.max(0, videoTimeS));
  applyNightLevels(piano, birds);
  if (videoTimeS >= NIGHT_OWL_AT_S) playNightOwl();
}

/**
 * Midnight video finished (or was skipped by the safety timeout): make sure both live stems are at
 * their normal level. They are the same loops that were playing before midnight, so nothing restarts.
 */
export function endNightMusic(): void {
  if (!nightActive) return;
  nightActive = false;
  applyNightLevels(1, 1);
  logMusic("night-music-end");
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
    nightActive,
    nightPianoLevel: +nightPianoLevel.toFixed(4),
    nightBirdsLevel: +nightBirdsLevel.toFixed(4),
    nightOwlPlayed,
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
  if (webAudioAvailable()) {
    // Web Audio exists (always on iOS 15+): never use the <audio> fallback, whose volume iOS ignores.
    unlockContextSync(false);
    ensureWebAudioMusic();
    try {
      await decodeTrack();
    } catch {
      /* retried by ensureWebAudioMusic */
    }
    startWebAudioLoopsIfReady();
    return;
  }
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
  // Synchronously, still inside the gesture, before tryStartAudio can hit any await.
  unlockContextSync();
  void tryStartAudio();
}

/**
 * iOS recovery: call the callback whenever the shared AudioContext leaves or re-enters "running"
 * (iOS uses the non-standard "interrupted" state). Returns a detach function.
 */
export function watchAudioContextState(callback: () => void): () => void {
  let ctx: AudioContext;
  try {
    ctx = ensureContext();
  } catch {
    return () => undefined;
  }
  const handler = () => callback();
  ctx.addEventListener("statechange", handler);
  return () => ctx.removeEventListener("statechange", handler);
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
        const data = await response.arrayBuffer();
        if (!response.ok && !(response.status === 0 && data.byteLength > 0)) return null;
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

// Decode the music stems as soon as the module loads, so they are ready before the user taps Play.
if (typeof window !== "undefined" && webAudioAvailable()) {
  try {
    const ctx = ensureContext();
    ctx.addEventListener("statechange", () => startWebAudioLoopsIfReady());
    ensureWebAudioMusic();
  } catch {
    /* ignore */
  }
}
