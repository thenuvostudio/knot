// Copy Excalidraw's fonts into public/ so whiteboards work offline in the desktop app.
// Xiaolai (Chinese handwriting, ~12 MB) is skipped; it loads from the web only when needed.
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const src = 'node_modules/@excalidraw/excalidraw/dist/prod/fonts';
const dest = 'public/excalidraw-assets/fonts';
if (!existsSync(src)) process.exit(0);
mkdirSync(dest, { recursive: true });
for (const family of readdirSync(src)) {
  if (family === 'Xiaolai') continue;
  cpSync(join(src, family), join(dest, family), { recursive: true });
}
