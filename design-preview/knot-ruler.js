// Knot tag ruler: an endless, looping tape of ticks with a fixed centre needle, after Reveal's ruler.
// The item list is repeated several times; after the tape settles it silently jumps back to the
// middle copy, so you can keep dragging or scrolling in either direction and the last item is
// always followed by the first.
// items: [{label, sub, color, kind:'folder'|'tag', on, empty}]
function KnotRuler(root, { onSelect } = {}) {
  root.innerHTML = '<div class="rbg"></div><div class="track" tabindex="0" aria-label="Tag ruler"><div class="tape anim"></div></div><div class="needle"></div>';
  const track = root.querySelector('.track'), tape = root.querySelector('.tape');
  const COPIES = 7, MID = 3;
  let items = [], n = 1, g = 0, w = 140, drag = null, wheelAcc = 0, wheelT, normT;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const mod = (a, b) => ((a % b) + b) % b;
  const tickW = () => { const t = tape.querySelector('.tick'); return t ? t.getBoundingClientRect().width : 140; };
  const mark = gi => tape.querySelectorAll('.tick').forEach(t => t.classList.toggle('cur', +t.dataset.g === gi));
  const move = (x, anim) => { tape.classList.toggle('anim', anim); tape.style.transform = `translateX(${x}px)`; };
  const xOf = gi => -(gi * w + w / 2);
  const place = anim => move(xOf(g), anim);
  // jump back to the same item in the middle copy, without animation
  const normalize = () => { const ng = MID * n + mod(g, n); if (ng !== g) { g = ng; mark(g); place(false); } };
  const settle = () => { clearTimeout(normT); normT = setTimeout(normalize, 320); };

  function render(list, cur = mod(g, n)) {
    // Same items as before: just refresh states and glide to `cur`, so the slide animation isn't cut.
    if (items.length && list.length === items.length && list.every((it, i) => it.label === items[i].label && it.color === items[i].color)) {
      items = list;
      tape.querySelectorAll('.tick').forEach(t => { const it = list[+t.dataset.i]; t.classList.toggle('on', !!it.on); t.classList.toggle('empty', !!it.empty); });
      if (mod(cur, n) !== mod(g, n)) setIndex(cur, false);
      return;
    }
    items = list; n = Math.max(1, list.length);
    let html = '';
    for (let c = 0; c < COPIES; c++) html += list.map((it, i) =>
      `<div class="tick ${it.kind || 'tag'} ${it.on ? 'on' : ''} ${it.empty ? 'empty' : ''}" data-i="${i}" data-g="${c * n + i}" style="--c:${it.color || '#fff'}">
        <span class="sw"></span><span class="lb">${esc(it.label)}</span>${it.sub ? `<span class="ct">${esc(it.sub)}</span>` : ''}</div>`).join('');
    tape.innerHTML = html;
    w = tickW(); g = MID * n + mod(cur, n); mark(g); place(false);
  }
  function go(gi, fire = true) {
    g = gi; mark(g); place(true); settle();
    if (fire && onSelect) onSelect(items[mod(g, n)], mod(g, n));
  }
  function setIndex(i, fire = true) {          // i is a logical item index; picks the nearest copy
    const base = g - mod(g, n), cands = [base - n + i, base + i, base + n + i];
    go(cands.reduce((a, b) => Math.abs(b - g) < Math.abs(a - g) ? b : a), fire);
  }

  track.addEventListener('pointerdown', e => {
    clearTimeout(normT); normalize();
    drag = { x: e.clientX, start: xOf(g), moved: false, tick: e.target.closest('.tick') };
    track.setPointerCapture(e.pointerId); root.classList.add('engaged');
  });
  track.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) drag.moved = true;
    if (!drag.moved) return;
    drag.cur = drag.start + dx; move(drag.cur, false);
    mark(Math.round((-drag.cur - w / 2) / w));
  });
  const end = () => {
    if (!drag) return; root.classList.remove('engaged');
    if (!drag.moved) { if (drag.tick) go(+drag.tick.dataset.g); else place(true); }
    else go(Math.round((-drag.cur - w / 2) / w));
    drag = null;
  };
  track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
  track.addEventListener('wheel', e => {
    e.preventDefault(); wheelAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(wheelAcc) < 40) return;
    const step = Math.sign(wheelAcc); wheelAcc = 0;
    clearTimeout(wheelT); clearTimeout(normT); g += step; mark(g); place(true);
    wheelT = setTimeout(() => go(g), 180);
  }, { passive: false });
  track.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(g + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(g - 1); }
  });
  addEventListener('resize', () => { w = tickW(); place(false); });
  return { render, setIndex, get index() { return mod(g, n); } };
}
