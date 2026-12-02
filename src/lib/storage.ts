import { invoke } from '@tauri-apps/api/core';
import type { Library } from '../types';

/** True inside the Tauri app; false when the front end runs in a plain browser (`npm run dev`). */
export const inTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
const LS_KEY = 'knot-library';

export async function loadLibrary(): Promise<Library | null> {
  if (inTauri) return (await invoke<Library | null>('load_library')) ?? null;
  try { const s = localStorage.getItem(LS_KEY); return s ? JSON.parse(s) : null; } catch { return null; }
}

export async function saveLibrary(lib: Library): Promise<void> {
  if (inTauri) { await invoke('save_library', { library: lib }); return; }
  try { localStorage.setItem(LS_KEY, JSON.stringify(lib)); } catch { /* storage full or blocked */ }
}
