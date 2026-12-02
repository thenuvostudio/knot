import { useLayoutEffect, useRef, useState } from 'react';
import { useKnot, knotsOf } from '../store';
import { CLASS } from '../data/constants';
import { BRAIN } from '../lib/knots';
import { hoverKeep, hoverNow, hoverOut } from '../lib/hover';
import { Icon } from './Icon';
import type { Tag } from '../types';

export const GTag = ({ t, n, on, onRemove }: { t: Tag; n?: number; on?: boolean; onRemove?: () => void }) => (
  <span className={`gtag ${on ? 'on' : ''}`} style={{ ['--c' as string]: t.color }}>
    {t.name}{n != null && <span className="n">{n}</span>}
    {onRemove && <button className="x" aria-label={`Remove ${t.name}`} onClick={onRemove}>×</button>}
  </span>
);

/** The small dialog shown beside a star (or Your Brain) on hover or tap. */
export function HoverCard() {
  const { hover, pages, tags, links, openPage, showStarInfo } = useKnot();
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const page = hover?.kind === 'star' ? pages.find(p => p.id === hover.id) : undefined;

  useLayoutEffect(() => {
    if (!hover) { setPos(null); return; }
    const place = () => {
      const anchor = document.querySelector(hover.kind === 'star' ? `.star[data-id="${hover.id}"] .core` : '');
      const el = ref.current; if (!anchor || !el) return;
      const r = anchor.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
      let left = r.right + 20, top = r.top + r.height / 2 - h / 2;
      if (left + w > innerWidth - 12) left = r.left - 20 - w;
      if (left < 60) { left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)); top = r.bottom + 16; if (top + h > innerHeight - 12) top = r.top - 16 - h; }
      setPos({ left, top: Math.max(70, Math.min(top, innerHeight - h - 12)) });
    };
    place(); addEventListener('resize', place); return () => removeEventListener('resize', place);
  }, [hover, page?.x, page?.y]);

  if (!hover) return <div id="hover" />;
  let card;
  if (page) {
    const k = knotsOf(links, page.id);
    card = (
      <div className="hcard" style={{ ['--c' as string]: CLASS[page.cls].c }}>
        <div className="hc-top"><div className="orb" /><div style={{ minWidth: 0 }}><div className="nm">{page.title || 'Untitled page'}</div>{showStarInfo && <div className="tt">{page.star}</div>}</div></div>
        <p className="sum">{page.summary || 'No summary yet. Open the page to add one.'}</p>
        <div className="tags">{page.tags.length ? page.tags.map(id => tags.find(t => t.id === id)).filter(Boolean).map(t => <GTag key={t!.id} t={t!} />) : <span className="gtag add">No tags yet</span>}</div>
        <div className="facts">
          {showStarInfo && <>
            <div><b>Class</b><span>{page.spectral}</span></div>
            <div><b>Constellation</b><span>{page.constellation}</span></div>
          </>}
          <div className="kn"><b>Knots</b><span className="knlist">{k.map(id => {
            if (id === BRAIN) return <span key={id} className="kname brain-k">Your Brain</span>;
            const q = pages.find(x => x.id === id);
            return q && <span key={id} className="kname" style={{ ['--c' as string]: CLASS[q.cls].c }}>{q.title || 'Untitled page'}</span>;
          })}</span></div>
        </div>
        <div className="acts">
          <span />
          <button className="btn primary" onClick={() => { hoverNow(null); openPage(page.id); }}>Go to page <Icon name="chevron" /></button>
        </div>
      </div>
    );
  }
  return (
    <div id="hover" ref={ref} className={pos ? 'show' : ''} style={pos ?? { left: -9999, top: 0 }} onMouseEnter={hoverKeep} onMouseLeave={hoverOut}>
      {card}
    </div>
  );
}
