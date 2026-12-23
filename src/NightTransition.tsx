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
    let began = false;
    preloadNightOwl();

    const finish = () => {
      if (finishedRef.current || cancelled) return;
      finishedRef.current = true;
      onFinishedRef.current();
    };

    // Follow the video clock every animation frame: stem fades + owl timing.
    const follow = () => {
      if (cancelled || finishedRef.current) return;
      if (!video.paused && !video.ended) {
        if (!began && video.currentTime > 0) {
          began = true;
          beginNightMusic();
        }
        if (began) updateNightMusic(video.currentTime);
        if (video.currentTime > 0) setVideoPainted(true);
      }
      raf = window.requestAnimationFrame(follow);
    };
    raf = window.requestAnimationFrame(follow);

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
    const attempt = video.play();
    if (attempt) {
      attempt.catch(() => {
        if (cancelled) return;
        finish();
      });
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      video.removeEventListener("ended", onEnded);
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
