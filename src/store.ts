import { create } from 'zustand';
import type { Center, Library, Link, Page, Tag } from './types';
import { inTauri, saveLibrary } from './lib/storage';
import { DEFAULT_BG } from './data/constants';
import { ensureConnected } from './lib/knots';
import { arrange } from './lib/layout';

export type Mode = 'select' | 'knot';
export type Modal =
  | { kind: 'createStar'; sx: number; sy: number; x: number; y: number }
  | { kind: 'createTag'; onDone?: (t: Tag) => void; onCancel?: () => void }
  | { kind: 'settings' }
  | { kind: 'confirmDelete'; id: string };
export type Hover = { kind: 'star'; id: string } | null;
export type Menu = { kind: 'addTag' | 'more'; pageId: string; rect: DOMRect } | null;

interface State {
  loaded: boolean;
  vault: { path: string } | null;   // the folder pages are saved in (desktop app)
  needsVault: boolean;              // true until a folder is chosen
  pages: Page[];
  tags: Tag[];
  links: Link[];
  background: string;
  showStarNames: boolean;
  showStarInfo: boolean;
  center: Center;
  // view
  activeTags: string[];
  matchAll: boolean;
  query: string;
  zoom: number;
  pan: { x: number; y: number };   // view offset in px (the sky is endless; drag empty space to pan)
  viewAnimate: boolean;            // glide to the new view (buttons, Fit) instead of jumping (drag, wheel)
  mode: Mode;
  ropeFrom: string | null;   // set by the drawer's "Tie a knot" to start a rope from that star
  currentId: string | null;
  drawerFull: boolean;
  panelOpen: boolean;
  hover: Hover;
  modals: Modal[];
  menu: Menu;
  toast: { msg: string; n: number } | null;

  init(lib: Library): void;
  updatePage(id: string, patch: Partial<Page>, touch?: boolean): void;
  addPage(p: Page): void;
  deletePage(id: string): void;
  addTag(name: string, color: string): Tag;
  addTagToPage(pageId: string, tagId: string): void;
  removeTagFromPage(pageId: string, tagId: string): void;
  tie(a: string, b: string): boolean;          // returns false if they were already knotted
  untie(a: string, b: string): void;
  toggleTag(id: string): void;
  setActiveTags(ids: string[]): void;
  set<K extends keyof State>(k: K, v: State[K]): void;
  openPage(id: string): void;
  closePage(): void;
  pushModal(m: Modal): void;
  popModal(cancelled?: boolean): void;
  showToast(msg: string): void;
  relayout(): void;
  setView(zoom: number, pan: { x: number; y: number }, animate?: boolean): void;                            // re-apply the sky layout rule (after a star is dragged)
}

export const useKnot = create<State>((set, get) => ({
  loaded: false, vault: null, needsVault: false, pages: [], tags: [], links: [], background: DEFAULT_BG, showStarNames: true, showStarInfo: true, center: { kind: 'sun' },
  activeTags: [], matchAll: false, query: '', zoom: 1, pan: { x: 0, y: 0 }, viewAnimate: false, mode: 'select', ropeFrom: null,
  currentId: null, drawerFull: false, panelOpen: false, hover: null, modals: [], menu: null, toast: null,

  init: lib => { const links = ensureConnected(lib.pages, lib.links); set({ loaded: true, pages: arrange(lib.pages, links), tags: lib.tags, links, background: lib.background || DEFAULT_BG, showStarNames: lib.showStarNames ?? true, showStarInfo: lib.showStarInfo ?? true, center: lib.center ?? { kind: 'sun' } }); },
  updatePage: (id, patch, touch = true) => set(s => ({ pages: s.pages.map(p => p.id === id ? { ...p, ...patch, ...(touch ? { updated: Date.now() } : {}) } : p) })),
  addPage: p => set(s => ({ pages: arrange([...s.pages, p], s.links) })),   // a new star starts with no knots
  deletePage: id => set(s => {
    const pages = s.pages.filter(p => p.id !== id);
    const links = ensureConnected(pages, s.links.filter(l => !l.includes(id)));
    return { pages: arrange(pages, links), links, currentId: s.currentId === id ? null : s.currentId };
  }),
  addTag: (name, color) => { const t = { id: 't' + Date.now().toString(36), name, color }; set(s => ({ tags: [...s.tags, t] })); return t; },
  addTagToPage: (pageId, tagId) => { const p = get().pages.find(x => x.id === pageId); if (p && !p.tags.includes(tagId)) get().updatePage(pageId, { tags: [...p.tags, tagId] }); },
  removeTagFromPage: (pageId, tagId) => { const p = get().pages.find(x => x.id === pageId); if (p) get().updatePage(pageId, { tags: p.tags.filter(t => t !== tagId) }); },
  tie: (a, b) => {
    if (a === b || get().links.some(l => l.includes(a) && l.includes(b))) return false;
    set(s => { const links: Link[] = [...s.links, [a, b]]; return { links, pages: arrange(s.pages, links) }; }); return true;
  },
  untie: (a, b) => set(s => { const links = s.links.filter(l => !(l.includes(a) && l.includes(b))); return { links, pages: arrange(s.pages, links) }; }),
  toggleTag: id => set(s => ({ activeTags: s.activeTags.includes(id) ? s.activeTags.filter(t => t !== id) : [...s.activeTags, id] })),
  setActiveTags: ids => set({ activeTags: ids }),
  set: (k, v) => set({ [k]: v } as Partial<State>),
  openPage: id => set({ currentId: id, hover: null, menu: null }),
  closePage: () => set({ currentId: null, drawerFull: false, menu: null }),
  pushModal: m => set(s => ({ modals: [...s.modals, m], hover: null, menu: null })),
  popModal: (cancelled = true) => {
    const top = get().modals[get().modals.length - 1];
    set(s => ({ modals: s.modals.slice(0, -1) }));
    if (cancelled && top?.kind === 'createTag') top.onCancel?.();
  },
  showToast: msg => set(s => ({ toast: { msg, n: (s.toast?.n ?? 0) + 1 } })),
  relayout: () => set(s => ({ pages: arrange(s.pages, s.links) })),
  setView: (zoom, pan, animate = false) => set({ zoom, pan, viewAnimate: animate }),
}));

/* selectors */
export const pageById = (id: string | null | undefined) => useKnot.getState().pages.find(p => p.id === id);
export const knotsOf = (links: Link[], id: string) => links.filter(l => l.includes(id)).map(l => (l[0] === id ? l[1] : l[0]));

/* in a plain browser (npm run dev), auto-save the library to localStorage; the desktop app saves to the vault (lib/vault.ts) */
let saveT: ReturnType<typeof setTimeout> | undefined;
useKnot.subscribe((s, prev) => {
  if (inTauri || !s.loaded || (s.pages === prev.pages && s.tags === prev.tags && s.links === prev.links && s.background === prev.background && s.showStarNames === prev.showStarNames && s.showStarInfo === prev.showStarInfo && s.center === prev.center)) return;
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const { pages, tags, links, background, showStarNames, showStarInfo, center } = useKnot.getState();
    saveLibrary({ version: 1, pages, tags, links, background, showStarNames, showStarInfo, center }).catch(e => useKnot.getState().showToast(`Couldn't save: ${e}`));
  }, 500);
});
