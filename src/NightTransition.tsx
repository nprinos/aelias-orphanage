import { useEffect, useRef } from "react";
import { holdBackgroundMusicForNightVideo, playNightVideoSoundtrackFallback, stopNightVideoSoundtrackFallback } from "./audio";

export const MIDNIGHT_VIDEO_SRC = "./video/midnight_transition.mp4";
/** Option 2 midnight-to-morning video length (17.5 s). */
export const MIDNIGHT_VIDEO_MS = 17500;

type NightTransitionProps = {
  /** Game Sound toggle off or Volume at 0: the video plays silent too. */
  muted: boolean;
  /** Game Volume slider (0..1), applied to the video soundtrack. */
  volume: number;
  /** Called once when the video has finished (or failed), so the game can move on to morning. */
  onFinished: () => void;
};

/**
 * Midnight-to-morning: the approved Option 2 60 FPS video (17.5 s) with its own soundtrack
 * (piano + birds fade out, soft owl in the dark night, morning birds, piano fades back in).
 * No owl / rooster still images and no rooster sound.
 */
export default function NightTransition({ muted, volume, onFinished }: NightTransitionProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const finishedRef = useRef(false);
  const heldRef = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const soundRef = useRef({ muted, volume });
  soundRef.current = { muted, volume };

  const applySound = (video: HTMLVideoElement) => {
    const s = soundRef.current;
    video.muted = s.muted || s.volume <= 0 || video.dataset.silentFallback === "1";
    video.volume = Math.max(0, Math.min(1, s.volume));
  };

  // Live Sound toggle / Volume changes while the video is playing.
  useEffect(() => {
    const video = videoRef.current;
    if (video) applySound(video);
  }, [muted, volume]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let cancelled = false;

    const holdMusic = () => {
      if (heldRef.current) return;
      heldRef.current = true;
      // The video carries its own piano fade-out: silence the game music so the piano never doubles.
      holdBackgroundMusicForNightVideo();
    };
    const finish = () => {
      if (finishedRef.current || cancelled) return;
      finishedRef.current = true;
      onFinishedRef.current();
    };
    const onPlaying = () => holdMusic();

    video.addEventListener("playing", onPlaying);
    video.addEventListener("ended", finish);
    applySound(video);
    try {
      video.currentTime = 0;
    } catch {
      /* ignore */
    }
    const attempt = video.play();
    if (attempt) {
      attempt.catch(async () => {
        if (cancelled) return;
        // Sound playback refused (autoplay policy): play the picture muted and, unless the game is
        // muted, play the same soundtrack through the already-unlocked Web Audio context.
        video.dataset.silentFallback = "1";
        video.muted = true;
        try {
          await video.play();
        } catch {
          finish();
          return;
        }
        if (cancelled) return;
        holdMusic();
        const s = soundRef.current;
        if (!s.muted && s.volume > 0) void playNightVideoSoundtrackFallback(MIDNIGHT_VIDEO_SRC, s.volume);
      });
    }

    return () => {
      cancelled = true;
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("ended", finish);
      try {
        video.pause();
      } catch {
        /* ignore */
      }
      stopNightVideoSoundtrackFallback();
    };
  }, []);

  return (
    <div className="story-screen night-screen">
      <video
        ref={videoRef}
        className="story-art night-video"
        src={MIDNIGHT_VIDEO_SRC}
        poster="./video/midnight_transition_poster.jpg"
        playsInline
        preload="auto"
        muted={muted}
        disablePictureInPicture
        disableRemotePlayback
      />
    </div>
  );
}
