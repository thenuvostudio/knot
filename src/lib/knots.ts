import type { Link, Page } from '../types';

/** Your Brain is a node in the knot graph, with this id. It is the hub that keeps every star connected. */
export const BRAIN = 'brain';

/**
 * Keep the knot graph healthy:
 *  1. drop knots that point at stars that no longer exist;
 *  2. if nothing is tied to Your Brain yet (older libraries), tie one star from each cluster to it,
 *     so every group of stars hangs off the brain;
 *  3. any star left with no knot at all is tied to Your Brain.
 * Returns the same array when nothing changed.
 */
export function ensureConnected(pages: Page[], links: Link[]): Link[] {
  const ids = new Set(pages.map(p => p.id));
  const ok = (id: string) => id === BRAIN || ids.has(id);
  let out = links.filter(([a, b]) => ok(a) && ok(b) && a !== b);
  let changed = out.length !== links.length;

  if (pages.length && !out.some(l => l.includes(BRAIN))) {
    const seen = new Set<string>();
    const adj = new Map<string, string[]>();
    for (const [a, b] of out) { adj.set(a, [...(adj.get(a) ?? []), b]); adj.set(b, [...(adj.get(b) ?? []), a]); }
    for (const p of pages) {
      if (seen.has(p.id)) continue;
      // first star of each cluster (in sky order) gets the knot to the brain
      const stack = [p.id]; seen.add(p.id);
      while (stack.length) for (const n of adj.get(stack.pop()!) ?? []) if (!seen.has(n)) { seen.add(n); stack.push(n); }
      out = [...out, [p.id, BRAIN]]; changed = true;
    }
  }
  for (const p of pages) if (!out.some(l => l.includes(p.id))) { out = [...out, [p.id, BRAIN]]; changed = true; }
  return changed ? out : links;
}
