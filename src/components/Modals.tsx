import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useKnot, knotsOf, type Modal } from '../store';
import { BACKGROUNDS, CLASS, STATUS, SUGGEST, TAG_COLORS } from '../data/constants';
import { uid } from '../lib/util';
import { Icon } from './Icon';
import { GTag } from './HoverCard';
import { CenterBody, PLANETS, photoToDataUrl } from './Center';
import { chooseFolder, switchVault } from '../lib/vault';
import { inTauri } from '../lib/storage';
import type { SpectralClass, Status, Tag } from '../types';

const CloseBtn = () => <button className="bare sm" aria-label="Close" onClick={() => useKnot.getState().popModal()}><Icon name="close" /></button>;

function CreateStar({ m }: { m: Extract<Modal, { kind: 'createStar' }> }) {
  const { pages, tags, pushModal, popModal, addPage, openPage, showToast } = useKnot();
  const [name, setName] = useState(''), [title, setTitle] = useState('');
  const [cls, setCls] = useState<SpectralClass>('G'), [status, setStatus] = useState<Status>('draft');
  const [picked, setPicked] = useState<string[]>([]);   // no tag is pre-selected; a star can have none
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => { nameRef.current?.focus(); }, []);
  const real = SUGGEST.find(s => s.star.toLowerCase() === name.trim().toLowerCase());
  const create = () => {
    const n = name.trim(); if (!n) return;
    const id = uid();
    addPage({ id, star: n, title: title.trim() || 'Untitled page', cls, spectral: real?.spectral ?? CLASS[cls].code, constellation: real?.constellation ?? 'Uncharted',
      distance: real?.distance ?? 'Unknown', x: m.x, y: m.y, size: 15, status, tags: picked, updated: Date.now(), summary: '', lore: '', blocks: [] });
    popModal(false); openPage(id); showToast(`✦ ${n} now shines in your sky`);
  };
  return (
    <div className="modal" onKeyDown={e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') create(); }}>
      <div className="mhead"><div style={{ flex: 1 }}><h3>Name this star</h3></div><CloseBtn /></div>
      <div className="field"><label>Star name</label>
        <input ref={nameRef} className="inp serif" placeholder="e.g. Deneb, or a name of your own" maxLength={40} value={name}
          onChange={e => { setName(e.target.value); const s = SUGGEST.find(x => x.star.toLowerCase() === e.target.value.trim().toLowerCase()); if (s) setCls(s.cls); }} />
        <div className="suggest">Real stars nearby: {SUGGEST.filter(s => !pages.some(p => p.star === s.star)).slice(0, 5).map(s =>
          <button key={s.star} onClick={() => { setName(s.star); setCls(s.cls); }}>{s.star}</button>)}</div>
      </div>
      <div className="field"><label>Page title</label><input className="inp" placeholder="What is this page about?" value={title} onChange={e => setTitle(e.target.value)} /></div>
      <div className="field"><label>Spectral class</label><div className="classes">
        {(Object.keys(CLASS) as SpectralClass[]).map(c => <button key={c} className={`cls ${c === cls ? 'on' : ''}`} style={{ ['--c' as string]: CLASS[c].c }} title={CLASS[c].name} onClick={() => setCls(c)}><i />{c}</button>)}
      </div></div>
      <div className="field"><label>Status</label><div className="gseg">
        {(Object.keys(STATUS) as Status[]).map(s => <button key={s} className={s === status ? 'on' : ''} onClick={() => setStatus(s)}>{STATUS[s][0]}</button>)}
      </div></div>
      <div className="field"><label>Tags</label><div className="tagpick">
        {tags.map(t => <button key={t.id} className={`gtag ${picked.includes(t.id) ? 'on' : ''}`} style={{ ['--c' as string]: t.color }}
          onClick={() => setPicked(v => v.includes(t.id) ? v.filter(x => x !== t.id) : [...v, t.id])}>{t.name}</button>)}
        <button className="gtag add" onClick={() => pushModal({ kind: 'createTag', onDone: t => setPicked(v => [...v, t.id]) })}>+ New tag</button>
      </div></div>
      <div className="foot"><button className="btn ghost" onClick={() => popModal()}>Cancel</button><button className="btn primary" disabled={!name.trim()} onClick={create}><Icon name="newstar" />Create star</button></div>
    </div>
  );
}

