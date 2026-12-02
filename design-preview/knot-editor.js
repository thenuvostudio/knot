// Knot block editor — Notion-style blocks with Obsidian-style [[star links]].
//  • Each block is its own editable line: text, headings, lists, to-dos, quote, callout, code, divider.
//  • Type "/" for the command menu, or use markdown shortcuts: "# ", "## ", "### ", "- ", "1. ", "[] ", "> ", "```", "---".
//  • Type "[[" to link another star (the link chip opens that star; the host can also tie a knot).
//  • Hover a block for "+" (add below) and "⋮⋮" (drag to reorder). Select text for Bold / Italic / Strike / Code.
const KB_TYPES = {
  p:      { label: 'Text',          hint: 'Plain writing',            icon: 'Aa', ph: "Type '/' for commands" },
  h1:     { label: 'Heading 1',     hint: 'Big section heading',      icon: 'H1', ph: 'Heading 1' },
  h2:     { label: 'Heading 2',     hint: 'Medium section heading',   icon: 'H2', ph: 'Heading 2' },
  h3:     { label: 'Heading 3',     hint: 'Small section heading',    icon: 'H3', ph: 'Heading 3' },
  ul:     { label: 'Bulleted list', hint: 'A simple list',            icon: '•',  ph: 'List' },
  ol:     { label: 'Numbered list', hint: 'A list with numbers',      icon: '1.', ph: 'List' },
  todo:   { label: 'To-do',         hint: 'Track tasks with a box',   icon: '☐',  ph: 'To-do' },
  quote:  { label: 'Quote',         hint: 'Capture a quote',          icon: '❝',  ph: 'Quote' },
  callout:{ label: 'Callout',       hint: 'Make a note stand out',    icon: '✦',  ph: 'Callout' },
  code:   { label: 'Code',          hint: 'A code snippet',           icon: '</>',ph: 'Code' },
  divider:{ label: 'Divider',       hint: 'Separate sections',        icon: '—',  ph: '' },
};
const KB_SHORTCUTS = [['### ', 'h3'], ['## ', 'h2'], ['# ', 'h1'], ['- ', 'ul'], ['* ', 'ul'], ['1. ', 'ol'], ['[] ', 'todo'], ['[ ] ', 'todo'], ['> ', 'quote'], ['```', 'code'], ['---', 'divider']];
let kbSeq = 0;
const kbId = () => 'b' + Date.now().toString(36) + (kbSeq++).toString(36);
const kbEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Convert older HTML page bodies into blocks.
function htmlToBlocks(html) {
  const d = document.createElement('div'); d.innerHTML = html || ''; const out = [];
  const B = (type, h, extra) => out.push({ id: kbId(), type, html: h, ...extra });
  d.childNodes.forEach(n => {
    if (n.nodeType === 3) { if (n.textContent.trim()) B('p', kbEsc(n.textContent.trim())); return; }
    if (n.nodeType !== 1) return;
    const t = n.tagName.toLowerCase();
    if (t === 'h1') B('h1', n.innerHTML);
    else if (t === 'h2' || t === 'h3') B('h2', n.innerHTML);
    else if (t === 'ul' || t === 'ol') n.querySelectorAll(':scope > li').forEach(li => B(t, li.innerHTML));
    else if (t === 'blockquote') B('quote', n.innerHTML);
    else if (t === 'pre') B('code', kbEsc(n.textContent));
    else if (t === 'hr') B('divider', '');
    else B('p', n.innerHTML);
  });
  return out.length ? out : [{ id: kbId(), type: 'p', html: '' }];
}
function blocksText(bs) { const d = document.createElement('div'); return (bs || []).map(b => { d.innerHTML = b.html; return d.textContent; }).join(' '); }

