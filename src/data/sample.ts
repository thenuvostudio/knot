import type { Library, Page } from '../types';
import { DEFAULT_BG } from './constants';

const h = (t: string, level = 2) => ({ type: 'heading', props: { level }, content: t });
const p = (t: string) => ({ type: 'paragraph', content: t });
const li = (t: string) => ({ type: 'bulletListItem', content: t });
const ago = (hours: number) => Date.now() - hours * 3600e3;

const pages: Page[] = [
  { id: 'sirius', star: 'Sirius', title: 'Product roadmap Q1', cls: 'A', spectral: 'A1V', constellation: 'Canis Major', distance: '8.6 ly', x: 30, y: 24, size: 18, status: 'progress', tags: ['work', 'planning'], updated: ago(2),
    summary: 'Milestones for the Knot beta: the Tauri shell, tag filters, and the iPad layout.', lore: 'The brightest star in the night sky, so it holds the plan everything else orbits.',
    blocks: [h('Milestones'), li('Jan: Tauri 2 shell and local storage'), li('Feb: tag filters and knots'), li('Mar: iPad and touch gestures'), p('Risks: gaps in mobile plugins, sync conflicts.')] },
  { id: 'vega', star: 'Vega', title: 'Reading list 2027', cls: 'A', spectral: 'A0V', constellation: 'Lyra', distance: '25 ly', x: 69, y: 18, size: 15, status: 'draft', tags: ['learning'], updated: ago(26),
    summary: 'Twelve books for next year, one a month, with a short note after each.', lore: 'Once the pole star, and will be again. Good for things that come back around.',
    blocks: [li('The Overstory by Richard Powers'), li('Thinking in Systems by Donella Meadows'), li('Piranesi by Susanna Clarke')] },
  { id: 'betelgeuse', star: 'Betelgeuse', title: 'Novel idea: The Last Lighthouse', cls: 'M', spectral: 'M1–2 Ia', constellation: 'Orion', distance: '548 ly', x: 18, y: 66, size: 20, status: 'progress', tags: ['creative'], updated: ago(72),
    summary: 'A keeper on a drowned coast keeps the lamp lit for ships that stopped coming decades ago.', lore: 'A red supergiant that could go supernova any time now. Fitting for a story about endings.',
    blocks: [p('Opening line: "The sea took the town in a single night, but it left the lighthouse."'), h('Characters'), li('Ines, the keeper'), li('The radio voice')] },
  { id: 'polaris', star: 'Polaris', title: 'Life goals', cls: 'F', spectral: 'F7 Ib', constellation: 'Ursa Minor', distance: '433 ly', x: 51, y: 8, size: 14, status: 'done', tags: ['personal', 'planning'], updated: ago(170),
    summary: 'The north star list: health, craft, people, place.', lore: 'Sailors steer by it. So do I.',
    blocks: [li('Run a half marathon'), li('Ship an app people love'), li('Live in Kyoto for a season')] },
  { id: 'rigel', star: 'Rigel', title: 'Rust + Tauri 2 notes', cls: 'B', spectral: 'B8 Ia', constellation: 'Orion', distance: '860 ly', x: 78, y: 58, size: 17, status: 'progress', tags: ['learning', 'work'], updated: ago(5),
    summary: 'Commands, state, plugins, and how to make iOS and Android builds.', lore: 'A blue supergiant: hot, bright, and a little intimidating.',
    blocks: [h('Commands'), p('Mark a Rust function with #[tauri::command], then call it from the front end with invoke().'), h('Mobile'), p('tauri ios dev needs full Xcode; tauri android dev needs the Android SDK.')] },
  { id: 'antares', star: 'Antares', title: 'Trip to Kyoto', cls: 'M', spectral: 'M1.5 Iab', constellation: 'Scorpius', distance: '550 ly', x: 36, y: 88, size: 16, status: 'draft', tags: ['personal', 'travel'], updated: ago(96),
    summary: 'Autumn leaves, temple mornings, a ryokan night in Arashiyama.', lore: '"Rival of Mars": red, warm, and far away.',
    blocks: [li('Fushimi Inari at dawn'), li("Philosopher's Path"), li('Nishiki Market')] },
  { id: 'arcturus', star: 'Arcturus', title: 'Weekly meeting notes', cls: 'K', spectral: 'K1.5 III', constellation: 'Boötes', distance: '36.7 ly', x: 13, y: 36, size: 15, status: 'done', tags: ['work'], updated: ago(8),
    summary: 'Decisions and action items from Monday syncs.', lore: 'An orange giant that follows the Big Dipper, the same way these notes follow the plan.',
    blocks: [h('Mon 30 Nov'), li('Pick Tauri 2 ✔︎'), li('Mock up the star map')] },
  { id: 'altair', star: 'Altair', title: 'French A2 study', cls: 'A', spectral: 'A7V', constellation: 'Aquila', distance: '16.7 ly', x: 87, y: 30, size: 14, status: 'progress', tags: ['learning'], updated: ago(50),
    summary: 'The passé composé vs. imparfait, plus vocabulary for travel.', lore: 'One of the fastest-spinning stars known, a bit like verb tables.',
    blocks: [p("J'ai mangé vs. je mangeais: a finished action vs. a background one.")] },
  { id: 'capella', star: 'Capella', title: 'Knot app design', cls: 'G', spectral: 'G3 III', constellation: 'Auriga', distance: '43 ly', x: 65, y: 86, size: 18, status: 'progress', tags: ['creative', 'work'], updated: ago(0.1),
    summary: 'A star-map notebook: each star is a page, and tags make stars blink.', lore: 'A yellow giant like our Sun, actually four stars bound together. A knot of its own.',
    blocks: [h('Core ideas'), li('The sky is the home screen'), li('Your Brain sits at the centre'), li('Knots link related stars')] },
];

export function sampleLibrary(): Library {
  return {
    version: 1,
    pages,
    tags: [
      { id: 'work', name: 'Work', color: '#5b9cff' },
      { id: 'learning', name: 'Learning', color: '#5fd07a' },
      { id: 'creative', name: 'Creative', color: '#d08cff' },
      { id: 'personal', name: 'Personal', color: '#ff8f70' },
      { id: 'planning', name: 'Planning', color: '#ffc94d' },
      { id: 'travel', name: 'Travel', color: '#3fd6c6' },
    ],
    links: [['rigel', 'capella'], ['sirius', 'arcturus'], ['sirius', 'capella'], ['vega', 'altair'], ['vega', 'rigel'], ['betelgeuse', 'capella'], ['polaris', 'antares'], ['sirius', 'brain'], ['polaris', 'brain'], ['capella', 'brain'], ['vega', 'brain']],
    background: DEFAULT_BG,
  };
}
