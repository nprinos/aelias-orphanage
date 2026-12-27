import { useEffect, useRef, useState } from "react";
import { beginNightMusic, endNightMusic, preloadNightOwl, updateNightMusic } from "./audio";

export const MIDNIGHT_VIDEO_SRC = "./video/midnight_transition.mp4";
export const MIDNIGHT_POSTER_SRC = "./video/midnight_transition_poster.jpg";
/** Option 2 midnight-to-morning video length (17.5 s). */
export const MIDNIGHT_VIDEO_MS = 17500;

type NightTransitionProps = {
  /** Called once when the video has finished (or failed), so the game can move on to morning. */
  onFinished: () => void;
  /** Called once the night exterior picture (poster / first video frame) is painted, so the layer can fade in. */
  onPictureReady: () => void;
};

/**
 * Midnight-to-morning: the approved Option 2 60 FPS video (17.5 s), always muted. The video's baked-in
 * soundtrack is never played: the live game piano + birds keep playing and follow the video clock
 * (fade out over the first 5 s, owl in the dark night from ./audio/night_owl.mp3, morning birds and
 * piano fade back in), all through the game's Web Audio engine with the Sound toggle and Volume.
 * A decoded poster image (the starry night exterior, identical to frame 1) sits on top of the video
 * until the video has painted its first frame, so the layer never shows an empty / blue video box.
 * No owl / rooster still images and no rooster sound.
 */
export default function NightTransition({ onFinished, onPictureReady }: NightTransitionProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const finishedRef = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const onPictureReadyRef = useRef(onPictureReady);
  onPictureReadyRef.current = onPictureReady;
  const [posterReady, setPosterReady] = useState(false);
  const [videoPainted, setVideoPainted] = useState(false);

  useEffect(() => {
    if (posterReady) onPictureReadyRef.current();
  }, [posterReady]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let cancelled = false;
    let raf = 0;
    let backupTimer = 0;
    let began = false;
    // Wall-clock anchor of the soundtrack timeline (video frame 1). The fades follow the video clock,
    // but if that clock stalls or never advances (some iOS WKWebView playback paths report a frozen
    // currentTime), the wall clock keeps the timeline moving so the fades still happen on time.
    let anchorWall = 0;
    let anchorVideo = 0;
    let lastVideoTime = -1;
    let lastAdvanceWall = 0;
    preloadNightOwl();

    const finish = () => {
      if (finishedRef.current || cancelled) return;
      finishedRef.current = true;
      onFinishedRef.current();
    };

    const begin = () => {
      if (began || cancelled || finishedRef.current) return;
      began = true;
      const now = performance.now();
      anchorWall = now;
      anchorVideo = Math.max(0, video.currentTime);
      lastVideoTime = video.currentTime;
      lastAdvanceWall = now;
      beginNightMusic();
    };

    // Soundtrack timeline: stem fades + owl timing.
    const follow = () => {
      if (cancelled || finishedRef.current) return;
      const now = performance.now();
      const vt = video.currentTime;
      if (!began && !video.paused && !video.ended && (vt > 0 || video.readyState >= 3)) begin();
      if (began) {
        if (vt !== lastVideoTime) {
          lastVideoTime = vt;
          lastAdvanceWall = now;
        }
        const wall = anchorVideo + (now - anchorWall) / 1000;
        const stalled = now - lastAdvanceWall > 300;
        // Re-anchor the wall clock whenever the video clock is moving normally.
        if (!stalled && vt > 0) {
          anchorWall = now;
          anchorVideo = vt;
        }
        const t = video.ended ? MIDNIGHT_VIDEO_MS / 1000 : stalled ? Math.max(vt, wall) : vt;
        updateNightMusic(Math.min(MIDNIGHT_VIDEO_MS / 1000, t));
        if (vt > 0) setVideoPainted(true);
      }
    };
    const loop = () => {
      follow();
      if (!cancelled && !finishedRef.current) raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    // Backup ticker: keeps the fades going even if animation frames are throttled or paused.
    backupTimer = window.setInterval(follow, 50);

    const onPlaying = () => {
      begin();
      follow();
    };
    video.addEventListener("playing", onPlaying);
    video.addEventListener("timeupdate", follow);

    const onEnded = () => {
      updateNightMusic(MIDNIGHT_VIDEO_MS / 1000);
      finish();
    };
    video.addEventListener("ended", onEnded);
    video.muted = true;
    try {
      if (video.currentTime !== 0) video.currentTime = 0;
    } catch {
      /* ignore */
    }
    // A rejected play() (e.g. AbortError on iOS WKWebView when playback is interrupted) must NOT end the
    // night: that used to call finishNight right at the start of the midnight crossfade. Retry a few times;
    // if the video still cannot play, keep the night picture and run the full 17.5 s on the wall clock
    // (soundtrack timeline included) before moving on to morning.
    let playRetries = 0;
    let retryTimer = 0;
    let fallbackStart = 0;
    let fallbackTimer = 0;
    const startFallbackClock = () => {
      if (cancelled || finishedRef.current || fallbackStart) return;
      fallbackStart = performance.now();
      begin();
      fallbackTimer = window.setInterval(() => {
        if (cancelled || finishedRef.current) return;
        const t = (performance.now() - fallbackStart) / 1000;
        updateNightMusic(Math.min(MIDNIGHT_VIDEO_MS / 1000, t));
        if (t * 1000 >= MIDNIGHT_VIDEO_MS) finish();
      }, 50);
    };
    const tryPlay = () => {
      if (cancelled || finishedRef.current) return;
      let attempt: Promise<void> | undefined;
      try {
        attempt = video.play();
      } catch {
        attempt = Promise.reject(new Error("play failed"));
      }
      if (!attempt) return;
      attempt.catch(() => {
        if (cancelled || finishedRef.current) return;
        if (!video.paused && !video.ended) return; // actually playing
        if (playRetries < 5) {
          playRetries += 1;
          retryTimer = window.setTimeout(tryPlay, 250);
          return;
        }
        startFallbackClock();
      });
    };
    tryPlay();
    const onError = () => {
      if (cancelled || finishedRef.current) return;
      startFallbackClock();
    };
    video.addEventListener("error", onError);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      window.clearInterval(backupTimer);
      window.clearTimeout(retryTimer);
      window.clearInterval(fallbackTimer);
      video.removeEventListener("error", onError);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("timeupdate", follow);
      try {
        video.pause();
      } catch {
        /* ignore */
      }
      endNightMusic();
    };
  }, []);

  return (
    <div className="story-screen night-screen">
      <video
        ref={videoRef}
        className="story-art night-video"
        src={MIDNIGHT_VIDEO_SRC}
        poster={MIDNIGHT_POSTER_SRC}
        playsInline
        preload="auto"
        muted
        disablePictureInPicture
        disableRemotePlayback
      />
      <img
        className={`night-poster${videoPainted ? " is-hidden" : ""}`}
        src={MIDNIGHT_POSTER_SRC}
        alt=""
        draggable={false}
        ref={(img) => {
          if (img && img.complete && img.naturalWidth > 0) {
            if (typeof img.decode === "function") {
              img.decode().then(() => setPosterReady(true)).catch(() => setPosterReady(true));
            } else {
              setPosterReady(true);
            }
          }
        }}
        onError={() => setPosterReady(true)}
        onLoad={(event) => {
          const img = event.currentTarget;
          if (typeof img.decode === "function") {
            img.decode().then(() => setPosterReady(true)).catch(() => setPosterReady(true));
          } else {
            setPosterReady(true);
          }
        }}
      />
    </div>
  );
}
