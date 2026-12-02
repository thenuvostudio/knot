# Knot

A star-map notebook. Every star in the sky is a page; tags make related stars blink, and knots link them.
Built with **Tauri 2** (Rust back end) and **React + TypeScript** (front end).

## Run

```bash
npm install
npm run tauri dev      # desktop app with hot reload
npm run dev            # front end only, in a browser (saves to localStorage instead of disk)
npm run tauri build    # release build (.app / .dmg on macOS)
```

## Where things are

| Path | What |
|---|---|
| `src-tauri/src/lib.rs` | Rust commands: `load_library`, `save_library`, `library_location` |
| `src/store.ts` | App state (Zustand). Auto-saves the library 0.5 s after any change |
| `src/lib/storage.ts` | Calls the Rust commands (or localStorage in a plain browser) |
| `src/components/Sky.tsx` | Night sky, stars, knots, Your Brain, moving stars, tie-a-knot rope |
| `src/components/Chrome.tsx` | Top bar, left toolbox, filter panel, toast |
| `src/components/TagRuler.tsx` | Endless tag ruler at the bottom |
| `src/components/HoverCard.tsx` | Star hover dialog |
| `src/components/Drawer.tsx` | Star page drawer (resizable, full page) |
| `src/components/PageEditor.tsx` | BlockNote editor: `/` blocks, drag handles, `[[` star links |
| `src/components/Modals.tsx` | Name this star, New tag, Settings (backgrounds), Delete, menus |
| `src/styles/` | `knot.css` (shared design tokens/components), `app.css` (layout, editor theme) |
| `design-preview/` | The original HTML design previews (open `knot-dashboard.html`) |

Your library is saved at `~/Library/Application Support/com.nuvostudio.knot/library.json` on macOS.

## iPad / iPhone / Android

Not set up yet. You'll need:

1. **Full Xcode** from the App Store (only the Command Line Tools are installed now).
2. **rustup** instead of Homebrew's Rust, so mobile targets can be added:
   `rustup target add aarch64-apple-ios aarch64-apple-ios-sim` (and Android targets + Android Studio for Android).
3. Then `npm run tauri ios init` and `npm run tauri ios dev`.
