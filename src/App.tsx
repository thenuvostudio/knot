import { useEffect } from 'react';
import { useKnot } from './store';
import { inTauri, loadLibrary } from './lib/storage';
import { getVault, loadVault, saveSkyNow, startVaultSync } from './lib/vault';
import { sampleLibrary } from './data/sample';
import { skyApi } from './lib/sky';
import { Sky } from './components/Sky';
import { TopBar, Toolbox, FilterPanel, Toast } from './components/Chrome';
import { TagRuler } from './components/TagRuler';
import { HoverCard } from './components/HoverCard';
import { Drawer } from './components/Drawer';
import { Modals, Menu } from './components/Modals';
import { VaultSetup } from './components/VaultSetup';

// Load the library once, even though React runs effects twice in development.
let booted = false;

export default function App() {
  const loaded = useKnot(s => s.loaded), needsVault = useKnot(s => s.needsVault), panelOpen = useKnot(s => s.panelOpen), showStarNames = useKnot(s => s.showStarNames);

  // Desktop app: load pages from the chosen folder (or ask for one). Browser: localStorage.
  useEffect(() => {
    const s = useKnot.getState();
    if (!inTauri) {
      if (booted) return; booted = true;
      loadLibrary().then(lib => s.init(lib ?? sampleLibrary())).catch(() => s.init(sampleLibrary()));
      return;
    }
    const stop = startVaultSync();
    if (booted) return stop;
    booted = true;
    (async () => {
      const v = await getVault();
      if (!v) { s.set('needsVault', true); return; }
      const lib = await loadVault();
      s.init(lib); s.set('vault', { path: v.path });
      if (useKnot.getState().links !== lib.links) saveSkyNow();   // loading added knots (e.g. a new note tied to Your Brain)
    })().catch(e => { s.set('needsVault', true); s.showToast(String(e)); });
    return stop;
  }, []);

  // Keyboard shortcuts.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const s = useKnot.getState();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); document.getElementById('search')?.focus(); return; }
      if (e.key === 'Escape') {
        if (s.menu) return s.set('menu', null);
        if (s.mode === 'knot') return s.set('mode', 'select');
        if (s.currentId) return s.closePage();
        s.set('hover', null); return;
      }
      const t = e.target as HTMLElement;
      if (t.closest('input,textarea,[contenteditable=true],.track,.bn-editor') || s.modals.length || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase(), z = (v: number) => s.set('zoom', Math.max(0.6, Math.min(1.8, v)));
      if (k === 'n') skyApi.newStarRandom();
      else if (k === 'k') s.set('mode', 'knot');
      else if (k === 'v') s.set('mode', 'select');
      else if (k === 'f') s.set('panelOpen', !s.panelOpen);
      else if (k === '+' || k === '=') z(s.zoom + 0.15);
      else if (k === '-') z(s.zoom - 0.15);
      else if (k === '0') z(1);
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);

  if (!loaded) return needsVault ? <><VaultSetup /><Toast /></> : <div className="app" style={{ background: '#05060c', height: '100%' }} />;
  return (
    <div className={`app ${panelOpen ? 'panel-open' : ''} ${showStarNames ? '' : 'no-star-names'}`}>
      <Sky />
      <TopBar />
      <Toolbox />
      <FilterPanel />
      <TagRuler />
      <HoverCard />
      <Drawer />
      <Modals />
      <Menu />
      <Toast />
    </div>
  );
}
