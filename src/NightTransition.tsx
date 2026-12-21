type NightTransitionProps = {
  phase: "owl" | "rooster";
};

export default function NightTransition({ phase }: NightTransitionProps) {
  return (
    <div className="story-screen night-screen">
      <img
        className={`story-art night-art ${phase === "owl" ? "is-shown" : ""}`}
        src="./assets/v4/images/night_owl.jpg"
        alt=""
        draggable={false}
      />
      <img
        className={`story-art night-art ${phase === "rooster" ? "is-shown" : ""}`}
        src="./assets/v4/images/sunrise_rooster.jpg"
        alt=""
        draggable={false}
      />
    </div>
  );
}
