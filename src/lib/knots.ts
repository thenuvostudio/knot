import type { Link, Page } from '../types';

/** Your Brain (the sun at the centre of the sky) is a node in the knot graph, with this id. */
export const BRAIN = 'brain';

/**
 * Keep the knot graph tidy: drop knots that point at stars that no longer exist, or tie a star to itself.
 * Stars are free to have no knot at all — nothing is tied to Your Brain unless you tie it.
 * Returns the same array when nothing changed.
 */
export function ensureConnected(pages: Page[], links: Link[]): Link[] {
  const ids = new Set(pages.map(p => p.id));
  const ok = (id: string) => id === BRAIN || ids.has(id);
  const out = links.filter(([a, b]) => ok(a) && ok(b) && a !== b);
  return out.length !== links.length ? out : links;
}
