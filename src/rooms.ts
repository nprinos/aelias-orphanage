import type { RoomId } from "./types";

export type RoomInfo = {
  id: RoomId;
  label: string;
  mapX: number;
  mapY: number;
};

export const ROOMS: RoomInfo[] = [
  { id: "bedroom", label: "Bedroom", mapX: 360, mapY: 292 },
  { id: "bathroom", label: "Bathroom", mapX: 672, mapY: 262 },
  { id: "library", label: "Library", mapX: 838, mapY: 300 },
  { id: "playroom", label: "Playroom", mapX: 1038, mapY: 322 },
  { id: "checkin", label: "Check-in Entrance", mapX: 358, mapY: 474 },
  { id: "living", label: "Living Room", mapX: 626, mapY: 462 },
  { id: "kitchen", label: "Kitchen", mapX: 905, mapY: 548 },
];

export const ROOM_IDS = ROOMS.map((room) => room.id);

export function isRoomId(value: unknown): value is RoomId {
  return typeof value === "string" && ROOM_IDS.includes(value as RoomId);
}
