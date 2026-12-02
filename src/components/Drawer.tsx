import { useEffect, useRef, useState } from 'react';
import { useKnot, knotsOf } from '../store';
import { BRAIN } from '../lib/knots';
import { CLASS } from '../data/constants';
import { timeAgo } from '../lib/util';
import { Icon } from './Icon';
import { GTag } from './HoverCard';
import { PageEditor } from './PageEditor';

const W_KEY = 'knot-drawer-w';
const readW = () => { try { return +(localStorage.getItem(W_KEY) || 0) || 470; } catch { return 470; } };

/** Plain-text field edited in place; only re-seeded when the page changes, so typing never jumps the caret. */
function EditableText({ value, onChange, className, ph, pageId }: { value: string; onChange: (v: string) => void; className: string; ph: string; pageId: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ref.current) ref.current.textContent = value; }, [pageId]); // eslint-disable-line
  return <div ref={ref} className={className} contentEditable suppressContentEditableWarning data-ph={ph} onInput={e => onChange(e.currentTarget.textContent ?? '')} />;
}

/** Title box that wraps long titles onto more lines and grows to fit. Enter doesn't add new lines. */
function GrowTitle({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fit = () => { const t = ref.current; if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } };
  useEffect(fit, [value]);
  useEffect(() => { addEventListener('resize', fit); return () => removeEventListener('resize', fit); }, []);
  return <textarea ref={ref} className="sname" rows={1} value={value} placeholder="Untitled page" aria-label="Page title"
    onChange={e => onChange(e.target.value.replace(/\n/g, ' '))} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />;
}

export function Drawer() {
  const { currentId, pages, tags, links, drawerFull, set, closePage, openPage, updatePage, removeTagFromPage, showToast } = useKnot();
  const p = pages.find(x => x.id === currentId);
  const [width, setWidth] = useState(readW);
  const [resizing, setResizing] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 30000); return () => clearInterval(t); }, []); // keep "Updated" fresh

  const startResize = (e: React.PointerEvent) => {
    e.preventDefault(); const el = e.currentTarget; el.setPointerCapture(e.pointerId); setResizing(true); document.body.classList.add('resizing');
    const move = (ev: PointerEvent) => setWidth(Math.round(Math.max(360, Math.min(innerWidth * 0.9, innerWidth - ev.clientX))));
    const up = () => {
      el.removeEventListener('pointermove', move as EventListener); el.removeEventListener('pointerup', up);
      setResizing(false); document.body.classList.remove('resizing');
      setWidth(w => { try { localStorage.setItem(W_KEY, String(w)); } catch { /* ignore */ } return w; });
    };
    el.addEventListener('pointermove', move as EventListener); el.addEventListener('pointerup', up);
  };

  const k = p ? knotsOf(links, p.id) : [];
  return (
    <aside className={`drawer ${p ? 'open' : ''} ${drawerFull ? 'full' : ''} ${resizing ? 'resizing' : ''}`} aria-label="Star page"
      style={{ ['--dw' as string]: width + 'px', ['--c' as string]: p ? CLASS[p.cls].c : '#fff' }}>
      {p && <>
        <div className="dresize" title="Drag to resize · double-click to reset" onPointerDown={startResize}
          onDoubleClick={() => { setWidth(470); try { localStorage.removeItem(W_KEY); } catch { /* ignore */ } }} />
        <div className="dhead">
          <div className="crumb">Your Brain <Icon name="chevron" /> <b>{p.star}</b></div>
          <div className="sp" />
          <button className="bare sm tip tip-below" data-tip={drawerFull ? 'Back to side panel' : 'Open as full page'} aria-label="Toggle full page" onClick={() => set('drawerFull', !drawerFull)}>
            <Icon name={drawerFull ? 'collapse' : 'expand'} />
          </button>
          <button className="bare sm" aria-label="More" onClick={e => set('menu', { kind: 'more', pageId: p.id, rect: e.currentTarget.getBoundingClientRect() })}><Icon name="more" /></button>
          <button className="bare sm" aria-label="Close" onClick={closePage}><Icon name="close" /></button>
        </div>
        <div className="dbody">
          <div className="dhero">
            <div className="orb" />
            <GrowTitle value={p.title} onChange={v => updatePage(p.id, { title: v })} />
            <input className="stitle" value={p.star} aria-label="Star name" onChange={e => updatePage(p.id, { star: e.target.value || 'Unnamed' })} />
            <div className="supd">Updated {timeAgo(p.updated)}</div>
            <div className="facts">
              <span><Icon name="spectrum" />{p.spectral} · {CLASS[p.cls].name}</span>
              <span><Icon name="orbit" />{p.constellation}</span>
              <span><Icon name="ruler" />{p.distance}</span>
            </div>
          </div>
          <div className="dcard">
            <div className="prow"><div className="pk"><Icon name="tag" />Tags</div><div className="pv">
              {p.tags.map(id => tags.find(t => t.id === id)).filter(Boolean).map(t => <GTag key={t!.id} t={t!} onRemove={() => removeTagFromPage(p.id, t!.id)} />)}
              <button className="gtag add" onClick={e => set('menu', { kind: 'addTag', pageId: p.id, rect: e.currentTarget.getBoundingClientRect() })}>+ Add tag</button>
            </div></div>
            <div className="prow"><div className="pk"><Icon name="knot" />Knots</div><div className="pv">
              {k.map(id => {
                const untie = () => {
                  const kept = useKnot.getState().untie(p.id, id);
                  const name = id === BRAIN ? 'Your Brain' : pages.find(x => x.id === id)?.star;
                  showToast(kept.length ? `Untied ${name}. ${kept.map(x => pages.find(q => q.id === x)?.star).join(', ')} stays knotted to Your Brain` : `Untied ${name}`);
                };
                if (id === BRAIN) return (
                  <span key={id} className="knotchip brainchip"><i />Your Brain<button className="x" aria-label="Untie Your Brain" onClick={untie}>×</button></span>);
                const q = pages.find(x => x.id === id); return q && (
                  <span key={id} className="knotchip" style={{ ['--c' as string]: CLASS[q.cls].c }}>
                    <button className="go" onClick={() => openPage(id)}><i />{q.star}</button>
                    <button className="x" aria-label={`Untie ${q.star}`} onClick={untie}>×</button>
                  </span>);
              })}
              <button className="gtag add" onClick={() => { const id = p.id; closePage(); set('mode', 'knot'); set('ropeFrom', id); }}>+ Tie a knot</button>
            </div></div>
          </div>
          <div className="dsec"><h4>Background</h4></div>
          <EditableText pageId={p.id} className="ed lore" ph="Why did you give it this name?" value={p.lore} onChange={v => updatePage(p.id, { lore: v })} />
          <div className="dsec"><h4>Summary</h4></div>
          <EditableText pageId={p.id} className="ed sum" ph="One or two lines people see on hover" value={p.summary} onChange={v => updatePage(p.id, { summary: v })} />
          <div className="dsec"><h4>Page</h4></div>
          <PageEditor key={p.id} pageId={p.id} />
        </div>
      </>}
    </aside>
  );
}
