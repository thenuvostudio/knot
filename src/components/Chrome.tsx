import { useEffect } from 'react';
import { useKnot } from '../store';
import { skyApi } from '../lib/sky';
import { CLASS } from '../data/constants';
import { Icon } from './Icon';

export function TopBar() {
  const query = useKnot(s => s.query), set = useKnot(s => s.set), pushModal = useKnot(s => s.pushModal);
  return (
    <header className="top">
      <div className="brand"><span className="name">Knot</span></div>
      <div className="sp grow" />
      <label className="search"><Icon name="search" />
        <input id="search" value={query} onChange={e => set('query', e.target.value)} placeholder="Search stars, pages, tags…" />
      </label>
      <div className="sp grow" />
      <button className="bare tip tip-below" data-tip="New star · N" aria-label="New star" onClick={() => skyApi.newStarRandom()}><Icon name="newstar" /></button>
      <button className="bare gear tip tip-below" data-tip="Settings" aria-label="Settings" onClick={() => pushModal({ kind: 'settings' })}><Icon name="gear" /></button>
    </header>
  );
}

export function Toolbox() {
  const { mode, panelOpen, activeTags, zoom, set } = useKnot();
  const setZoom = (z: number) => set('zoom', Math.max(0.6, Math.min(1.8, z)));
  return (
    <nav className="toolbox" aria-label="Tools">
      <button className={`bare tip ${mode === 'select' ? 'on' : ''}`} data-tip="Select & move · V" aria-label="Select and move" onClick={() => set('mode', 'select')}><Icon name="select" /></button>
      <button className="bare tip" data-tip="New star · N" aria-label="New star" onClick={() => skyApi.newStarRandom()}><Icon name="newstar" /></button>
      <button className={`bare tip ${mode === 'knot' ? 'on' : ''}`} data-tip="Tie a knot · K" aria-label="Tie a knot" onClick={() => set('mode', 'knot')}><Icon name="knot" /></button>
      <button className={`bare tip ${panelOpen ? 'on' : ''}`} data-tip="Filter by tag · F" aria-label="Filter by tag" onClick={() => set('panelOpen', !panelOpen)}>
        <Icon name="filter" />{activeTags.length > 0 && <span className="badge-dot" />}
      </button>
      <span className="div" />
      <button className="bare tip" data-tip="Zoom in · +" aria-label="Zoom in" onClick={() => setZoom(zoom + 0.15)}><Icon name="zoomin" /></button>
      <button className="bare tip" data-tip="Zoom out · −" aria-label="Zoom out" onClick={() => setZoom(zoom - 0.15)}><Icon name="zoomout" /></button>
      <button className="bare tip" data-tip="Fit to sky · 0" aria-label="Fit to sky" onClick={() => setZoom(1)}><Icon name="fit" /></button>
    </nav>
  );
}

export function FilterPanel() {
  const { panelOpen, tags, pages, activeTags, matchAll, set, toggleTag, openPage } = useKnot();
  return (
    <aside className={`panel gpanel ${panelOpen ? '' : 'hide'}`} onClick={e => e.stopPropagation()}>
      <h2>Filter by tag {activeTags.length > 0 && <button onClick={() => set('activeTags', [])}>Clear</button>}</h2>
      <div className="gseg">
        <button className={matchAll ? '' : 'on'} onClick={() => set('matchAll', false)}>Match any</button>
        <button className={matchAll ? 'on' : ''} onClick={() => set('matchAll', true)}>Match all</button>
      </div>
      <div className="tagrows">
        {tags.map(t => (
          <span key={t.id} className={`gtag ${activeTags.includes(t.id) ? 'on' : ''}`} style={{ ['--c' as string]: t.color }} draggable
            title="Click to filter · drag onto a star to tag it" onClick={() => toggleTag(t.id)} onDragStart={e => e.dataTransfer.setData('text/tag', t.id)}>
            {t.name}<span className="n">{pages.filter(p => p.tags.includes(t.id)).length}</span>
          </span>
        ))}
      </div>
      <div className="sect">Stars in your sky</div>
      <div className="starlist">
        {[...pages].sort((a, b) => a.star.localeCompare(b.star)).map(p => (
          <div key={p.id} className="srow" onClick={() => openPage(p.id)}>
            <i className="o" style={{ ['--c' as string]: CLASS[p.cls].c }} />
            <div><b>{p.title || 'Untitled page'}</b><span>{p.star}</span></div>
          </div>
        ))}
      </div>
    </aside>
  );
}

export function Toast() {
  const toast = useKnot(s => s.toast), set = useKnot(s => s.set);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => set('toast', null), 2200); return () => clearTimeout(t); }, [toast, set]);
  return <div className={`toast ${toast ? 'show' : ''}`}>{toast?.msg}</div>;
}
