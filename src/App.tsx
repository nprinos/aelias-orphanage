import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CharacterSelect from "./CharacterSelect";
import CongratsScreen from "./CongratsScreen";
import GameOverScreen from "./GameOverScreen";
import LetterScreen from "./LetterScreen";
import NightTransition, { MIDNIGHT_VIDEO_MS } from "./NightTransition";
import RoomView from "./RoomView";
import TitleScreen from "./TitleScreen";
import {
  configureAudio,
  fadeOutPianoForGameOver,
  isAudioPlaying,
  endNightMusic,
  restorePiano,
  tryStartAudio,
  unlockAudioFromGesture,
  unlockSfx,
  watchAudioContextState,
} from "./audio";
import {
  acceptWaitingKid,
  advancePlay,
  applyStarLoss,
  beginHelpFade,
  beginWrongRoomFade,
  beginNextDay,
  defaultPlay,
  finishHelpReturn,
  finishWrongRoomFade,
  fulfillNeed,
  moveKid,
  rejectWaitingKid,
  resetRun,
  rollArrivalMinute,
  setPlayHour,
  settleAcceptedKids,
  spawnArrival,
  type NeedType,
  type PlayState,
} from "./game";
import { preloadGameArt } from "./preload";
import { defaultSave, hasSave, readSave, readSettings, writeSave, writeSettings } from "./save";
import { playKidCry, playSfx, STAR_LOSS_GAIN } from "./sfx";
import {
  DEFAULT_CHARACTER_ID,
  DEFAULT_ROOM,
  type RoomId,
  type SaveData,
  type Screen,
  type SettingsState,
} from "./types";

const CROSSFADE_MS = 500;
/** Slow crossfade between the current room and the midnight-to-morning night exterior (both ways). */
const NIGHT_CROSSFADE_MS = 1400;
/** Slow, gentle fade into Game Over when the stars run out. */
const GAMEOVER_FADE_MS = 1700;

/** Sound effects decoded ahead of time so timer-driven sounds (doorbell) play on iPad Safari. */
const SFX_SOURCES = [
  "./assets/v4/audio/bell_ding.mp3",
  "./audio/kid_cry_girl.mp3",
  "./audio/kid_cry_boy.mp3",
  "./audio/wind_chimes.mp3",
  "./audio/star_loss_sigh.mp3",
  "./audio/kid_laugh_girl.mp3",
  "./audio/kid_laugh_boy.mp3",
];

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

declare global {
  interface Window {
    __aeliaDebug?: {
      getState: () => unknown;
      setHour: (hour: number) => void;
      triggerArrival: () => void;
      triggerNeed: (needType: NeedType) => void;
      setStars: (stars: number) => void;
      setDay: (day: number) => void;
    };
  }
}