function KnotEditor(root, opts = {}) {
  const stars = opts.stars || (() => []);           // () => [{id, star, color}]
  let bs = (opts.blocks && opts.blocks.length ? opts.blocks : [{ id: kbId(), type: 'p', html: '' }]).map(b => ({ ...b }));
  root.classList.add('ked'); root.innerHTML = '';
  const list = document.createElement('div'); list.className = 'ked-list'; root.appendChild(list);
  const menu = document.createElement('div'); menu.className = 'ked-menu pop'; menu.hidden = true; document.body.appendChild(menu);
  const bar = document.createElement('div'); bar.className = 'ked-bar'; bar.hidden = true; document.body.appendChild(bar);
  const ind = document.createElement('div'); ind.className = 'ked-drop'; root.appendChild(ind);
  bar.innerHTML = `<button data-f="bold" title="Bold (⌘B)"><b>B</b></button><button data-f="italic" title="Italic (⌘I)"><i>I</i></button><button data-f="strikeThrough" title="Strikethrough"><s>S</s></button><button data-f="code" title="Inline code (⌘E)"><code>&lt;/&gt;</code></button>`;
  let saveT, menuState = null, dragId = null;

  /* ---------- rendering ---------- */
  const handle = `<div class="kb-h" contenteditable="false"><button class="kb-add" tabindex="-1" title="Add a block below">+</button><span class="kb-drag" draggable="true" title="Drag to move">⋮⋮</span></div>`;
  function rowHTML(b) {
    if (b.type === 'divider') return `<div class="kb" data-id="${b.id}" data-type="divider">${handle}<div class="kb-body"><hr class="kb-hr" tabindex="0"></div></div>`;
    const m = b.type === 'ul' ? '<span class="kb-m">•</span>'
      : b.type === 'ol' ? '<span class="kb-m kb-num"></span>'
      : b.type === 'todo' ? `<button class="kb-check ${b.checked ? 'on' : ''}" contenteditable="false" tabindex="-1" aria-label="Mark done"></button>`
      : b.type === 'callout' ? '<span class="kb-m kb-ico">✦</span>' : '';
    return `<div class="kb ${b.checked ? 'checked' : ''}" data-id="${b.id}" data-type="${b.type}">${handle}<div class="kb-body">${m}<div class="kb-text" contenteditable="true" spellcheck="true" data-ph="${KB_TYPES[b.type].ph}">${b.html}</div></div></div>`;
  }
  function render(focusId, where = 'end') {
    list.innerHTML = bs.map(rowHTML).join('');
    root.classList.toggle('single', bs.length === 1 && bs[0].type === 'p');
    renumber();
    if (focusId) focusBlock(focusId, where);
  }
  function renumber() { let n = 0; list.querySelectorAll('.kb').forEach(r => { if (r.dataset.type === 'ol') { n++; r.querySelector('.kb-num').textContent = n + '.'; } else n = 0; }); }
  const rowOf = id => list.querySelector(`.kb[data-id="${id}"]`);
  const textOf = id => rowOf(id)?.querySelector('.kb-text');
  const idx = id => bs.findIndex(b => b.id === id);
  function replaceRow(b, focus, where) { const r = rowOf(b.id); const t = document.createElement('div'); t.innerHTML = rowHTML(b); r.replaceWith(t.firstElementChild); renumber(); if (focus) focusBlock(b.id, where); }
  function changed() { clearTimeout(saveT); saveT = setTimeout(() => opts.onChange && opts.onChange(bs.map(b => ({ ...b }))), 150); }
  function sync(row) { const b = bs[idx(row.dataset.id)], t = row.querySelector('.kb-text'); if (!b || !t) return; if (t.innerHTML === '<br>') t.innerHTML = ''; b.html = t.innerHTML; changed(); }

  /* ---------- caret helpers ---------- */
  function caret(el) { const s = getSelection(); if (!s.rangeCount || !el.contains(s.anchorNode)) return -1; const r = s.getRangeAt(0), pre = r.cloneRange(); pre.selectNodeContents(el); pre.setEnd(r.startContainer, r.startOffset); return pre.toString().length; }
  function rangeAt(el, a, b = a) {
    const r = document.createRange(); let pos = 0, sSet = false;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = walk.nextNode())) {
      const len = n.textContent.length;
      if (!sSet && a <= pos + len) { r.setStart(n, a - pos); sSet = true; }
      if (sSet && b <= pos + len) { r.setEnd(n, b - pos); return r; }
      pos += len;
    }
    r.selectNodeContents(el); r.collapse(false); return r;
  }
  function setCaret(el, off) { el.focus(); const s = getSelection(); s.removeAllRanges(); s.addRange(rangeAt(el, off)); }
  function focusBlock(id, where = 'end') {
    const row = rowOf(id); if (!row) return;
    const t = row.querySelector('.kb-text');
    if (!t) { row.querySelector('.kb-hr')?.focus(); return; }
    if (typeof where === 'number') return setCaret(t, where);
    t.focus(); const r = document.createRange(); r.selectNodeContents(t); r.collapse(where !== 'end'); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }

  /* ---------- block operations ---------- */
  function insertAfter(id, b) { bs.splice(idx(id) + 1, 0, b); const t = document.createElement('div'); t.innerHTML = rowHTML(b); rowOf(id).after(t.firstElementChild); root.classList.remove('single'); renumber(); changed(); return b; }
  function setType(id, type) {
    const b = bs[idx(id)]; b.type = type; if (type !== 'todo') delete b.checked;
    if (type === 'code') { const d = document.createElement('div'); d.innerHTML = b.html; b.html = kbEsc(d.textContent); }
    if (type === 'divider') { b.html = ''; replaceRow(b); const nb = insertAfter(id, { id: kbId(), type: 'p', html: '' }); focusBlock(nb.id, 'start'); changed(); return; }
    replaceRow(b, true, 'start'); changed();
  }
  function remove(id) { const i = idx(id); bs.splice(i, 1); rowOf(id).remove(); if (!bs.length) { bs.push({ id: kbId(), type: 'p', html: '' }); render(bs[0].id); } renumber(); changed(); }

  /* ---------- keyboard ---------- */
  list.addEventListener('keydown', e => {
    if (menuState) { if (menuKey(e)) return; }
    const row = e.target.closest('.kb'); if (!row) return;
    const id = row.dataset.id, b = bs[idx(id)], t = row.querySelector('.kb-text');
    if (!t) { // divider focused
      if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); const prev = bs[idx(id) - 1]; remove(id); if (prev) focusBlock(prev.id); }
      else if (e.key === 'ArrowUp' && bs[idx(id) - 1]) { e.preventDefault(); focusBlock(bs[idx(id) - 1].id); }
      else if ((e.key === 'ArrowDown' || e.key === 'Enter') && bs[idx(id) + 1]) { e.preventDefault(); focusBlock(bs[idx(id) + 1].id, 'start'); }
      return;
    }
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'b') { e.preventDefault(); fmt('bold'); return; }
    if (mod && e.key.toLowerCase() === 'i') { e.preventDefault(); fmt('italic'); return; }
    if (mod && e.key.toLowerCase() === 'e') { e.preventDefault(); fmt('code'); return; }
    if (e.key === 'Enter' && !e.shiftKey) {
      if (b.type === 'code' && !mod) return;            // newline inside code; ⌘↵ leaves the block
      e.preventDefault();
      const s = getSelection(); if (!s.rangeCount) return;
      const r = s.getRangeAt(0); r.deleteContents();
      const tail = document.createRange(); tail.selectNodeContents(t); tail.setStart(r.endContainer, r.endOffset);
      const box = document.createElement('div'); box.appendChild(tail.extractContents());
      const tailHtml = box.textContent.length || box.querySelector('a') ? box.innerHTML : '';
      sync(row);
      const isList = ['ul', 'ol', 'todo'].includes(b.type);
      if (isList && !t.textContent.trim() && !tailHtml) { setType(id, 'p'); return; }   // Enter on an empty list item ends the list
      const nb = insertAfter(id, { id: kbId(), type: isList ? b.type : 'p', html: tailHtml });
      focusBlock(nb.id, 'start'); return;
    }
    if (e.key === 'Backspace' && getSelection().isCollapsed && caret(t) === 0) {
      if (b.type !== 'p') { e.preventDefault(); sync(row); setType(id, 'p'); return; }
      const i = idx(id), prev = bs[i - 1]; if (!prev) return;
      e.preventDefault();
      if (prev.type === 'divider') { remove(prev.id); return; }
      sync(row);
      const pt = textOf(prev.id), len = pt.textContent.length;
      prev.html = pt.innerHTML + b.html; remove(id); replaceRow(prev); focusBlock(prev.id, len); changed(); return;
    }
    if (e.key === 'ArrowUp' && caret(t) === 0 && bs[idx(id) - 1]) { e.preventDefault(); focusBlock(bs[idx(id) - 1].id); return; }
    if (e.key === 'ArrowDown' && caret(t) === t.textContent.length && bs[idx(id) + 1]) { e.preventDefault(); focusBlock(bs[idx(id) + 1].id, 'start'); return; }
  });

  /* ---------- typing: shortcuts, slash menu, [[links ---------- */
  list.addEventListener('input', e => {
    const row = e.target.closest('.kb'); if (!row) return;
    const id = row.dataset.id, b = bs[idx(id)], t = row.querySelector('.kb-text'); sync(row);
    const txt = t.textContent, c = caret(t);
    if (b.type === 'p' || b.type === 'ul') {
      for (const [pre, type] of KB_SHORTCUTS) {
        if (txt.startsWith(pre) && c === pre.length && (b.type === 'p' || type === 'todo')) {
          rangeAt(t, 0, pre.length).deleteContents(); sync(row); setType(id, type); return;
        }
      }
    }
    if (b.type === 'code') return;
    const before = txt.slice(0, c);
    if (menuState) { updateMenu(t, c); return; }
    if (before.endsWith('[[')) return openMenu('link', id, t, c - 2);
    if (before.endsWith('/') && (c === 1 || /\s/.test(before[c - 2]))) return openMenu('slash', id, t, c - 1);
  });

  /* ---------- menus ---------- */
  function openMenu(kind, id, t, start) { menuState = { kind, id, start, sel: 0, items: [] }; updateMenu(t, caret(t)); }
  function menuItems(kind, q) {
    q = q.toLowerCase();
    if (kind === 'slash') {
      const all = Object.entries(KB_TYPES).map(([k, v]) => ({ key: k, label: v.label, hint: v.hint, icon: v.icon }))
        .concat([{ key: 'link', label: 'Link to a star', hint: 'Type [[ anywhere', icon: '✧' }]);
      return all.filter(i => !q || i.label.toLowerCase().includes(q) || i.key.startsWith(q));
    }
    return stars().filter(s => !q || s.star.toLowerCase().includes(q)).slice(0, 8).map(s => ({ key: s.id, label: s.star, hint: s.title || '', color: s.color }));
  }
  function updateMenu(t, c) {
    const st = menuState; const txt = t.textContent;
    const trigger = st.kind === 'slash' ? '/' : '[[';
    if (c < st.start + trigger.length || txt.slice(st.start, st.start + trigger.length) !== trigger) return closeMenu();
    const q = txt.slice(st.start + trigger.length, c);
    if (st.kind === 'slash' && /\s/.test(q)) return closeMenu();
    st.q = q; st.items = menuItems(st.kind, q); st.sel = Math.min(st.sel, Math.max(0, st.items.length - 1));
    if (!st.items.length) { menu.innerHTML = `<div class="hint">${st.kind === 'slash' ? 'No matching blocks' : 'No star with that name'}</div>`; }
    else menu.innerHTML = `<div class="ked-mh">${st.kind === 'slash' ? 'Blocks' : 'Link to a star'}</div>` + st.items.map((it, i) =>
      `<button class="it ${i === st.sel ? 'sel' : ''}" data-i="${i}">${st.kind === 'slash' ? `<span class="ked-ic">${kbEsc(it.icon)}</span>` : `<span class="ked-dot" style="--c:${it.color}"></span>`}<span class="ked-tx"><b>${kbEsc(it.label)}</b><small>${kbEsc(it.hint)}</small></span></button>`).join('');
    menu.hidden = false;
    const r = getSelection().rangeCount ? getSelection().getRangeAt(0).getBoundingClientRect() : t.getBoundingClientRect();
    const mh = menu.offsetHeight, top = r.bottom + 8 + mh > innerHeight ? r.top - 8 - mh : r.bottom + 8;
    menu.style.left = Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8)) + 'px'; menu.style.top = Math.max(8, top) + 'px';
    menu.querySelectorAll('[data-i]').forEach(b => b.onmousedown = ev => { ev.preventDefault(); st.sel = +b.dataset.i; pickMenu(); });
    menu.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
  }
  function closeMenu() { menuState = null; menu.hidden = true; }
  function menuKey(e) {
    const st = menuState;
    if (e.key === 'ArrowDown') { e.preventDefault(); st.sel = (st.sel + 1) % Math.max(1, st.items.length); updateMenu(textOf(st.id), caret(textOf(st.id))); return true; }
    if (e.key === 'ArrowUp') { e.preventDefault(); st.sel = (st.sel - 1 + st.items.length) % Math.max(1, st.items.length); updateMenu(textOf(st.id), caret(textOf(st.id))); return true; }
    if (e.key === 'Enter' || e.key === 'Tab') { if (!st.items.length) { closeMenu(); return false; } e.preventDefault(); pickMenu(); return true; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(); return true; }
    return false;
  }
  function pickMenu() {
    const st = menuState, it = st.items[st.sel], t = textOf(st.id), row = rowOf(st.id); if (!it) return closeMenu();
    const trigger = st.kind === 'slash' ? '/' : '[[', end = st.start + trigger.length + (st.q || '').length;
    const r = rangeAt(t, st.start, end); r.deleteContents(); closeMenu();
    if (st.kind === 'link') {
      const a = document.createElement('a'); a.className = 'wikilink'; a.contentEditable = 'false'; a.dataset.star = it.key; a.style.setProperty('--c', it.color); a.textContent = it.label;
      r.insertNode(a); const sp = document.createTextNode(' '); a.after(sp);
      const s = getSelection(), cr = document.createRange(); cr.setStartAfter(sp); cr.collapse(true); s.removeAllRanges(); s.addRange(cr);
      sync(row); opts.onLink && opts.onLink(it.key); return;
    }
    sync(row);
    if (it.key === 'link') { document.execCommand('insertText', false, '[['); return; }
    const b = bs[idx(st.id)];
    if (!t.textContent.trim() || it.key === 'divider') setType(st.id, it.key);
    else { const nb = insertAfter(st.id, { id: kbId(), type: it.key, html: '' }); if (it.key === 'divider') { setType(nb.id, 'divider'); } else focusBlock(nb.id, 'start'); }
  }

  /* ---------- formatting toolbar ---------- */
  function fmt(f) {
    if (f === 'code') {
      const s = getSelection(); if (!s.rangeCount || s.isCollapsed) return;
      const r = s.getRangeAt(0), c = document.createElement('code'); c.appendChild(r.extractContents()); r.insertNode(c);
    } else document.execCommand(f);
    const row = getSelection().anchorNode?.parentElement?.closest('.kb'); if (row) sync(row);
    showBar();
  }
  function showBar() {
    const s = getSelection();
    if (!s.rangeCount || s.isCollapsed || !list.contains(s.anchorNode) || !s.anchorNode.parentElement.closest('.kb-text') || s.anchorNode.parentElement.closest('[data-type=code]')) { bar.hidden = true; return; }
    const r = s.getRangeAt(0).getBoundingClientRect(); bar.hidden = false;
    bar.style.left = Math.max(8, Math.min(r.left + r.width / 2 - bar.offsetWidth / 2, innerWidth - bar.offsetWidth - 8)) + 'px';
    bar.style.top = Math.max(8, r.top - bar.offsetHeight - 8) + 'px';
  }
  bar.addEventListener('mousedown', e => { e.preventDefault(); const b = e.target.closest('[data-f]'); if (b) fmt(b.dataset.f); });
  document.addEventListener('selectionchange', () => { if (root.isConnected) showBar(); else { bar.remove(); menu.remove(); } });

  /* ---------- clicks: checkbox, +, links ---------- */
  list.addEventListener('mousedown', e => { if (e.target.closest('.kb-check,.kb-add')) e.preventDefault(); });
  list.addEventListener('click', e => {
    const chk = e.target.closest('.kb-check');
    if (chk) { const row = chk.closest('.kb'), b = bs[idx(row.dataset.id)]; b.checked = !b.checked; chk.classList.toggle('on', b.checked); row.classList.toggle('checked', b.checked); changed(); return; }
    const add = e.target.closest('.kb-add');
    if (add) { const id = add.closest('.kb').dataset.id; const nb = insertAfter(id, { id: kbId(), type: 'p', html: '' }); focusBlock(nb.id, 'start'); document.execCommand('insertText', false, '/'); return; }
    const a = e.target.closest('a.wikilink');
    if (a) { e.preventDefault(); opts.onOpenStar && opts.onOpenStar(a.dataset.star); return; }
    if (e.target === list || e.target === root) { const last = bs[bs.length - 1]; if (last.type !== 'p' || last.html) { const nb = insertAfter(last.id, { id: kbId(), type: 'p', html: '' }); focusBlock(nb.id); } else focusBlock(last.id); }
  });
  list.addEventListener('focusout', () => setTimeout(() => { if (!list.contains(document.activeElement)) closeMenu(); }, 0));

  /* ---------- drag to reorder ---------- */
  list.addEventListener('dragstart', e => {
    const h = e.target.closest('.kb-drag'); if (!h) return;
    const row = h.closest('.kb'); dragId = row.dataset.id; row.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); e.dataTransfer.setDragImage(row, 20, 16);
  });
  list.addEventListener('dragover', e => {
    if (!dragId) return; e.preventDefault();
    const row = e.target.closest('.kb'); if (!row) return;
    const r = row.getBoundingClientRect(), rr = root.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2;
    ind.style.display = 'block'; ind.style.top = (after ? r.bottom : r.top) - rr.top - 1 + 'px';
    ind.dataset.target = row.dataset.id; ind.dataset.after = after ? '1' : '';
  });
  list.addEventListener('drop', e => {
    if (!dragId) return; e.preventDefault();
    const tgt = ind.dataset.target, after = !!ind.dataset.after;
    if (tgt && tgt !== dragId) { const [b] = bs.splice(idx(dragId), 1); bs.splice(idx(tgt) + (after ? 1 : 0), 0, b); render(); changed(); }
  });
  list.addEventListener('dragend', () => { dragId = null; ind.style.display = 'none'; list.querySelectorAll('.dragging').forEach(r => r.classList.remove('dragging')); });

  render();
  return {
    get blocks() { return bs.map(b => ({ ...b })); },
    focus() { focusBlock(bs[bs.length - 1].id); },
    destroy() { menu.remove(); bar.remove(); },
  };
}
