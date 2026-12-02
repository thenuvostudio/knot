export const uid = (prefix = 's') => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function timeAgo(t: number, now = Date.now()): string {
  const s = Math.max(0, (now - t) / 1000);
  if (s < 60) return 'just now';
  const m = s / 60; if (m < 60) return `${Math.floor(m)}m ago`;
  const h = m / 60; if (h < 24) return `${Math.floor(h)}h ago`;
  const d = h / 24; if (d < 2) return 'yesterday';
  if (d < 7) return `${Math.floor(d)}d ago`;
  const w = d / 7; if (w < 5) return `${Math.floor(w)}w ago`;
  return new Date(t).toLocaleDateString();
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
