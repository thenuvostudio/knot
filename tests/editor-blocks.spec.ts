import { test, expect, type Page } from '@playwright/test';

/* Code blocks get syntax colours; whiteboards can be added, drawn on, previewed and saved. */

async function openStarPage(page: Page, id = 'rigel') {
  await page.addInitScript(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('knot-')) localStorage.removeItem(k); });
  await page.goto('/');
  await page.locator(`.star[data-id="${id}"]`).click();
  await expect(page.locator('.drawer.open .bn-editor')).toBeVisible();
}

/** Put the cursor on a new empty line at the end of the page and open the "/" menu with a query. */
async function slash(page: Page, query: string) {
  await page.locator('.drawer .bn-block-content').last().click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/' + query, { delay: 30 });
  await expect(page.locator('#bn-suggestion-menu')).toBeVisible();
}

test.describe.configure({ timeout: 60_000 });

test('code blocks show syntax colours', async ({ page }) => {
  await openStarPage(page);
  await slash(page, 'code');
  await page.keyboard.press('Enter');
  const code = page.locator('.drawer .bn-block-content[data-content-type="codeBlock"]').last();
  await expect(code).toBeVisible();
  await page.keyboard.type('const answer = 42; // the meaning', { delay: 10 });   // the cursor is already in the new block
  await expect(code.locator('code')).toContainText('answer');
  await expect.poll(async () => code.evaluate(el => {
    const colours = new Set([...el.querySelectorAll('code span')].map(s => getComputedStyle(s).color));
    return colours.size;
  }), { timeout: 20_000 }).toBeGreaterThan(2);   // keyword, number and comment get different colours
});

test('a whiteboard can be added, drawn on, previewed and saved', async ({ page }) => {
  await openStarPage(page);
  await slash(page, 'whiteboard');
  await expect(page.locator('#bn-suggestion-menu')).toContainText('Whiteboard');
  await page.keyboard.press('Enter');

  const wb = page.locator('.drawer .wb').last();
  await expect(wb).toContainText('Empty whiteboard', { timeout: 20_000 });   // first load pulls in Excalidraw
  const file = await wb.getAttribute('data-file');
  expect(file).toMatch(/^wb-[a-z0-9]+\.excalidraw$/);

  // open the full-screen editor and draw a rectangle
  await wb.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page.locator('.wb-editor')).toBeVisible({ timeout: 15_000 });
  const canvas = page.locator('.wb-editor .excalidraw canvas.interactive');
  await expect(canvas).toBeVisible({ timeout: 15_000 });
  await page.locator('.wb-editor').getByTitle(/^Rectangle/).click();
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6, { steps: 8 });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('.wb-editor')).toHaveCount(0);

  // the drawing was saved and the page shows a preview of it
  const saved = await page.evaluate(f => JSON.parse(localStorage.getItem('knot-att:' + f) ?? 'null'), file);
  expect(saved?.type).toBe('excalidraw');
  expect(saved.elements.filter((e: { type: string; isDeleted?: boolean }) => e.type === 'rectangle' && !e.isDeleted)).toHaveLength(1);
  await expect(wb.locator('.wb-svg svg')).toBeVisible();
});

test('whiteboards and code blocks survive the Markdown round trip', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const md = await import('/src/lib/markdown.ts');
    const page = { id: 'p1', star: 'Vega', title: 'Plans', cls: 'A', spectral: 'A0V', constellation: 'Lyra', distance: '25 ly', x: 50, y: 50, size: 15,
      status: 'draft', tags: [], updated: Date.now(), summary: '', lore: '',
      blocks: [
        { type: 'whiteboard', props: { file: 'wb-abc123.excalidraw', name: 'System map' } },
        { type: 'codeBlock', props: { language: 'python' }, content: 'print("hi")' },
      ] };
    const text = md.pageToMarkdown(page as never, () => undefined, []);
    const back = md.markdownToBlocks(md.parseFile(text, 'Plans').body, () => undefined) as { type: string; props?: Record<string, string> }[];
    return { text, back: back.map(b => ({ type: b.type, props: b.props })) };
  });
  expect(result.text).toContain('[✎ System map](attachments/wb-abc123.excalidraw)');
  expect(result.text).toContain('```python');
  expect(result.back[0]).toMatchObject({ type: 'whiteboard', props: { file: 'wb-abc123.excalidraw', name: 'System map' } });
  expect(result.back[1]).toMatchObject({ type: 'codeBlock', props: { language: 'python' } });
});
