# Knot

A star-map notebook. Every star in the sky is a page; tags make related stars blink, and knots link them.
Built with **Tauri 2** (Rust back end) and **React + TypeScript** (front end).

## Download

| Computer | Download |
|---|---|
| **macOS** (Apple silicon and Intel) | [Knot-mac.dmg](https://github.com/thenuvostudio/knot/releases/latest/download/Knot-mac.dmg) |
| **Windows** 10 / 11 | [Knot-windows-setup.exe](https://github.com/thenuvostudio/knot/releases/latest/download/Knot-windows-setup.exe) |
| **Linux** (any distro) | [Knot-linux.AppImage](https://github.com/thenuvostudio/knot/releases/latest/download/Knot-linux.AppImage) |
| **Linux** (Debian / Ubuntu) | [Knot-linux.deb](https://github.com/thenuvostudio/knot/releases/latest/download/Knot-linux.deb) |

All versions and other formats (.msi, .rpm): [Releases](https://github.com/thenuvostudio/knot/releases).

The app isn't code-signed yet, so the first launch needs one extra step:

- **macOS**: open the .dmg and drag Knot to Applications. If macOS says it can't be opened, go to System Settings → Privacy & Security and click **Open Anyway**.
- **Windows**: if SmartScreen appears, click **More info → Run anyway**.
- **Linux AppImage**: make it executable (`chmod +x Knot-linux.AppImage`) and run it.

## Run

```bash
npm install
npm run tauri dev      # desktop app with hot reload
npm run dev            # front end only, in a browser (saves to localStorage instead of disk)
npm run tauri build    # release build for this computer (.app / .dmg on macOS)
```

## Release

Push a version tag and GitHub Actions builds macOS, Windows and Linux, then publishes them as a release
(`.github/workflows/release.yml`). Bump `version` in `package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml` first.

```bash
git tag v0.1.0 && git push origin v0.1.0
```

## Tests

```bash
npm run test:ui                 # Playwright, using your installed Chrome (starts `npm run dev` if needed)
cd src-tauri && cargo test      # Rust: file-name safety, atomic writes
```

- `tests/page-layout.spec.ts`: star page text shares one left edge, one size (16px) and line spacing (1.7), even section gaps (side panel and full page)
- `tests/editor-blocks.spec.ts`: code block syntax colours; whiteboard add → draw → save → preview; Markdown round trip

## Where things are

| Path | What |
|---|---|
| `src-tauri/src/lib.rs` | Rust commands: choose the pages folder, read/write/rename/trash pages, sky settings, whiteboard attachments |
| `src/store.ts` | App state (Zustand) |
| `src/lib/vault.ts` | Loads the pages folder and saves each change to it (or localStorage in a plain browser) |
| `src/lib/markdown.ts` | One page ⇄ one Markdown file (front matter + body, `[[links]]`) |
| `src/components/Sky.tsx` | Night sky, stars, knots, Your Brain, moving stars, tie-a-knot rope |
| `src/components/Chrome.tsx` | Top bar, left toolbox, filter panel, toast |
| `src/components/TagRuler.tsx` | Endless tag ruler at the bottom |
| `src/components/HoverCard.tsx` | Star hover dialog |
| `src/components/Drawer.tsx` | Star page drawer (resizable, full page) |
| `src/components/PageEditor.tsx` | BlockNote editor: `/` blocks (incl. Whiteboard), code colours, drag handles, `[[` star links |
| `src/components/Whiteboard*.tsx` | Whiteboard block (Excalidraw): preview in the page, full-screen drawing, saved to `attachments/*.excalidraw` |
| `src/components/Modals.tsx` | Name this star, New tag, Settings (backgrounds), Delete, menus |
| `src/styles/` | `knot.css` (shared design tokens/components), `app.css` (layout, editor theme) |
| `design-preview/` | The original HTML design previews (open `knot-dashboard.html`) |

Pages are saved in the folder you pick on first launch: one `<title>.md` per star, sky settings in `.knot/sky.json`,
whiteboards in `attachments/`, deleted pages in `.knot/trash/`. The folder also opens in Obsidian.

## iPad / iPhone / Android

Not set up yet. You'll need:

1. **Full Xcode** from the App Store (only the Command Line Tools are installed now).
2. **rustup** instead of Homebrew's Rust, so mobile targets can be added:
   `rustup target add aarch64-apple-ios aarch64-apple-ios-sim` (and Android targets + Android Studio for Android).
3. Then `npm run tauri ios init` and `npm run tauri ios dev`.
