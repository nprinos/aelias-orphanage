export default function GameOverScreen({ onTryAgain }: { onTryAgain: () => void }) {
  return (
    <div className="story-screen gameover-screen">
      <img className="story-art" src="./assets/v4/images/gameover_4.jpg" alt="" draggable={false} />
      <div className="story-banner">
        <h1>Game Over</h1>
        <p>The stars ran out. You can try the orphanage day again.</p>
        <button type="button" className="story-btn play" onClick={onTryAgain}>
          Try Again
        </button>
      </div>
    </div>
  );
}
