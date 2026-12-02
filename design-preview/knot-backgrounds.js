// The 8 sky backgrounds. The twinkle-free starfield canvas is drawn on top of each one.
const BACKGROUNDS = [
  {id:'nebula', name:'Nebula', note:'Teal, indigo and plum clouds',
   css:'radial-gradient(circle at 22% 18%,rgba(34,195,168,.22),transparent 50%),radial-gradient(circle at 80% 78%,rgba(120,70,190,.28),transparent 55%),radial-gradient(ellipse at 50% 48%,rgba(47,63,143,.35),transparent 65%),linear-gradient(135deg,#0d2a2c,#111a3d 55%,#1d1233)'},
  {id:'black', name:'Pure Black', note:'Nothing but stars',
   css:'#000'},
  {id:'navy', name:'Navy', note:'Calm, deep navy',
   css:'radial-gradient(ellipse at 50% 42%,#15275a 0%,#0c1838 55%,#070e24 100%)'},
  {id:'deep', name:'Deep Space', note:'Near black with a faint blue core (default)',
   css:'radial-gradient(ellipse at 50% 50%,#121a33 0%,#070a14 55%,#030409 100%)'},
  {id:'aurora', name:'Aurora', note:'Green and blue light from above',
   css:'radial-gradient(120% 60% at 28% -5%,rgba(60,220,160,.34),transparent 60%),radial-gradient(90% 50% at 78% 0%,rgba(80,140,255,.26),transparent 60%),linear-gradient(180deg,#071c20,#050b16 58%,#03050b)'},
  {id:'milkyway', name:'Milky Way', note:'A soft band of light across the sky',
   css:'linear-gradient(118deg,transparent 28%,rgba(190,180,255,.10) 42%,rgba(255,236,214,.17) 50%,rgba(190,180,255,.10) 58%,transparent 72%),radial-gradient(ellipse at 50% 50%,#151b35,#06070f 78%)'},
  {id:'twilight', name:'Twilight', note:'Dusk glow along the horizon',
   css:'linear-gradient(180deg,#090a22 0%,#17123c 42%,#3c1f4e 70%,#7a3548 90%,#b45c46 100%)'},
  {id:'galaxy', name:'Galaxy Core', note:'A pink and violet galactic heart',
   css:'radial-gradient(circle at 50% 50%,rgba(255,170,220,.26),transparent 32%),radial-gradient(ellipse 70% 40% at 50% 50%,rgba(150,90,220,.30),transparent 70%),linear-gradient(135deg,#120a24,#07051a)'},
];
const DEFAULT_BG = 'deep';
const KnotBg = {
  key: 'knot-bg',
  get() { try { const id = localStorage.getItem(this.key); return BACKGROUNDS.find(b => b.id === id) || this.def(); } catch (e) { return this.def(); } },
  def() { return BACKGROUNDS.find(b => b.id === DEFAULT_BG); },
  set(id) { try { localStorage.setItem(this.key, id); } catch (e) {} },
  apply(el, id) { const b = BACKGROUNDS.find(x => x.id === id) || this.def(); el.style.background = b.css; el.style.backgroundColor = '#000'; el.dataset.bg = b.id; return b; },
};
