import type { RoomId } from "./types";

/**
 * Per-room walkable floor for Aelia's feet.
 * Coordinates are normalized to the room artwork itself (0..1 across the image),
 * so they stay pinned to the painted floor/furniture whatever the screen aspect
 * ratio (the background uses object-fit: cover, centered).
 * Walkable = inside "floor" polygon AND outside every "obstacles" polygon.
 */
export type Pt = [number, number];
export type Zone = { w: number; h: number; floor: Pt[]; obstacles: Pt[][] };

const DAY: Record<RoomId, Zone> = {
  checkin: {
    w: 1280, h: 720,
    floor: [[0.0, 0.545], [0.43, 0.545], [0.437, 0.662], [1.0, 0.662], [1.0, 1.0], [0.0, 1.0]],
    obstacles: [
      [[0.0, 0.5], [0.158, 0.5], [0.158, 0.568], [0.0, 0.568]], // flower pots
    ],
  },
  living: {
    w: 1280, h: 720,
    floor: [[0.0, 0.562], [1.0, 0.562], [1.0, 1.0], [0.0, 1.0]],
    obstacles: [
      [[0.0, 0.5], [0.208, 0.5], [0.208, 0.658], [0.0, 0.658]], // left bookshelf
      [[0.812, 0.5], [1.0, 0.5], [1.0, 0.66], [0.812, 0.66]], // right bookshelf
      [[0.355, 0.53], [0.65, 0.53], [0.65, 0.69], [0.355, 0.69]], // coffee table
    ],
  },
  kitchen: {
    w: 1280, h: 720,
    floor: [[0.0, 0.712], [1.0, 0.712], [1.0, 1.0], [0.0, 1.0]],
    obstacles: [
      [[0.0, 0.45], [0.322, 0.45], [0.322, 0.795], [0.215, 0.822], [0.1, 0.842], [0.0, 0.828]], // dining table + chairs
      [[0.818, 0.55], [0.905, 0.55], [0.905, 0.848], [0.818, 0.848]], // stove
      [[0.905, 0.5], [1.0, 0.5], [1.0, 0.935], [0.905, 0.935]], // fridge
    ],
  },
  bedroom: {
    w: 1280, h: 720,
    floor: [[0.0, 0.672], [1.0, 0.672], [1.0, 1.0], [0.0, 1.0]],
    obstacles: [
      [[0.0, 0.5], [0.156, 0.5], [0.156, 0.882], [0.0, 0.882]], // left bookshelf
      [[0.06, 0.5], [0.468, 0.5], [0.468, 0.772], [0.3, 0.815], [0.17, 0.835], [0.06, 0.83]], // left bunks
      [[0.532, 0.5], [0.94, 0.5], [0.94, 0.835], [0.82, 0.84], [0.7, 0.815], [0.532, 0.772]], // right bunks
      [[0.885, 0.5], [1.0, 0.5], [1.0, 0.888], [0.885, 0.888]], // right bookshelf
    ],
  },
  bathroom: {
    w: 1280, h: 720,
    floor: [[0.0, 0.648], [1.0, 0.648], [1.0, 1.0], [0.0, 1.0]],
    obstacles: [
      [[0.20, 0.5], [0.39, 0.5], [0.39, 0.75], [0.20, 0.75]], // left stool + sink pedestal
      [[0.59, 0.5], [0.78, 0.5], [0.78, 0.75], [0.59, 0.75]], // right stool + sink pedestal
    ],
  },
  playroom: {
    w: 1280, h: 720,
    floor: [[0.0, 0.515], [1.0, 0.515], [1.0, 1.0], [0.0, 1.0]],
    obstacles: [
      [[0.0, 0.4], [0.228, 0.4], [0.228, 0.59], [0.0, 0.59]], // left shelf
      [[0.255, 0.4], [0.482, 0.4], [0.482, 0.58], [0.255, 0.58]], // dollhouse
      [[0.495, 0.4], [0.785, 0.4], [0.785, 0.59], [0.495, 0.59]], // craft table
      [[0.83, 0.4], [1.0, 0.4], [1.0, 0.605], [0.83, 0.605]], // right shelf
    ],
  },
  library: {
    w: 1280, h: 720,
    floor: [[0.0, 0.69], [1.0, 0.69], [1.0, 1.0], [0.0, 1.0]],
    obstacles: [
      [[0.0, 0.4], [0.305, 0.4], [0.305, 0.74], [0.0, 0.74]], // left bookshelf
      [[0.325, 0.4], [0.425, 0.4], [0.425, 0.81], [0.325, 0.81]], // globe stand
      [[0.42, 0.4], [0.565, 0.4], [0.565, 0.705], [0.42, 0.705]], // middle bookshelf
      [[0.555, 0.4], [0.905, 0.4], [0.905, 0.755], [0.555, 0.755]], // window seat
      [[0.9, 0.4], [1.0, 0.4], [1.0, 0.805], [0.9, 0.805]], // right bookshelf
    ],
  },
};

