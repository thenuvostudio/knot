import { BlockNoteEditor } from '@blocknote/core';
import YAML from 'yaml';
import { schema } from './schema';
import type { Page, SpectralClass, Status } from '../types';

/*
 * One page ⇄ one Markdown file:
 *
 *   ---
 *   title: Rust + Tauri 2 notes
 *   star: Rigel
 *   tags: [Learning, Work]
 *   status: progress
 *   summary: Commands, state, plugins…
 *   background: A blue supergiant…
 *   updated: 2026-12-01T09:30:00.000Z
 *   knot: { id: rigel, class: B, spectral: B8 Ia, constellation: Orion, distance: 860 ly, x: 78, y: 58, size: 17 }
 *   ---
 *   ## Commands
 *   Mark a Rust function with … see [[Knot app design]].
 *
 * Links to other pages are written as [[Page title]], so the folder also works in Obsidian.
 */

let editor: BlockNoteEditor<typeof schema.blockSchema, typeof schema.inlineContentSchema, typeof schema.styleSchema> | null = null;
const conv = () => (editor ??= BlockNoteEditor.create({ schema }));

type Inline = { type: string; text?: string; styles?: Record<string, unknown>; props?: Record<string, string>; content?: Inline[]; href?: string };
type Blk = { content?: Inline[] | unknown; children?: Blk[]; [k: string]: unknown };

/** Map every block (recursively). */
function mapBlocks(blocks: Blk[], fn: (b: Blk) => Blk): Blk[] {
  return blocks.map(b => fn({ ...b, children: b.children ? mapBlocks(b.children, fn) : b.children }));
}

/* Whiteboards are saved in Markdown as a link to their drawing file: [✎ Name](attachments/wb-….excalidraw) */
const WB_LINK = /^attachments\/([A-Za-z0-9._-]+\.excalidraw)$/;
const whiteboardsToLinks = (blocks: Blk[]) => mapBlocks(blocks, b => b.type !== 'whiteboard' ? b : {
  type: 'paragraph', children: b.children,
  content: [{ type: 'link', href: `attachments/${(b.props as Record<string, string>)?.file}`, content: [{ type: 'text', text: `✎ ${(b.props as Record<string, string>)?.name || 'Whiteboard'}`, styles: {} }] }],
});
const linksToWhiteboards = (blocks: Blk[]) => mapBlocks(blocks, b => {
  const c = b.content as Inline[] | undefined;
  if (b.type !== 'paragraph' || !Array.isArray(c) || c.length !== 1 || c[0].type !== 'link') return b;
  const m = (c[0].href ?? '').match(WB_LINK); if (!m) return b;
  const name = (c[0].content ?? []).map(i => i.text ?? '').join('').replace(/^✎\s*/, '') || 'Whiteboard';
  return { type: 'whiteboard', props: { file: m[1], name }, children: b.children };
});

/** Map every inline item of every block (recursively), letting `fn` replace one item with several. */
function mapInline(blocks: Blk[], fn: (i: Inline) => Inline[]): Blk[] {
  return blocks.map(b => ({
    ...b,
    content: Array.isArray(b.content) ? (b.content as Inline[]).flatMap(fn) : b.content,
    children: b.children ? mapInline(b.children, fn) : b.children,
  }));
}

export interface PageFileMeta {
  /** front matter without Knot's own block, e.g. keys added by Obsidian; kept so we don't drop them */
  extra: Record<string, unknown>;
}

export function pageToMarkdown(p: Page, titleOf: (id: string) => string | undefined, tagNames: string[], extra: Record<string, unknown> = {}): string {
  const blocks = mapInline(whiteboardsToLinks((p.blocks as Blk[]) ?? []), i =>
    i.type === 'starLink' ? [{ type: 'text', text: `[[${titleOf(i.props?.starId ?? '') ?? 'Missing page'}]]`, styles: {} }] : [i]);
  let body = blocks.length ? conv().blocksToMarkdownLossy(blocks as never) : '';
  body = body.replace(/\\\[\\\[(.+?)\\\]\\\]/g, '[[$1]]').trimEnd();
  const fm = {
    ...extra,
    title: p.title,
    star: p.star,
    tags: tagNames,
    status: p.status,
    summary: p.summary,
    background: p.lore,
    updated: new Date(p.updated).toISOString(),
    knot: { id: p.id, class: p.cls, spectral: p.spectral, constellation: p.constellation, distance: p.distance, x: round(p.x), y: round(p.y), size: p.size },
  };
  return `---\n${YAML.stringify(fm, { lineWidth: 0 }).trimEnd()}\n---\n\n${body}\n`;
}
const round = (n: number) => Math.round(n * 100) / 100;

