// Loaded only when a whiteboard is shown, so Excalidraw doesn't slow down app start.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Excalidraw, exportToSvg, getNonDeletedElements, hashElementsVersion, restore, serializeAsJSON } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import { readAttachment, writeAttachment } from '../lib/attachments';

// Bundled fonts first (offline), the CDN second (Chinese handwriting, which isn't bundled).
(window as unknown as { EXCALIDRAW_ASSET_PATH: string[] }).EXCALIDRAW_ASSET_PATH = ['/excalidraw-assets/', 'https://unpkg.com/@excalidraw/excalidraw@0.18.1/dist/prod/'];

export const WB_BG = '#0b0d18';
type Scene = ReturnType<typeof restore>;

export async function loadScene(file: string): Promise<Scene | null> {
  const text = await readAttachment(file);
  if (!text) return null;
  try { const j = JSON.parse(text); return restore({ elements: j.elements, appState: j.appState, files: j.files }, null, null); }
  catch { return null; }
}

/** SVG markup of the drawing for the in-page preview, or null when it's empty. */
export async function renderPreview(file: string): Promise<string | null> {
  const scene = await loadScene(file);
  const elements = scene ? getNonDeletedElements(scene.elements) : [];
  if (!scene || !elements.length) return null;
  const svg = await exportToSvg({
    elements, files: scene.files, exportPadding: 24,
    appState: { ...scene.appState, exportBackground: false, exportWithDarkMode: true, viewBackgroundColor: 'transparent' },
  });
  svg.removeAttribute('width'); svg.removeAttribute('height');
  return svg.outerHTML;
}

/** Full-screen drawing surface. Saves a moment after each change and when closed. */
export function WhiteboardEditor({ file, name, onRename, onClose }: { file: string; name: string; onRename: (n: string) => void; onClose: () => void }) {
  const [scene, setScene] = useState<Scene | null | undefined>(undefined);
  const last = useRef<{ version: number; json: string } | null>(null);
  const saveT = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { loadScene(file).then(s => setScene(s)); }, [file]);

  const flush = () => { clearTimeout(saveT.current); if (last.current) return writeAttachment(file, last.current.json); return Promise.resolve(); };
  const close = async () => { await flush(); onClose(); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !(e.target as HTMLElement).closest('input,textarea')) { e.stopPropagation(); close(); } };
    addEventListener('keydown', key, true); return () => removeEventListener('keydown', key, true);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const initialData = useMemo(() => scene === undefined ? null : {
    elements: scene?.elements ?? [], files: scene?.files ?? {},
    // Excalidraw's dark mode inverts the canvas, so a white background shows as dark
    appState: { ...(scene?.appState ?? {}), theme: 'dark' as const, viewBackgroundColor: '#ffffff', collaborators: new Map() },
    scrollToContent: true,
  }, [scene]);

  return (
    <div className="wb-editor" role="dialog" aria-label="Whiteboard">
      <div className="wb-bar">
        <input className="wb-name" value={name} onChange={e => onRename(e.target.value)} aria-label="Whiteboard name" />
        <span className="wb-hint">Saved automatically · Esc to close</span>
        <button className="btn primary" onClick={close}>Done</button>
      </div>
      <div className="wb-canvas">
        {initialData && (
          <Excalidraw theme="dark" initialData={initialData} UIOptions={{ canvasActions: { loadScene: false, saveToActiveFile: false, toggleTheme: false } }}
            onChange={(elements, appState, files) => {
              const version = hashElementsVersion(elements);
              if (last.current?.version === version) return;
              last.current = { version, json: serializeAsJSON(elements, appState, files, 'local') };
              clearTimeout(saveT.current); saveT.current = setTimeout(flush, 500);
            }} />
        )}
      </div>
    </div>
  );
}
