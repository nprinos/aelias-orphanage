import { useEffect } from "react";
import { ROOMS } from "./rooms";
import type { RoomId } from "./types";

type OrphanageMapProps = {
  room: RoomId;
  arrivalWaiting?: boolean;
  onClose: () => void;
  onChoose: (room: RoomId) => void;
};

export default function OrphanageMap({ room, arrivalWaiting = false, onClose, onChoose }: OrphanageMapProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="map-backdrop"
      onPointerDown={(event) => {
        event.stopPropagation();
        onClose();
      }}
    >
      <div
        className="map-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="map-title"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <div className="map-inner">
          <div className="map-art">
            <img src="./map/map_expanded_bg.png" alt="" draggable={false} />
            {ROOMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`map-pill ${arrivalWaiting && item.id === "checkin" ? "is-arrival" : ""}`}
                style={{ left: `${(item.mapX / 1280) * 100}%`, top: `${(item.mapY / 720) * 100}%` }}
                onClick={() => onChoose(item.id)}
              >
                {arrivalWaiting && item.id === "checkin" ? "✦ Check-in · New Kid!" : item.label}
                {item.id === room ? (
                  <img className="map-pin" src="./map/pink_pin.png" alt="" draggable={false} />
                ) : null}
              </button>
            ))}
          </div>
          <div className="map-bar">
            <h2 id="map-title">Orphanage Map</h2>
            <button type="button" className="map-close" aria-label="Close map" onClick={onClose}>
              <span>&times;</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
