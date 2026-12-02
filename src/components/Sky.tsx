import { useEffect, useMemo, useRef, useState } from 'react';
import { useKnot, pageById } from '../store';
import { CLASS, bgCss } from '../data/constants';
import { hoverIn, hoverNow, hoverOut } from '../lib/hover';
import { skyApi } from '../lib/sky';
import { panBy, registerWorld, zoomAt } from '../lib/view';
import type { Page } from '../types';
import { CenterBody } from './Center';
import { BRAIN } from '../lib/knots';

type BgStar = { x: number; y: number; r: number; a: number; t: string };
function makeStars(): BgStar[] {
  const tints = ['#ffffff', '#ffffff', '#dbe5ff', '#fff1d6', '#ffd9cf', '#cfe9ff'];
  return Array.from({ length: 520 }, (_, i) => {
    const big = Math.random() < 0.07;
    return { x: Math.random(), y: Math.random(), r: big ? 1.2 + Math.random() * 1.1 : 0.3 + Math.random() * 0.9, a: 0.3 + Math.random() * 0.6, t: tints[i % tints.length] };
  });
}

type Rope = { from: string; x2: number; y2: number; target: string | null };
const ROPE_IDLE = 'Tie a knot: press a star and drag to another';

export function matchesFilter(p: Page, activeTags: string[], matchAll: boolean, query: string, tagName: (id: string) => string) {
  if (query) {
    const hay = (p.star + ' ' + p.title + ' ' + p.summary + ' ' + p.tags.map(tagName).join(' ')).toLowerCase();
    if (!hay.includes(query)) return false;
  }
  if (!activeTags.length) return true;
  return matchAll ? activeTags.every(t => p.tags.includes(t)) : p.tags.some(t => activeTags.includes(t));
}

