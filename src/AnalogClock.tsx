import { formatClock } from "./game";

export default function AnalogClock({ minutes }: { minutes: number }) {
  const clock = formatClock(minutes);
  return (
    <div className="analog-clock" aria-label={`Game time ${clock.label} ${clock.badge}`}>
      <img src="./assets/v4/images/clock_3_face.png" alt="" draggable={false} />
      <div className="clock-face-cover" />
      <div className="clock-hand hour" style={{ transform: `rotate(${clock.hourAngle}deg)` }} />
      <div className="clock-hand minute" style={{ transform: `rotate(${clock.minuteAngle}deg)` }} />
      <div className="clock-pin" />
      <div className="clock-badge">{clock.badge}</div>
      <div className="clock-readout">
        {clock.label} {clock.badge}
      </div>
    </div>
  );
}
