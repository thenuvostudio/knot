import { useMemo } from 'react';
import { filterSuggestionItems } from '@blocknote/core/extensions';
import { SuggestionMenuController, useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/mantine/style.css';
import { useKnot } from '../store';
import { schema } from '../lib/schema';

export function PageEditor({ pageId }: { pageId: string }) {
  const initial = useMemo(() => {
    const b = useKnot.getState().pages.find(p => p.id === pageId)?.blocks;
    return b && b.length ? (b as never) : undefined;
  }, [pageId]);
  const editor = useCreateBlockNote({ schema, initialContent: initial }, [pageId]);

  // "[[" (or a single "[") opens the star picker. Typing the second "[" restarts BlockNote's menu,
  // so on pick we also remove a leftover "[" just before the cursor.
  const starItems = async (query: string) => {
    const { pages, tie, showToast } = useKnot.getState();
    const items = pages.filter(p => p.id !== pageId).map(p => ({
      title: p.title || p.star,
      subtext: p.star,
      aliases: [p.star],
      group: 'Link to a star',
      onItemClick: () => {
        const view = editor.prosemirrorView;
        if (view) {
          const { from } = view.state.selection;
          if (from > 0 && view.state.doc.textBetween(from - 1, from) === '[') view.dispatch(view.state.tr.delete(from - 1, from));
        }
        editor.insertInlineContent([{ type: 'starLink', props: { starId: p.id } }, ' ']);
        if (tie(pageId, p.id)) showToast(`Linked ${p.title || p.star} · knot tied`);
      },
    }));
    return filterSuggestionItems(items, query.replace(/^\[+/, ''));
  };

  return (
    <BlockNoteView editor={editor} theme="dark" className="knot-editor"
      onChange={() => useKnot.getState().updatePage(pageId, { blocks: editor.document as unknown[] })}>
      <SuggestionMenuController triggerCharacter="[" getItems={starItems} />
    </BlockNoteView>
  );
}