export function Sky() {
  const { pages, links, tags, activeTags, matchAll, query, zoom, pan, viewAnimate, mode, currentId, hover, background, modals, ropeFrom, center } = useKnot();
  const st = useKnot.getState;
  const skyRef = useRef<HTMLDivElement>(null), cvRef = useRef<HTMLCanvasElement>(null), worldRef = useRef<HTMLDivElement>(null);
  const bg = useRef<BgStar[]>(makeStars());
  const [rope, setRope] = useState<Rope | null>(null);
  const [ropeText, setRopeText] = useState(ROPE_IDLE);
  const [movingId, setMovingId] = useState<string | null>(null);
  const ropeR = useRef<{ from: string; downX: number; downY: number; dragging: boolean; click: boolean; back: boolean; pending?: string } | null>(null);
  const moverR = useRef<{ id: string; x: number; y: number; moved: boolean; ox: number; oy: number } | null>(null);
  const suppress = useRef(false);
  const panR = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);
  const [panning, setPanning] = useState(false);

  /* still starfield that wraps around and drifts gently with the pan (parallax), so the sky has no edge */
  const drawRef = useRef<() => void>(() => {});
  useEffect(() => {
    const cv = cvRef.current!, cx = cv.getContext('2d')!;
    const mod = (a: number, b: number) => ((a % b) + b) % b;
    drawRef.current = () => {
      const d = devicePixelRatio || 1, W = innerWidth, H = innerHeight, { x: px, y: py } = st().pan;
      if (cv.width !== W * d || cv.height !== H * d) { cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
      cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, W, H);
      for (const s of bg.current) {
        const k = s.r > 1.2 ? 0.35 : 0.2;                       // bigger stars drift a little more
        const x = mod(s.x * W + px * k, W), y = mod(s.y * H + py * k, H);
        cx.globalAlpha = s.a; cx.fillStyle = s.t; cx.beginPath(); cx.arc(x, y, s.r, 0, 6.283); cx.fill();
        if (s.r > 1.2) { cx.globalAlpha = s.a * 0.18; cx.beginPath(); cx.arc(x, y, s.r * 3.2, 0, 6.283); cx.fill(); }
      }
      cx.globalAlpha = 1;
    };
    const draw = () => drawRef.current();
    draw(); addEventListener('resize', draw); return () => removeEventListener('resize', draw);
  }, [st]);
  useEffect(() => { const id = requestAnimationFrame(() => drawRef.current()); return () => cancelAnimationFrame(id); }, [pan]);
  useEffect(() => { registerWorld(worldRef.current); return () => registerWorld(null); }, []);

  /* pan: drag empty sky; wheel / two-finger scroll pans; pinch or ⌘/Ctrl + scroll zooms at the pointer */
  useEffect(() => {
    const sky = skyRef.current!;
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('.drawer,.panel,.ruler,.modal')) return;
      e.preventDefault(); hoverNow(null);
      if (e.ctrlKey || e.metaKey || e.deltaMode !== 0) zoomAt(st().zoom * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.01)), e.clientX, e.clientY);
      else panBy(-e.deltaX, -e.deltaY);
    };
    const move = (e: PointerEvent) => {
      const r = panR.current; if (!r) return;
      if (!r.moved && Math.hypot(e.clientX - r.x, e.clientY - r.y) < 4) return;
      if (!r.moved) { r.moved = true; setPanning(true); hoverNow(null); }
      st().setView(st().zoom, { x: r.px + e.clientX - r.x, y: r.py + e.clientY - r.y });
    };
    const up = () => {
      const r = panR.current; panR.current = null;
      if (r?.moved) { setPanning(false); suppress.current = true; setTimeout(() => (suppress.current = false), 250); }
    };
    sky.addEventListener('wheel', wheel, { passive: false });
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return () => { sky.removeEventListener('wheel', wheel); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  }, [st]);
  const onSkyDown = (e: React.PointerEvent) => {
    if (e.button > 0 || (e.target as HTMLElement).closest('.star,.brain.tieable') || ropeR.current) return;
    panR.current = { x: e.clientX, y: e.clientY, px: st().pan.x, py: st().pan.y, moved: false };
  };

  /* screen ↔ sky coordinates and the "new star" picker */
  useEffect(() => {
    skyApi.toWorld = (x, y) => {
      const w = worldRef.current!, L = w.offsetLeft, T = w.offsetTop, Ww = w.offsetWidth, Hh = w.offsetHeight, { zoom: z, pan: pn } = st();
      return { x: ((x - L - Ww / 2 - pn.x) / z + Ww / 2) / Ww * 100, y: ((y - T - Hh / 2 - pn.y) / z + Hh / 2) / Hh * 100 };
    };
    skyApi.newStarRandom = () => {
      const W = innerWidth, H = innerHeight, view = { left: 110, top: 90, right: W - 60, bottom: H - 170 };
      const centreOf = (el: Element | null) => { if (!el) return null; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const brainAt = centreOf(document.querySelector('.brain .body'));
      const starsAt = [...document.querySelectorAll('#stars-layer .core, .star .core')].map(centreOf).filter(Boolean) as number[][];
      let sx = view.left + (view.right - view.left) * 0.7, sy = view.top + (view.bottom - view.top) * 0.35;
      for (let i = 0; i < 400; i++) {
        const x = view.left + Math.random() * (view.right - view.left), y = view.top + Math.random() * (view.bottom - view.top);
        if (brainAt && Math.hypot(brainAt[0] - x, brainAt[1] - y) < 100) continue;
        if (starsAt.some(c => Math.hypot(c[0] - x, c[1] - y) < 80)) continue;
        sx = x; sy = y; break;
      }
      const p = skyApi.toWorld(sx, sy);
      st().pushModal({ kind: 'createStar', sx, sy, x: p.x, y: p.y });
    };
  }, [st]);

  /* filtering */
  const tagName = (id: string) => tags.find(t => t.id === id)?.name ?? '';
  const filtering = activeTags.length > 0 || !!query;
  const match = useMemo(() => new Set(pages.filter(p => matchesFilter(p, activeTags, matchAll, query, tagName)).map(p => p.id)), [pages, activeTags, matchAll, query, tags]); // eslint-disable-line
  const hl = rope?.from ?? (hover?.kind === 'star' ? hover.id : null);

  /* rope (tie a knot) helpers */
  const nameOf = (id: string) => (id === BRAIN ? 'Your Brain' : pageById(id)?.star ?? 'a star');
  const coreCenter = (id: string) => { const r = document.querySelector(id === BRAIN ? '.brain .body' : `.star[data-id="${id}"] .core`)!.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const starUnder = (x: number, y: number, from: string) => { const el = document.elementFromPoint(x, y)?.closest('.star, .brain') as HTMLElement | null; return el && el.dataset.id && el.dataset.id !== from ? el.dataset.id : null; };
  const endRope = (text = ROPE_IDLE) => { ropeR.current = null; setRope(null); setRopeText(text); };
  const startRope = (id: string, x: number, y: number, opts: { click?: boolean; back?: boolean } = {}) => {
    ropeR.current = { from: id, downX: x, downY: y, dragging: !!opts.click, click: !!opts.click, back: !!opts.back };
    setRope({ from: id, x2: x, y2: y, target: null });
    setRopeText(`Tying from ${nameOf(id)}: release on another star or Your Brain`);
  };
  const tie = (a: string, b: string) => {
    const ok = st().tie(a, b);
    st().showToast(ok ? `Knot tied: ${nameOf(a)} ↔ ${nameOf(b)}` : `${nameOf(a)} and ${nameOf(b)} are already knotted`);
    const back = ropeR.current?.back;
    endRope(back ? ROPE_IDLE : 'Knot tied. Drag another, or press Cancel');
    if (back) st().set('mode', 'select');
  };
  useEffect(() => { if (mode !== 'knot') endRope(); }, [mode]);
  useEffect(() => {   // the drawer's "+ Tie a knot" starts a rope from its star
    if (!ropeFrom) return;
    st().set('ropeFrom', null);
    requestAnimationFrame(() => { const [x, y] = coreCenter(ropeFrom); startRope(ropeFrom, x, y, { click: true, back: true }); });
  }, [ropeFrom]); // eslint-disable-line

  /* global pointer handling for the rope and for moving stars */
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const r = ropeR.current;
      if (r) {
        if (!r.dragging && Math.hypot(e.clientX - r.downX, e.clientY - r.downY) > 5) r.dragging = true;
        const t = starUnder(e.clientX, e.clientY, r.from);
        const [x2, y2] = t ? coreCenter(t) : [e.clientX, e.clientY];
        setRope({ from: r.from, x2, y2, target: t });
      }
      const m = moverR.current;
      if (m) {
        if (!m.moved) { if (Math.hypot(e.clientX - m.x, e.clientY - m.y) < 5) return; m.moved = true; setMovingId(m.id); hoverNow(null); st().set('menu', null); }
        const w = skyApi.toWorld(e.clientX, e.clientY);
        st().updatePage(m.id, { x: w.x, y: w.y }, false);   // no limits: the sky is endless
      }
    };
    const up = (e: PointerEvent) => {
      const r = ropeR.current;
      if (r) {
        if (r.pending) return tie(r.from, r.pending);
        const t = starUnder(e.clientX, e.clientY, r.from);
        if (t) tie(r.from, t);
        else if (!r.dragging) { r.click = true; r.dragging = true; }          // plain click: the rope keeps following the pointer
        else if (!r.click) endRope();                                         // dragged and let go on empty sky
      }
      const m = moverR.current; moverR.current = null;
      if (m?.moved) {
        setMovingId(null); suppress.current = true; setTimeout(() => (suppress.current = false), 250);
        st().updatePage(m.id, {}, true); st().relayout();   // snap back into the rule if the drop broke it; its moons follow
        st().showToast(`Moved ${pageById(m.id)?.title || pageById(m.id)?.star}`);
      }
    };
    const cancel = () => { const m = moverR.current; moverR.current = null; if (m?.moved) { st().updatePage(m.id, { x: m.ox, y: m.oy }, false); setMovingId(null); } };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && moverR.current?.moved) { e.stopPropagation(); cancel(); } };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel); addEventListener('keydown', key, true);
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); removeEventListener('keydown', key, true); };
  }, []); // eslint-disable-line

  const onStarDown = (e: React.PointerEvent, p: Page) => {
    if (e.button > 0) return;
    if (st().mode === 'knot') {
      e.preventDefault();
      const r = ropeR.current;
      if (r?.click && p.id !== r.from) { r.pending = p.id; return; }
      startRope(p.id, e.clientX, e.clientY);
      return;
    }
    moverR.current = { id: p.id, x: e.clientX, y: e.clientY, moved: false, ox: p.x, oy: p.y };
  };
  const onStarClick = (e: React.MouseEvent, p: Page) => {
    e.stopPropagation();
    if (suppress.current || st().mode === 'knot') return;
    hoverNow(null); st().openPage(p.id);
  };
  const onSkyClick = () => {
    if (suppress.current) return;
    const s = st();
    s.set('hover', null); s.set('menu', null);
    if (s.panelOpen) return s.set('panelOpen', false);
    if (s.currentId) return s.closePage();
    if (s.mode === 'knot' && ropeR.current?.click) endRope();
  };

  const pending = modals.length && modals[modals.length - 1].kind === 'createStar' ? modals[modals.length - 1] as { sx: number; sy: number } : null;

  return (
    <>
      <div id="sky" ref={skyRef} className={panning ? 'panning' : ''} style={{ background: bgCss(background), backgroundColor: '#000' }} onClick={onSkyClick} onPointerDown={onSkyDown}>
        <canvas id="starfield" ref={cvRef} />
        <div id="world" ref={worldRef} style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transition: viewAnimate ? 'transform .35s cubic-bezier(.2,.8,.2,1), left .3s cubic-bezier(.2,.8,.2,1)' : 'left .3s cubic-bezier(.2,.8,.2,1)' }}>
          <svg id="knots" className={movingId ? 'dragging' : ''}>
            {links.map(([a, b]) => {
              // Your Brain sits at the centre of the sky (50%, 50%)
              const pt = (id: string) => (id === BRAIN ? { x: 50, y: 50 } : pages.find(p => p.id === id));
              const A = pt(a), B = pt(b); if (!A || !B) return null;
              const toBrain = a === BRAIN || b === BRAIN;
              const ok = (id: string) => id === BRAIN || match.has(id);
              return <line key={a + b} className={`knot ${toBrain ? 'tobrain' : ''} ${hl === a || hl === b ? 'hl' : ''} ${filtering && !(ok(a) && ok(b)) ? 'dim' : ''}`} x1={A.x + '%'} y1={A.y + '%'} x2={B.x + '%'} y2={B.y + '%'} />;
            })}
          </svg>
          <div className={`brain c-${center.kind} ${mode === 'knot' ? 'tieable' : ''} ${rope?.target === BRAIN ? 'target' : ''} ${rope?.from === BRAIN ? 'from' : ''}`} data-id={BRAIN}
            onPointerDown={e => { if (st().mode !== 'knot' || e.button > 0) return; e.preventDefault(); const r = ropeR.current; if (r?.click && r.from !== BRAIN) { r.pending = BRAIN; return; } startRope(BRAIN, e.clientX, e.clientY); }}
            onClick={e => { if (st().mode === 'knot') e.stopPropagation(); }}>
            <div className="glow" /><div className="ring r2" /><div className="ring" /><CenterBody center={center} />
          </div>
          {pages.map(p => {
            const m = match.has(p.id);
            const cls = ['star', activeTags.length && m ? 'blink' : '', filtering && !m ? 'dim' : '', currentId === p.id || rope?.from === p.id ? 'sel' : '', rope?.target === p.id ? 'target' : '', movingId === p.id ? 'moving' : ''].join(' ');
            return (
              <div key={p.id} className={cls} data-id={p.id} style={{ left: p.x + '%', top: p.y + '%', ['--c' as string]: CLASS[p.cls].c, ['--s' as string]: p.size + 'px' }}
                onPointerDown={e => onStarDown(e, p)} onClick={e => onStarClick(e, p)}
                onMouseEnter={() => { if (st().mode !== 'knot' && !moverR.current?.moved) hoverIn({ kind: 'star', id: p.id }); }} onMouseLeave={hoverOut}
                onDragOver={e => { e.preventDefault(); e.currentTarget.classList.add('sel'); }} onDragLeave={e => e.currentTarget.classList.remove('sel')}
                onDrop={e => { e.preventDefault(); e.currentTarget.classList.remove('sel'); const t = e.dataTransfer.getData('text/tag'); if (t) { st().addTagToPage(p.id, t); st().showToast(`Tagged ${p.star} with ${tagName(t)}`); } }}>
                <div className="core" />
                <div className="label"><span>{p.title || 'Untitled page'}</span><small>{p.star}</small></div>
              </div>
            );
          })}
        </div>
        {pending && <div className="pending" style={{ left: pending.sx, top: pending.sy }} />}
      </div>
      {rope && (() => { const [x1, y1] = coreCenter(rope.from); return (
        <svg className={`rope show ${rope.target ? 'snap' : ''}`} aria-hidden="true"><line x1={x1} y1={y1} x2={rope.x2} y2={rope.y2} /></svg>
      ); })()}
      {mode === 'knot' && (
        <div className="modeflag show"><span>{ropeText}</span><button className="btn" onClick={() => st().set('mode', 'select')}>Cancel</button></div>
      )}
    </>
  );
}
