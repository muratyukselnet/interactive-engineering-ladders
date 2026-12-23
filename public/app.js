// Engineering ladders: drag the five corners of the pentagon.
// Own code, MIT licence (see LICENSE). The pentagon idea and the axis/level
// names come from Engineering Ladders by Jorge Fioranelli (Apache-2.0, see NOTICE).
(() => {
  'use strict';

  const AXES = [
    { key: 'technology', label: 'Technology', levels: ['adopts', 'specializes', 'evangelizes', 'masters', 'creates'] },
    { key: 'system', label: 'System', levels: ['enhances', 'designs', 'owns', 'evolves', 'leads'] },
    { key: 'people', label: 'People', levels: ['learns', 'supports', 'mentors', 'coordinates', 'manages'] },
    { key: 'process', label: 'Process', levels: ['follows', 'enforces', 'challenges', 'adjusts', 'defines'] },
    { key: 'influence', label: 'Influence', levels: ['subsystem', 'team', 'multiple-teams', 'company', 'community'] },
  ];
  const N = 5, R = 330, STEP = R / N;
  const ANG = AXES.map((_, i) => (-90 + 72 * i) * Math.PI / 180);
  const U = ANG.map(a => [Math.cos(a), Math.sin(a)]);
  const DEFAULT = [3, 3, 2, 2, 2];
  const LS_SHAPE = 'ladders.mine', LS_HINT = 'ladders.hinted';
  const C = { ink: '#201533', paper: '#fff3d4', red: '#ff4d24', lilac: '#b8bafa', sun: '#ffda55' };
  const MARK_PATH = 'M12 30a20 20 0 0 0 40 0h-9a11 11 0 0 1-22 0Z';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };

  // ---------- state in the URL ----------
  const parseCode = s => (typeof s === 'string' && /^[1-5]{5}$/.test(s)) ? [...s].map(Number) : null;
  const code = lv => lv.join('');
  function parseLegacy(params) { // 2022 links: ?technology=adopts&influence=team...
    let any = false;
    const lv = AXES.map((a, i) => {
      const k = a.levels.indexOf(params.get(a.key));
      if (k >= 0) { any = true; return k + 1; }
      return DEFAULT[i];
    });
    return any ? lv : null;
  }

  const params = new URLSearchParams(location.search);
  const urlShape = parseCode(params.get('s')) || parseLegacy(params);
  const urlGhost = parseCode(params.get('vs'));
  const mine = parseCode(store.get(LS_SHAPE));
  let levels, ghost = null, pendingGhost = null;
  if (urlGhost) { levels = urlShape || mine || DEFAULT; ghost = urlGhost; }
  else if (urlShape) {
    if (mine && code(mine) !== code(urlShape)) { levels = mine; ghost = urlShape; }
    else { levels = urlShape; if (!mine) pendingGhost = urlShape; }
  } else levels = mine || DEFAULT;
  levels = levels.slice();
  if (ghost && code(ghost) === code(levels)) ghost = null;

  const pageUrl = () => '?s=' + code(levels) + (ghost ? '&vs=' + code(ghost) : '');
  const shareUrl = () => location.origin + '/?s=' + code(levels);
  if (location.search && location.search !== pageUrl()) history.replaceState(null, '', pageUrl());

  // ---------- geometry ----------
  const pt = (i, r) => [U[i][0] * r, U[i][1] * r];
  const ptsOf = rs => rs.map((r, i) => pt(i, Math.max(0, r)).map(n => n.toFixed(1)).join(',')).join(' ');
  const wordLines = w => w.includes('-') ? w.split('-') : [w];
  // Label layout in chart units for axis i showing `word`. Top and side labels sit above
  // their corner (two-line words push the name up); bottom labels hang below.
  function labelSpec(i, word) {
    const [x, y] = pt(i, R);
    const extra = (wordLines(word).length - 1) * 54;
    if (i === 0) return { x, anchor: 'middle', nameY: y - 102 - extra, wordY: y - 44 - extra };
    if (i === 1 || i === 4) {
      const sx = i === 1 ? x + 30 : x - 30;
      return { x: sx, anchor: 'middle', nameY: y - 118 - extra, wordY: y - 60 - extra };
    }
    return { x, anchor: 'middle', nameY: y + 78, wordY: y + 136 };
  }
  const wordOf = i => AXES[i].levels[levels[i] - 1];

  // ---------- SVG ----------
  const svg = $('chart');
  const NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, parent) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  const rings = [];
  for (let k = 1; k <= N; k++) rings.push(el('polygon', { class: 'ring' + (k === N ? ' outer' : ''), points: ptsOf(Array(N).fill(k * STEP)) }, svg));
  AXES.forEach((_, i) => {
    const [x, y] = pt(i, R);
    el('line', { class: 'spoke', x1: 0, y1: 0, x2: x, y2: y }, svg);
    for (let k = 1; k < N; k++) { const [nx, ny] = pt(i, k * STEP); el('circle', { class: 'notch', cx: nx, cy: ny, r: 6 }, svg); }
  });
  const ghostPoly = el('polygon', { class: 'ghost' }, svg);
  const shadowPoly = el('polygon', { class: 'shadow', transform: 'translate(0 16)' }, svg);
  const shapePoly = el('polygon', { class: 'shape' }, svg);

  const labels = AXES.map(a => {
    const g = el('g', { 'aria-hidden': 'true' }, svg);
    const name = el('text', { class: 'axis-name', 'text-anchor': 'middle' }, g);
    name.textContent = a.label;
    return { name, word: el('text', { class: 'level-word', 'text-anchor': 'middle' }, g) };
  });
  function setWord(i) {
    const { name, word } = labels[i], sp = labelSpec(i, wordOf(i));
    name.setAttribute('x', sp.x); name.setAttribute('y', sp.nameY);
    word.setAttribute('y', sp.wordY);
    word.textContent = '';
    wordLines(wordOf(i)).forEach((w, j) => { el('tspan', { x: sp.x, dy: j ? 54 : 0 }, word).textContent = w; });
  }

  const handles = AXES.map((a, i) => {
    const g = el('g', { class: 'handle', role: 'slider', tabindex: 0, 'aria-label': a.label, 'aria-valuemin': 1, 'aria-valuemax': N, 'aria-orientation': 'vertical', 'data-axis': a.key }, svg);
    el('circle', { class: 'hit', r: 64 }, g);
    el('circle', { class: 'ring-focus', r: 42 }, g);
    el('circle', { class: 'dot', r: 24 }, g);
    return g;
  });
  function setAria(i) {
    const h = handles[i], n = levels[i];
    h.setAttribute('aria-valuenow', n);
    h.setAttribute('aria-valuetext', `${AXES[i].levels[n - 1].replace('-', ' ')}, ${n} of ${N}`);
  }

  // ---------- spring simulation ----------
  const sim = levels.map((n, i) => ({ r: reduce ? n * STEP : 0, v: 0, target: n * STEP, held: false, delay: reduce ? 0 : 140 + i * 70 }));
  let raf = 0, last = 0;
  function draw() {
    const rs = sim.map(s => s.r);
    const pts = ptsOf(rs);
    shapePoly.setAttribute('points', pts);
    shadowPoly.setAttribute('points', pts);
    sim.forEach((s, i) => { const [x, y] = pt(i, Math.max(0, s.r)); handles[i].setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); });
  }
  function tick(t) {
    const dt = Math.min(0.034, (t - last) / 1000); last = t;
    let moving = false;
    for (const s of sim) {
      if (s.delay > 0) { s.delay -= dt * 1000; moving = true; continue; }
      const k = s.held ? 1100 : 300;
      const c = 2 * Math.sqrt(k) * (s.held ? 0.85 : 0.3);
      const h = dt / 4;
      for (let j = 0; j < 4; j++) { s.v += (k * (s.target - s.r) - c * s.v) * h; s.r += s.v * h; }
      if (s.held || Math.abs(s.target - s.r) > 0.25 || Math.abs(s.v) > 3) moving = true;
      else { s.r = s.target; s.v = 0; }
    }
    draw();
    raf = moving ? requestAnimationFrame(tick) : 0;
    if (!raf) document.documentElement.dataset.settled = '1';
  }
  function kick() {
    document.documentElement.dataset.settled = '0';
    if (reduce) { sim.forEach(s => { s.r = s.target; s.v = 0; s.delay = 0; }); draw(); document.documentElement.dataset.settled = '1'; return; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  // ---------- readout ----------
  const readAxis = document.querySelector('.r-axis'), readWord = document.querySelector('.r-word');
  let readTimer = 0;
  function showReadout(i, linger) {
    readAxis.textContent = AXES[i].label;
    readWord.textContent = AXES[i].levels[levels[i] - 1].replace('-', ' ');
    document.body.classList.add('dragging');
    rings.forEach((r, k) => r.classList.toggle('hot', k === levels[i] - 1));
    clearTimeout(readTimer);
    if (linger) readTimer = setTimeout(hideReadout, linger);
  }
  function hideReadout() {
    document.body.classList.remove('dragging');
    rings.forEach(r => r.classList.remove('hot'));
  }

  function setLevel(i, n) {
    if (levels[i] === n) return false;
    const dir = Math.sign(n - levels[i]);
    levels[i] = n;
    setWord(i); setAria(i);
    if (!reduce) { sim[(i + 1) % N].v += dir * 150; sim[(i + N - 1) % N].v += dir * 150; }
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch { /* ignore */ } }
    return true;
  }

  // ---------- pointer: drag a corner, or sweep around ----------
  let drag = null;
  function toChart(e) {
    const m = svg.getScreenCTM();
    if (!m) return [0, 0];
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [p.x, p.y];
  }
  function axisByAngle(p) {
    const a = Math.atan2(p[1], p[0]);
    let best = 0, bd = 9;
    ANG.forEach((b, i) => { const d = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); if (d < bd) { bd = d; best = i; } });
    return { axis: best, off: bd };
  }
  function holdAt(i, p) {
    const proj = p[0] * U[i][0] + p[1] * U[i][1];
    const v = clamp(proj / STEP, 0.6, N + 0.4);
    const n = clamp(Math.round(v), 1, N);
    sim[i].held = true;
    sim[i].target = (n + (v - n) * 0.45) * STEP; // magnetic: half speed inside a level
    setLevel(i, n);
    showReadout(i);
    kick();
  }
  function release(i) {
    sim[i].held = false;
    sim[i].target = levels[i] * STEP;
    handles[i].classList.remove('active');
    kick();
  }
  function grab(i) {
    handles.forEach((h, j) => h.classList.toggle('active', j === i));
    handles[i].focus({ preventScroll: true });
  }
  svg.addEventListener('pointerdown', e => {
    if (e.button > 0 || drag) return;
    const p = toChart(e), rr = Math.hypot(p[0], p[1]);
    let axis = -1, best = Infinity;
    sim.forEach((s, i) => { const [x, y] = pt(i, s.r); const d = Math.hypot(p[0] - x, p[1] - y); if (d < best) { best = d; axis = i; } });
    if (best > 90) {
      if (rr < STEP * 0.5 || rr > R * 1.2) return;
      axis = axisByAngle(p).axis;
    }
    e.preventDefault();
    try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    drag = { id: e.pointerId, axis };
    grab(axis);
    hideHint();
    holdAt(axis, p);
  });
  svg.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = toChart(e);
    if (Math.hypot(p[0], p[1]) > STEP * 1.2) {
      const { axis, off } = axisByAngle(p);
      const cur = Math.abs(Math.atan2(Math.sin(Math.atan2(p[1], p[0]) - ANG[drag.axis]), Math.cos(Math.atan2(p[1], p[0]) - ANG[drag.axis])));
      if (axis !== drag.axis && cur > (36 + 9) * Math.PI / 180 && off < 30 * Math.PI / 180) {
        release(drag.axis); drag.axis = axis; grab(axis);
      }
    }
    holdAt(drag.axis, p);
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    release(drag.axis);
    drag = null;
    clearTimeout(readTimer);
    readTimer = setTimeout(hideReadout, 700);
    commit();
  }
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('lostpointercapture', endDrag);

  // ---------- keyboard ----------
  handles.forEach((h, i) => h.addEventListener('keydown', e => {
    let n = levels[i];
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'PageUp') n++;
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'PageDown') n--;
    else if (e.key === 'Home') n = 1;
    else if (e.key === 'End') n = N;
    else if (/^[1-5]$/.test(e.key)) n = +e.key;
    else return;
    e.preventDefault();
    hideHint();
    setLevel(i, clamp(n, 1, N));
    sim[i].target = levels[i] * STEP;
    kick();
    showReadout(i, 1100);
    commit();
  }));

  // ---------- ghost (a shared shape to compare against) ----------
  const chip = $('chip');
  function drawGhost() {
    if (ghost) ghostPoly.setAttribute('points', ptsOf(ghost.map(n => n * STEP)));
    ghostPoly.style.display = ghost ? '' : 'none';
    chip.hidden = !ghost;
  }
  $('unghost').addEventListener('click', () => {
    ghost = null; pendingGhost = null;
    drawGhost();
    history.replaceState(null, '', pageUrl());
    schedulePng();
  });

  // ---------- commit ----------
  function commit() {
    store.set(LS_SHAPE, code(levels));
    if (pendingGhost && code(pendingGhost) !== code(levels)) { ghost = pendingGhost; pendingGhost = null; drawGhost(); }
    history.replaceState(null, '', pageUrl());
    document.documentElement.dataset.shape = code(levels);
    schedulePng();
  }

  // ---------- hint ----------
  const hint = document.querySelector('.hint');
  if (store.get(LS_HINT)) hint.classList.add('gone');
  function hideHint() {
    if (hint.classList.contains('gone')) return;
    hint.classList.add('gone');
    store.set(LS_HINT, '1');
  }

  // ---------- share image ----------
  function drawChart(g, cx, cy, s) {
    g.save();
    g.translate(cx, cy); g.scale(s, s);
    g.lineJoin = 'round';
    const poly = rs => { g.beginPath(); rs.forEach((r, i) => { const [x, y] = pt(i, r); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); };
    g.strokeStyle = C.ink;
    for (let k = 1; k <= N; k++) { poly(Array(N).fill(k * STEP)); g.globalAlpha = k === N ? 0.9 : 0.22; g.lineWidth = k === N ? 4 : 2; g.stroke(); }
    g.lineWidth = 2; g.globalAlpha = 0.22;
    AXES.forEach((_, i) => { const [x, y] = pt(i, R); g.beginPath(); g.moveTo(0, 0); g.lineTo(x, y); g.stroke(); });
    g.globalAlpha = 1;
    if (ghost) {
      poly(ghost.map(n => n * STEP));
      g.fillStyle = C.lilac; g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1;
      g.setLineDash([14, 12]); g.lineWidth = 5; g.stroke(); g.setLineDash([]);
    }
    const rs = levels.map(n => n * STEP);
    g.save(); g.translate(0, 16); poly(rs); g.fillStyle = C.ink; g.globalAlpha = 0.9; g.fill(); g.restore();
    poly(rs); g.fillStyle = C.red; g.fill(); g.lineWidth = 8; g.strokeStyle = C.ink; g.stroke();
    rs.forEach((r, i) => { const [x, y] = pt(i, r); g.beginPath(); g.arc(x, y, 22, 0, 7); g.fillStyle = C.paper; g.fill(); g.lineWidth = 7; g.stroke(); });
    AXES.forEach((a, i) => {
      const sp = labelSpec(i, wordOf(i));
      g.textAlign = 'center';
      g.fillStyle = C.ink; g.font = '700 38px DM, sans-serif';
      if ('letterSpacing' in g) g.letterSpacing = '2.7px';
      g.fillText(a.label.toUpperCase(), sp.x, sp.nameY);
      if ('letterSpacing' in g) g.letterSpacing = '0px';
      g.fillStyle = C.red; g.font = '700 64px Caveat, cursive';
      wordLines(a.levels[levels[i] - 1]).forEach((w, j) => g.fillText(w, sp.x, sp.wordY + j * 54));
    });
    g.restore();
  }
  function poster() {
    const W = 1080, H = 1350;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
    g.save(); g.translate(72, 60); g.scale(1.25, 1.25);
    g.fillStyle = C.ink; g.fill(new Path2D(MARK_PATH));
    g.fillStyle = C.red; [20, 44].forEach(x => { g.beginPath(); g.arc(x, 19, 7, 0, 7); g.fill(); });
    g.restore();
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = C.ink; g.font = '400 132px Anton, Impact, sans-serif';
    g.fillText('MY ENGINEERING', 68, 290);
    g.fillStyle = C.red; g.fillText('SHAPE', 68, 420);
    drawChart(g, 540, 850, 0.84);
    g.fillStyle = C.ink; g.font = '700 34px DM, sans-serif';
    g.fillText(location.host, 72, 1268);
    g.globalAlpha = 0.75; g.font = '500 26px DM, sans-serif';
    g.fillText('Based on Engineering Ladders by Jorge Fioranelli', 72, 1310);
    g.globalAlpha = 1;
    return c;
  }
  const fileName = () => `engineering-shape-${code(levels)}.png`;
  const stateKey = () => code(levels) + (ghost ? '-' + code(ghost) : '');
  let png = { key: '', file: null }, pngTimer = 0;
  function schedulePng() {
    clearTimeout(pngTimer);
    pngTimer = setTimeout(() => {
      const key = stateKey();
      poster().toBlob(b => { if (b && key === stateKey()) { png = { key, file: new File([b], fileName(), { type: 'image/png' }) }; document.documentElement.dataset.png = key; } }, 'image/png');
    }, 250);
  }
  function pngNow() { // synchronous: keeps the tap's user activation for navigator.share
    if (png.file && png.key === stateKey()) return png.file;
    const data = poster().toDataURL('image/png');
    const bin = atob(data.split(',')[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    png = { key: stateKey(), file: new File([bytes], fileName(), { type: 'image/png' }) };
    return png.file;
  }
  const toastEl = $('toast');
  let toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.textContent = ''; }, 2400);
  }
  function download(file) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Image saved');
  }
  $('share').addEventListener('click', () => {
    const file = pngNow();
    const data = { files: [file], title: 'My engineering shape', text: shareUrl() };
    let can = false;
    try { can = !!(navigator.share && navigator.canShare && navigator.canShare(data)); } catch { can = false; }
    if (!can) { download(file); return; }
    navigator.share(data).then(() => toast('Shared')).catch(err => { if (err && err.name !== 'AbortError') download(file); });
  });
  $('copy').addEventListener('click', () => {
    const url = shareUrl();
    const fallback = () => {
      const t = document.createElement('textarea');
      t.value = url; t.setAttribute('readonly', ''); t.className = 'sr';
      document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
      t.remove();
      toast(ok ? 'Link copied' : url);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(() => toast('Link copied'), fallback);
    else fallback();
  });

  // ---------- go ----------
  AXES.forEach((_, i) => { setWord(i); setAria(i); });
  drawGhost();
  draw();
  kick();
  document.documentElement.dataset.shape = code(levels);
  const fontsReady = document.fonts ? Promise.all(['132px Anton', '700 38px DM', '500 26px DM', '700 64px Caveat'].map(f => document.fonts.load(f))).catch(() => null) : Promise.resolve();
  fontsReady.then(schedulePng);
})();
