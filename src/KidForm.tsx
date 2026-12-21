import type { KidProfile } from "./game";

type KidFormProps = {
  kid: KidProfile;
  onAccept: () => void;
  onReject: () => void;
};

const STRIPS = [
  { key: "name", label: "Name", left: "52.88%", top: "22.31%", width: "32.12%", height: "7.44%" },
  { key: "age", label: "Age", left: "53.08%", top: "35.38%", width: "31.54%", height: "4.87%" },
  { key: "loves", label: "Loves", left: "53.08%", top: "45.38%", width: "31.73%", height: "4.87%" },
  { key: "notes", label: "Notes", left: "53.08%", top: "54.87%", width: "22.88%", height: "4.87%" },
] as const;

export default function KidForm({ kid, onAccept, onReject }: KidFormProps) {
  const values = {
    name: kid.name,
    age: String(kid.age),
    loves: kid.loves,
    notes: kid.notes,
  };

  return (
    <div className="modal-backdrop kid-form-backdrop" onPointerDown={(event) => event.stopPropagation()}>
      <div className="kid-form" role="dialog" aria-modal="true" aria-label={`${kid.name} arrival form`}>
        <div className="kid-form-art">
          <img src="./assets/v4/images/form_3.jpg" alt="" draggable={false} />
          <div className="kid-form-portrait">
            <img src="./assets/v4/images/lucy_opt3_transparent.png" alt="" draggable={false} />
          </div>
          {STRIPS.map((strip) => (
            <div
              key={strip.key}
              className="kid-form-strip"
              style={{ left: strip.left, top: strip.top, width: strip.width, height: strip.height }}
            >
              {values[strip.key]}
            </div>
          ))}
        </div>
        <div className="kid-form-actions">
          <button type="button" className="story-btn play" onClick={onAccept}>
            Accept
          </button>
          <button type="button" className="story-btn cont" onClick={onReject}>
            Reject
          </button>
        </div>
      </div>
    </div>
  );
}
