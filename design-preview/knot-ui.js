// Markup builders + wiring for the hover dialog, the star-page drawer, and the create modals.
// Shared by knot-dashboard.html, knot-dialog.html and knot-drawer.html.
const KnotUI = {
  hoverCard(p) {
    const k = knotsOf(p.id).length;
    return `<div class="hcard" style="--c:${colorOf(p)}">
      <div class="hc-top"><div class="orb"></div><div style="min-width:0"><div class="nm">${esc(p.star)}</div><div class="tt">${esc(p.title)}</div></div></div>
      <div class="hc-status">${statusPill(p.status)}</div>
      <p class="sum">${esc(p.summary || 'No summary yet. Open the page to add one.')}</p>
      <div class="tags">${p.tags.map(id => gTag(tagOf(id))).join('') || '<span class="gtag add">No tags yet</span>'}</div>
      <div class="facts">
        <div><b>Class</b><span>${esc(p.spectral)}</span></div>
        <div><b>Constellation</b><span>${esc(p.constellation)}</span></div>
        <div><b>Knots</b><span>${k} linked star${k === 1 ? '' : 's'}</span></div>
        <div><b>Updated</b><span>${esc(p.updated)}</span></div>
      </div>
      <div class="acts"><button class="btn ghost" data-a="tag">${ic('tagplus')}Add tag</button><button class="btn primary" data-a="open">Go to page ${ic('chevron')}</button></div>
    </div>`;
  },
  brainCard() {
    const used = TAGS.filter(t => tagCount(t.id));
    return `<div class="hcard" style="--c:#ffb35c">
      <div class="hc-top"><div class="orb"></div><div><div class="nm">Your Brain</div><div class="tt">The centre of your universe</div></div></div>
      <p class="sum">Every star in your sky orbits you.</p>
      <div class="tags">${used.map(t => gTag(t)).join('')}</div>
      <div class="acts"><span></span><button class="btn primary" data-a="new">${ic('newstar')}New star</button></div>
    </div>`;
  },
  drawer(p) {
    const k = knotsOf(p.id);
    return `
      <div class="dresize" title="Drag to resize · double-click to reset" aria-hidden="true"></div>
      <div class="dhead"><div class="crumb">Your Brain ${ic('chevron')} <b>${esc(p.star)}</b></div><div class="sp"></div>
        <button class="bare sm tip tip-below" data-a="full" data-tip="Open as full page" aria-label="Open as full page">${ic('expand')}</button><button class="bare sm" data-a="more" aria-label="More">${ic('more')}</button><button class="bare sm" data-a="close" aria-label="Close">${ic('close')}</button></div>
      <div class="dbody">
        <div class="dhero"><div class="orb"></div>
          <input class="sname" value="${esc(p.star)}" aria-label="Star name"><div class="supd">Updated <span data-k="updated">${esc(p.updated)}</span></div><input class="stitle" value="${esc(p.title)}" aria-label="Page title">
          <div class="facts"><span>${ic('spectrum')}${esc(p.spectral)} · ${CLASS[p.cls].name}</span><span>${ic('orbit')}${esc(p.constellation)}</span><span>${ic('ruler')}${esc(p.distance)}</span></div>
        </div>
        <div class="dcard">
          <div class="prow"><div class="pk">${ic('tag')}Tags</div><div class="pv">${p.tags.map(id => gTag(tagOf(id), {rm: true})).join('')}<button class="gtag add" data-a="addtag">+ Add tag</button></div></div>
          <div class="prow"><div class="pk">${ic('knot')}Knots</div><div class="pv">${k.map(id => { const q = pageOf(id); return `<button class="knotchip" data-go="${id}" style="--c:${colorOf(q)}"><i></i>${esc(q.star)}</button>`; }).join('')}<button class="gtag add" data-a="knot">+ Tie a knot</button></div></div>        </div>
        <div class="dsec"><h4>Background</h4></div>
        <div class="ed lore" contenteditable="true" data-f="lore" data-ph="Why did you give it this name?">${esc(p.lore)}</div>
        <div class="dsec"><h4>Summary</h4></div>
        <div class="ed sum" contenteditable="true" data-f="summary" data-ph="One or two lines people see on hover">${esc(p.summary)}</div>
        <div class="dsec"><h4>Page</h4></div>
        <div class="ked-host"></div>
      </div>`;
  },
  blocksOf(p) { if (!p.blocks) p.blocks = htmlToBlocks(p.body); return p.blocks; },
  // h: {onClose, onChange(field), onRemoveTag(id), onAddTag(anchor), onKnot, onGo(id), onMore(anchor), onLink(id), onFull(bool)}
  wireDrawer(d, p, h = {}) {
    const on = (sel, ev, fn) => d.querySelectorAll(sel).forEach(el => el.addEventListener(ev, fn));
    on('[data-a=close]', 'click', () => h.onClose && h.onClose());
    const touch = () => { p.updated = 'just now'; const u = d.querySelector('[data-k=updated]'); if (u) u.textContent = p.updated; };
    on('.sname', 'input', e => { p.star = e.target.value || 'Unnamed'; touch(); h.onChange && h.onChange('star'); });
    on('.stitle', 'input', e => { p.title = e.target.value; touch(); h.onChange && h.onChange('title'); });
    on('[data-rm]', 'click', e => { p.tags = p.tags.filter(t => t !== e.currentTarget.dataset.rm); h.onRemoveTag && h.onRemoveTag(); });
    on('[data-a=addtag]', 'click', e => h.onAddTag && h.onAddTag(e.currentTarget));
    on('[data-a=knot]', 'click', () => h.onKnot && h.onKnot());
    on('[data-go]', 'click', e => h.onGo && h.onGo(e.currentTarget.dataset.go));
    on('[data-a=more]', 'click', e => h.onMore && h.onMore(e.currentTarget));
    on('[data-a=full]', 'click', e => {
      const full = d.classList.toggle('full'); const b = e.currentTarget;
      b.innerHTML = ic(full ? 'collapse' : 'expand'); b.dataset.tip = full ? 'Back to side panel' : 'Open as full page';
      h.onFull && h.onFull(full);
    });
    // drag the left edge to resize; the width is remembered
    const rz = d.querySelector('.dresize');
    if (rz) {
      try { const w = +localStorage.getItem('knot-drawer-w'); if (w) d.style.setProperty('--dw', w + 'px'); } catch (e) {}
      rz.onpointerdown = e => {
        e.preventDefault(); rz.setPointerCapture(e.pointerId); d.classList.add('resizing'); document.body.classList.add('resizing');
        const move = ev => { const w = Math.round(Math.max(360, Math.min(innerWidth * .9, innerWidth - ev.clientX))); d.style.setProperty('--dw', w + 'px'); };
        const up = () => {
          rz.removeEventListener('pointermove', move); rz.removeEventListener('pointerup', up); rz.removeEventListener('pointercancel', up);
          d.classList.remove('resizing'); document.body.classList.remove('resizing');
          try { localStorage.setItem('knot-drawer-w', parseInt(d.style.getPropertyValue('--dw'))); } catch (e) {}
        };
        rz.addEventListener('pointermove', move); rz.addEventListener('pointerup', up); rz.addEventListener('pointercancel', up);
      };
      rz.ondblclick = () => { d.style.removeProperty('--dw'); try { localStorage.removeItem('knot-drawer-w'); } catch (e) {} };
    }
    const fb = d.querySelector('[data-a=full]');
    if (fb && d.classList.contains('full')) { fb.innerHTML = ic('collapse'); fb.dataset.tip = 'Back to side panel'; }
    const host = d.querySelector('.ked-host');
    if (host && typeof KnotEditor === 'function') {
      if (d._ked) d._ked.destroy();
      d._ked = KnotEditor(host, {
        blocks: KnotUI.blocksOf(p),
        stars: () => PAGES.filter(q => q.id !== p.id).map(q => ({ id: q.id, star: q.star, title: q.title, color: colorOf(q) })),
        onChange: bs => { p.blocks = bs; touch(); h.onChange && h.onChange('blocks'); },
        onOpenStar: id => h.onGo && h.onGo(id),
        onLink: id => h.onLink && h.onLink(id),
      });
    }
    on('[data-f]', 'input', e => { const el = e.currentTarget; p[el.dataset.f] = el.textContent; p.updated = 'just now'; const u = d.querySelector('[data-k=updated]'); if (u) u.textContent = p.updated; h.onChange && h.onChange(el.dataset.f); });
  },

  createStar(activeTags = new Set()) {
    const free = SUGGEST.filter(s => !PAGES.some(p => p.star === s.star));
    return `<div class="modal">
      <div class="mhead"><div style="flex:1"><h3>Name this star</h3></div><button class="xbtn" data-a="cancel" aria-label="Close">${ic('close')}</button></div>
      <div class="field"><label>Star name</label><input class="inp serif" data-k="name" placeholder="e.g. Deneb, or a name of your own" maxlength="40">
        <div class="suggest">Real stars nearby: ${free.slice(0, 5).map(s => `<button data-s="${s.star}">${s.star}</button>`).join('')}</div></div>
      <div class="field"><label>Page title</label><input class="inp" data-k="title" placeholder="What is this page about?"></div>
      <div class="field"><label>Spectral class</label><div class="classes">${Object.keys(CLASS).map(c => `<button class="cls ${c === 'G' ? 'on' : ''}" data-c="${c}" style="--c:${CLASS[c].c}" title="${CLASS[c].name}"><i></i>${c}</button>`).join('')}</div></div>
      <div class="field"><label>Status</label><div class="gseg" data-k="status">${Object.keys(STATUS).map(s => `<button data-s="${s}" class="${s === 'draft' ? 'on' : ''}">${STATUS[s][0]}</button>`).join('')}</div></div>
      <div class="field"><label>Tags</label><div class="tagpick" data-k="tags"></div></div>
      <div class="foot"><button class="btn ghost" data-a="cancel">Cancel</button><button class="btn primary" data-a="ok" disabled>${ic('newstar')}Create star</button></div>
    </div>`;
  },
  // h: {onCreate(data), onNewTag(addFn)} ; returns {redrawTags}
  wireCreateStar(m, activeTags, h = {}) {
    const name = m.querySelector('[data-k=name]'), title = m.querySelector('[data-k=title]'), ok = m.querySelector('[data-a=ok]');
    let cls = 'G', status = 'draft'; const tags = new Set(); // no tag is pre-selected; a star can have none
    const setCls = c => { cls = c; m.querySelectorAll('.cls').forEach(b => b.classList.toggle('on', b.dataset.c === c)); };
    const drawTags = () => {
      const box = m.querySelector('[data-k=tags]');
      box.innerHTML = TAGS.map(t => `<button class="gtag ${tags.has(t.id) ? 'on' : ''}" data-t="${t.id}" style="--c:${t.color}">${esc(t.name)}</button>`).join('') + `<button class="gtag add" data-new>+ New tag</button>`;
      box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tags.has(b.dataset.t) ? tags.delete(b.dataset.t) : tags.add(b.dataset.t); drawTags(); });
      box.querySelector('[data-new]').onclick = () => h.onNewTag && h.onNewTag(t => { tags.add(t.id); drawTags(); });
    };
    drawTags();
    name.addEventListener('input', () => { ok.disabled = !name.value.trim(); const s = SUGGEST.find(x => x.star.toLowerCase() === name.value.trim().toLowerCase()); if (s) setCls(s.cls); });
    m.querySelectorAll('.suggest button').forEach(b => b.onclick = () => { name.value = b.dataset.s; name.dispatchEvent(new Event('input')); title.focus(); });
    m.querySelectorAll('.cls').forEach(b => b.onclick = () => setCls(b.dataset.c));
    m.querySelectorAll('[data-k=status] button').forEach(b => b.onclick = () => { status = b.dataset.s; m.querySelectorAll('[data-k=status] button').forEach(x => x.classList.toggle('on', x === b)); });
    const create = () => {
      const n = name.value.trim(); if (!n) return;
      const s = SUGGEST.find(x => x.star === n);
      h.onCreate && h.onCreate({ star: n, title: title.value.trim() || 'Untitled page', cls, spectral: s ? s.spectral : CLASS[cls].code,
        constellation: s ? s.constellation : 'Uncharted', distance: s ? s.distance : 'Unknown', status, tags: [...tags] });
    };
    ok.onclick = create;
    m.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') create(); });
    return { redrawTags: drawTags, focus: () => name.focus() };
  },

  createTag() {
    const color = TAG_COLORS.find(c => !TAGS.some(t => t.color === c)) || TAG_COLORS[0];
    return `<div class="modal" style="width:min(440px,100%)" data-color="${color}">
      <div class="mhead"><div style="flex:1"><h3>New tag</h3><p class="lead">Tags group stars by topic. Pick a tag on the ruler and its stars start to blink.</p></div><button class="xbtn" data-a="cancel" aria-label="Close">${ic('close')}</button></div>
      <div class="field"><label>Name</label><input class="inp" data-k="name" placeholder="e.g. Research" maxlength="24"><div class="err"></div></div>
      <div class="field" style="margin-top:4px"><label>Colour</label><div class="swatches">${TAG_COLORS.map(c => `<button class="sw ${c === color ? 'on' : ''}" data-c="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}</div></div>
      <div class="field"><label>Preview</label><div class="tagpreview"><div class="minisky"><div class="star blink" style="--c:${color};--s:12px"><div class="core"></div></div></div>
        <div><span class="gtag" data-k="prev" style="--c:${color}">New tag</span><p>Stars with this tag blink when you select it.</p></div></div></div>
      <div class="foot"><button class="btn ghost" data-a="cancel">Cancel</button><button class="btn primary" data-a="ok" disabled>${ic('tagplus')}Create tag</button></div>
    </div>`;
  },
  wireCreateTag(m, h = {}) {
    const name = m.querySelector('[data-k=name]'), ok = m.querySelector('[data-a=ok]'), err = m.querySelector('.err');
    let color = m.dataset.color;
    const upd = () => {
      const v = name.value.trim(), dup = TAGS.some(t => t.name.toLowerCase() === v.toLowerCase());
      err.textContent = dup ? 'A tag with this name already exists.' : ''; ok.disabled = !v || dup;
      const prev = m.querySelector('[data-k=prev]'); prev.textContent = v || 'New tag'; prev.style.setProperty('--c', color);
      m.querySelector('.minisky .star').style.setProperty('--c', color);
    };
    name.addEventListener('input', upd);
    m.querySelectorAll('.sw').forEach(b => b.onclick = () => { color = b.dataset.c; m.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', x === b)); upd(); });
    const create = () => { if (ok.disabled) return; const t = { id: 't' + Date.now(), name: name.value.trim(), color }; TAGS.push(t); h.onCreate && h.onCreate(t); };
    ok.onclick = create; name.addEventListener('keydown', e => { if (e.key === 'Enter') create(); });
    return { focus: () => name.focus() };
  },
};
