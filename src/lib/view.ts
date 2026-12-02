import { useKnot } from '../store';

/*
 * The sky is an endless canvas (like Miro): pan by dragging empty space or scrolling,
 * zoom with pinch / ⌘-scroll / the toolbox, and "Fit" frames every star.
 * The world element is drawn with  transform: translate(pan) scale(zoom)  around its centre.
 */
export const ZOOM_MIN = 0.25, ZOOM_MAX = 2.5;
const clampZ = (z: number) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));

let world: HTMLElement | null = null;
export const registerWorld = (el: HTMLElement | null) => { world = el; };
const centre = () => (world ? { cx: world.offsetLeft + world.offsetWidth / 2, cy: world.offsetTop + world.offsetHeight / 2 } : { cx: innerWidth / 2, cy: innerHeight / 2 });

/** Zoom to `z`, keeping the sky point under screen point (px, py) where it is. */
export function zoomAt(z: number, px: number, py: number, animate = false) {
  const s = useKnot.getState(), nz = clampZ(z), { cx, cy } = centre();
  const lx = (px - cx - s.pan.x) / s.zoom, ly = (py - cy - s.pan.y) / s.zoom;
  s.setView(nz, { x: px - cx - lx * nz, y: py - cy - ly * nz }, animate);
}
/** Zoom in or out around the middle of the view. */
export function zoomBy(factor: number) { const { cx, cy } = centre(); zoomAt(useKnot.getState().zoom * factor, cx, cy, true); }
export function panBy(dx: number, dy: number) { const s = useKnot.getState(); s.setView(s.zoom, { x: s.pan.x + dx, y: s.pan.y + dy }, false); }

/** Frame every star (and Your Brain) in the view. */
export function fitAll(animate = true) {
  const s = useKnot.getState(); if (!world) return;
  const W = world.offsetWidth, H = world.offsetHeight;
  const pts = [{ x: 0, y: 0 }, ...s.pages.map(p => ({ x: (p.x / 100) * W - W / 2, y: (p.y / 100) * H - H / 2 }))];
  const minX = Math.min(...pts.map(p => p.x)) - 110, maxX = Math.max(...pts.map(p => p.x)) + 110;   // room for labels
  const minY = Math.min(...pts.map(p => p.y)) - 40, maxY = Math.max(...pts.map(p => p.y)) + 60;
  const z = clampZ(Math.min(1.4, W / (maxX - minX), H / (maxY - minY)));
  s.setView(z, { x: -((minX + maxX) / 2) * z, y: -((minY + maxY) / 2) * z }, animate);
}