/** Night bedroom artwork (lucy_sleep_3.jpg) shown while kids sleep: same layout, different framing. */
const BEDROOM_SLEEP: Zone = {
  w: 520, h: 390,
  floor: [[0.0, 0.70], [1.0, 0.70], [1.0, 1.0], [0.0, 1.0]],
  obstacles: [
    [[0.0, 0.5], [0.165, 0.5], [0.165, 0.875], [0.0, 0.875]], // left bookshelf
    [[0.12, 0.5], [0.505, 0.5], [0.505, 0.795], [0.12, 0.80]], // left bunks
    [[0.545, 0.5], [0.885, 0.5], [0.885, 0.81], [0.545, 0.80]], // right bunks
    [[0.85, 0.5], [1.0, 0.5], [1.0, 0.89], [0.85, 0.89]], // right bookshelf
  ],
};

export function zoneFor(room: RoomId, sleeping: boolean): Zone {
  return room === "bedroom" && sleeping ? BEDROOM_SLEEP : DAY[room];
}

/** Maps stage fractions (Aelia's feet) <-> image fractions for object-fit: cover, centered. */
export class CoverMap {
  private scale: number;
  private ox: number;
  private oy: number;
  constructor(public sw: number, public sh: number, private iw: number, private ih: number) {
    this.scale = Math.max(sw / iw, sh / ih);
    this.ox = (iw * this.scale - sw) / 2;
    this.oy = (ih * this.scale - sh) / 2;
  }
  toImage(x: number, y: number): Pt {
    return [(x * this.sw + this.ox) / (this.iw * this.scale), (y * this.sh + this.oy) / (this.ih * this.scale)];
  }
  toStage(ix: number, iy: number): Pt {
    return [(ix * this.iw * this.scale - this.ox) / this.sw, (iy * this.ih * this.scale - this.oy) / this.sh];
  }
  /** Pixel distance in image space between two stage points. */
  imagePx(a: Pt, b: Pt): [number, number] {
    return [((b[0] - a[0]) * this.sw) / this.scale, ((b[1] - a[1]) * this.sh) / this.scale];
  }
}

