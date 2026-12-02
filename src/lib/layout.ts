import type { Link, Page } from '../types';
import { BRAIN } from './knots';

/*
 * Sky layout rule: Your Brain is the centre, and distance follows the knots.
 *   • Stars knotted straight to Your Brain sit on an inner ring around it.
 *   • A star that reaches the brain only through other stars sits further out than the star it hangs from,
 *     and close to it, like a moon near its planet.
 * `arrange` only moves stars that break the rule, so stars you placed by hand stay put when they're fine.
 *
 * Distances are in % of the sky's width (vertical distances are scaled by the sky's aspect ratio).
 */
const INNER_MIN = 9, INNER_MAX = 30;   // ring for stars knotted to Your Brain
const OUTWARD = 5;                     // a child must be at least this much further out than its parent star
const NEAR_MAX = 20, NEAR_MIN = 5;     // …and this close to it
const NEAR_IDEAL = 12;                 // where a child is put when it has to move
const SPREAD = 0.45;                   // radians between candidate spots around "straight out"
// keep clear of other stars and their labels: labels are wide, so need more room side-to-side than up-and-down
const CLEAR_X = 17, CLEAR_Y = 7;       // % of sky width / % of sky height

const skyAspect = () => (typeof window === 'undefined' ? 1.6 : Math.max(0.6, innerWidth / Math.max(300, innerHeight - 188)));

/** How many knots away from Your Brain each star is (1 = knotted to it directly). */
export function depths(links: Link[]): Map<string, number> {
  const adj = new Map<string, string[]>();
  for (const [a, b] of links) { adj.set(a, [...(adj.get(a) ?? []), b]); adj.set(b, [...(adj.get(b) ?? []), a]); }
  const d = new Map<string, number>([[BRAIN, 0]]), q = [BRAIN];
  while (q.length) { const n = q.shift()!; for (const m of adj.get(n) ?? []) if (!d.has(m)) { d.set(m, d.get(n)! + 1); q.push(m); } }
  d.delete(BRAIN);
  return d;
}

export function arrange(pages: Page[], links: Link[], aspect = skyAspect()): Page[] {
  const depth = depths(links);
  const pos = new Map(pages.map(p => [p.id, { u: p.x - 50, v: (p.y - 50) / aspect }]));
  const r = (id: string) => { const p = pos.get(id)!; return Math.hypot(p.u, p.v); };
  const dist = (a: string, b: string) => { const p = pos.get(a)!, q = pos.get(b)!; return Math.hypot(p.u - q.u, p.v - q.v); };
  const placedAround = new Map<string, number>();
  const neighbours = (id: string) => links.filter(l => l.includes(id)).map(l => (l[0] === id ? l[1] : l[0]));

  const order = pages.filter(p => depth.has(p.id)).sort((a, b) => depth.get(a.id)! - depth.get(b.id)!);
  for (const p of order) {
    const d = depth.get(p.id)!, me = pos.get(p.id)!;
    if (d === 1) {
      const rr = r(p.id);
      if (rr < INNER_MIN || rr > INNER_MAX) {
        const want = Math.min(INNER_MAX, Math.max(INNER_MIN, rr)), ang = rr < 0.01 ? Math.random() * Math.PI * 2 : Math.atan2(me.v, me.u);
        me.u = Math.cos(ang) * want; me.v = Math.sin(ang) * want;
      }
      continue;
    }
    // parent = the closest neighbour one step nearer to Your Brain
    const parents = neighbours(p.id).filter(n => n !== BRAIN && depth.get(n) === d - 1 && pos.has(n));
    if (!parents.length) continue;
    const parent = parents.sort((a, b) => dist(p.id, a) - dist(p.id, b))[0];
    const ok = r(p.id) >= r(parent) + OUTWARD && dist(p.id, parent) <= NEAR_MAX && dist(p.id, parent) >= NEAR_MIN;
    if (ok) continue;
    // try spots around "straight out" from the parent (0, +a, −a, +2a, −2a …), at two distances,
    // and take the first that is inside the sky and clear of other stars
    const pp = pos.get(parent)!, base = Math.hypot(pp.u, pp.v) < 0.01 ? 0 : Math.atan2(pp.v, pp.u);
    const inSky = (u: number, v: number) => u > -46 && u < 46 && v * aspect > -44 && v * aspect < 44;
    const clear = (u: number, v: number) => pages.every(q => { if (q.id === p.id) return true; const o = pos.get(q.id)!; return ((o.u - u) / CLEAR_X) ** 2 + (((o.v - v) * aspect) / CLEAR_Y) ** 2 >= 1; });
    let best: { u: number; v: number } | null = null;
    for (const dist0 of [NEAR_IDEAL, 16, NEAR_MAX - 1]) {
      for (let k = 0; k < 11 && !best; k++) {
        const ang = base + (k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * SPREAD);
        const u = pp.u + Math.cos(ang) * dist0, v = pp.v + Math.sin(ang) * dist0;
        if (inSky(u, v) && clear(u, v) && Math.hypot(u, v) >= r(parent) + OUTWARD) best = { u, v };
      }
      if (best) break;
    }
    if (!best) { const k = placedAround.get(parent) ?? 0; const ang = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * SPREAD; best = { u: pp.u + Math.cos(ang) * NEAR_IDEAL, v: pp.v + Math.sin(ang) * NEAR_IDEAL }; }
    placedAround.set(parent, (placedAround.get(parent) ?? 0) + 1);
    me.u = best.u; me.v = best.v;
  }

  return pages.map(p => {
    const q = pos.get(p.id)!;
    const x = Math.round(Math.min(96, Math.max(4, 50 + q.u)) * 100) / 100;
    const y = Math.round(Math.min(94, Math.max(6, 50 + q.v * aspect)) * 100) / 100;
    return Math.abs(x - p.x) < 0.01 && Math.abs(y - p.y) < 0.01 ? p : { ...p, x, y };
  });
}
