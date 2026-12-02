import { useKnot, type Hover } from '../store';

// Hover dialog timing shared by stars, Your Brain and the dialog itself:
// show after a short delay, and hide a moment after the pointer leaves (so it can move onto the dialog).
let showT: ReturnType<typeof setTimeout> | undefined;
let hideT: ReturnType<typeof setTimeout> | undefined;

export function hoverIn(h: NonNullable<Hover>) {
  clearTimeout(hideT); clearTimeout(showT);
  showT = setTimeout(() => useKnot.getState().set('hover', h), 110);
}
export function hoverOut() {
  clearTimeout(showT);
  hideT = setTimeout(() => useKnot.getState().set('hover', null), 200);
}
export function hoverKeep() { clearTimeout(hideT); }
export function hoverNow(h: Hover) { clearTimeout(showT); clearTimeout(hideT); useKnot.getState().set('hover', h); }
