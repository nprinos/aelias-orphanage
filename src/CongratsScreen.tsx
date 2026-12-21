type CongratsScreenProps = {
  kidCount: number;
  onPlayAgain: () => void;
  onContinue: () => void;
};

export default function CongratsScreen({ kidCount, onPlayAgain, onContinue }: CongratsScreenProps) {
  const kidWord = kidCount === 1 ? "kid" : "kids";
  return (
    <div className="story-screen congrats-screen">
      <img className="story-art" src="./assets/v4/images/day10_congrats.jpg" alt="" draggable={false} />
      <div className="congrats-top">
        <h1>Congratulations!</h1>
        <p>You completed all 10 days at the Orphanage!</p>
      </div>
      <div className="congrats-bottom">
        <p>
          You cared for {kidCount} happy {kidWord}!
        </p>
        <div className="congrats-actions">
          <button type="button" className="story-btn play" onClick={onPlayAgain}>
            Play Again
          </button>
          <button type="button" className="story-btn cont" onClick={onContinue}>
            Keep Playing
          </button>
        </div>
      </div>
    </div>
  );
}
