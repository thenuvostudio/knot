import { useEffect, useState } from 'react';
import type { Center } from '../types';

/** The body at the centre of the sky ("Your Brain"): the Sun, another planet, your own photo, or a digital clock. */
export const PLANETS: { id: string; name: string; glow: string; css: string }[] = [
  { id: 'sun', name: 'Sun', glow: 'rgba(255,150,70,.45)',
    css: 'radial-gradient(circle at 44% 40%,#fff 0 9%,#fff1c9 20%,#ffc56e 40%,#ff8a45 62%,#e2572e 78%,rgba(226,87,46,0) 80%)' },
  { id: 'earth', name: 'Earth', glow: 'rgba(90,160,255,.45)',
    css: 'radial-gradient(circle at 34% 30%,rgba(255,255,255,.55),transparent 28%),radial-gradient(circle at 62% 58%,#3f9a5a 0 14%,transparent 15%),radial-gradient(circle at 35% 66%,#4fae66 0 10%,transparent 11%),radial-gradient(circle at 70% 30%,#5bb86f 0 8%,transparent 9%),radial-gradient(circle at 50% 50%,#2f7fe0,#18489a 70%,#0d2a5c 100%)' },
  { id: 'moon', name: 'Moon', glow: 'rgba(220,225,235,.35)',
    css: 'radial-gradient(circle at 62% 38%,#9aa0aa 0 8%,transparent 9%),radial-gradient(circle at 36% 62%,#a3a9b3 0 11%,transparent 12%),radial-gradient(circle at 66% 70%,#a8aeb8 0 6%,transparent 7%),radial-gradient(circle at 38% 34%,#f2f3f5,#c9ccd2 55%,#7f848d 100%)' },
  { id: 'mars', name: 'Mars', glow: 'rgba(255,110,70,.4)',
    css: 'radial-gradient(circle at 50% 8%,#fbe6dc 0 10%,transparent 12%),radial-gradient(circle at 58% 58%,#9c3b1e 0 12%,transparent 13%),radial-gradient(circle at 38% 36%,#f39a6a,#c8552d 55%,#6f2a14 100%)' },
  { id: 'jupiter', name: 'Jupiter', glow: 'rgba(240,190,140,.4)',
    css: 'radial-gradient(ellipse 14% 9% at 64% 62%,#c0603f 0 60%,transparent 62%),radial-gradient(circle at 40% 36%,rgba(255,255,255,.25),transparent 55%),repeating-linear-gradient(180deg,#e8c9a0 0 9%,#c9935f 9% 15%,#f1dcbc 15% 24%,#b47a4d 24% 29%)' },
  { id: 'saturn', name: 'Saturn', glow: 'rgba(240,215,150,.4)',
    css: 'radial-gradient(circle at 40% 36%,rgba(255,255,255,.3),transparent 55%),repeating-linear-gradient(180deg,#f0dca8 0 12%,#d9b878 12% 18%,#f5e6bf 18% 30%)' },
  { id: 'neptune', name: 'Neptune', glow: 'rgba(80,120,255,.45)',
    css: 'radial-gradient(circle at 36% 32%,rgba(255,255,255,.4),transparent 30%),radial-gradient(circle at 50% 50%,#4f7cff,#2a44c8 65%,#141f6e 100%)' },
  { id: 'venus', name: 'Venus', glow: 'rgba(255,225,160,.4)',
    css: 'radial-gradient(circle at 38% 34%,#fff6dc,#f0d59a 50%,#b8904e 100%)' },
];

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const hm = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return <span className="clock-face"><b>{hm}</b><i style={{ opacity: now.getSeconds() % 2 ? 0.35 : 1 }} /></span>;
}

export function CenterBody({ center, className = '' }: { center: Center; className?: string }) {
  if (center.kind === 'clock') return <div className={`body clock ${className}`}><Clock /></div>;
  if (center.kind === 'photo' && center.photo) return <div className={`body photo ${className}`} style={{ backgroundImage: `url(${center.photo})` }} />;
  const p = PLANETS.find(x => x.id === (center.kind === 'planet' ? center.planet : 'sun')) ?? PLANETS[0];
  return <div className={`body planet p-${p.id} ${className}`} style={{ background: p.css, ['--g' as string]: p.glow }} />;
}

/** Read an image file, centre-crop it to a square, and return a small JPEG data URL (keeps library.json light). */
export function photoToDataUrl(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(img.width, img.height), cv = document.createElement('canvas');
      cv.width = cv.height = size;
      cv.getContext('2d')!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url); resolve(cv.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file could not be read as an image.')); };
    img.src = url;
  });
}