export default function App() {
  const initialSave = useMemo(() => readSave(), []);
  const [screen, setScreen] = useState<Screen>("title");
  const [game, setGame] = useState<SaveData>(initialSave ?? defaultSave());
  const [savePresent, setSavePresent] = useState(() => hasSave());
  const [settings, setSettings] = useState<SettingsState>(() => readSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [warningOpen, setWarningOpen] = useState(false);
  const [charactersReady, setCharactersReady] = useState(false);
  const [titleMounted, setTitleMounted] = useState(true);
  const [leaving, setLeaving] = useState<Screen | null>(null);
  const [slowFade, setSlowFade] = useState(false);
  const [roomModal, setRoomModal] = useState(false);
  const [nightPhase, setNightPhase] = useState<"video" | "none">("none");
  /** Night exterior picture painted: the night layer may fade in over the still-visible room. */
  const [nightPictureReady, setNightPictureReady] = useState(false);
  const [pendingLevelGlow, setPendingLevelGlow] = useState(false);
  const [starFlash, setStarFlash] = useState(false);
  const [arrivalAlert, setArrivalAlert] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const nightStartedRef = useRef(false);
  const nightPhaseRef = useRef(nightPhase);
  nightPhaseRef.current = nightPhase;
  const goToRef = useRef<(next: Screen, nextGame: SaveData) => void>(() => undefined);
  const charactersReadyRef = useRef(false);
  charactersReadyRef.current = charactersReady;
  const fadingRef = useRef(false);
  const readyWaiters = useRef<Array<() => void>>([]);
  const gameRef = useRef(game);
  const screenRef = useRef(screen);
  const settingsRef = useRef(settings);
  const pauseRef = useRef(false);
  gameRef.current = game;
  screenRef.current = screen;
  settingsRef.current = settings;

  const play = game.play;

  useEffect(() => {
    configureAudio(settings);
    writeSettings(settings);
    void tryStartAudio();
  }, [settings]);

  // Game Over: fade only the piano stem out over 5 s (birds keep playing); restore it on any other screen.
  useEffect(() => {
    if (screen === "gameover") fadeOutPianoForGameOver();
    else restorePiano();
  }, [screen]);

  useEffect(() => {
    const unlock = () => {
      unlockAudioFromGesture();
      unlockSfx(SFX_SOURCES);
      void tryStartAudio().then(() => {
        if (!isAudioPlaying()) return;
        window.removeEventListener("pointerdown", unlock, true);
        window.removeEventListener("touchstart", unlock, true);
        window.removeEventListener("click", unlock, true);
        window.removeEventListener("keydown", unlock, true);
      });
    };
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("touchstart", unlock, true);
    window.addEventListener("click", unlock, true);
    window.addEventListener("keydown", unlock, true);
    void tryStartAudio().then(() => {
      if (isAudioPlaying()) {
        window.removeEventListener("pointerdown", unlock, true);
        window.removeEventListener("touchstart", unlock, true);
        window.removeEventListener("click", unlock, true);
        window.removeEventListener("keydown", unlock, true);
      }
    });
    // iOS moves the AudioContext to "interrupted" (phone call, Siri, background, screen lock). The
    // gesture listeners above are removed once the music plays, so also recover on every later
    // gesture, when the app returns to the foreground, and when the context leaves "running".
    // tryStartAudio is serialized and never starts a second copy of the music loops.
    const recover = () => {
      unlockSfx(SFX_SOURCES);
      // Resume the AudioContext synchronously inside the gesture before tryStartAudio can await.
      unlockAudioFromGesture();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") recover();
    };
    const gestureEvents = ["pointerdown", "touchstart", "touchend", "click", "keydown"] as const;
    gestureEvents.forEach((name) => window.addEventListener(name, recover, true));
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", recover);
    window.addEventListener("focus", recover);
    const detachState = watchAudioContextState(recover);
    return () => {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("touchstart", unlock, true);
      window.removeEventListener("click", unlock, true);
      window.removeEventListener("keydown", unlock, true);
      gestureEvents.forEach((name) => window.removeEventListener(name, recover, true));
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", recover);
      window.removeEventListener("focus", recover);
      detachState();
    };
  }, []);

  useEffect(() => {
    void preloadGameArt().catch(() => {
      /* CharacterSelect reports readiness after the art is decoded. */
    });
  }, []);

  const markCharactersReady = useCallback(() => {
    setCharactersReady(true);
    const waiters = readyWaiters.current;
    readyWaiters.current = [];
    waiters.forEach((resolve) => resolve());
  }, []);

  const waitForCharacters = () => {
    if (charactersReadyRef.current) return Promise.resolve();
    return new Promise<void>((resolve) => {
      const timer = window.setTimeout(resolve, 5000);
      readyWaiters.current.push(() => {
        window.clearTimeout(timer);
        resolve();
      });
    });
  };

  const persist = (patch: Partial<SaveData> & { characterId: number }) => {
    const saved = writeSave(patch);
    gameRef.current = saved;
    setGame(saved);
    setSavePresent(true);
    return saved;
  };

  const commitPlay = (nextPlay: PlayState, extra: Partial<SaveData> = {}) => {
    const current = gameRef.current;
    return persist({
      ...current,
      ...extra,
      characterId: current.characterId,
      stars: nextPlay.stars,
      level: nextPlay.level,
      play: nextPlay,
    });
  };

  /** Screen change requested while another crossfade was running: run as soon as that crossfade ends. */
  const queuedGoRef = useRef<{ next: Screen; nextGame: SaveData } | null>(null);
  const goTo = (next: Screen, nextGame: SaveData) => {
    const from = screenRef.current;
    if (next === from) return;
    if (fadingRef.current) {
      // Never silently drop a screen change (the midnight -> morning change used to be lost when the
      // night ended while the room -> night crossfade was still running, freezing the night overlay).
      queuedGoRef.current = { next, nextGame };
      return;
    }
    fadingRef.current = true;
    screenRef.current = next;
    const slow = next === "gameover";
    setSlowFade(slow);
    const nightFade = next === "night" || from === "night";
    void (async () => {
      if (next === "characters" || next === "room" || next === "letter") await waitForCharacters();
      const resumeScreen = next === "title" ? (from === "characters" ? "characters" : from === "letter" ? "letter" : "room") : next;
      persist({ ...nextGame, characterId: nextGame.characterId, screen: resumeScreen });
      if (next === "title") setTitleMounted(true);
      setScreen(next);
      screenRef.current = next;
      setLeaving(from);
      await wait(slow ? GAMEOVER_FADE_MS : nightFade ? NIGHT_CROSSFADE_MS + 100 : CROSSFADE_MS);
      if (from === "title") setTitleMounted(false);
      setLeaving(null);
      setSlowFade(false);
      fadingRef.current = false;
      const queued = queuedGoRef.current;
      queuedGoRef.current = null;
      if (queued && queued.next !== screenRef.current) goToRef.current(queued.next, queued.nextGame);
    })();
  };
  goToRef.current = goTo;

  const nightTimersRef = useRef<number[]>([]);
  const nightDoneRef = useRef(false);
  const finishNightRef = useRef<() => void>(() => undefined);

  const clearNightTimers = () => {
    nightTimersRef.current.forEach((id) => window.clearTimeout(id));
    nightTimersRef.current = [];
  };

  /** Midnight video finished (or the safety timeout fired): morning begins, next day starts. */
  const finishNight = useCallback(() => {
    if (!nightStartedRef.current || nightDoneRef.current) return;
    // Never wake the kids / switch to the Living Room while the night exterior is still fading in:
    // if the night ends early, wait until the overlay is fully opaque and the crossfade has settled.
    const nightLayer = document.querySelector(".night-layer");
    const overlayOpaque = !!nightLayer && nightLayer.classList.contains("night-picture-ready") && Number(getComputedStyle(nightLayer).opacity) >= 0.99;
    if (!overlayOpaque || fadingRef.current) {
      nightTimersRef.current.push(window.setTimeout(() => finishNightRef.current(), 50));
      return;
    }
    nightDoneRef.current = true;
    clearNightTimers();
    // The live piano + birds are already back at full level by the end of the video: just make sure.
    endNightMusic();
    const latest = gameRef.current;
    if (latest.play.day >= 10) {
      nightStartedRef.current = false;
      goToRef.current("congrats", { ...latest, screen: "congrats" });
      return;
    }
    nightStartedRef.current = false;
    const nextPlay = beginNextDay(latest.play);
    const saved = writeSave({
      ...latest,
      characterId: latest.characterId,
      screen: "room",
      room: "living",
      x: 0.42,
      y: 0.86,
      level: nextPlay.level,
      stars: nextPlay.stars,
      play: nextPlay,
    });
    setGame(saved);
    setPendingLevelGlow(true);
    goToRef.current("room", saved);
  }, []);

  finishNightRef.current = finishNight;

  const startNight = useCallback(() => {
    const current = gameRef.current;
    if (screenRef.current !== "room" || nightStartedRef.current || fadingRef.current) return;
    nightStartedRef.current = true;
    nightDoneRef.current = false;
    clearNightTimers();
    setNightPictureReady(false);
    setNightPhase("video");
    goToRef.current("night", { ...current, screen: "night" });
    // Safety net: if the video never starts or stalls, still silence nothing extra and move on to morning.
    nightTimersRef.current.push(
      window.setTimeout(() => {
        finishNight();
      }, MIDNIGHT_VIDEO_MS + 4000),
    );
  }, [finishNight]);

  useEffect(() => {
    if (nightPhase === "none") return;
    if (screen === "night" || leaving === "night" || leaving !== null) return;
    setNightPhase("none");
  }, [nightPhase, screen, leaving]);

  useEffect(() => {
    if (!pendingLevelGlow) return;
    let cancelled = false;
    let frame = 0;

    const livingRoomReady = () =>
      nightPhaseRef.current === "none" &&
      screenRef.current === "room" &&
      !fadingRef.current &&
      !document.querySelector(".night-screen") &&
      !!document.querySelector(".room-layer.is-visible .avatar-hud");

    const armGlowClock = () => {
      if (cancelled) return;
      if (!livingRoomReady() || !document.querySelector(".room-layer.is-visible .avatar-hud.is-illuminated")) {
        frame = window.requestAnimationFrame(waitForPaintedRoom);
        return;
      }
      // The illuminated Living Room HUD is on screen. Hold that glow for a full 5 seconds.
      setPendingLevelGlow(false);
      commitPlay({
        ...gameRef.current.play,
        levelGlowUntil: Date.now() + 5000,
      });
    };

    const showGlow = () => {
      if (cancelled) return;
      if (!livingRoomReady()) {
        frame = window.requestAnimationFrame(waitForPaintedRoom);
        return;
      }
      commitPlay({
        ...gameRef.current.play,
        levelGlowUntil: Date.now() + 60_000,
      });
      frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(armGlowClock);
      });
    };

    const waitForPaintedRoom = () => {
      if (cancelled) return;
      if (!livingRoomReady()) {
        frame = window.requestAnimationFrame(waitForPaintedRoom);
        return;
      }
      // First frame commits the Living Room; the second runs after that frame is painted.
      frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(showGlow);
      });
    };

    frame = window.requestAnimationFrame(waitForPaintedRoom);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [pendingLevelGlow]);

  useEffect(() => {
    pauseRef.current =
      screen !== "room" ||
      leaving !== null ||
      roomModal ||
      settingsOpen ||
      warningOpen;
  }, [screen, leaving, roomModal, settingsOpen, warningOpen, play.dayComplete]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (stamp: number) => {
      const dt = Math.min(0.25, (stamp - last) / 1000);
      last = stamp;
      setNow(Date.now());
      if (!pauseRef.current) {
        const current = gameRef.current;
        const beforeStars = current.play.stars;
        const hadWaiting = !!current.play.waitingKid;
        const nextPlay = advancePlay(current.play, dt);
        const minuteChanged = Math.floor(nextPlay.minutes) !== Math.floor(current.play.minutes);
        const notable =
          nextPlay.stars !== current.play.stars ||
          nextPlay.waitingKid !== current.play.waitingKid ||
          nextPlay.dayComplete !== current.play.dayComplete ||
          nextPlay.kids.some((kid, index) => kid.need !== current.play.kids[index]?.need);
        const updated = {
          ...current,
          stars: nextPlay.stars,
          level: nextPlay.level,
          play: nextPlay,
        };
        gameRef.current = updated;
        setGame(updated);
        if (minuteChanged || notable) {
          writeSave({ ...updated, characterId: updated.characterId });
        }
        if (
          hadWaiting &&
          !nextPlay.waitingKid &&
          nextPlay.minutes >= 24 * 60 &&
          (nextPlay.excludedKidIds ?? []).length > (current.play.excludedKidIds ?? []).length
        ) {
          // Midnight with the waiting kid neither accepted nor rejected: same as Reject.
          playKidCry(current.play.waitingKid?.gender, settingsRef.current);
          setArrivalAlert(false);
        }
        if (!hadWaiting && nextPlay.waitingKid) {
          playSfx("./assets/v4/audio/bell_ding.mp3", settingsRef.current);
          setArrivalAlert(true);
        }
        if (nextPlay.stars < beforeStars) {
          // Any star lost on the clock (9 PM missed need, 11 PM bedtime): gentle descending bell-sigh.
          playSfx("./audio/star_loss_sigh.mp3", settingsRef.current, STAR_LOSS_GAIN);
          setStarFlash(true);
          window.setTimeout(() => setStarFlash(false), 1200);
        }
        if (nextPlay.stars <= 0) {
          goTo("gameover", { ...updated, screen: "gameover" });
        } else if (nextPlay.dayComplete) {
          startNight();
        }
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [startNight]);

  useEffect(() => {
    if (play.dayComplete && screen === "room" && leaving === null) startNight();
  }, [play.dayComplete, screen, leaving, startNight]);

  useEffect(() => {
    if (game.room === "checkin") setArrivalAlert(false);
  }, [game.room]);

  const applyDebugPlay = (nextPlay: PlayState) => {
    const hadWaitingBeforeDebug = !!gameRef.current.play.waitingKid;
    const waitingGenderBeforeDebug = gameRef.current.play.waitingKid?.gender;
    const excludedBeforeDebug = (gameRef.current.play.excludedKidIds ?? []).length;
    const saved = commitPlay(nextPlay, { screen: screenRef.current === "title" ? gameRef.current.screen : screenRef.current });
    if (
      hadWaitingBeforeDebug &&
      !saved.play.waitingKid &&
      saved.play.minutes >= 24 * 60 &&
      (saved.play.excludedKidIds ?? []).length > excludedBeforeDebug
    ) {
      playKidCry(waitingGenderBeforeDebug, settingsRef.current);
      setArrivalAlert(false);
    }
    if (saved.play.stars <= 0) goTo("gameover", { ...saved, screen: "gameover" });
    else if (saved.play.dayComplete) startNight();
    return saved;
  };

  useEffect(() => {
    window.__aeliaDebug = {
      getState: () => {
        const current = gameRef.current;
        return {
          day: current.play.day,
          hour: current.play.minutes / 60,
          stars: current.play.stars,
          level: current.play.level,
          currentRoom: current.room,
          kids: current.play.kids,
          waitingKid: current.play.waitingKid,
          excludedKidIds: current.play.excludedKidIds,
          activeScreen: screenRef.current,
          levelIlluminated: Date.now() < current.play.levelGlowUntil,
          nightPhase: nightPhaseRef.current,
        };
      },
      setHour: (hour: number) => {
        applyDebugPlay(setPlayHour(gameRef.current.play, hour));
      },
      triggerArrival: () => {
        const current = gameRef.current.play;
        const next = spawnArrival({ ...current, arrivalResolvedToday: false });
        if (next.waitingKid && !current.waitingKid) {
          playSfx("./assets/v4/audio/bell_ding.mp3", settingsRef.current);
          setArrivalAlert(true);
        }
        applyDebugPlay(next);
      },
      triggerNeed: (needType: NeedType) => {
        const current = gameRef.current.play;
        if (current.kids.length === 0) return;
        applyDebugPlay({
          ...current,
          kids: current.kids.map((kid, index) => (index === 0 ? { ...kid, need: needType, asleep: false } : kid)),
        });
      },
      setStars: (stars: number) => {
        const next = Math.max(0, Math.min(5, Math.round(stars)));
        applyDebugPlay({ ...gameRef.current.play, stars: next });
      },
      setDay: (day: number) => {
        const nextDay = Math.max(1, Math.min(10, Math.round(day)));
        applyDebugPlay({
          ...gameRef.current.play,
          day: nextDay,
          level: nextDay,
          minutes: 7 * 60,
          waitingKid: null,
          dayComplete: false,
          arrivalResolvedToday: false,
          arrivalMinuteToday: rollArrivalMinute(nextDay),
          ninePmDone: false,
          elevenPmDone: false,
        });
      },
    };
    return () => {
      delete window.__aeliaDebug;
    };
  }, []);

  const handlePlay = () => {
    if (savePresent) {
      setWarningOpen(true);
      return;
    }
    goTo("characters", { ...defaultSave(DEFAULT_CHARACTER_ID), screen: "characters" });
  };

  const handleContinue = () => {
    const save = readSave();
    if (!save) return;
    if (save.play.stars <= 0) {
      goTo("gameover", save);
      return;
    }
    if (save.screen === "letter" || (!save.play.letterDone && save.screen !== "characters")) {
      goTo("letter", save);
      return;
    }
    if (save.screen === "characters" || !save.play.letterDone) {
      goTo("characters", save);
      return;
    }
    goTo("room", { ...save, screen: "room" });
  };

  const handleConfirmNewGame = () => {
    setWarningOpen(false);
    goTo("characters", {
      ...defaultSave(DEFAULT_CHARACTER_ID),
      screen: "characters",
      room: DEFAULT_ROOM,
      play: defaultPlay(),
    });
  };

  const handleCharacterChange = (next: number) => {
    setGame((current) => ({ ...current, characterId: next }));
    persist({ characterId: next, screen: "characters" });
  };

  const handleBack = () => {
    goTo("title", { ...game, screen: "title" });
  };

  const handleDone = () => {
    if (game.play.letterDone) {
      goTo("room", { ...game, screen: "room", room: game.room || DEFAULT_ROOM });
      return;
    }
    goTo("letter", { ...game, screen: "letter" });
  };

  const handleStartWorking = () => {
    const nextPlay = { ...resetRun(true), letterDone: true };
    goTo("room", {
      ...game,
      screen: "room",
      room: "living",
      x: 0.42,
      y: 0.86,
      level: 1,
      stars: 3,
      play: nextPlay,
    });
  };

  const handleRoomChange = (room: RoomId) => {
    if (room === game.room) return;
    persist({ ...game, characterId: game.characterId, room, screen: "room" });
  };

  const handlePoseChange = useCallback((pose: { x: number; y: number; facing: 1 | -1 }) => {
    setGame((current) => writeSave({ ...current, characterId: current.characterId, ...pose, screen: "room" }));
  }, []);

  const handleBackToTitle = () => {
    goTo("title", { ...game, screen: "room" });
  };

  const resetToLiving = () => {
    const nextPlay = resetRun(true);
    goTo("room", {
      ...defaultSave(game.characterId),
      characterId: game.characterId,
      screen: "room",
      room: "living",
      play: nextPlay,
    });
  };

  const layer = (name: Screen, visible: boolean, interactive: boolean) =>
    `screen-layer ${name}-layer ${visible ? "is-visible" : ""} ${leaving === name ? "is-leaving" : ""} ${interactive ? "is-active" : ""}${
      name === "room" && nightUnderlay ? " night-underlay" : ""
    }${name === "night" && nightPictureReady ? " night-picture-ready" : ""}${
      slowFade && name === "gameover" ? " slow-fade-in" : ""
    }${slowFade && leaving === name ? " slow-fade-out" : ""}`;

  // Midnight: keep the current room fully visible underneath while the night exterior crossfades in over it
  // (and underneath while the morning exterior crossfades out into the Living Room), so nothing empty shows.
  const nightUnderlay =
    nightPhase !== "none" && (screen === "night" || leaving === "night" || leaving === "room");
  const roomVisible = screen === "room" || leaving === "room" || nightUnderlay;
  const roomInteractive = screen === "room" && leaving === null;
  const charactersVisible = screen === "characters" || leaving === "characters";
  const charactersInteractive = screen === "characters" && leaving === null;

  return (
    <div className="app-shell">
      <div className={layer("room", roomVisible, roomInteractive)} aria-hidden={!roomInteractive}>
        <RoomView
          room={game.room}
          characterId={game.characterId}
          level={play.level}
          stars={play.stars}
          pose={{ x: game.x, y: game.y, facing: game.facing }}
          interactive={roomInteractive}
          settings={settings}
          minutes={play.minutes}
          kids={play.kids}
          waitingKid={play.waitingKid}
          arrivalAlert={arrivalAlert && !!play.waitingKid}
          illuminated={now < play.levelGlowUntil}
          starFlash={starFlash}
          onPoseChange={handlePoseChange}
          onRoomChange={handleRoomChange}
          onSettingsChange={setSettings}
          onBackToTitle={handleBackToTitle}
          onModalChange={setRoomModal}
          onAcceptKid={() => {
            commitPlay(acceptWaitingKid(gameRef.current.play));
            // Kid fades out in the Check-in Entrance (~0.9s), then appears at their fixed Living Room spot.
            window.setTimeout(() => {
              const latest = gameRef.current.play;
              if (latest.kids.some((kid) => kid.settling)) commitPlay(settleAcceptedKids(latest));
            }, 950);
          }}
          onRejectKid={() => {
            setArrivalAlert(false);
            if (gameRef.current.play.waitingKid) playKidCry(gameRef.current.play.waitingKid.gender, settingsRef.current);
            commitPlay(rejectWaitingKid(gameRef.current.play));
          }}
          onTravelToNeed={(kidId, room) => {
            const current = gameRef.current;
            commitPlay(moveKid(current.play, kidId, room), { room, x: 0.42, y: 0.86, facing: 1 });
          }}
          onWrongRoomPenalty={() => {
            // Wrong-room pop-up appeared: lose 1 star right away (clamped at 0).
            const current = gameRef.current.play;
            if (current.stars <= 0) return;
            commitPlay(applyStarLoss(current, 1));
            playSfx("./audio/star_loss_sigh.mp3", settingsRef.current, STAR_LOSS_GAIN);
            setStarFlash(true);
            window.setTimeout(() => setStarFlash(false), 1200);
            // Game Over is triggered by the clock tick on the next frame, exactly as for 9 PM / 11 PM losses.
          }}
          onWrongRoomDismiss={(kidId) => {
            commitPlay(beginWrongRoomFade(gameRef.current.play, kidId));
            window.setTimeout(() => {
              const latest = gameRef.current.play;
              if (latest.kids.some((kid) => kid.wrongFade)) commitPlay(finishWrongRoomFade(latest));
            }, 1650);
          }}
          onFulfillNeed={(kidId) => {
            commitPlay(fulfillNeed(gameRef.current.play, kidId));
            // 3s with Aelia in the fulfillment room, then the 1.6s slow fade (same as Reject), then Living Room.
            window.setTimeout(() => {
              const latest = gameRef.current.play;
              if (latest.kids.some((kid) => kid.helpPhase === "stay")) commitPlay(beginHelpFade(latest));
            }, 3000);
            window.setTimeout(() => {
              const latest = gameRef.current.play;
              if (latest.kids.some((kid) => kid.helpPhase)) commitPlay(finishHelpReturn(latest));
            }, 4600);
          }}
        />
      </div>
      <div className={layer("characters", charactersVisible, charactersInteractive)} aria-hidden={!charactersInteractive}>
        <CharacterSelect
          characterId={game.characterId}
          interactive={charactersInteractive}
          onReady={markCharactersReady}
          onChange={handleCharacterChange}
          onBack={handleBack}
          onDone={handleDone}
        />
      </div>
      <div className={layer("letter", screen === "letter" || leaving === "letter", screen === "letter" && leaving === null)}>
        <LetterScreen onStart={handleStartWorking} />
      </div>
      <div className={layer("gameover", screen === "gameover" || leaving === "gameover", screen === "gameover" && leaving === null)}>
        <GameOverScreen onTryAgain={resetToLiving} />
      </div>
      <div className={layer("congrats", screen === "congrats" || leaving === "congrats", screen === "congrats" && leaving === null)}>
        <CongratsScreen kidCount={play.kids.length} onPlayAgain={resetToLiving} />
      </div>
      {nightPhase !== "none" ? (
        <div className={layer("night", screen === "night" || leaving === "night", false)}>
          <NightTransition onFinished={finishNight} onPictureReady={() => setNightPictureReady(true)} />
        </div>
      ) : null}
      {titleMounted ? (
        <div className={`screen-layer title-fade ${leaving === "title" ? "is-leaving" : ""}`}>
          <TitleScreen
            hasSave={savePresent}
            settings={settings}
            settingsOpen={settingsOpen}
            warningOpen={warningOpen}
            onPlay={handlePlay}
            onContinue={handleContinue}
            onOpenSettings={() => setSettingsOpen(true)}
            onCloseSettings={() => setSettingsOpen(false)}
            onSettingsChange={setSettings}
            onCancelNewGame={() => setWarningOpen(false)}
            onConfirmNewGame={handleConfirmNewGame}
          />
        </div>
      ) : null}
      <div className="rotate-hint" role="status">
        <div className="rotate-hint-icon" aria-hidden="true" />
        <div>Please turn your device sideways to play Aelia&apos;s Orphanage.</div>
      </div>
    </div>
  );
}