function CreateTag({ m }: { m: Extract<Modal, { kind: 'createTag' }> }) {
  const { tags, addTag, popModal, showToast } = useKnot();
  const [name, setName] = useState('');
  const [color, setColor] = useState(() => TAG_COLORS.find(c => !tags.some(t => t.color === c)) ?? TAG_COLORS[0]);
  const dup = tags.some(t => t.name.toLowerCase() === name.trim().toLowerCase());
  const ok = !!name.trim() && !dup;
  const create = () => { if (!ok) return; const t: Tag = addTag(name.trim(), color); popModal(false); showToast(`Tag “${t.name}” created`); m.onDone?.(t); };
  return (
    <div className="modal" style={{ width: 'min(440px,100%)' }}>
      <div className="mhead"><div style={{ flex: 1 }}><h3>New tag</h3><p className="lead">Tags group stars by topic. Pick a tag on the ruler and its stars start to blink.</p></div><CloseBtn /></div>
      <div className="field"><label>Name</label><input autoFocus className="inp" placeholder="e.g. Research" maxLength={24} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && create()} />
        <div className="err">{dup ? 'A tag with this name already exists.' : ''}</div></div>
      <div className="field" style={{ marginTop: 4 }}><label>Colour</label><div className="swatches">
        {TAG_COLORS.map(c => <button key={c} className={`sw ${c === color ? 'on' : ''}`} style={{ ['--c' as string]: c }} aria-label={c} onClick={() => setColor(c)} />)}
      </div></div>
      <div className="field"><label>Preview</label><div className="tagpreview">
        <div className="minisky"><div className="star blink" style={{ ['--c' as string]: color, ['--s' as string]: '12px' }}><div className="core" /></div></div>
        <div><GTag t={{ id: 'x', name: name.trim() || 'New tag', color }} /><p>Stars with this tag blink when you select it.</p></div>
      </div></div>
      <div className="foot"><button className="btn ghost" onClick={() => popModal()}>Cancel</button><button className="btn primary" disabled={!ok} onClick={create}><Icon name="tagplus" />Create tag</button></div>
    </div>
  );
}

function Settings() {
  const { background, showStarNames, showStarInfo, center, vault, set, popModal, showToast } = useKnot();
  const changeFolder = async () => {
    try {
      const path = await chooseFolder(); if (!path) return;
      const info = await switchVault(path, true);
      showToast(info.empty ? 'Your sky was copied into the new folder' : 'Opened the pages in that folder');
    } catch (e) { showToast(String(e)); }
  };
  const reveal = async () => { if (!vault) return; const { revealItemInDir } = await import('@tauri-apps/plugin-opener'); revealItemInDir(vault.path).catch(e => showToast(String(e))); };
  const fileRef = useRef<HTMLInputElement>(null);
  const lastPhoto = useRef(center.kind === 'photo' ? center.photo : '');
  const isPlanet = (id: string) => (id === 'sun' ? center.kind === 'sun' : center.kind === 'planet' && center.planet === id);
  return (
    <div className="modal" style={{ width: 'min(560px,100%)' }}>
      <div className="mhead"><div style={{ flex: 1 }}><h3>Settings</h3></div><CloseBtn /></div>
      {inTauri && <>
        <div className="setsec">Pages folder</div>
        <div className="folderrow"><code title={vault?.path}>{vault?.path ?? 'Not chosen'}</code>
          <button className="btn ghost" onClick={reveal}>Show in Finder</button><button className="btn" onClick={changeFolder}>Change…</button></div>
      </>}
      <div className="setsec">Sky</div>
      <div className="setrows">
        <div className="setrow"><div className="tx"><b>Star names</b><span>Show the star name under each page title in the sky</span></div>
          <button className="switch" role="switch" aria-checked={showStarNames} aria-label="Star names" onClick={() => set('showStarNames', !showStarNames)} /></div>
        <div className="setrow"><div className="tx"><b>Star details in hover dialog</b><span>Star name, spectral class and constellation</span></div>
          <button className="switch" role="switch" aria-checked={showStarInfo} aria-label="Star details in hover dialog" onClick={() => set('showStarInfo', !showStarInfo)} /></div>
      </div>
      <div className="setsec">Centre of the sky</div>
      <div className="centergrid">
        {PLANETS.map(p => (
          <button key={p.id} className={`ctropt ${isPlanet(p.id) ? 'on' : ''}`} onClick={() => set('center', p.id === 'sun' ? { kind: 'sun' } : { kind: 'planet', planet: p.id })}>
            <span className="cth"><CenterBody center={p.id === 'sun' ? { kind: 'sun' } : { kind: 'planet', planet: p.id }} /></span>{p.name}
          </button>
        ))}
        <button className={`ctropt ${center.kind === 'photo' ? 'on' : ''}`} title="Use your own photo" onClick={() => {
          if (center.kind !== 'photo' && lastPhoto.current) set('center', { kind: 'photo', photo: lastPhoto.current }); else fileRef.current?.click();
        }}>
          <span className="cth">{center.kind === 'photo' || lastPhoto.current ? <CenterBody center={{ kind: 'photo', photo: center.kind === 'photo' ? center.photo : lastPhoto.current! }} /> : <span className="addph">+</span>}</span>Photo
        </button>
        <button className={`ctropt ${center.kind === 'clock' ? 'on' : ''}`} onClick={() => set('center', { kind: 'clock' })}>
          <span className="cth"><CenterBody center={{ kind: 'clock' }} /></span>Clock
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={async e => {
          const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
          try { const photo = await photoToDataUrl(f); lastPhoto.current = photo; set('center', { kind: 'photo', photo }); }
          catch (err) { showToast(String((err as Error).message ?? err)); }
        }} />
      </div>
      {center.kind === 'photo' && <button className="btn ghost" style={{ marginTop: 8, height: 30, fontSize: 12 }} onClick={() => fileRef.current?.click()}>Choose a different photo…</button>}
      <div className="setsec">Background</div>
      <div className="bggrid">
        {BACKGROUNDS.map(b => (
          <button key={b.id} className={`bgopt ${b.id === background ? 'on' : ''}`} title={b.note} onClick={() => set('background', b.id)}>
            <span className="th" style={{ background: b.css, backgroundColor: '#000' }} />{b.name}
          </button>
        ))}
      </div>
      <div className="foot"><button className="btn primary" onClick={() => popModal()}>Done</button></div>
    </div>
  );
}