function pip(x: number, y: number, poly: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const SIDE_MARGIN = 0.02; // keep feet just inside the visible stage edges
const BOTTOM_MARGIN = 0.012;
const CELL = 4; // image pixels per pathfinding cell

export class WalkArea {
  readonly map: CoverMap;
  private cols: number;
  private rows: number;
  private open: Uint8Array;
  constructor(public zone: Zone, sw: number, sh: number) {
    this.map = new CoverMap(sw, sh, zone.w, zone.h);
    this.cols = Math.ceil(zone.w / CELL);
    this.rows = Math.ceil(zone.h / CELL);
    this.open = new Uint8Array(this.cols * this.rows);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const p = this.map.toStage(((c + 0.5) * CELL) / zone.w, ((r + 0.5) * CELL) / zone.h);
        this.open[r * this.cols + c] = this.stageWalkable(p[0], p[1]) ? 1 : 0;
      }
    }
  }

  imageWalkable(ix: number, iy: number): boolean {
    if (!pip(ix, iy, this.zone.floor)) return false;
    return !this.zone.obstacles.some((o) => pip(ix, iy, o));
  }

  stageWalkable(x: number, y: number): boolean {
    if (x < SIDE_MARGIN || x > 1 - SIDE_MARGIN || y > 1 - BOTTOM_MARGIN) return false;
    const [ix, iy] = this.map.toImage(x, y);
    return this.imageWalkable(ix, iy);
  }

  private cellOk(c: number, r: number): boolean {
    return c >= 0 && r >= 0 && c < this.cols && r < this.rows && this.open[r * this.cols + c] === 1;
  }

  private cellOf(p: Pt): [number, number] {
    const [ix, iy] = this.map.toImage(p[0], p[1]);
    return [Math.floor((ix * this.zone.w) / CELL), Math.floor((iy * this.zone.h) / CELL)];
  }

  private cellCenter(c: number, r: number): Pt {
    return this.map.toStage(((c + 0.5) * CELL) / this.zone.w, ((r + 0.5) * CELL) / this.zone.h);
  }

  /** Nearest walkable stage point to p (p itself if already walkable). */
  nearest(p: Pt): Pt {
    if (this.stageWalkable(p[0], p[1])) return p;
    const [c0, r0] = this.cellOf(p);
    let best: Pt | null = null;
    let bestD = Infinity;
    const maxR = Math.max(this.cols, this.rows);
    for (let rad = 0; rad <= maxR; rad++) {
      for (let r = r0 - rad; r <= r0 + rad; r++) {
        for (let c = c0 - rad; c <= c0 + rad; c++) {
          if (Math.max(Math.abs(c - c0), Math.abs(r - r0)) !== rad) continue;
          if (!this.cellOk(c, r)) continue;
          const q = this.cellCenter(c, r);
          // nudge q slightly toward p but keep it inside the cell
          const d = (q[0] - p[0]) ** 2 * (this.map.sw / this.map.sh) ** 2 + (q[1] - p[1]) ** 2;
          if (d < bestD) { bestD = d; best = q; }
        }
      }
      if (best && rad > 2) break;
    }
    return best ?? p;
  }

  /** Straight line between two stage points stays walkable (sampled). */
  clearLine(a: Pt, b: Pt): boolean {
    const [dx, dy] = this.map.imagePx(a, b);
    const len = Math.hypot(dx, dy);
    const n = Math.max(1, Math.ceil(len / 2));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (!this.stageWalkable(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false;
    }
    return true;
  }

  /** Path of stage-space waypoints from "from" to "to" (goal moved to nearest walkable). */
  path(from: Pt, to: Pt): Pt[] {
    const start = this.nearest(from);
    const goal = this.nearest(to);
    if (this.clearLine(start, goal)) return [goal];
    const [sc, sr] = this.cellOf(start);
    const [gc, gr] = this.cellOf(goal);
    const s = sr * this.cols + sc;
    const g = gr * this.cols + gc;
    const N = this.cols * this.rows;
    const gScore = new Float32Array(N).fill(Infinity);
    const fScore = new Float32Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const h = (i: number) => Math.hypot((i % this.cols) - gc, Math.floor(i / this.cols) - gr);
    gScore[s] = 0;
    fScore[s] = h(s);
    const heap: number[] = [s];
    const push = (i: number) => {
      heap.push(i);
      let k = heap.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (fScore[heap[p]] <= fScore[heap[k]]) break;
        [heap[p], heap[k]] = [heap[k], heap[p]];
        k = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1, rr = l + 1;
          let m = k;
          if (l < heap.length && fScore[heap[l]] < fScore[heap[m]]) m = l;
          if (rr < heap.length && fScore[heap[rr]] < fScore[heap[m]]) m = rr;
          if (m === k) break;
          [heap[m], heap[k]] = [heap[k], heap[m]];
          k = m;
        }
      }
      return top;
    };
    let found = false;
    while (heap.length) {
      const cur = pop();
      if (cur === g) { found = true; break; }
      if (closed[cur]) continue;
      closed[cur] = 1;
      const c = cur % this.cols, r = Math.floor(cur / this.cols);
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!dc && !dr) continue;
          const nc = c + dc, nr = r + dr;
          if (!this.cellOk(nc, nr)) continue;
          if (dc && dr && (!this.cellOk(c + dc, r) || !this.cellOk(c, r + dr))) continue;
          const ni = nr * this.cols + nc;
          const t = gScore[cur] + (dc && dr ? Math.SQRT2 : 1);
          if (t < gScore[ni]) {
            gScore[ni] = t;
            fScore[ni] = t + h(ni);
            came[ni] = cur;
            push(ni);
          }
        }
      }
    }
    if (!found) return [goal];
    const cells: number[] = [];
    for (let i = g; i !== -1; i = came[i]) cells.push(i);
    cells.reverse();
    const pts: Pt[] = cells.map((i) => this.cellCenter(i % this.cols, Math.floor(i / this.cols)));
    pts[0] = start;
    pts[pts.length - 1] = goal;
    // string pulling
    const out: Pt[] = [];
    let anchor = pts[0];
    let i = 1;
    while (i < pts.length) {
      let j = pts.length - 1;
      while (j > i && !this.clearLine(anchor, pts[j])) j--;
      out.push(pts[j]);
      anchor = pts[j];
      i = j + 1;
    }
    return out;
  }

  /**
   * Move from p by (dx, dy) in stage fractions, sliding along blocked edges
   * instead of stopping dead on corners.
   */
  move(p: Pt, dx: number, dy: number): Pt {
    const tryPt = (q: Pt): boolean => this.stageWalkable(q[0], q[1]);
    const full: Pt = [p[0] + dx, p[1] + dy];
    if (tryPt(full)) return full;
    // slide: keep the component that is free
    const hx: Pt = [p[0] + dx, p[1]];
    const vy: Pt = [p[0], p[1] + dy];
    const okX = dx !== 0 && tryPt(hx);
    const okY = dy !== 0 && tryPt(vy);
    if (okX && okY) return Math.abs(dx) >= Math.abs(dy) ? hx : vy;
    if (okX) return hx;
    if (okY) return vy;
    // partial steps toward the edge
    for (const f of [0.5, 0.25]) {
      const q: Pt = [p[0] + dx * f, p[1] + dy * f];
      if (tryPt(q)) return q;
    }
    return p;
  }
}
