/* The Costume Storage maze: a surreal room full of surprises */
(function () {
const D = window.VD;
const M = {};
let st = null;
function gen(cols, rows) {
  const cells = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push({ x, y, w: [1, 1, 1, 1], v: 0 }); // N E S W
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];
  const stack = [at(0, 0)]; stack[0].v = 1;
  const dirs = [[0, -1, 0, 2], [1, 0, 1, 3], [0, 1, 2, 0], [-1, 0, 3, 1]];
  while (stack.length) {
    const c = stack[stack.length - 1];
    const n = dirs.map(d => [at(c.x + d[0], c.y + d[1]), d]).filter(([o]) => o && !o.v);
    if (!n.length) { stack.pop(); continue; }
    const [o, d] = n[Math.floor(Math.random() * n.length)]; c.w[d[2]] = 0; o.w[d[3]] = 0; o.v = 1; stack.push(o);
  }
  // a few extra openings so it isn't too punishing
  for (let i = 0; i < cols * rows / 9; i++) { const c = cells[Math.floor(Math.random() * cells.length)]; const d = dirs[Math.floor(Math.random() * 4)]; const o = at(c.x + d[0], c.y + d[1]); if (o) { c.w[d[2]] = 0; o.w[d[3]] = 0; } }
  return { cells, at, cols, rows };
}
M.open = function (G, UI) {
  const over = document.getElementById('over'); over.classList.remove('hide');
  over.innerHTML = `<canvas id="mz"></canvas><div class="ohud"><span>🧥 Costume Storage · <span id="mzf">0</span> surprises found</span><button class="btn ghost" id="mzLeave">Leave maze</button></div>
  <div class="dpad"><button class="u" data-d="0">▲</button><button class="r" data-d="1">▶</button><button class="d" data-d="2">▼</button><button class="l" data-d="3">◀</button></div><div class="mmsg" id="mzm">Find your way through the racks to the glowing exit. Things in here are... a little strange.</div>`;
  const cols = 13, rows = 8; const mz = gen(cols, rows);
  // surprises at dead ends + random spots, a couple of portals
  const dead = mz.cells.filter(c => c.w.reduce((a, b) => a + b, 0) === 3 && !(c.x === 0 && c.y === 0) && !(c.x === cols - 1 && c.y === rows - 1));
  const bag = D.SURPRISES.slice().sort(() => Math.random() - 0.5);
  const items = []; dead.sort(() => Math.random() - 0.5).slice(0, 7).forEach((c, i) => items.push({ x: c.x, y: c.y, s: bag[i] }));
  const portals = []; for (let i = 0; i < 2; i++) { const c = mz.cells[Math.floor(Math.random() * mz.cells.length)]; if (!items.some(o => o.x === c.x && o.y === c.y) && c.x + c.y > 2) portals.push({ x: c.x, y: c.y }); }
  st = { mz, items, portals, p: { x: 0, y: 0, ax: 0, ay: 0 }, found: 0, t: 0, done: false, seen: new Set(['0,0']) };
  const cv = document.getElementById('mz'); const ctx = cv.getContext('2d');
  const msg = t => { document.getElementById('mzm').textContent = t; };
  const move = d => {
    if (st.done) return; const c = mz.at(st.p.x, st.p.y); if (c.w[d]) { window.VS.play('tap'); return; }
    const dx = [0, 1, 0, -1][d], dy = [-1, 0, 1, 0][d]; st.p.x += dx; st.p.y += dy; st.seen.add(st.p.x + ',' + st.p.y); window.VS.play('pop');
    const it = items.find(o => o.x === st.p.x && o.y === st.p.y && !o.got);
    if (it) { it.got = true; st.found++; G.mazeReward(it.s); document.getElementById('mzf').textContent = st.found; const r = it.s; msg(`${r.icon} ${r.t} ${r.cash ? '+$' + r.cash : ''}${r.smiles ? ' +' + r.smiles + ' 😊' : ''}${r.glitter ? ' +' + r.glitter + ' ✨' : ''}${r.costume ? ' +' + r.costume + '% costumes' : ''}`); window.VS.play('card', 2); }
    const po = portals.find(o => o.x === st.p.x && o.y === st.p.y);
    if (po) { portals.splice(portals.indexOf(po), 1); const c2 = mz.cells[Math.floor(Math.random() * mz.cells.length)]; st.p.x = c2.x; st.p.y = c2.y; st.seen.add(c2.x + ',' + c2.y); msg('🌀 Whoosh! A swirl of tutus spun you somewhere else in the closet. (That swirl is gone now.)'); }
    if (st.p.x === cols - 1 && st.p.y === rows - 1) { st.done = true; msg(`🚪 You made it out! Found ${st.found} surprise${st.found === 1 ? '' : 's'}. +10% costume readiness.`); window.VS.play('fanfare'); setTimeout(() => close(true), 2600); }
  };
  over.querySelectorAll('.dpad button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); move(+b.dataset.d); }));
  const key = e => { const k = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 }[e.key]; if (k != null) { e.preventDefault(); move(k); } };
  window.addEventListener('keydown', key);
  let sw = null;
  cv.addEventListener('pointerdown', e => { sw = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', e => { if (!sw) return; const dx = e.clientX - sw[0], dy = e.clientY - sw[1]; sw = null; if (Math.hypot(dx, dy) < 20) { // tap: step toward the tap
      const L = layout(); const px = L.ox + (st.p.x + 0.5) * L.cs, py = L.oy + (st.p.y + 0.5) * L.cs; const tx = e.clientX - px, ty = e.clientY - py; if (Math.abs(tx) > Math.abs(ty)) move(tx > 0 ? 1 : 3); else move(ty > 0 ? 2 : 0); return; }
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : 3); else move(dy > 0 ? 2 : 0); });
  const close = (escaped) => { if (!st) return; window.removeEventListener('keydown', key); G.mazeDone(escaped, st.found); st = null; cancelAnimationFrame(raf); over.classList.add('hide'); over.innerHTML = ''; UI.afterOverlay(); };
  document.getElementById('mzLeave').onclick = () => close(false);
  M.close = close;
  function layout() { const W = cv.clientWidth, H = cv.clientHeight; const cs = Math.min((W - 40) / cols, (H - 110) / rows); return { W, H, cs, ox: (W - cs * cols) / 2, oy: 56 + (H - 70 - cs * rows) / 2 }; }
  let raf = 0, last = performance.now();
  const draw = now => {
    if (!st) return; const dt = Math.min(0.1, (now - last) / 1000); last = now; st.t += dt;
    const dpr = Math.min(2, window.devicePixelRatio || 1); const bw = Math.round(cv.clientWidth * dpr), bh = Math.round(cv.clientHeight * dpr); if (cv.width !== bw) cv.width = bw; if (cv.height !== bh) cv.height = bh; // keep the bitmap the same shape as its box
    const L = layout(); const cs = L.cs; if (!(cs > 2)) { raf = requestAnimationFrame(draw); return; } // overlay not laid out yet
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const hue = (260 + Math.sin(st.t * 0.3) * 40);
    const g = ctx.createLinearGradient(0, 0, L.W, L.H); g.addColorStop(0, `hsl(${hue},45%,18%)`); g.addColorStop(1, `hsl(${hue + 40},50%,12%)`); ctx.fillStyle = g; ctx.fillRect(0, 0, L.W, L.H);
    // checker floor that slowly breathes (surreal)
    for (const c of mz.cells) { const x = L.ox + c.x * cs, y = L.oy + c.y * cs; ctx.fillStyle = (c.x + c.y) % 2 ? `hsla(${hue + 20},40%,${32 + Math.sin(st.t + c.x * 0.5) * 4}%,1)` : `hsla(${hue},35%,26%,1)`; ctx.fillRect(x, y, cs + 0.5, cs + 0.5); }
    // walls = costume racks
    const cols6 = ['#ff7fb6', '#7fd0ff', '#ffe07f', '#b18cf0', '#9be38f', '#ff9a76', '#ffffff'];
    for (const c of mz.cells) {
      const x = L.ox + c.x * cs, y = L.oy + c.y * cs;
      const seg = (x0, y0, x1, y1, i) => { ctx.strokeStyle = '#d8d0e8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); const n = 4; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; const hx = x0 + (x1 - x0) * t, hy = y0 + (y1 - y0) * t; const swing = Math.sin(st.t * 2 + k + c.x + c.y) * 2; ctx.fillStyle = cols6[(c.x * 3 + c.y * 5 + k + i) % cols6.length]; ctx.beginPath(); ctx.moveTo(hx + swing, hy - 2); ctx.lineTo(hx - cs * 0.09 + swing, hy + cs * 0.16); ctx.lineTo(hx + cs * 0.09 + swing, hy + cs * 0.16); ctx.fill(); } };
      if (c.w[0]) seg(x, y, x + cs, y, 0); if (c.w[3]) seg(x, y, x, y + cs, 1);
      if (c.y === rows - 1 && c.w[2]) seg(x, y + cs, x + cs, y + cs, 2); if (c.x === cols - 1 && c.w[1]) seg(x + cs, y, x + cs, y + cs, 3);
    }
    const em = (e, cx, cy, s) => { ctx.font = `${s}px "Noto Color Emoji","Apple Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, cx, cy); };
    items.forEach(o => { if (o.got) return; const cx = L.ox + (o.x + 0.5) * cs, cy = L.oy + (o.y + 0.5) * cs; ctx.fillStyle = `rgba(255,230,120,${0.25 + 0.2 * Math.sin(st.t * 3 + o.x)})`; ctx.beginPath(); ctx.arc(cx, cy, cs * 0.32, 0, 7); ctx.fill(); em('🎁', cx, cy + Math.sin(st.t * 3 + o.y) * 2, cs * 0.42); });
    portals.forEach(o => { const cx = L.ox + (o.x + 0.5) * cs, cy = L.oy + (o.y + 0.5) * cs; ctx.save(); ctx.translate(cx, cy); ctx.rotate(st.t * 2); em('🌀', 0, 0, cs * 0.5); ctx.restore(); });
    const ex = L.ox + (cols - 0.5) * cs, ey = L.oy + (rows - 0.5) * cs; ctx.fillStyle = `rgba(120,255,180,${0.3 + 0.2 * Math.sin(st.t * 4)})`; ctx.beginPath(); ctx.arc(ex, ey, cs * 0.45, 0, 7); ctx.fill(); em('🚪', ex, ey, cs * 0.5);
    // player: a made-up stage manager with a headset
    const p = st.p; p.ax += (p.x - p.ax) * Math.min(1, dt * 14); p.ay += (p.y - p.ay) * Math.min(1, dt * 14);
    const px = L.ox + (p.ax + 0.5) * cs, py = L.oy + (p.ay + 0.5) * cs;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, cs * 0.28, 0, 7); ctx.fill(); em('🎧', px, py, cs * 0.38);
    // fog of war, lifted where you've been
    ctx.fillStyle = 'rgba(15,6,28,.82)';
    for (const c of mz.cells) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d > 2.2 && !st.seen.has(c.x + ',' + c.y)) ctx.fillRect(L.ox + c.x * cs - 1, L.oy + c.y * cs - 1, cs + 2, cs + 2); }
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  M.move = move; M.state = () => st;
};
window.VM = M;
})();
