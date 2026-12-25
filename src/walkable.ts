import type { RoomId } from "./types";

/**
 * Per-room walkable floor for Aelia's feet.
 * Coordinates are normalized to the room artwork itself (0..1 across the image),
 * so they stay pinned to the painted floor/furniture whatever the screen aspect
 * ratio (the background uses object-fit: cover, centered).
 * Walkable = inside "floor" polygon AND outside every "obstacles" polygon.
 * Since 2026-12-22 the day rooms use Niko's hand-drawn blue walkable zones (floor only, no obstacle cutouts).
 * On 2026-12-23 every room's walkable zone was shrunk by 25% in area: each polygon was scaled toward its area
 * centroid by sqrt(0.75); in checkin, bedroom and playroom a concave corner poked outside the original zone, so
 * those were clipped to the original zone and the scale nudged slightly so the area stays 25% smaller.
 * On 2026-12-23 (Niko) the TOP edge of the walkable zone was pulled down to y 0.755 in checkin, living, kitchen,
 * bathroom and playroom so the main character's full head stays on screen; bedroom (0.78154) and library (0.76136)
 * were already lower. Everything below y 0.755 is unchanged, so left/right and bottom edges are exactly as before.
 */
export type Pt = [number, number];
export type Zone = { w: number; h: number; floor: Pt[]; obstacles: Pt[][] };

const DAY: Record<RoomId, Zone> = {
  // Walkable areas drawn by Niko (solid blue zones on the 4:3 iPad walkable-area pictures, 2026-12-22).
  // Stored in room-artwork coordinates (0..1), converted from the 1024x768 picture via object-fit: cover.
  checkin: {
    w: 1280, h: 720,
    // 2026-12-23: upper-left lobe pulled back from x 0.42383/0.42955 to x 0.345 so Aelia (sprite ~0.14 wide,
    // centered on her feet) stays clear of the left side of the check-in desk (desk left edge x ~0.438).
    // Also notched the strip in front of the desk's left end (x 0.345..0.50, y 0.70846..0.782) so a tap next to the
    // desk's left side no longer lands her feet on the top edge there; the notch bottom stays above every default spawn.
    floor: [[0.345, 0.755], [0.345, 0.782], [0.5, 0.782], [0.5, 0.755], [0.7879, 0.755], [0.7879, 0.93211], [0.20208, 0.93211], [0.20208, 0.755]],
    obstacles: [],
  },
  living: {
    w: 1280, h: 720,
    floor: [[0.79236, 0.755], [0.79236, 0.93195], [0.20691, 0.93195], [0.20691, 0.755]],
    obstacles: [],
  },
  kitchen: {
    w: 1280, h: 720,
    floor: [[0.76406, 0.755], [0.76406, 0.80133], [0.79959, 0.80133], [0.79959, 0.93439], [0.76406, 0.93439], [0.76406, 0.93552], [0.2135, 0.93552], [0.2135, 0.84079], [0.36636, 0.84079], [0.36636, 0.755]],
    obstacles: [],
  },
  bedroom: {
    w: 1280, h: 720,
    floor: [[0.31851, 0.78154], [0.68345, 0.78154], [0.68345, 0.80862], [0.72978, 0.80862], [0.72978, 0.87857], [0.76514, 0.87857], [0.76514, 0.88021], [0.79388, 0.88021], [0.79388, 0.93950], [0.68408, 0.93950], [0.68408, 0.94063], [0.31851, 0.94063], [0.31851, 0.93838], [0.27091, 0.93838], [0.27091, 0.94063], [0.20617, 0.94063], [0.20617, 0.88021], [0.23560, 0.88021], [0.23560, 0.87857], [0.27091, 0.87857], [0.27091, 0.80862], [0.31851, 0.80862]],
    obstacles: [],
  },
  bathroom: {
    w: 1280, h: 720,
    floor: [[0.56797, 0.755], [0.56797, 0.76041], [0.79314, 0.76041], [0.79314, 0.94083], [0.20833, 0.94083], [0.20833, 0.76041], [0.4335, 0.76041], [0.4335, 0.755]],
    obstacles: [],
  },
  playroom: {
    w: 1280, h: 720,
    floor: [[0.79345, 0.755], [0.79345, 0.93084], [0.20415, 0.93084], [0.20415, 0.755]],
    obstacles: [],
  },
  library: {
    w: 1280, h: 720,
    floor: [[0.43346, 0.76136], [0.57681, 0.76136], [0.57681, 0.79970], [0.64468, 0.79970], [0.64468, 0.83015], [0.71128, 0.83015], [0.71128, 0.85270], [0.76455, 0.85270], [0.76455, 0.94517], [0.71128, 0.94517], [0.71128, 0.94743], [0.57681, 0.94743], [0.57681, 0.94629], [0.20321, 0.94629], [0.20321, 0.81211], [0.30088, 0.81211], [0.30088, 0.78054], [0.43346, 0.78054]],
    obstacles: [],
  },
};


/**
 * Wide landscape iPhone (2.17:1, 1280x589) walkable zones approved by Niko (Dec 25, 2026).
 * Exact normalized 0..1 coordinates relative to the 1280x589 wide room artwork (public/rooms/wide/).
 */
const WIDE_DAY: Record<RoomId, Zone> = {
  checkin: {
    w: 1280, h: 589,
    floor: [[0.16562, 0.78268], [0.90703, 0.78268], [0.90703, 0.92869], [0.16562, 0.92869]],
    obstacles: [],
  },
  living: {
    w: 1280, h: 589,
    floor: [[0.26172, 0.80645], [0.73984, 0.80645], [0.73984, 0.86248], [0.85703, 0.86248], [0.85703, 0.93548], [0.14297, 0.93548], [0.14297, 0.86248], [0.26172, 0.86248]],
    obstacles: [],
  },
  kitchen: {
    w: 1280, h: 589,
    floor: [[0.39219, 0.80815], [0.71562, 0.80815], [0.71562, 0.93718], [0.39219, 0.93718]],
    obstacles: [],
  },
  playroom: {
    w: 1280, h: 589,
    floor: [[0.16328, 0.78438], [0.79375, 0.78438], [0.79375, 0.93379], [0.16328, 0.93379]],
    obstacles: [],
  },
  library: {
    w: 1280, h: 589,
    floor: [[0.25703, 0.86248], [0.62344, 0.86248], [0.62344, 0.94397], [0.25703, 0.94397]],
    obstacles: [],
  },
  bathroom: {
    w: 1280, h: 589,
    floor: [[0.45078, 0.79966], [0.58203, 0.79966], [0.58203, 0.86248], [0.73906, 0.86248], [0.73906, 0.95756], [0.25703, 0.95756], [0.25703, 0.86248], [0.45078, 0.86248]],
    obstacles: [],
  },
  bedroom: {
    w: 1280, h: 589,
    floor: [[0.35313, 0.81494], [0.65859, 0.81494], [0.65859, 0.96435], [0.35313, 0.96435]],
    obstacles: [],
  },
};

export function zoneFor(room: RoomId, wide = false): Zone {
  return wide ? WIDE_DAY[room] : DAY[room];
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