function ConfirmDelete({ m }: { m: Extract<Modal, { kind: 'confirmDelete' }> }) {
  const { pages, links, deletePage, popModal, showToast } = useKnot();
  const p = pages.find(x => x.id === m.id); if (!p) return null;
  return (
    <div className="modal" style={{ width: 'min(420px,100%)' }}>
      <h3>Delete {p.star}?</h3>
      <p className="lead">The page “{p.title}” and its {knotsOf(links, p.id).length} knots will fade from your sky.{inTauri ? ' Its Markdown file moves to the .knot/trash folder.' : ''}</p>
      <div className="foot"><button className="btn ghost" onClick={() => popModal()}>Cancel</button>
        <button className="btn danger solid" onClick={() => { deletePage(p.id); popModal(false); showToast(`${p.star} faded from your sky`); }}>Delete star</button></div>
    </div>
  );
}

export function Modals() {
  const modals = useKnot(s => s.modals), popModal = useKnot(s => s.popModal);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && useKnot.getState().modals.length) { e.stopPropagation(); popModal(); } };
    addEventListener('keydown', key, true); return () => removeEventListener('keydown', key, true);
  }, [popModal]);
  const top = modals[modals.length - 1];
  return (
    <div className={`overlay ${top ? 'show' : ''}`} onMouseDown={e => { if (e.target === e.currentTarget) popModal(); }}>
      {top?.kind === 'createStar' && <CreateStar key={modals.length} m={top} />}
      {top?.kind === 'createTag' && <CreateTag key={modals.length} m={top} />}
      {top?.kind === 'settings' && <Settings />}
      {top?.kind === 'confirmDelete' && <ConfirmDelete m={top} />}
    </div>
  );
}

/** Popover menu: add a tag to a star, or the drawer's "…" menu. */
export function Menu() {
  const { menu, pages, tags, set, addTagToPage, pushModal, showToast } = useKnot();
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: -9999, top: 0 });
  useLayoutEffect(() => {
    if (!menu || !ref.current) return;
    const r = menu.rect, el = ref.current;
    setPos({ left: Math.max(12, Math.min(r.left, innerWidth - el.offsetWidth - 12)), top: r.bottom + 6 + el.offsetHeight > innerHeight ? r.top - 6 - el.offsetHeight : r.bottom + 6 });
  }, [menu]);
  useEffect(() => {
    const down = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('#menu')) set('menu', null); };
    addEventListener('mousedown', down); return () => removeEventListener('mousedown', down);
  }, [set]);
  if (!menu) return null;
  const p = pages.find(x => x.id === menu.pageId); if (!p) return null;
  const close = () => set('menu', null);
  const add = (t: Tag) => { addTagToPage(p.id, t.id); showToast(`Tagged ${p.star} with ${t.name}`); };
  return (
    <div id="menu" className="show" ref={ref} style={pos}>
      <div className="pop">
        {menu.kind === 'addTag' ? <>
          {tags.filter(t => !p.tags.includes(t.id)).map(t => <button key={t.id} className="it" onClick={() => { close(); add(t); }}><GTag t={t} /></button>)}
          <hr />
          <button className="it" onClick={() => { close(); pushModal({ kind: 'createTag', onDone: add }); }}><Icon name="tagplus" />Create a new tag…</button>
          <div className="hint">Tip: drag a tag from the filter panel onto any star.</div>
        </> : <>
          <button className="it danger" onClick={() => { close(); pushModal({ kind: 'confirmDelete', id: p.id }); }}><Icon name="trash" />Delete star…</button>
        </>}
      </div>
    </div>
  );
}
