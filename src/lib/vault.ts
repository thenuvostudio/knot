import { invoke } from '@tauri-apps/api/core';
import { useKnot } from '../store';
import { CLASS, DEFAULT_BG, TAG_COLORS } from '../data/constants';
import { sampleLibrary } from '../data/sample';
import { fileNameFor, markdownToBlocks, pageToMarkdown, parseFile } from './markdown';
import { uid } from './util';
import type { Center, Library, Link, Page, Tag } from '../types';

/*
 * The vault: a folder the user picks. Each page is "<title>.md"; sky-wide data
 * (tags, knots, background, settings) is ".knot/sky.json". This module loads the folder
 * into the store and writes changes back, a moment after you stop typing.
 */

export interface VaultInfo { path: string; empty: boolean }
interface VaultData { pages: { file: string; content: string; modified: number }[]; sky: string | null }
interface Sky { version: 1; tags: Tag[]; links: Link[]; background: string; showStarNames: boolean; showStarInfo: boolean; center: Center }

const files = new Map<string, string>();                                   // page id → file name
const extras = new Map<string, Record<string, unknown>>();                 // page id → other front matter keys (kept as-is)
const original = new Map<string, { blocks: unknown[]; body: string }>();   // page id → body as read, reused until edited in Knot

export const getVault = () => invoke<VaultInfo | null>('get_vault');
export const setVault = (path: string) => invoke<VaultInfo>('set_vault', { path });

export async function chooseFolder(): Promise<string | null> {
  const { open } = await import('@tauri-apps/plugin-dialog');
  const r = await open({ directory: true, multiple: false, title: 'Choose a folder for your Knot pages' });
  return typeof r === 'string' ? r : null;
}

const stem = (file: string) => file.replace(/\.md$/i, '');
const skyOf = (l: Pick<Library, 'tags' | 'links' | 'background' | 'showStarNames' | 'showStarInfo' | 'center'>): Sky => ({
  version: 1, tags: l.tags, links: l.links, background: l.background, showStarNames: l.showStarNames ?? true, showStarInfo: l.showStarInfo ?? true, center: l.center ?? { kind: 'sun' },
});

function render(p: Page, pages: Page[], tags: Tag[]): string {
  const titleOf = (id: string) => { const q = pages.find(x => x.id === id); return q ? stem(files.get(q.id) ?? fileNameFor(q, new Set())) : undefined; };
  const tagNames = p.tags.map(id => tags.find(t => t.id === id)?.name).filter(Boolean) as string[];
  const o = original.get(p.id);
  if (o && o.blocks === p.blocks) {
    // body not edited in Knot: keep the file's own Markdown exactly, only refresh the front matter
    const head = pageToMarkdown({ ...p, blocks: [] }, titleOf, tagNames, extras.get(p.id)).trimEnd();
    return `${head}\n${o.body.startsWith('\n') ? '' : '\n'}${o.body}`;
  }
  return pageToMarkdown(p, titleOf, tagNames, extras.get(p.id));
}

async function writePageNow(id: string) {
  const { pages, tags } = useKnot.getState();
  const p = pages.find(x => x.id === id); if (!p) return;
  const cur = files.get(id);
  const taken = new Set([...files.entries()].filter(([k]) => k !== id).map(([, f]) => f.toLowerCase()));
  const want = fileNameFor(p, taken);
  if (cur && cur !== want) await invoke('rename_page', { from: cur, to: want });
  files.set(id, want);
  await invoke('write_page', { file: want, content: render(p, pages, tags) });
}

