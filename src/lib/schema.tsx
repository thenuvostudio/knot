import { BlockNoteSchema, createCodeBlockSpec, defaultBlockSpecs, defaultInlineContentSpecs } from '@blocknote/core';
import { codeBlockOptions } from '@blocknote/code-block';
import { Whiteboard } from '../components/Whiteboard';
import { createReactInlineContentSpec } from '@blocknote/react';
import { useKnot } from '../store';
import { CLASS } from '../data/constants';

/** Obsidian-style link to another page, inserted with "[[". Saved in Markdown as [[Page title]]. */
export const StarLink = createReactInlineContentSpec(
  { type: 'starLink', propSchema: { starId: { default: '' } }, content: 'none' },
  {
    render: ({ inlineContent }) => {
      const id = inlineContent.props.starId;
      const page = useKnot(s => s.pages.find(p => p.id === id));
      const openPage = useKnot(s => s.openPage);
      return (
        <span className="wikilink" style={{ ['--c' as string]: page ? CLASS[page.cls].c : '#888' }} contentEditable={false}
          onClick={() => page && openPage(page.id)} title={page ? `Open ${page.title || page.star}` : 'This page was deleted'}>
          {page ? page.title || page.star : 'Missing page'}
        </span>
      );
    },
  },
);

export const schema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    codeBlock: createCodeBlockSpec({ ...codeBlockOptions, defaultLanguage: 'typescript' }),   // language picker + syntax colours
    whiteboard: Whiteboard(),
  },
  inlineContentSpecs: { ...defaultInlineContentSpecs, starLink: StarLink },
});
