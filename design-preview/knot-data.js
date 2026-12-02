// Sample data + small helpers shared by every Knot preview page.
const TAGS = [
  {id:'work',name:'Work',color:'#5b9cff'},
  {id:'learning',name:'Learning',color:'#5fd07a'},
  {id:'creative',name:'Creative',color:'#d08cff'},
  {id:'personal',name:'Personal',color:'#ff8f70'},
  {id:'planning',name:'Planning',color:'#ffc94d'},
  {id:'travel',name:'Travel',color:'#3fd6c6'},
];
const TAG_COLORS = ['#5b9cff','#5fd07a','#d08cff','#ff8f70','#ffc94d','#3fd6c6','#ff6b9a','#e0794a','#9aa7ff','#c9d36a'];
const CLASS = {
  O:{c:'#9bb0ff',code:'O9V',name:'Blue giant'}, B:{c:'#aabfff',code:'B5V',name:'Blue-white'},
  A:{c:'#dbe5ff',code:'A0V',name:'White'}, F:{c:'#fff8e8',code:'F5V',name:'Yellow-white'},
  G:{c:'#ffe28a',code:'G2V',name:'Yellow, like the Sun'}, K:{c:'#ffb35c',code:'K3V',name:'Orange'},
  M:{c:'#ff7350',code:'M2V',name:'Red'},
};
const STATUS = {draft:['Draft','st-draft'],progress:['In progress','st-progress'],done:['Done','st-done']};
const PAGES = [
  {id:'sirius',star:'Sirius',title:'Product roadmap Q1',cls:'A',spectral:'A1V',constellation:'Canis Major',distance:'8.6 ly',x:30,y:24,size:18,status:'progress',tags:['work','planning'],updated:'2h ago',
   summary:'Milestones for the Knot beta: the Tauri shell, tag filters, and the iPad layout.',
   lore:'The brightest star in the night sky, so it holds the plan everything else orbits.',
   body:'<h3>Milestones</h3><ul><li>Jan: Tauri 2 shell and local storage</li><li>Feb: tag filters and knots</li><li>Mar: iPad and touch gestures</li></ul><p>Risks: gaps in mobile plugins, sync conflicts.</p>'},
  {id:'vega',star:'Vega',title:'Reading list 2027',cls:'A',spectral:'A0V',constellation:'Lyra',distance:'25 ly',x:69,y:18,size:15,status:'draft',tags:['learning'],updated:'yesterday',
   summary:'Twelve books for next year, one a month, with a short note after each.',lore:'Once the pole star, and will be again. Good for things that come back around.',
   body:'<ul><li><i>The Overstory</i> by Richard Powers</li><li><i>Thinking in Systems</i> by Donella Meadows</li><li><i>Piranesi</i> by Susanna Clarke</li></ul>'},
  {id:'betelgeuse',star:'Betelgeuse',title:'Novel idea: The Last Lighthouse',cls:'M',spectral:'M1–2 Ia',constellation:'Orion',distance:'548 ly',x:18,y:66,size:20,status:'progress',tags:['creative'],updated:'3d ago',
   summary:'A keeper on a drowned coast keeps the lamp lit for ships that stopped coming decades ago.',lore:'A red supergiant that could go supernova any time now. Fitting for a story about endings.',
   body:'<p>Opening line: <i>"The sea took the town in a single night, but it left the lighthouse."</i></p><h3>Characters</h3><ul><li>Ines, the keeper</li><li>The radio voice</li></ul>'},
  {id:'polaris',star:'Polaris',title:'Life goals',cls:'F',spectral:'F7 Ib',constellation:'Ursa Minor',distance:'433 ly',x:51,y:8,size:14,status:'done',tags:['personal','planning'],updated:'1w ago',
   summary:'The north star list: health, craft, people, place.',lore:'Sailors steer by it. So do I.',
   body:'<ul><li>Run a half marathon</li><li>Ship an app people love</li><li>Live in Kyoto for a season</li></ul>'},
  {id:'rigel',star:'Rigel',title:'Rust + Tauri 2 notes',cls:'B',spectral:'B8 Ia',constellation:'Orion',distance:'860 ly',x:78,y:58,size:17,status:'progress',tags:['learning','work'],updated:'5h ago',
   summary:'Commands, state, plugins, and how to make iOS and Android builds.',lore:'A blue supergiant: hot, bright, and a little intimidating.',
   body:'<h3>Commands</h3><p>Use <code>#[tauri::command]</code>, then call it from the front end with <code>invoke()</code>.</p><h3>Mobile</h3><p><code>tauri ios dev</code> needs Xcode, and <code>tauri android dev</code> needs the Android SDK.</p>'},
  {id:'antares',star:'Antares',title:'Trip to Kyoto',cls:'M',spectral:'M1.5 Iab',constellation:'Scorpius',distance:'550 ly',x:36,y:88,size:16,status:'draft',tags:['personal','travel'],updated:'4d ago',
   summary:'Autumn leaves, temple mornings, a ryokan night in Arashiyama.',lore:'"Rival of Mars": red, warm, and far away.',
   body:'<ul><li>Fushimi Inari at dawn</li><li>Philosopher\'s Path</li><li>Nishiki Market</li></ul>'},
  {id:'arcturus',star:'Arcturus',title:'Weekly meeting notes',cls:'K',spectral:'K1.5 III',constellation:'Boötes',distance:'36.7 ly',x:13,y:36,size:15,status:'done',tags:['work'],updated:'today',
   summary:'Decisions and action items from Monday syncs.',lore:'An orange giant that follows the Big Dipper, the same way these notes follow the plan.',
   body:'<h3>Mon 30 Nov</h3><ul><li>Pick Tauri 2 ✔︎</li><li>Mock up the star map</li></ul>'},
  {id:'altair',star:'Altair',title:'French A2 study',cls:'A',spectral:'A7V',constellation:'Aquila',distance:'16.7 ly',x:87,y:30,size:14,status:'progress',tags:['learning'],updated:'2d ago',
   summary:'The passé composé vs. imparfait, plus vocabulary for travel.',lore:'One of the fastest-spinning stars known, a bit like verb tables.',
   body:'<p><b>J\'ai mangé</b> vs. <b>je mangeais</b>: a finished action vs. a background one.</p>'},
  {id:'capella',star:'Capella',title:'Knot app design',cls:'G',spectral:'G3 III',constellation:'Auriga',distance:'43 ly',x:65,y:86,size:18,status:'progress',tags:['creative','work'],updated:'just now',
   summary:'A star-map notebook: each star is a page, and tags make stars blink.',lore:'A yellow giant like our Sun, actually four stars bound together. A knot of its own.',
   body:'<h3>Core ideas</h3><ul><li>The sky is the home screen</li><li>Your Brain sits at the centre</li><li>Knots link related stars</li></ul>'},
];
const LINKS = [['rigel','capella'],['sirius','arcturus'],['sirius','capella'],['vega','altair'],['vega','rigel'],['betelgeuse','capella'],['polaris','antares']];
const SUGGEST = [
  {star:'Deneb',cls:'A',spectral:'A2 Ia',constellation:'Cygnus',distance:'2,600 ly'},
  {star:'Spica',cls:'B',spectral:'B1 V',constellation:'Virgo',distance:'250 ly'},
  {star:'Aldebaran',cls:'K',spectral:'K5 III',constellation:'Taurus',distance:'65 ly'},
  {star:'Procyon',cls:'F',spectral:'F5 IV',constellation:'Canis Minor',distance:'11.5 ly'},
  {star:'Fomalhaut',cls:'A',spectral:'A3 V',constellation:'Piscis Austrinus',distance:'25 ly'},
  {star:'Canopus',cls:'F',spectral:'A9 II',constellation:'Carina',distance:'310 ly'},
  {star:'Mira',cls:'M',spectral:'M7 IIIe',constellation:'Cetus',distance:'300 ly'},
];

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tagOf = id => TAGS.find(t => t.id === id);
const pageOf = id => PAGES.find(p => p.id === id);
const colorOf = p => CLASS[p.cls].c;
const knotsOf = id => LINKS.filter(l => l.includes(id)).map(l => l[0] === id ? l[1] : l[0]);
const tagCount = id => PAGES.filter(p => p.tags.includes(id)).length;
const statusPill = s => `<span class="status ${STATUS[s][1]}">${STATUS[s][0]}</span>`;
const gTag = (t, opts = {}) => `<span class="gtag ${opts.on ? 'on' : ''}" style="--c:${t.color}">${esc(t.name)}${opts.n != null ? `<span class="n">${opts.n}</span>` : ''}${opts.rm ? `<button class="x" data-rm="${t.id}" aria-label="Remove ${esc(t.name)}">×</button>` : ''}</span>`;
