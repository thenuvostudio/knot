export type SpectralClass = 'O' | 'B' | 'A' | 'F' | 'G' | 'K' | 'M';
export type Status = 'draft' | 'progress' | 'done';

export interface Tag {
  id: string;
  name: string;
  color: string;
}

/** One star in the sky = one page. */
export interface Page {
  id: string;
  star: string;          // star name, e.g. "Rigel"
  title: string;         // page title, e.g. "Rust + Tauri 2 notes"
  cls: SpectralClass;    // sets the star's colour
  spectral: string;      // e.g. "B8 Ia"
  constellation: string;
  distance: string;
  x: number;             // position in the sky, % of the sky area
  y: number;
  size: number;          // star size in px
  status: Status;
  tags: string[];
  updated: number;       // epoch ms
  summary: string;       // shown in the hover dialog
  lore: string;          // "Background"
  blocks: unknown[];     // BlockNote document (JSON)
}

export type Link = [string, string];

/** What sits at the centre of the sky. */
export type Center = { kind: 'sun' } | { kind: 'planet'; planet: string } | { kind: 'photo'; photo: string } | { kind: 'clock' };

export interface Library {
  version: 1;
  pages: Page[];
  tags: Tag[];
  links: Link[];
  background: string;
  showStarNames?: boolean;
  showStarInfo?: boolean;
  center?: Center;    // show star name, class and constellation in the hover dialog (default on)   // show the star name under each page title in the sky (default on)
}
