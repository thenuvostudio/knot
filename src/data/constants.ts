import type { SpectralClass, Status } from '../types';

export const CLASS: Record<SpectralClass, { c: string; code: string; name: string }> = {
  O: { c: '#9bb0ff', code: 'O9V', name: 'Blue giant' },
  B: { c: '#aabfff', code: 'B5V', name: 'Blue-white' },
  A: { c: '#dbe5ff', code: 'A0V', name: 'White' },
  F: { c: '#fff8e8', code: 'F5V', name: 'Yellow-white' },
  G: { c: '#ffe28a', code: 'G2V', name: 'Yellow, like the Sun' },
  K: { c: '#ffb35c', code: 'K3V', name: 'Orange' },
  M: { c: '#ff7350', code: 'M2V', name: 'Red' },
};

export const STATUS: Record<Status, [string, string]> = {
  draft: ['Draft', 'st-draft'],
  progress: ['In progress', 'st-progress'],
  done: ['Done', 'st-done'],
};

export const TAG_COLORS = ['#5b9cff', '#5fd07a', '#d08cff', '#ff8f70', '#ffc94d', '#3fd6c6', '#ff6b9a', '#e0794a', '#9aa7ff', '#c9d36a'];

/** Real stars offered when naming a new star. */
export const SUGGEST: { star: string; cls: SpectralClass; spectral: string; constellation: string; distance: string }[] = [
  { star: 'Deneb', cls: 'A', spectral: 'A2 Ia', constellation: 'Cygnus', distance: '2,600 ly' },
  { star: 'Spica', cls: 'B', spectral: 'B1 V', constellation: 'Virgo', distance: '250 ly' },
  { star: 'Aldebaran', cls: 'K', spectral: 'K5 III', constellation: 'Taurus', distance: '65 ly' },
  { star: 'Procyon', cls: 'F', spectral: 'F5 IV', constellation: 'Canis Minor', distance: '11.5 ly' },
  { star: 'Fomalhaut', cls: 'A', spectral: 'A3 V', constellation: 'Piscis Austrinus', distance: '25 ly' },
  { star: 'Canopus', cls: 'F', spectral: 'A9 II', constellation: 'Carina', distance: '310 ly' },
  { star: 'Mira', cls: 'M', spectral: 'M7 IIIe', constellation: 'Cetus', distance: '300 ly' },
];

export const BACKGROUNDS = [
  { id: 'nebula', name: 'Nebula', note: 'Teal, indigo and plum clouds',
    css: 'radial-gradient(circle at 22% 18%,rgba(34,195,168,.22),transparent 50%),radial-gradient(circle at 80% 78%,rgba(120,70,190,.28),transparent 55%),radial-gradient(ellipse at 50% 48%,rgba(47,63,143,.35),transparent 65%),linear-gradient(135deg,#0d2a2c,#111a3d 55%,#1d1233)' },
  { id: 'black', name: 'Pure Black', note: 'Nothing but stars', css: '#000' },
  { id: 'navy', name: 'Navy', note: 'Calm, deep navy', css: 'radial-gradient(ellipse at 50% 42%,#15275a 0%,#0c1838 55%,#070e24 100%)' },
  { id: 'deep', name: 'Deep Space', note: 'Near black with a faint blue core (default)', css: 'radial-gradient(ellipse at 50% 50%,#121a33 0%,#070a14 55%,#030409 100%)' },
  { id: 'aurora', name: 'Aurora', note: 'Green and blue light from above',
    css: 'radial-gradient(120% 60% at 28% -5%,rgba(60,220,160,.34),transparent 60%),radial-gradient(90% 50% at 78% 0%,rgba(80,140,255,.26),transparent 60%),linear-gradient(180deg,#071c20,#050b16 58%,#03050b)' },
  { id: 'milkyway', name: 'Milky Way', note: 'A soft band of light across the sky',
    css: 'linear-gradient(118deg,transparent 28%,rgba(190,180,255,.10) 42%,rgba(255,236,214,.17) 50%,rgba(190,180,255,.10) 58%,transparent 72%),radial-gradient(ellipse at 50% 50%,#151b35,#06070f 78%)' },
  { id: 'twilight', name: 'Twilight', note: 'Dusk glow along the horizon', css: 'linear-gradient(180deg,#090a22 0%,#17123c 42%,#3c1f4e 70%,#7a3548 90%,#b45c46 100%)' },
  { id: 'galaxy', name: 'Galaxy Core', note: 'A pink and violet galactic heart',
    css: 'radial-gradient(circle at 50% 50%,rgba(255,170,220,.26),transparent 32%),radial-gradient(ellipse 70% 40% at 50% 50%,rgba(150,90,220,.30),transparent 70%),linear-gradient(135deg,#120a24,#07051a)' },
] as const;
export const DEFAULT_BG = 'deep';
export const bgCss = (id: string) => (BACKGROUNDS.find(b => b.id === id) ?? BACKGROUNDS.find(b => b.id === DEFAULT_BG)!).css;