export interface ParsedFile {
  meta: Partial<Omit<Page, 'blocks'>> & { tagNames: string[] };
  body: string;
  extra: Record<string, unknown>;
  hasKnotData: boolean;
}

/** Split a Markdown file into front matter (Knot's fields + anything else) and body text. */
export function parseFile(content: string, fileStem: string): ParsedFile {
  let fm: Record<string, unknown> = {}, body = content;
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (m) {
    try { fm = (YAML.parse(m[1]) as Record<string, unknown>) ?? {}; } catch { fm = {}; }
    body = content.slice(m[0].length);
  }
  const { title, star, tags, status, summary, background, updated, knot, ...extra } = fm as Record<string, any>; // eslint-disable-line
  const k = (knot ?? {}) as Record<string, any>; // eslint-disable-line
  const tagNames = Array.isArray(tags) ? tags.map(String) : typeof tags === 'string' ? tags.split(',').map(s => s.trim()).filter(Boolean) : [];
  const t = Date.parse(String(updated ?? ''));
  return {
    meta: {
      id: k.id ? String(k.id) : undefined,
      title: title != null ? String(title) : fileStem,
      star: star != null ? String(star) : undefined,
      status: (['draft', 'progress', 'done'].includes(status) ? status : 'draft') as Status,
      summary: summary != null ? String(summary) : '',
      lore: background != null ? String(background) : '',
      updated: Number.isFinite(t) ? t : undefined,
      cls: ('OBAFGKM'.includes(k.class) && k.class ? k.class : undefined) as SpectralClass | undefined,
      spectral: k.spectral != null ? String(k.spectral) : undefined,
      constellation: k.constellation != null ? String(k.constellation) : undefined,
      distance: k.distance != null ? String(k.distance) : undefined,
      x: typeof k.x === 'number' ? k.x : undefined,
      y: typeof k.y === 'number' ? k.y : undefined,
      size: typeof k.size === 'number' ? k.size : undefined,
      tagNames,
    },
    body,
    extra,
    hasKnotData: !!knot,
  };
}

/** Markdown body → editor blocks, turning [[Page title]] into live star links when the page exists. */
export function markdownToBlocks(body: string, resolve: (name: string) => string | undefined): unknown[] {
  if (!body.trim()) return [];
  const blocks = conv().tryParseMarkdownToBlocks(body) as unknown as Blk[];
  return mapInline(linksToWhiteboards(blocks), i => {
    if (i.type !== 'text' || !i.text || !i.text.includes('[[')) return [i];
    const out: Inline[] = []; let last = 0;
    for (const m of i.text.matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)) {
      const id = resolve(m[1].trim());
      if (!id) continue;
      if (m.index! > last) out.push({ ...i, text: i.text.slice(last, m.index) });
      out.push({ type: 'starLink', props: { starId: id } });
      last = m.index! + m[0].length;
    }
    if (last < i.text.length) out.push({ ...i, text: i.text.slice(last) });
    return out.length ? out : [i];
  });
}

/** A safe, readable file name for a page: its title (or star name), unique within the folder. */
export function fileNameFor(p: Page, taken: Set<string>): string {
  const base = ((p.title || p.star || 'Untitled').replace(/[\\/:*?"<>|#^[\]]/g, '-').replace(/\s+/g, ' ').trim().replace(/^\.+/, '') || 'Untitled').slice(0, 120);
  let name = `${base}.md`, n = 2;
  while (taken.has(name.toLowerCase())) name = `${base} ${n++}.md`;
  return name;
}
