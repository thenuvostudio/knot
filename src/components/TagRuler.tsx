import { useEffect, useRef, type ReactElement } from 'react';
import { useKnot } from '../store';

/**
 * Endless tag ruler (after Reveal's ruler). The tag list is repeated several times on a tape;
 * after the tape settles it silently jumps back to the middle copy, so the last tag is always
 * followed by the first and you can scroll forever in either direction.
 * The tag under the centre needle filters the sky ("All" clears the filter).
 */
const COPIES = 7, MID = 3;
const mod = (a: number, b: number) => ((a % b) + b) % b;

export function TagRuler() {
  const tags = useKnot(s => s.tags), activeTags = useKnot(s => s.activeTags), setActiveTags = useKnot(s => s.setActiveTags);
  const items = [{ id: '', label: 'All', color: '#fff', folder: true }, ...tags.map(t => ({ id: t.id, label: t.name, color: t.color, folder: false }))];
  const n = items.length;
  const tapeRef = useRef<HTMLDivElement>(null), rootRef = useRef<HTMLDivElement>(null);
  const g = useRef(MID * n), w = useRef(140), normT = useRef<ReturnType<typeof setTimeout>>(undefined);
  const nRef = useRef(n); nRef.current = n;
  const itemsRef = useRef(items); itemsRef.current = items;
  const wanted = activeTags.length === 1 ? Math.max(0, tags.findIndex(t => t.id === activeTags[0]) + 1) : activeTags.length === 0 ? 0 : -1;

  const tape = () => tapeRef.current!;
  const xOf = (gi: number) => -(gi * w.current + w.current / 2);
  const move = (x: number, anim: boolean) => { tape().classList.toggle('anim', anim); tape().style.transform = `translateX(${x}px)`; };
  const mark = (gi: number) => tape().querySelectorAll<HTMLElement>('.tick').forEach(t => t.classList.toggle('cur', +t.dataset.g! === gi));
  const place = (anim: boolean) => move(xOf(g.current), anim);
  const normalize = () => { const N = nRef.current, ng = MID * N + mod(g.current, N); if (ng !== g.current) { g.current = ng; mark(ng); place(false); } };
  const go = (gi: number, fire = true) => {
    g.current = gi; mark(gi); place(true);
    clearTimeout(normT.current); normT.current = setTimeout(normalize, 320);
    if (fire) { const it = itemsRef.current[mod(gi, nRef.current)]; setActiveTags(it.id ? [it.id] : []); }
  };

  // measure + jump to the middle copy when the tag list changes
  useEffect(() => {
    const t = tape().querySelector('.tick'); w.current = t ? t.getBoundingClientRect().width : 140;
    g.current = MID * n + mod(wanted < 0 ? g.current : wanted, n); mark(g.current); place(false);
    const onResize = () => { const t2 = tape().querySelector('.tick'); w.current = t2 ? t2.getBoundingClientRect().width : 140; place(false); };
    addEventListener('resize', onResize); return () => removeEventListener('resize', onResize);
  }, [n, tags]); // eslint-disable-line

  // follow filter changes made elsewhere (filter panel, clear)
  useEffect(() => {
    if (wanted < 0 || mod(g.current, n) === wanted) return;
    const base = g.current - mod(g.current, n);
    const c = [base - n + wanted, base + wanted, base + n + wanted].reduce((a, b) => (Math.abs(b - g.current) < Math.abs(a - g.current) ? b : a));
    go(c, false);
  }, [wanted]); // eslint-disable-line

  // React re-renders replace class names, so put the current-tick highlight back after every render
  useEffect(() => { mark(g.current); });

  // drag, click, wheel, keys
  useEffect(() => {
    const track = rootRef.current!.querySelector<HTMLElement>('.track')!;
    let drag: { x: number; start: number; moved: boolean; tick: HTMLElement | null; cur?: number } | null = null;
    let acc = 0, wheelT: ReturnType<typeof setTimeout> | undefined;
    const down = (e: PointerEvent) => {
      clearTimeout(normT.current); normalize();
      drag = { x: e.clientX, start: xOf(g.current), moved: false, tick: (e.target as HTMLElement).closest('.tick') };
      track.setPointerCapture(e.pointerId); rootRef.current!.classList.add('engaged');
    };
    const mv = (e: PointerEvent) => {
      if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) drag.moved = true; if (!drag.moved) return;
      drag.cur = drag.start + dx; move(drag.cur, false); mark(Math.round((-drag.cur - w.current / 2) / w.current));
    };
    const up = () => {
      if (!drag) return; rootRef.current!.classList.remove('engaged');
      if (!drag.moved) { if (drag.tick) go(+drag.tick.dataset.g!); else place(true); }
      else go(Math.round((-drag.cur! - w.current / 2) / w.current));
      drag = null;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); acc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(acc) < 40) return; const step = Math.sign(acc); acc = 0;
      clearTimeout(wheelT); clearTimeout(normT.current); g.current += step; mark(g.current); place(true);
      wheelT = setTimeout(() => go(g.current), 180);
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(g.current + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(g.current - 1); } };
    track.addEventListener('pointerdown', down); track.addEventListener('pointermove', mv); track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up);
    track.addEventListener('wheel', wheel, { passive: false }); track.addEventListener('keydown', key);
    return () => {
      track.removeEventListener('pointerdown', down); track.removeEventListener('pointermove', mv); track.removeEventListener('pointerup', up); track.removeEventListener('pointercancel', up);
      track.removeEventListener('wheel', wheel); track.removeEventListener('keydown', key);
    };
  }, []); // eslint-disable-line

  const ticks: ReactElement[] = [];
  for (let c = 0; c < COPIES; c++) items.forEach((it, i) => ticks.push(
    <div key={c * n + i} className={`tick ${it.folder ? 'folder' : 'tag'} ${activeTags.includes(it.id) ? 'on' : ''}`} data-g={c * n + i} style={{ ['--c' as string]: it.color }}>
      <span className="sw" /><span className="lb">{it.label}</span>
    </div>));
  return (
    <div className="ruler" ref={rootRef}>
      <div className="rbg" />
      <div className="track" tabIndex={0} aria-label="Tag ruler"><div className="tape anim" ref={tapeRef}>{ticks}</div></div>
      <div className="needle" />
    </div>
  );
}
