import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { createReactBlockSpec } from '@blocknote/react';

/*
 * Whiteboard block: a drawing (Excalidraw) inside a page. The drawing is saved as
 * attachments/<file>.excalidraw next to your pages; the page links to it.
 * In the page you see a preview; click it to draw full-screen.
 */
const Editor = lazy(() => import('./WhiteboardEditor').then(m => ({ default: m.WhiteboardEditor })));

function WhiteboardView({ file, name, setName }: { file: string; name: string; setName: (n: string) => void }) {
  const [open, setOpen] = useState(false);
  const [svg, setSvg] = useState<string | null | undefined>(undefined);
  const refresh = useCallback(() => { import('./WhiteboardEditor').then(m => m.renderPreview(file)).then(setSvg).catch(() => setSvg(null)); }, [file]);
  useEffect(refresh, [refresh]);
  return (
    <div className="wb" contentEditable={false} data-file={file}>
      <button className="wb-preview" onClick={() => setOpen(true)} aria-label={`Open whiteboard ${name}`}>
        {svg ? <span className="wb-svg" dangerouslySetInnerHTML={{ __html: svg }} />
          : <span className="wb-empty">{svg === undefined ? 'Loading…' : 'Empty whiteboard · click to draw'}</span>}
      </button>
      <div className="wb-caption"><span>✎ {name || 'Whiteboard'}</span><button className="wb-open" onClick={() => setOpen(true)}>Open</button></div>
      {open && createPortal(
        <Suspense fallback={<div className="wb-editor wb-loading">Opening whiteboard…</div>}>
          <Editor file={file} name={name} onRename={setName} onClose={() => { setOpen(false); refresh(); }} />
        </Suspense>, document.body)}
    </div>
  );
}

export const Whiteboard = createReactBlockSpec(
  { type: 'whiteboard', propSchema: { file: { default: '' }, name: { default: 'Whiteboard' } }, content: 'none' },
  {
    render: ({ block, editor }) => (
      <WhiteboardView file={block.props.file} name={block.props.name}
        setName={n => editor.updateBlock(block, { props: { name: n } } as never)} />
    ),
  },
);
