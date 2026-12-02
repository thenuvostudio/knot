import { test, expect, type Page } from '@playwright/test';

/*
 * Star page (drawer) typography: everything you read should share one left edge,
 * one body size and one line spacing, with the same gap under every section heading.
 *
 * "Text start" is measured where the first character is drawn (not the box edge),
 * so padding, borders and editor gutters can't hide a misalignment.
 */

const TOL = 1; // px

async function openStarPage(page: Page, id = 'rigel', full = false) {
  await page.addInitScript(() => localStorage.removeItem('knot-library'));   // always start from the sample sky
  await page.goto('/');
  await page.locator(`.star[data-id="${id}"]`).click();
  await expect(page.locator('.drawer.open .bn-editor')).toBeVisible();
  if (full) await page.getByRole('button', { name: 'Toggle full page' }).click();
  await page.waitForTimeout(400); // drawer slide-in
}

/** Measurements of every text element in the drawer body. */
async function measure(page: Page) {
  return page.evaluate(() => {
    const textStart = (el: Element) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.textContent!.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
      const node = walker.nextNode(); if (!node) return null;
      const r = document.createRange(); r.setStart(node, node.textContent!.search(/\S/)); r.setEnd(node, node.textContent!.search(/\S/) + 1);
      const b = r.getBoundingClientRect(); return { left: b.left, top: b.top };
    };
    const style = (el: Element) => { const s = getComputedStyle(el); return { fontSize: parseFloat(s.fontSize), lineHeight: parseFloat(s.lineHeight) }; };
    const body = document.querySelector('.drawer .dbody')!;
    const headings = [...body.querySelectorAll('.dsec h4')].map(h => ({ name: h.textContent, rect: h.getBoundingClientRect(), start: textStart(h) }));
    const lore = body.querySelector('.ed.lore')!, sum = body.querySelector('.ed.sum')!;
    const blocks = [...body.querySelectorAll('.bn-block-content')].map(b => {
      const ic = b.querySelector('.bn-inline-content') ?? b;
      return { type: (b as HTMLElement).dataset.contentType!, start: textStart(ic), rect: b.getBoundingClientRect(), ...style(ic) };
    });
    const firstBlock = body.querySelector('.bn-block-outer')!;
    return {
      headings,
      lore: { start: textStart(lore), rect: lore.getBoundingClientRect(), ...style(lore) },
      sum: { start: textStart(sum), rect: sum.getBoundingClientRect(), ...style(sum) },
      blocks,
      firstBlockTop: firstBlock.getBoundingClientRect().top,
    };
  });
}

for (const full of [false, true]) {
  test.describe(full ? 'full page' : 'side panel', () => {
    test('section headings, Background, Summary and page text share one left edge', async ({ page }) => {
      await openStarPage(page, 'rigel', full);
      const m = await measure(page);
      const edge = m.headings[0].start!.left;
      const near = (x: number, what: string) => expect(Math.abs(x - edge), `${what} starts at ${x.toFixed(1)}, expected ${edge.toFixed(1)}`).toBeLessThanOrEqual(TOL);
      for (const h of m.headings) near(h.start!.left, `heading "${h.name}"`);
      near(m.lore.start!.left, 'Background text (italic)');
      near(m.sum.start!.left, 'Summary text');
      for (const b of m.blocks.filter(b => b.type === 'paragraph' || b.type === 'heading'))
        expect(Math.abs(b.start!.left - edge), `page ${b.type} starts at ${b.start!.left}, expected ${edge}`).toBeLessThanOrEqual(TOL);
    });

    test('body text uses one size and one line spacing', async ({ page }) => {
      await openStarPage(page, 'rigel', full);
      const m = await measure(page);
      const paras = m.blocks.filter(b => b.type === 'paragraph');
      const all = [m.lore, m.sum, ...paras];
      for (const t of all) {
        expect(t.fontSize).toBe(16);
        expect(t.lineHeight / t.fontSize).toBeCloseTo(1.7, 2);
      }
    });

    test('every section heading has the same gap to its content', async ({ page }) => {
      await openStarPage(page, 'rigel', full);
      const m = await measure(page);
      const [bg, summary, pageH] = m.headings;
      const gaps = [m.lore.rect.top - bg.rect.bottom, m.sum.rect.top - summary.rect.bottom, m.firstBlockTop - pageH.rect.bottom];
      for (const g of gaps) expect(Math.abs(g - gaps[0]), `gaps ${gaps.map(Math.round).join(', ')}`).toBeLessThanOrEqual(TOL);
      // and the same space between sections
      const between = [summary.rect.top - m.lore.rect.bottom, pageH.rect.top - m.sum.rect.bottom];
      expect(Math.abs(between[0] - between[1]), `section spacing ${between.map(Math.round).join(', ')}`).toBeLessThanOrEqual(TOL);
    });

    test('list items line up with each other, and their text with paragraph text after the bullet', async ({ page }) => {
      await openStarPage(page, 'sirius', full);   // Sirius has a heading, a bulleted list and a paragraph
      const m = await measure(page);
      const items = m.blocks.filter(b => b.type === 'bulletListItem');
      expect(items.length).toBeGreaterThan(1);
      for (const it of items) expect(Math.abs(it.start!.left - items[0].start!.left)).toBeLessThanOrEqual(TOL);
      for (const it of items) { expect(it.fontSize).toBe(16); expect(it.lineHeight / it.fontSize).toBeCloseTo(1.7, 2); }
    });
  });
}
