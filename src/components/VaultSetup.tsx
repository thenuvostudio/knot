import { useEffect, useRef, useState } from 'react';
import { useKnot } from '../store';
import { bgCss } from '../data/constants';
import { chooseFolder, switchVault } from '../lib/vault';
import { CenterBody, PLANETS } from './Center';

const PLANET_IDS = PLANETS.filter(p => p.id !== 'sun').map(p => p.id);

/** A still starfield like the main sky. */
function Stars() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, cx = cv.getContext('2d')!;
    const stars = Array.from({ length: 420 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: Math.random() < 0.07 ? 1.2 + Math.random() : 0.3 + Math.random() * 0.9, a: 0.3 + Math.random() * 0.6, t: ['#fff', '#fff', '#dbe5ff', '#fff1d6', '#cfe9ff'][i % 5] }));
    const draw = () => {
      const d = devicePixelRatio || 1, W = innerWidth, H = innerHeight;
      cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cx.setTransform(d, 0, 0, d, 0, 0);
      for (const s of stars) { cx.globalAlpha = s.a; cx.fillStyle = s.t; cx.beginPath(); cx.arc(s.x * W, s.y * H, s.r, 0, 6.283); cx.fill(); }
    };
    draw(); addEventListener('resize', draw); return () => removeEventListener('resize', draw);
  }, []);
  return <canvas ref={ref} className="vs-stars" />;
}

/** First launch: ask which folder Knot may use for pages. */
export function VaultSetup() {
  const [busy, setBusy] = useState(false);
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI(n => (n + 1) % PLANET_IDS.length), 3000); return () => clearInterval(t); }, []);
  const pick = async () => {
    setBusy(true);
    try {
      const path = await chooseFolder();
      if (path) await switchVault(path, false);
    } catch (e) { useKnot.getState().showToast(String(e)); }
    finally { setBusy(false); }
  };
  return (
    <div className="vault-setup" style={{ background: bgCss('deep'), backgroundColor: '#000' }}>
      <Stars />
      <div className="vs-card">
        <div className="vs-planet" key={PLANET_IDS[i]}><CenterBody center={{ kind: 'planet', planet: PLANET_IDS[i] }} /></div>
        <h1>Where should Knot keep your pages?</h1>
        <p className="vs-small">Pick a folder to start.</p>
        <button className="vs-btn" disabled={busy} onClick={pick}>{busy ? 'Opening…' : 'Choose folder…'}</button>
      </div>
    </div>
  );
}
