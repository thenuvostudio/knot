import { invoke } from '@tauri-apps/api/core';
import { inTauri } from './storage';

/*
 * Attachments (whiteboards for now) live in <pages folder>/attachments/ in the desktop app,
 * and in localStorage when the front end runs in a plain browser (npm run dev / tests).
 */
const LS = 'knot-att:';

export async function readAttachment(name: string): Promise<string | null> {
  if (inTauri) return (await invoke<string | null>('read_attachment', { name })) ?? null;
  try { return localStorage.getItem(LS + name); } catch { return null; }
}

export async function writeAttachment(name: string, content: string): Promise<void> {
  if (inTauri) { await invoke('write_attachment', { name, content }); return; }
  try { localStorage.setItem(LS + name, content); } catch { /* storage full or blocked */ }
}

export const newWhiteboardName = () => `wb-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.excalidraw`;