/** Load the vault. An empty folder is filled with `seed` (or the previous single-file library, or the sample sky). */
export async function loadVault(seed?: Library): Promise<Library> {
  files.clear(); extras.clear(); original.clear();
  const data = await invoke<VaultData>('read_vault');
  let sky: Sky | null = null;
  try { sky = data.sky ? JSON.parse(data.sky) : null; } catch { sky = null; }

  if (!data.pages.length && !sky) {
    const lib = seed ?? (await invoke<Library | null>('load_library').catch(() => null)) ?? sampleLibrary();
    for (const p of lib.pages) {
      const taken = new Set([...files.values()].map(f => f.toLowerCase()));
      files.set(p.id, fileNameFor(p, taken));
    }
    for (const p of lib.pages) await invoke('write_page', { file: files.get(p.id)!, content: render(p, lib.pages, lib.tags) });
    await invoke('write_sky', { content: JSON.stringify(skyOf(lib), null, 2) });
    return lib;
  }

  // pass 1: front matter
  const tags: Tag[] = [...(sky?.tags ?? [])];
  let tagsAdded = false;
  const tagId = (name: string) => {
    let t = tags.find(x => x.name.toLowerCase() === name.toLowerCase());
    if (!t) { t = { id: uid('t'), name, color: TAG_COLORS[tags.length % TAG_COLORS.length] }; tags.push(t); tagsAdded = true; }
    return t.id;
  };
  const parsed = data.pages.map(f => ({ f, x: parseFile(f.content, stem(f.file)) }));
  const pages: Page[] = [], rewrite: string[] = [], used = new Set<string>();
  parsed.forEach(({ f, x }, i) => {
    const m = x.meta;
    let id = m.id && !used.has(m.id) ? m.id : uid(); used.add(id);
    if (!x.hasKnotData || id !== m.id) rewrite.push(id);
    const cls = m.cls ?? 'G';
    // files made outside Knot get a spot on a loose ring around Your Brain
    const a = (i * 137.5 * Math.PI) / 180, r = 22 + (i % 5) * 4;
    pages.push({
      id, title: m.title ?? stem(f.file), star: m.star ?? stem(f.file), cls, spectral: m.spectral ?? CLASS[cls].code,
      constellation: m.constellation ?? 'Uncharted', distance: m.distance ?? 'Unknown',
      x: m.x ?? 50 + r * Math.cos(a), y: m.y ?? 50 + r * 1.4 * Math.sin(a), size: m.size ?? 15,
      status: m.status ?? 'draft', tags: m.tagNames.map(tagId), updated: m.updated ?? f.modified ?? Date.now(),
      summary: m.summary ?? '', lore: m.lore ?? '', blocks: [],
    });
    files.set(id, f.file); extras.set(id, x.extra);
  });

  // pass 2: bodies, resolving [[links]] by file name, title or star name
  const byName = new Map<string, string>();
  for (const p of pages) for (const n of [p.star, p.title, stem(files.get(p.id)!)]) if (n) byName.set(n.toLowerCase(), p.id);
  parsed.forEach(({ x }, i) => {
    pages[i].blocks = markdownToBlocks(x.body, n => byName.get(n.toLowerCase()));
    original.set(pages[i].id, { blocks: pages[i].blocks, body: x.body });
  });

  const lib: Library = {
    version: 1, pages, tags, links: sky?.links ?? [], background: sky?.background ?? DEFAULT_BG,
    showStarNames: sky?.showStarNames ?? true, showStarInfo: sky?.showStarInfo ?? true, center: sky?.center ?? { kind: 'sun' },
  };
  for (const id of rewrite) { const p = pages.find(q => q.id === id)!; await invoke('write_page', { file: files.get(id)!, content: render(p, pages, tags) }); }
  if (!sky || tagsAdded) await invoke('write_sky', { content: JSON.stringify(skyOf(lib), null, 2) });
  return lib;
}

/* ---------------- write changes back ---------------- */

const timers = new Map<string, ReturnType<typeof setTimeout>>();
let chain: Promise<unknown> = Promise.resolve();      // one file operation at a time, in order
const queue = (job: () => Promise<unknown>) => { chain = chain.then(job).catch(e => useKnot.getState().showToast(`Couldn't save: ${e}`)); };
const schedule = (id: string) => { clearTimeout(timers.get(id)); timers.set(id, setTimeout(() => queue(() => writePageNow(id)), 600)); };
let skyT: ReturnType<typeof setTimeout> | undefined;

/** Watch the store and write pages / sky.json when they change. Returns an unsubscribe function. */
export function startVaultSync() {
  return useKnot.subscribe((s, prev) => {
    if (!s.vault || !prev.vault || s.vault !== prev.vault) return;   // ignore the load itself
    if (s.pages !== prev.pages) {
      const before = new Map(prev.pages.map(p => [p.id, p]));
      for (const p of s.pages) {
        const old = before.get(p.id);
        if (old === p) continue;
        schedule(p.id);
        // a renamed page changes the [[link]] text in pages that link to it
        if (old && old.title !== p.title)
          for (const q of s.pages) if (q.id !== p.id && JSON.stringify(q.blocks).includes(`"starId":"${p.id}"`)) schedule(q.id);
      }
      const ids = new Set(s.pages.map(p => p.id));
      for (const p of prev.pages) if (!ids.has(p.id)) {
        clearTimeout(timers.get(p.id));
        const file = files.get(p.id); files.delete(p.id);
        if (file) queue(() => invoke('trash_page', { file }));
      }
    }
    if (s.tags !== prev.tags || s.links !== prev.links || s.background !== prev.background || s.showStarNames !== prev.showStarNames || s.showStarInfo !== prev.showStarInfo || s.center !== prev.center) {
      clearTimeout(skyT);
      skyT = setTimeout(() => queue(() => invoke('write_sky', { content: JSON.stringify(skyOf(useKnot.getState()), null, 2) })), 600);
    }
  });
}

/**
 * Use `path` as the vault and load it. If the folder is empty and `carryOver` is true,
 * the pages currently open are written into it (so changing folders moves your sky along).
 */
export async function switchVault(path: string, carryOver: boolean): Promise<VaultInfo> {
  const info = await setVault(path);
  const s = useKnot.getState();
  const seed: Library | undefined = carryOver && s.loaded
    ? { version: 1, pages: s.pages, tags: s.tags, links: s.links, background: s.background, showStarNames: s.showStarNames, showStarInfo: s.showStarInfo, center: s.center }
    : undefined;
  const lib = await loadVault(info.empty ? seed : undefined);
  s.set('vault', null); s.closePage(); s.init(lib);
  s.set('vault', { path: info.path }); s.set('needsVault', false);
  if (useKnot.getState().links !== lib.links) saveSkyNow();
  return info;
}

/** Write sky.json now (used after loading, when the load itself added knots, e.g. for new notes). */
export function saveSkyNow() {
  queue(() => invoke('write_sky', { content: JSON.stringify(skyOf(useKnot.getState()), null, 2) }));
}
