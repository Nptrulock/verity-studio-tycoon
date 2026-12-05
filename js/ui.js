/* Verity Ballet Studio Tycoon — rendering loop, camera, input, HUD and panels */
(function () {
const D = window.VD, G = window.VG, A = window.VA, SND = window.VS;
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const UI = { buildMode: false, cam: { x: 0, y: 0, z: 1 }, sel: null, started: false };
window.VUI = UI;
const EFF_NAME = { checkin: 'Faster check-in', comfort: 'Parent comfort', curb: 'Curb appeal (more new families)', smile: 'More smiles', qA: 'Studio A class quality', qB: 'Studio B class quality', capA: 'Bigger Studio A classes', capB: 'Bigger Studio B classes', regen: 'Teacher energy recovery', tuition: 'Tuition bonus', reg: 'More registrations', merch: 'Merch sales', costume: 'Costume readiness', show: 'Show sparkle', safety: 'Fewer injuries', idle: 'Earnings while away', power: 'Fewer breaker trips', hvac: 'Fewer thermostat fits', strength: 'Strength training' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtTime = m => { let h = Math.floor(m / 60), mm = Math.floor(m % 60); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(mm).padStart(2, '0')} ${ap}`; };
UI.fmtTime = fmtTime;

// ---------- canvas & camera ----------
let W = 0, H = 0, dpr = 1;
// Keep the canvas backing store in lock-step with its CSS box. iOS Safari fires resize/orientationchange
// before the new size settles, which left a landscape-shaped bitmap stretched into a portrait box
// (squashed sideways, stretched tall). So: size #app to the visible viewport, and re-check every frame.
const appEl = $('app');
function fitApp() { const vv = window.visualViewport; const h = Math.round(vv && vv.height > 0 ? vv.height : window.innerHeight); if (h > 0 && appEl.style.height !== h + 'px') appEl.style.height = h + 'px'; }
function resize() {
  fitApp();
  dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
  const bw = Math.max(1, Math.round(W * dpr)), bh = Math.max(1, Math.round(H * dpr));
  if (cv.width !== bw) cv.width = bw; if (cv.height !== bh) cv.height = bh;
  if (UI.cam && W && H) { UI.cam.z = Math.max(zMin(), Math.min(zMax(), UI.cam.z)); clampCam(); }
}
UI.resize = resize;
function sizeStale() { return cv.clientWidth !== W || cv.clientHeight !== H || cv.width !== Math.max(1, Math.round(W * dpr)) || cv.height !== Math.max(1, Math.round(H * dpr)) || Math.min(2, window.devicePixelRatio || 1) !== dpr; }
UI.canvasInfo = () => ({ bw: cv.width, bh: cv.height, cw: cv.clientWidth, ch: cv.clientHeight, dpr, W, H, z: UI.cam.z, appH: appEl.clientHeight, vh: window.visualViewport ? window.visualViewport.height : innerHeight });
const later = () => { resize(); setTimeout(resize, 120); setTimeout(resize, 450); };
window.addEventListener('resize', later);
window.addEventListener('orientationchange', later);
if (window.visualViewport) window.visualViewport.addEventListener('resize', later);
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(cv);
const WB = (() => { const E = window.VL.EXTENT; const pts = [[E.x0, E.y0], [E.x1, E.y0], [E.x1, E.y1], [E.x0, E.y1]].map(p => A.iso(p[0], p[1], 0)); return { x0: Math.min(...pts.map(p => p[0])) - 20, x1: Math.max(...pts.map(p => p[0])) + 20, y0: Math.min(...pts.map(p => p[1])) - E.top, y1: Math.max(...pts.map(p => p[1])) + 20 }; })(); // world bounds (px at z=1), from the layout
// camera: portrait-first. Default zoom shows a room or two; you can pinch / wheel / +- out to the whole building.
const zMin = () => Math.max(0.75, Math.min(W / (WB.x1 - WB.x0), H / (WB.y1 - WB.y0)) * 0.98); // never so far out that labels turn to dust
const zMax = () => 3.2;
UI.zMin = zMin;
function fitCam(sh) { const F = window.VL.CAM; const z = Math.max(F.zoom[0], Math.min(F.zoom[1], Math.min(W, H * 0.85) / F.fitW)); UI.cam.z = Math.max(zMin(), Math.min(zMax(), z)); const c = A.iso(F.center[0], F.center[1]); UI.cam.x = W / 2 - c[0] * UI.cam.z; UI.cam.y = H * 0.52 - c[1] * UI.cam.z; clampCam(); }
UI.fitCam = fitCam;
function clampCam() { const z = UI.cam.z; const ax = (lo, hi, view, v) => { const a = view - hi * z, b = -lo * z; return a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)); }; UI.cam.x = ax(WB.x0, WB.x1, W, UI.cam.x); UI.cam.y = ax(WB.y0 - 40, WB.y1, H, UI.cam.y); }
const toScreen = (gx, gy, h) => { const p = A.iso(gx, gy, h); return [p[0] * UI.cam.z + UI.cam.x, p[1] * UI.cam.z + UI.cam.y]; };
UI.toScreen = toScreen;
// static layer cache
let cache = null, cacheDirty = true; const CS = 1.5;
UI.dirty = () => cacheDirty = true;
function buildCache() {
  if (!cache) cache = document.createElement('canvas');
  cache.width = (WB.x1 - WB.x0) * CS; cache.height = (WB.y1 - WB.y0) * CS;
  const c = cache.getContext('2d'); c.setTransform(CS, 0, 0, CS, -WB.x0 * CS, -WB.y0 * CS); c.clearRect(WB.x0, WB.y0, WB.x1 - WB.x0, WB.y1 - WB.y0);
  A.drawStatic(c, G.S, G); cacheDirty = false;
}

// ---------- input ----------
let spotMarks = [];
UI.marks = () => spotMarks;
const ptrs = new Map(); let drag = null, pinch = null, moved = false;
cv.addEventListener('pointerdown', e => { SND.unlock(); try { cv.setPointerCapture && cv.setPointerCapture(e.pointerId); } catch (_) {} ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = false; if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, cx: UI.cam.x, cy: UI.cam.y }; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: UI.cam.z, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, cx: UI.cam.x, cy: UI.cam.y }; drag = null; } });
cv.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoomAt(pinch.mx, pinch.my, pinch.z * d / pinch.d, pinch); moved = true; return; }
  if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 8) moved = true; if (moved) { UI.cam.x = drag.cx + dx; UI.cam.y = drag.cy + dy; clampCam(); hidePop(); } } });
const up = e => { const had = ptrs.has(e.pointerId); ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (had && !moved && ptrs.size === 0 && drag) tap(e.clientX, e.clientY); if (ptrs.size === 0) drag = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; pinch = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, UI.cam.z * (e.deltaY < 0 ? 1.1 : 0.9)); }, { passive: false });
function zoomAt(mx, my, z, base) { z = Math.max(zMin(), Math.min(zMax(), z)); const b = base || { cx: UI.cam.x, cy: UI.cam.y, z: UI.cam.z, mx, my }; const wx = (b.mx - b.cx) / b.z, wy = (b.my - b.cy) / b.z; UI.cam.z = z; UI.cam.x = mx - wx * z; UI.cam.y = my - wy * z; clampCam(); }
document.addEventListener('gesturestart', e => e.preventDefault());

function tap(x, y) {
  const S = G.S; if (!S) return;
  // big on-screen spot markers always win (drawn above everyone, 44pt+)
  { let bm = null, bdm = 1e9; for (const m of spotMarks) { const d = Math.hypot(x - m.x, y - m.y); if (d < m.hit && d < bdm) { bdm = d; bm = m; } } if (bm) { SND.play('tap'); if (bm.lock) showLockPop(bm.lock, x, y); else showItemPop(bm.it, x, y); return; } }
  // locked rooms
  for (const r in D.LOCKS) { if (S.unlocked[r]) continue; const R = D.ROOMS[r].r; const [sx, sy] = toScreen((R[0] + R[2]) / 2, (R[1] + R[3]) / 2, 0); if (Math.abs(x - sx) < 60 * UI.cam.z + 20 && Math.abs(y - sy) < 40 * UI.cam.z + 10) { SND.play('tap'); showLockPop(r, x, y); return; } }
  // maze door
  { const [sx, sy] = toScreen(D.MAZE_DOOR.x, D.MAZE_DOOR.y, 30); if (S.unlocked.storage && Math.hypot(x - sx, y - sy) < 30 * UI.cam.z + 8) { SND.play('tap'); openMaze(); return; } }
  // characters (applicants & teachers first)
  let bestC = null, bd = 1e9;
  for (const c of G.chars) { if (c.hidden) continue; const [sx, sy] = toScreen(c.x, c.y, 16); const d = Math.hypot(x - sx, y - sy); const r = 18 * UI.cam.z + 6; if (d < r && d < bd) { bd = d; bestC = c; } }
  // spots
  let best = null, bs = 1e9;
  for (const it of D.ITEMS) { if (!S.unlocked[it.room]) continue; const t = G.tier(it.id); const [sx, sy] = toScreen(it.x, it.y, t ? 14 : 8); const d = Math.hypot(x - sx, y - sy); const r = Math.max(30, (it.art === 'sign' ? 60 : 26) * UI.cam.z + 6); if (d < r && d < bs) { bs = d; best = it; } }
  if (bestC && (!best || bd < bs * (bestC.type === 'app' ? 1 : 0.5))) { SND.play('tap'); charTap(bestC); return; }
  if (best) { SND.play('tap'); showItemPop(best, x, y); return; }
  hidePop();
}
function charTap(c) {
  hidePop();
  if (c.type === 'app') { openDancers(); return; }
  if (c.type === 'teacher') { openTeacher(c.ref); return; }
  if (c.type === 'student') { const st = G.S.students.find(s => s.id === c.ref); if (st) openStudent(st.id); return; }
  if (c.type === 'parent') { c.bubble = G.pick(D.PARENT_QUIPS); c.bt = 2.5; }
}

// ---------- popovers ----------
const pop = $('pop');
function placePop(x, y) { pop.classList.remove('hide'); const w = pop.offsetWidth, h = pop.offsetHeight; let px = x + 16, py = y - h / 2; if (px + w > W - 8) px = x - w - 16; px = Math.max(8, px); py = Math.max(50, Math.min(H - h - 90, py)); pop.style.left = px + 'px'; pop.style.top = py + 'px'; }
function hidePop() { pop.classList.add('hide'); UI.sel = null; }
UI.hidePop = hidePop;
function effLine(it, t) { return Object.entries(it.eff).map(([k, v]) => `${EFF_NAME[k] || k} +${Math.round(v * t * 10) / 10}`).join(' · '); }
function showItemPop(it, x, y) {
  UI.sel = it.id; const t = G.tier(it.id); const c = G.costOf(it.id);
  const stars = '★'.repeat(t) + '☆'.repeat(5 - t);
  const next = t < 5 ? it.tiers[t] : null;
  pop.innerHTML = `<h3>${esc(it.name)}</h3><div class="tier"><span class="stars">${stars}</span> ${t ? esc(it.tiers[t - 1]) : 'Empty spot'}</div>
    ${t ? `<div class="eff">Now: ${esc(effLine(it, t))}</div>` : ''}
    ${next ? `<div class="eff">Next: <b>${esc(next)}</b><br>${esc(effLine(it, t + 1))}</div>` : '<div class="eff"><b>MAXED OUT!</b> Ridiculously good.</div>'}
    ${it.note ? `<div class="note">${esc(it.note)}</div>` : ''}
    ${c ? `<button class="btn wide" id="popBuy" ${G.canBuild(it.id) ? '' : 'disabled'}>${t ? 'Upgrade' : 'Build'} · $${G.fmt(c.cash)}${c.glitter ? ' + ✨' + c.glitter : ''}</button>` : ''}`;
  placePop(x, y);
  const b = $('popBuy'); if (b) b.onclick = () => { if (G.build(it.id)) { SND.play('build'); if (it.art === 'floor' || it.id === 'couch') UI.dirty(); showItemPop(it, x, y); refreshHud(); } };
}
function showLockPop(r, x, y) {
  const L = D.LOCKS[r]; const R = D.ROOMS[r]; const ok = G.S.cash >= L.cost && G.stars() >= L.stars;
  const what = { studioB: 'Unlocks Studio B classes (Tap, Pointe, Preballet and more).', lounge: 'Unlocks the Teacher Lounge so teachers recover between classes. Deck it out!', office: 'Unlocks office upgrades: tuition bonus, more registrations, the piggy bank.', storage: 'Unlocks the Costume Storage... and the maze behind the mysterious door.' }[r];
  pop.innerHTML = `<h3>🔒 ${esc(R.name)}</h3><div class="tier">${esc(R.code || '')}</div><div class="eff">${what}</div>${L.stars ? `<div class="note">Needs studio level ★${L.stars + 1} (${G.fmt(D.STAR_SMILES[L.stars])} smiles)</div>` : ''}<button class="btn wide" id="popBuy" ${ok ? '' : 'disabled'}>Unlock · $${G.fmt(L.cost)}</button>`;
  placePop(x, y);
  $('popBuy').onclick = () => { if (G.unlock(r)) { SND.play('build'); UI.dirty(); hidePop(); refreshHud(); } };
}

// ---------- toasts & event cards ----------
function toast(msg, kind) { const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); el.textContent = msg; const box = $('toasts'); box.appendChild(el); while (box.children.length > 3) box.removeChild(box.firstChild); setTimeout(() => el.remove(), kind === 'warn' ? 5200 : 3800); }
UI.toast = toast;
G.on('toast', (m, k) => { toast(m, k); if (k === 'good') SND.play('pop'); if (k === 'warn') SND.play('bad'); });
G.on('goal', () => { const c = $('clip'); c.classList.remove('done'); void c.offsetWidth; c.classList.add('done'); SND.play('promote'); });
G.on('promote', () => SND.play('promote'));
G.on('built', () => UI.dirty());
G.on('day', () => UI.dirty());
let evQueue = [];
G.on('event', (ev, inst) => { evQueue.push([ev, inst]); if (!document.querySelector('.evcard')) nextEvent(); });
function nextEvent() {
  const n = evQueue.shift(); if (!n) return; const [ev, inst] = n;
  const el = document.createElement('div'); el.className = 'evcard' + (ev.kind === 'break' ? '' : ' fun');
  const text = inst.text || ev.text;
  el.innerHTML = `<div class="ic">${ev.icon}</div><h3>${esc(ev.title)}</h3><p>${esc(text)}</p>${ev.kind === 'break' ? `<button class="btn" id="evFix">${esc(ev.fixText)}${ev.fix ? ' · $' + ev.fix : ''}</button> <button class="btn ghost" id="evLater">Later</button>` : `<button class="btn alt" id="evOk">${ev.id === 'washer' ? 'Bravo! 👏' : 'Ha! OK'}</button>`}`;
  $('app').appendChild(el); SND.play(ev.kind === 'break' ? 'bad' : 'pop');
  const close = () => { el.remove(); setTimeout(nextEvent, 300); };
  if (ev.kind === 'break') { $('evFix').onclick = () => { if (G.fix(ev.id)) { SND.play('build'); close(); } else toast('Not enough cash yet. Collect some tuition first!', 'warn'); }; $('evLater').onclick = close; }
  else $('evOk').onclick = close;
  setTimeout(() => { if (el.isConnected && ev.kind !== 'break') close(); }, 9000);
}
G.on('showday', () => { toast(`🎭 It's Show Day! Tap the banner to raise the curtain.`, 'good'); });

// ---------- HUD ----------
const speedBtns = [...document.querySelectorAll('#speed button')];
speedBtns.forEach(b => b.onclick = () => { SND.unlock(); G.S.settings.speed = +b.dataset.s; refreshHud(); });
function refreshHud() {
  const S = G.S; if (!S) return;
  $('lvl').textContent = G.level(); $('cash').textContent = G.fmt(S.cash); $('smiles').textContent = G.fmt(S.smiles); $('glitter').textContent = G.fmt(S.glitter);
  $('rate').textContent = '$' + G.fmt(Math.round(Math.max(G.rate10 || 0, S.rate10 || 0, 0))); $('dancers').textContent = S.students.length;
  $('clock').textContent = `${D.DAY_SHORT[S.dow]} ${fmtTime(S.time)}`; $('season').textContent = `${D.SEASONS[S.season].icon} ${D.SEASONS[S.season].name} · Week ${S.week}`;
  $('sun').textContent = S.time >= 19 * 60 ? '🌙' : S.time >= 17 * 60 + 30 ? '🌇' : '☀️';
  speedBtns.forEach(b => b.classList.toggle('on', +b.dataset.s === (S.settings.speed || 0)));
  $('bBuild').classList.toggle('on', UI.buildMode);
  $('appDot').classList.toggle('on', S.applicants.length > 0);
  $('showDot').classList.toggle('on', S.showReady);
  const g = D.GOALS[S.goal]; const up = G.unlockPath(); const nu = up.find(u => u.ok) || up[0]; const d = G.showDef();
  $('goalText').innerHTML = (g ? `<b>Goal ${S.goal + 1}/${D.GOALS.length}</b> ${esc(g.t)} <span style="color:#1e8a48">+$${g.r}</span>` : '<b>All goals done!</b> You run a real studio now. 🩰') + `<small class="nx">${nu ? nu.i + ' Next: ' + esc(nu.t) + ' · ' + esc(nu.need) : ''}</small><small class="nx">🎭 ${esc(d.name)} · ${d.i + 1}/${d.n}</small>`;
  // alerts
  const al = $('alerts'); const html = S.events.map(e => { const ev = D.EVENTS.find(x => x.id === e.id); return `<div>${ev.icon} <span>${esc(ev.title)}</span><button data-fix="${e.id}" ${S.cash >= ev.fix ? '' : 'disabled'}>${ev.fix ? 'Fix $' + ev.fix : 'Reboot'}</button></div>`; }).join('');
  if (al._h !== html) { al.innerHTML = html; al._h = html; al.querySelectorAll('button').forEach(b => b.onclick = () => { if (G.fix(b.dataset.fix)) SND.play('build'); refreshHud(); }); }
  // banner
  const bn = $('banner'); const se = D.SEASONS[S.season];
  if (S.showReady) { bn.className = 'hot'; bn.textContent = `🎭 SHOW DAY! Tap to raise the curtain on ${G.showDef().name}`; }
  else { const days = 5 - S.dow; bn.className = ''; bn.textContent = `${se.icon} ${G.showDef().name} · ${days ? days + ' day' + (days > 1 ? 's' : '') + ' to Show Day' : 'Show after Saturday classes'} · Rehearsal ${Math.round(S.reh)}% · Costumes ${Math.round(S.cost)}%`; }
}
UI.refreshHud = refreshHud;
$('banner').onclick = () => { if (G.S.showReady) startShow(); else openShow(); };

// ---------- sheets ----------
const sheetWrap = $('sheetWrap'), sheetBody = $('sheetBody');
let sheetRender = null;
function openSheet(render) { hidePop(); sheetRender = render; sheetWrap.classList.remove('hide'); render(); }
function rerender() { if (sheetRender && !sheetWrap.classList.contains('hide')) { const y = sheetBody.scrollTop; sheetRender(); sheetBody.scrollTop = y; } }
UI.rerender = rerender;
function closeSheet() { sheetWrap.classList.add('hide'); sheetRender = null; document.querySelectorAll('.sq').forEach(b => b.classList.remove('on')); }
UI.closeSheet = closeSheet;
$('sheetX').onclick = closeSheet; sheetWrap.addEventListener('pointerdown', e => { if (e.target === sheetWrap) closeSheet(); });
const bind = (sel, fn) => sheetBody.querySelectorAll(sel).forEach(el => el.onclick = () => fn(el));
const face = tid => tid ? `<img class="face" src="${D.TEACHER[tid].img}" alt="">` : '';

// Build
function openBuild() {
  UI.buildMode = true; $('bBuild').classList.add('on');
  openSheet(() => {
    const S = G.S; let h = `<h2>🔨 Build & Upgrade</h2><p class="s">Tap a glowing <b style="color:#2fbf63">+</b> spot in the studio to build. Tap a built thing to upgrade it (5 tiers each). Upgrade arrows stay on while Build mode is on.</p>`;
    for (const r in D.LOCKS) if (!S.unlocked[r]) { const L = D.LOCKS[r]; h += `<div class="row"><span style="font-size:22px">🔒</span><div class="grow"><div class="t">${D.ROOMS[r].name}</div><div class="s">${L.stars ? 'Needs studio level ★' + (L.stars + 1) + ' · ' : ''}Unlock to add more rooms</div></div><button class="btn" data-unlock="${r}" ${S.cash >= L.cost && G.stars() >= L.stars ? '' : 'disabled'}>$${G.fmt(L.cost)}</button></div>`; }
    const rooms = ['out', 'lobby', 'studioA', 'studioB', 'hall', 'changing', 'lounge', 'restroom', 'storage', 'elec', 'mech'];
    rooms.forEach(r => { if (!S.unlocked[r]) return; const its = D.ITEMS.filter(i => i.room === r); if (!its.length) return;
      h += `<h4>${D.ROOM_NUM[r] ? D.ROOM_NUM[r] + ' · ' : ''}${D.ROOMS[r].name}</h4>`;
      its.forEach(it => { const t = G.tier(it.id); const c = G.costOf(it.id); h += `<div class="row ${t ? '' : 'off'}"><div class="grow"><div class="t">${esc(it.name)} <span style="color:#f4a81c">${'★'.repeat(t)}${'☆'.repeat(5 - t)}</span></div><div class="s">${t ? esc(it.tiers[t - 1]) : 'Empty spot'}${c ? ' → <b>' + esc(it.tiers[t]) + '</b>' : ''} · ${esc(Object.keys(it.eff).map(k => EFF_NAME[k]).join(', '))}</div></div>${c ? `<button class="btn" data-build="${it.id}" ${G.canBuild(it.id) ? '' : 'disabled'}>$${G.fmt(c.cash)}${c.glitter ? ' +✨' + c.glitter : ''}</button>` : '<b style="color:#1e8a48">MAX</b>'}</div>`; });
    });
    sheetBody.innerHTML = h;
    bind('[data-build]', b => { if (G.build(b.dataset.build)) { SND.play('build'); rerender(); refreshHud(); } });
    bind('[data-unlock]', b => { if (G.unlock(b.dataset.unlock)) { SND.play('build'); UI.dirty(); rerender(); } });
  });
}
// Classes
let classDay = null;
function openClasses() {
  $('bClasses').classList.add('on');
  if (classDay == null) classDay = G.S.dow;
  openSheet(() => {
    const S = G.S; let h = `<h2>🗓️ Class Schedule</h2><div class="tabs">${D.DAYS.map((d, i) => `<button data-day="${i}" class="${i === classDay ? 'on' : ''}">${d}</button>`).join('')}<button class="btn alt" id="auto" style="margin-left:auto">📋 Auto-assign teachers</button></div>
      <p class="s">Classes need a teacher or they get canceled. Tap a teacher button to switch teachers. Teachers have strengths: the stars show how well this teacher fits this class.</p>`;
    const cl = D.CLASSES.filter(c => c.day === classDay && S.classes[c.id].on).sort((a, b) => a.start - b.start);
    cl.forEach(c => {
      const tid = S.classes[c.id].teacher; const room = G.roomOf(c); const locked = !S.unlocked[room]; const q = tid ? G.quality(c, tid) : 0;
      const qs = tid ? '★'.repeat(Math.max(1, Math.min(5, Math.round(q * 4)))) : '';
      const lv = c.adult ? 'Adults' : c.lv[0] === c.lv[1] ? D.LEVELS[c.lv[0]] : `Levels ${D.ROMAN[c.lv[0]]}–${D.ROMAN[c.lv[1]]}`;
      const se = S.today.find(x => x.id === c.id) && classDay === S.dow ? S.today.find(x => x.id === c.id).st : null;
      const live = se === 'run' ? ' · <b style="color:#e0559a">dancing now!</b>' : se === 'done' ? ' · done today ✓' : se === 'cancel' ? ' · <b style="color:#b3203a">canceled</b>' : '';
      h += `<div class="row ${locked ? 'off' : ''}"><div style="width:62px;font-weight:800;font-size:13px">${fmtTime(c.start)}<br><span class="s">${c.dur} min</span></div><div class="grow"><div class="t">${esc(c.name)}</div><div class="s">Studio ${c.room}${locked ? ' 🔒 locked' : ''} · ${lv} · ${G.enrolledIn(c.id)}/${G.cap(c)} dancers · $${G.perClass(c)}/class (${c.priv ? 'private' : '$' + c.rate + '/mo'})${c.ens ? ' · 🧥 Ensemble' : ''}${c.reh ? ' · 🎭 rehearsal' : ''}${live}</div><div class="s">${Object.keys(c.focus).map(k => D.STAT_ICON[k] + ' ' + D.STAT_NAME[k]).join(' · ')}</div></div>
        <button class="tbtn ${tid ? '' : 'none'}" data-cyc="${c.id}">${tid ? face(tid) + D.TEACHER[tid].name + ' <span style="color:#f4a81c">' + qs + '</span>' : 'Needs a teacher!'}</button></div>`;
    });
    if (!cl.length) h += `<p class="s">No classes on ${D.DAYS[classDay]} yet. Add one below!</p>`;
    // add classes: the schedule starts with ONE class and grows as the studio levels up
    const adds = D.CLASSES.filter(c => !S.classes[c.id].on).sort((a, b) => (a.stars - b.stars) || (a.add - b.add) || (a.day - b.day) || (a.start - b.start));
    if (adds.length) { h += `<h4>✨ Add a class (${G.classCount()} on the schedule · more open at higher studio ★)</h4>`; adds.slice(0, 24).forEach(c => { const room = G.roomOf(c); const ok = G.canAddClass(c.id); const why = !S.unlocked[room] ? ' · 🔒 unlock ' + D.ROOMS[room].name + ' first' : G.stars() < c.stars ? ' · needs studio ★' + (c.stars + 1) : ''; const lv = c.adult ? 'Adults' : c.lv[0] === c.lv[1] ? D.LEVELS[c.lv[0]] : `Levels ${D.ROMAN[c.lv[0]]}–${D.ROMAN[c.lv[1]]}`; h += `<div class="row ${ok ? '' : 'off'}"><div class="grow"><div class="t">${esc(c.name)}</div><div class="s">${D.DAYS[c.day]} ${fmtTime(c.start)} · Studio ${c.room} · ${lv}${c.blurb ? ' · ' + esc(c.blurb) : ''}${why}</div></div><button class="btn" data-add="${c.id}" ${ok ? '' : 'disabled'}>$${G.fmt(c.add)}</button></div>`; }); if (adds.length > 24) h += `<p class="s">…and ${adds.length - 24} more as the studio grows.</p>`; }
    sheetBody.innerHTML = h;
    bind('[data-day]', b => { classDay = +b.dataset.day; rerender(); });
    bind('[data-cyc]', b => { G.cycleTeacher(b.dataset.cyc); SND.play('tap'); rerender(); });
    bind('[data-add]', b => { if (G.addClass(b.dataset.add)) { SND.play('build'); rerender(); } });
    $('auto').onclick = () => { G.autoAssign(); rerender(); };
  });
}
// Dancers
function studentRow(st) { const avg = D.STATS.reduce((a, k) => a + st.st[k], 0) / 5; const next = D.LV_REQ[st.lv + 1]; const prog = next ? Math.max(0, Math.min(1, (avg - D.LV_REQ[st.lv]) / (next - D.LV_REQ[st.lv]))) : 1; return `<div class="row" data-st="${st.id}"><span style="font-size:22px">${st.adult ? '🧑' : st.lv === 0 ? '🐣' : '🩰'}</span><div class="grow"><div class="t">${esc(st.name)} <span class="s">· age ${st.age}${st.ens ? ' · 🧥 VBE' : ''}${st.inj ? ' · 🧊 resting' : ''}</span></div><div class="s">${st.adult ? 'Adult · ' : ''}${D.LEVELS[st.lv]} · ${st.classes.map(c => D.CLASS[c].name).join(', ') || '<b style="color:#b3203a">no class yet</b>'}</div><div class="bar" title="progress to next level"><div style="width:${prog * 100}%"></div></div></div><div style="text-align:center;font-size:20px">${st.smile > 75 ? '😄' : st.smile > 50 ? '🙂' : st.smile > 30 ? '😐' : '😟'}<div class="s">${Math.round(st.smile)}</div></div></div>`; }
function openDancers() {
  $('bDancers').classList.add('on');
  openSheet(() => {
    const S = G.S; let h = `<h2>🩰 Dancers & Registration</h2>`;
    h += `<h4>📝 Registration table (${S.applicants.length} waiting)</h4>`;
    if (!S.applicants.length) h += `<p class="s">No one is waiting right now. A brighter sign, comfy chairs and happy dancers bring new families in. ${G.broken('sign') ? '<b style="color:#b3203a">The sign fell off! Families can\'t find you.</b>' : ''}</p>`;
    S.applicants.forEach(a => { const pl = G.placementFor(a.lv, a.adult); h += `<div class="row"><span style="font-size:22px">${a.adult ? '🧑' : '🧒'}</span><div class="grow"><div class="t">${esc(a.name)} <span class="s">· age ${a.age}</span></div><div class="s">Wants ${esc(a.want)} · placement: ${a.adult ? 'Adult ' : ''}${D.LEVELS[a.lv]} · ${pl.length ? 'fits ' + pl.map(c => D.CLASS[c].name).join(' + ') : '<b style="color:#b3203a">no open class fits yet</b>'}</div></div><button class="btn" data-enr="${a.id}">Register</button><button class="btn ghost" data-dec="${a.id}">Not now</button></div>`; });
    h += `<h4>Roster (${S.students.length} dancers · tuition ~$${G.fmt(S.students.reduce((a, s) => a + G.monthly(s), 0))}/month)</h4>`;
    S.students.slice().sort((a, b) => b.lv - a.lv || a.name.localeCompare(b.name)).forEach(st => h += studentRow(st));
    h += `<p class="fine">All dancers here are made-up characters. Every class trains some of each skill; a class's focus skills grow fastest, and great teachers grow them faster.</p>`;
    sheetBody.innerHTML = h;
    bind('[data-enr]', b => { if (G.enroll(b.dataset.enr)) { SND.play('build'); rerender(); refreshHud(); } });
    bind('[data-dec]', b => { G.decline(b.dataset.dec); rerender(); });
    bind('[data-st]', b => openStudent(b.dataset.st));
  });
}
function openStudent(sid) {
  openSheet(() => {
    const S = G.S; const st = S.students.find(s => s.id === sid); if (!st) { closeSheet(); return; }
    const next = D.LV_REQ[st.lv + 1]; const avg = D.STATS.reduce((a, k) => a + st.st[k], 0) / 5;
    let h = `<h2>${st.adult ? '🧑' : '🩰'} ${esc(st.name)}</h2><p class="s">Age ${st.age} · ${st.adult ? 'Adult ' : ''}${D.LEVELS[st.lv]} · ${st.sessions} classes taken · smile ${Math.round(st.smile)}/100 ${st.inj ? '· 🧊 resting an ankle' : ''}</p>`;
    h += D.STATS.map(k => `<div class="statline"><span>${D.STAT_ICON[k]} ${D.STAT_NAME[k]}</span><div class="bar"><div style="width:${st.st[k]}%"></div></div><b>${Math.round(st.st[k])}</b></div>`).join('');
    h += `<p class="s">${next ? `Average skill ${avg.toFixed(1)} · reaches ${D.LEVELS[st.lv + 1]} at ${next}` : 'Level VIII! The top of the ladder.'}</p>`;
    h += `<h4>Classes</h4>${st.classes.map(c => `<span class="chip">${esc(D.CLASS[c].name)} · ${D.DAY_SHORT[D.CLASS[c].day]} ${fmtTime(D.CLASS[c].start)}</span>`).join('') || '<p class="s">No class fits right now.</p>'}`;
    h += `<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">${!st.adult && st.lv >= 1 ? `<button class="btn alt" id="ens">${st.ens ? 'Leave the Ensemble' : '🧥 Invite to VBE Ensemble'}</button>` : ''}<button class="btn" id="stk" ${st.sticker === S.dayN ? 'disabled' : ''}>⭐ Give a sticker</button><button class="btn ghost" id="back">◀ Roster</button></div>`;
    h += `<p class="fine">VBE dancers join Ensemble technique and rehearsals (Tuesdays) and are cast first in shows.</p>`;
    sheetBody.innerHTML = h;
    const e = $('ens'); if (e) e.onclick = () => { G.toggleEns(sid); rerender(); };
    $('stk').onclick = () => { if (G.sticker(sid)) { SND.play('pop'); toast(`⭐ ${st.name} loves the sticker! +5 😊`, 'good'); rerender(); } };
    $('back').onclick = openDancers;
  });
}
// Teachers
function openTeachers() {
  $('bTeachers').classList.add('on');
  openSheet(() => {
    const S = G.S; let h = `<h2>👩‍🏫 Verity Faculty</h2><p class="s">Real Verity teachers! Each has strengths. Collect their cards (🃏) to level them up: stronger teachers train skills faster, fit more dancers in class and make more smiles.</p><div class="grid2">`;
    D.TEACHERS.forEach(t => { const ts = S.teachers[t.id]; const lv = G.cardLv(t.id);
      h += `<div class="tcardx" data-t="${t.id}"><img class="tph" src="${t.img}" alt=""><div class="grow"><div class="t">${t.name} <span class="s">· ${t.title}</span></div><div class="s">${esc(t.spec)} · Card Lv ${lv} · Power ${G.fmt(G.tPower(t.id))}</div><div class="s" style="font-style:italic">💡 ${esc(t.fact)}</div>
        ${ts.hired ? `<div class="statline" style="grid-template-columns:60px 1fr 30px"><span>⚡ Energy</span><div class="bar"><div style="width:${ts.energy}%;background:linear-gradient(90deg,#ffd34d,#2fbf63)"></div></div><b>${Math.round(ts.energy)}</b></div>` : `<button class="btn" data-hire="${t.id}" ${S.cash >= t.hire && G.stars() >= t.stars ? '' : 'disabled'}>Hire · $${G.fmt(t.hire)}${t.stars ? ' · ★' + (t.stars + 1) : ''}</button> <span class="s">or pull their card!</span>`}</div></div>`; });
    h += `</div><button class="btn alt wide" id="toCodex">🃏 Open the Teacher Card Codex</button>`;
    sheetBody.innerHTML = h;
    bind('[data-hire]', b => { if (G.hire(b.dataset.hire)) { SND.play('build'); G.autoAssign(true); rerender(); } });
    bind('[data-t]', b => { if (!b.querySelector('[data-hire]') || true) openTeacher(b.dataset.t); });
    sheetBody.querySelectorAll('[data-hire]').forEach(b => b.addEventListener('click', e => e.stopPropagation()));
    $('toCodex').onclick = () => { closeSheet(); openCodex(); };
  });
}
function openTeacher(tid) {
  openSheet(() => {
    const S = G.S, t = D.TEACHER[tid], ts = S.teachers[tid];
    const classes = D.CLASSES.filter(c => S.classes[c.id].teacher === tid && S.classes[c.id].on);
    let h = `<div style="display:flex;gap:14px"><img src="${t.img}" style="width:120px;height:120px;border-radius:18px;object-fit:cover" alt=""><div class="grow"><h2>${t.name}</h2><div class="s">${t.full} · ${t.title} · ${esc(t.spec)}</div><p style="margin:6px 0;font-size:14px">${esc(t.fact)}</p><div class="s">“${esc(G.pick(t.quips))}”</div></div></div>`;
    h += `<h4>Strengths (Card Lv ${G.cardLv(tid)} · ${D.RARITY[G.bestRarity(tid)].name} best card)</h4>` + D.STATS.map(k => `<div class="statline"><span>${D.STAT_ICON[k]} ${D.STAT_NAME[k]}</span><div class="bar"><div style="width:${Math.min(100, G.tStat(tid, k) * 7)}%"></div></div><b>${G.tStat(tid, k).toFixed(1)}</b></div>`).join('');
    h += ts.hired ? `<h4>Teaching (${classes.length})</h4>${classes.map(c => `<span class="chip">${D.DAY_SHORT[c.day]} ${fmtTime(c.start)} ${esc(c.name)}</span>`).join('') || '<p class="s">No classes yet. Open 🗓️ Classes to assign.</p>'}` : `<p class="s">Not on the faculty yet. Hire from 👩‍🏫 Teachers, or pull their card in the 🃏 Codex.</p>`;
    h += `<div style="margin-top:10px"><button class="btn ghost" id="back">◀ Faculty</button></div>`;
    sheetBody.innerHTML = h; $('back').onclick = openTeachers;
  });
}
// Show / season
function openShow() {
  openSheet(() => {
    const S = G.S; const se = D.SEASONS[S.season]; const r = G.showScore(); const d = r.def; const st = G.showStars(r.score, d.thr);
    let h = `<h2>${se.icon} ${se.name}</h2><p>${esc(se.blurb)}</p>
      <div class="row"><span style="font-size:24px">🎭</span><div class="grow"><div class="t">This week: ${esc(d.name)} <span class="s">· version ${d.i + 1} of ${d.n}</span></div><div class="s">${se.tiers.map((t, i) => i < d.i ? '✅ ' + esc(t.n) : i === d.i ? '👉 <b>' + esc(t.n) + '</b>' : '🔒 ' + esc(t.n)).join(' · ')}</div><div class="s">${d.next ? `Score ★★ (${d.thr}+) to master it and add <b>${esc(d.next.n)}</b> next week.` : `The full show! Score ★★ (${d.thr}+) to finish the season and start the next show.`}</div></div></div>
      <div class="statline" style="grid-template-columns:150px 1fr 40px"><span>🎭 Rehearsal</span><div class="bar"><div style="width:${S.reh}%"></div></div><b>${Math.round(S.reh)}%</b></div>
      <div class="statline" style="grid-template-columns:150px 1fr 40px"><span>🧥 Costumes</span><div class="bar"><div style="width:${S.cost}%"></div></div><b>${Math.round(S.cost)}%</b></div>
      <div class="statline" style="grid-template-columns:150px 1fr 40px"><span>🩰 Cast talent</span><div class="bar"><div style="width:${r.tal}%"></div></div><b>${r.tal}</b></div>
      <p class="s">Show Day is Saturday after classes: <b>${esc(se.show)}</b> in Studio A. Score now: <b>${r.score}/100</b> ${'★'.repeat(st)}${'☆'.repeat(3 - st)} (${Math.max(0, d.thr - 22)} = ★, ${d.thr} = ★★, ${d.thr + 18} = ★★★). Cast: ${r.cast.length} dancers (VBE Ensemble first; this version needs about ${r.need}). Roles: ${d.roles.map(esc).join(', ')}.</p>
      <p class="s">Raise rehearsal with Tuesday VBE rehearsals and rehearsal classes. Raise costumes with racks, the ribbon station, the costume maze, and sewing ribbons below.</p>
      <button class="btn alt" id="sew">🧵 Sew pointe ribbons (tap tap tap!)</button> ${S.showReady ? '<button class="btn" id="go">🎭 Raise the curtain!</button>' : ''}
      <h4>🚐 Community tour (2 per season)</h4><p class="s">Take a few dancers out to perform. Costs teacher energy, earns smiles and new families.</p>`;
    D.TOURS.forEach(t => { h += `<div class="row ${S.tours[t.id] ? 'off' : ''}"><div class="grow"><div class="t">${esc(t.name)}</div><div class="s">+${t.smiles} 😊 · ${t.regs} new famil${t.regs > 1 ? 'ies' : 'y'} · rehearsal +8%</div></div><button class="btn" data-tour="${t.id}" ${S.tours[t.id] || Object.keys(S.tours).length >= 2 || r.cast.length < 3 ? 'disabled' : ''}>${S.tours[t.id] ? 'Done ✓' : 'Go!'}</button></div>`; });
    sheetBody.innerHTML = h;
    $('sew').onclick = () => { if (G.sew()) { SND.play('pop'); rerender(); refreshHud(); } };
    const g = $('go'); if (g) g.onclick = () => { closeSheet(); startShow(); };
    bind('[data-tour]', b => { const res = G.tour(b.dataset.tour); if (res) { SND.play('fanfare'); toast(`🚐 ${res.teacher} took the dancers to ${res.name}! +${res.smiles} 😊`, 'good'); rerender(); } else toast('Need at least 3 dancers and a teacher with energy.', 'warn'); });
  });
}
function startShow() { closeSheet(); hidePop(); UI.overlay = true; window.VSH.open(G, UI, () => { refreshHud(); }); }
UI.startShow = startShow;
function openMaze() { if (!G.S.unlocked.storage) { toast('Unlock the Costume Storage first (🔒 in the back hall).', 'warn'); return; } closeSheet(); hidePop(); UI.overlay = true; window.VM.open(G, UI); }
UI.openMaze = openMaze;
UI.afterOverlay = () => { UI.overlay = false; refreshHud(); };
// Codex & packs
function cardHTML(tid, vid, owned, extra) {
  const t = D.TEACHER[tid], v = D.VARIANTS.find(x => x.id === vid), R = D.RARITY[v.r];
  return `<div class="card ${owned ? '' : 'lock'} ${extra || ''}" data-card="${tid}:${vid}" style="background:linear-gradient(160deg,${v.bg[0]},${v.bg[1]});border-color:${R.color}"><span class="bd">${v.badge}</span>${owned ? `<span class="cnt">×${owned}</span>` : ''}<img src="${t.img}" alt=""><b>${t.name}</b><span>${esc(D.CARD_TITLES[tid][v.r])}</span><span style="color:${R.color};font-weight:800">${R.name}</span><span class="pw">⚔ ${G.fmt(G.cardPower(tid, vid))}</span></div>`;
}
function openCodex() {
  if (!G.codexOpen()) { toast('🃏 The Teacher Card Codex opens at studio ★2 (collect 150 smiles).', 'warn'); return; }
  hidePop(); UI.overlay = true; const over = $('over'); over.classList.remove('hide');
  const render = () => {
    const S = G.S;
    let h = `<div class="ohud" style="z-index:3"><span>🃏 Faculty Codex · Studio Power <b style="color:#ffd34d">${G.fmt(G.studioPower())}</b> · ✨ ${S.glitter} · 💵 ${G.fmt(S.cash)}</span><button class="btn ghost" id="cxClose">Close</button></div><div class="codex">`;
    h += `<div class="packs">${D.PACKS.map(p => { const c = G.packCost(p.id); return `<div class="pack"><b>${p.id === 'basic' ? '🎁' : '💎'} ${p.name}</b>${p.cards} cards · ${p.odds}<br><button class="btn" data-pack="${p.id}" ${G.canPull(p.id) ? '' : 'disabled'} style="margin-top:4px">${c.cash ? '$' + G.fmt(c.cash) : '✨ ' + c.glitter + ' glitter'}</button></div>`; }).join('')}</div>`;
    h += `<p style="text-align:center;font-size:13px;opacity:.85;margin:0 0 10px">Duplicates level teachers up (Lv ${D.CARD_LV.slice(1, 6).join(', ')}... copies). A teacher's first card hires them for free! Earn glitter from shows, achievements, the maze and a daily sparkle.</p><div class="cgrid">`;
    D.TEACHERS.forEach(t => { h += `<div class="tname">${t.name}<small>Card Lv ${G.cardLv(t.id)} · ${G.cardCopies(t.id)} cards</small><small>Power ${G.fmt(G.tPower(t.id))}</small></div>`; D.VARIANTS.forEach(v => h += cardHTML(t.id, v.id, (S.cards[t.id] || {})[v.id] || 0)); });
    h += `</div></div>`;
    over.innerHTML = h;
    $('cxClose').onclick = () => { over.classList.add('hide'); over.innerHTML = ''; UI.afterOverlay(); };
    over.querySelectorAll('[data-pack]').forEach(b => b.onclick = () => { const out = G.pull(b.dataset.pack); if (out) reveal(out); });
  };
  const reveal = out => {
    const r = document.createElement('div'); r.className = 'reveal';
    r.innerHTML = out.map(o => cardHTML(o.tid, o.vid, (G.S.cards[o.tid] || {})[o.vid], o.r >= 4 ? 'glow-l' : o.r >= 3 ? 'glow-e' : o.r >= 2 ? 'glow-r' : '').replace('</div>', '') + `${o.hired ? '<span class="tag">JOINED THE FACULTY!</span>' : o.lvUp ? `<span class="tag" style="background:#2fbf63">LEVEL UP! Lv ${o.lv}</span>` : o.isNew ? '<span class="tag">NEW!</span>' : ''}</div>`).join('') + `<div style="width:100%;text-align:center"><button class="big" id="rvOk">Awesome!</button></div>`;
    over.appendChild(r);
    [...r.querySelectorAll('.card')].forEach((c, i) => setTimeout(() => { c.classList.add('in'); SND.play('card', out[i].r); }, 250 + i * 380));
    $('rvOk').onclick = () => { r.remove(); render(); };
  };
  render();
}
UI.openCodex = openCodex;
function openAch() {
  openSheet(() => { const S = G.S; let h = `<h2>🏆 Achievements (${Object.keys(S.ach).length}/${D.ACH.length})</h2><p class="s">Each one gives +2 glitter.</p><div class="grid2">`; D.ACH.forEach(a => h += `<div class="row ${S.ach[a.id] ? '' : 'off'}"><span style="font-size:26px">${S.ach[a.id] ? a.i : '🔒'}</span><div class="grow"><div class="t">${a.t}</div><div class="s">${a.d}</div></div></div>`); h += `</div><h4>🔓 Unlock path</h4>` + G.unlockPath().map(u => `<div class="row ${u.ok ? '' : 'off'}"><span style="font-size:20px">${u.i}</span><div class="grow"><div class="t">${esc(u.t)}</div><div class="s">${esc(u.need)}</div></div>${u.ok ? '<b style="color:#1e8a48">ready!</b>' : ''}</div>`).join('') + `<h4>📋 Goals</h4>`; D.GOALS.forEach((g, i) => h += `<div class="row ${i < S.goal ? '' : 'off'}"><span>${i < S.goal ? '✅' : i === S.goal ? '👉' : '⬜'}</span><div class="grow">${esc(g.t)}</div><b>+$${g.r}</b></div>`); sheetBody.innerHTML = h; });
}
function openSettings() {
  openSheet(() => { const S = G.S; sheetBody.innerHTML = `<h2>⚙️ Settings</h2>
    <div class="row"><div class="grow"><div class="t">Sound effects</div></div><button class="btn ${S.settings.mute ? 'ghost' : ''}" id="sMute">${S.settings.mute ? 'Off' : 'On'}</button></div>
    <div class="row"><div class="grow"><div class="t">Music box</div><div class="s">An original little waltz (no copyrighted music).</div></div><button class="btn ${S.settings.music ? '' : 'ghost'}" id="sMus">${S.settings.music ? 'On' : 'Off'}</button></div>
    <div class="row"><div class="grow"><div class="t">Start a brand-new studio</div><div class="s">Hold the button for 2 seconds. This erases this save.</div></div><button class="btn ghost" id="sReset">Hold to reset</button></div>
    <h4>About</h4><p class="s">A fun, made-for-Verity game about running Verity Ballet at 2173 W Main St, Suite A, Lowell, MI. Teachers are the real Verity faculty (photos from verityballet.com). Every student is a made-up character. Class names and the schedule are inspired by verityballet.com and branch out for fun. All prices are made-up, rounded game numbers. No ads, no timers, no real money.</p><p class="fine">Build ${esc(window.APP_BUILD || 'dev')}</p>`;
    $('sMute').onclick = () => { S.settings.mute = !S.settings.mute; SND.setMuted(S.settings.mute); G.save(); rerender(); };
    $('sMus').onclick = () => { S.settings.music = !S.settings.music; SND.setMusic(S.settings.music); SND.music(S.settings.music); G.save(); rerender(); };
    let ht = null; const rb = $('sReset');
    rb.onpointerdown = () => { rb.textContent = 'Keep holding...'; ht = setTimeout(() => { G.reset(); UI.dirty(); closeSheet(); toast('🏚️ A brand-new empty suite. Let\'s build Verity!', 'good'); }, 2000); };
    rb.onpointerup = rb.onpointerleave = () => { clearTimeout(ht); rb.textContent = 'Hold to reset'; };
  });
}
$('bBuild').onclick = () => { if (UI.buildMode) { closeSheet(); UI.buildMode = false; refreshHud(); return; } openBuild(); };
$('bClasses').onclick = openClasses; $('bDancers').onclick = openDancers; $('bTeachers').onclick = openTeachers;
$('bShow').onclick = () => G.S.showReady ? startShow() : openShow(); $('bMaze').onclick = openMaze; $('bCodex').onclick = openCodex; $('bAch').onclick = openAch; $('bSet').onclick = openSettings; $('clip').onclick = openAch;
UI.open = { build: openBuild, classes: openClasses, dancers: openDancers, teachers: openTeachers, show: openShow, ach: openAch, settings: openSettings, student: openStudent, teacher: openTeacher };

// ---------- goal pointer ----------
const GOAL_ITEM = { kiosk: 'kiosk1', barre: 'barreA1', glitter: 'sign', floorA: 'marleyA', floorLobby: 'floorLobby', couch: 'couch' };
function goalTarget() {
  const S = G.S; const g = D.GOALS[S.goal]; if (!g) return null;
  const it = id => { const i = D.ITEM[id]; return [i.x, i.y, 40]; };
  switch (g.id) {
    case 'kiosk': return it('kiosk1'); case 'barre': return it('barreA1'); case 'glitter': return it('sign');
    case 'floorA': return it('marleyA'); case 'floorLobby': return it('floorLobby');
    case 'studioB': { const r = D.ROOMS.studioB.r; return S.unlocked.studioB ? null : [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 30]; }
    case 'couch': { const r = D.ROOMS.lounge.r; return S.unlocked.lounge ? it('couch') : [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 30]; }
    case 'maze': { const r = D.ROOMS.storage.r; return S.unlocked.storage ? [D.MAZE_DOOR.x, D.MAZE_DOOR.y, 70] : [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 30]; }
    case 'enroll3': { const a = G.chars.find(c => c.type === 'app' && !c.path.length); return a ? [a.x, a.y, 60] : null; }
  }
  return null;
}

// ---------- render ----------
function groundColor(S) { const m = S.time; return m >= 20 * 60 ? '#6d6a78' : m >= 18 * 60 ? '#b9aea6' : '#d8cfc0'; }
function skyColor(S) { const m = S.time; if (m >= 20 * 60) return ['#1b1f4a', '#3a2c6a']; if (m >= 18 * 60) return ['#f39a7a', '#7b5aa8']; return ['#bfe6f7', '#e8f5ff']; }
let last = performance.now(), hudT = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const S = G.S;
  if (sizeStale()) resize();
  if (S && UI.started) {
    if (!UI.overlay) G.tick(dt);
    if (S.showReady && S.showWait > 30 && !UI.overlay) startShow();
    hudT += dt; if (hudT > 0.25) { hudT = 0; refreshHud(); if (!sheetWrap.classList.contains('hide') && sheetRender && (G.realT % 2) < 0.26) { /* live refresh for schedule/roster */ if (sheetRender === null) { } } }
    draw(S, now / 1000);
  }
  requestAnimationFrame(frame);
}
function draw(S, t) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = groundColor(S); ctx.fillRect(0, 0, W, H);
  if (cacheDirty || !cache) buildCache();
  const z = UI.cam.z;
  ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * UI.cam.x, dpr * UI.cam.y);
  ctx.drawImage(cache, WB.x0, WB.y0, WB.x1 - WB.x0, WB.y1 - WB.y0);
  A.drawDecor(ctx, S, G, t);
  // empty spots: faint floor ring here; the big tappable marker is drawn in screen space at the end
  const marks = []; spotMarks = marks;
  { // outside Build mode only a few spots glow (the goal's spot + the cheapest ones), so the floor never turns into a sea of buttons
    const empt = D.ITEMS.filter(it => S.unlocked[it.room] && !G.tier(it.id)); const gi = GOAL_ITEM[(D.GOALS[S.goal] || {}).id];
    const cheap = empt.slice().sort((a, b) => G.costOf(a.id).cash - G.costOf(b.id).cash); const show = new Set(cheap.filter(it => G.canBuild(it.id)).slice(0, 3).map(i => i.id)); if (!show.size) cheap.slice(0, 2).forEach(i => show.add(i.id)); if (gi) show.add(gi);
    for (const it of empt) { const can = G.canBuild(it.id); if (UI.buildMode || show.has(it.id) || UI.sel === it.id) { A.drawSpotRing(ctx, it, t, can); marks.push({ it, can, kind: 'new', wx: it.x, wy: it.y }); } } }
  // maze door (glows)
  if (S.unlocked.storage) { const MD = D.MAZE_DOOR; const at = MD.axis === 'w' ? [MD.c, MD.a] : [MD.a, MD.c]; ctx.fillStyle = `hsl(${(t * 60) % 360},70%,60%)`; A.wallRect(ctx, MD.axis, MD.c, MD.a - 0.45, MD.a + 0.45, 0, 54, ctx.fillStyle, '#3b2346'); A.emoji(ctx, '❓', at[0], at[1], 62 + Math.sin(t * 3) * 3, 16); ctx.fillStyle = '#fff'; ctx.font = 'bold 9px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; const p = A.iso(at[0], at[1], 28); ctx.fillText('DO NOT', p[0], p[1] - 4); ctx.fillText('ENTER?', p[0], p[1] + 6); }
  // sorted items + characters
  const list = [];
  for (const it of D.ITEMS) { const tier = G.tier(it.id); if (!tier || !S.unlocked[it.room] || it.art === 'floor') continue; list.push({ d: it.wall && it.room !== 'out' ? -1e4 + A.depth(it.x, it.y) : A.depth(it.x, it.y) + (it.art === 'lights' ? 2000 : 0), it, tier }); }
  for (const c of G.chars) if (!c.hidden) list.push({ d: A.depth(c.x, c.y) + 1, c });
  list.sort((a, b) => a.d - b.d);
  for (const e of list) {
    if (e.it) {
      const popfx = G.fx.find(f => f.k === 'pop' && f.id === e.it.id);
      if (popfx) { const k = popfx.t / popfx.life; const s = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.35 - (1 - k) * 0.25 * (k < 0.3 ? 1 : 0) : 1; const [px, py] = A.iso(e.it.x, e.it.y, 0); ctx.save(); ctx.translate(px, py); ctx.scale(s, s); ctx.translate(-px, -py); A.drawItem(ctx, e.it, e.tier, G, t, S); ctx.restore(); }
      else A.drawItem(ctx, e.it, e.tier, G, t, S);
      if (UI.buildMode || UI.sel === e.it.id) { A.drawTierPips(ctx, e.it, e.tier); if (G.canBuild(e.it.id) && e.it.art !== 'floor') marks.push({ it: e.it, can: true, kind: 'up', wx: e.it.x, wy: e.it.y }); }
    } else { // dancers near an open spot fade so they never hide it
      const near = marks.some(m => Math.abs(m.wx - e.c.x) < 1.1 && Math.abs(m.wy - e.c.y) < 1.1);
      if (near) { ctx.save(); ctx.globalAlpha = 0.4; A.drawChar(ctx, e.c, t, S); ctx.restore(); } else A.drawChar(ctx, e.c, t, S); }
  }
  // locked rooms
  for (const r in D.LOCKS) if (!S.unlocked[r]) A.drawLock(ctx, r, S, G, t, S.cash >= D.LOCKS[r].cost && G.stars() >= D.LOCKS[r].stars);
  // room labels (small)
  if (z > 0.7) { ctx.font = '600 10px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(59,35,70,.55)'; Object.entries(D.LABELS).map(([r, p]) => [r, p[0], p[1]]).forEach(([r, x, y]) => { if (!S.unlocked[r]) return; const p = A.iso(x, y, 0); ctx.fillText(D.ROOMS[r].name, p[0], p[1]); }); }
  // fx
  for (const f of G.fx) {
    const k = f.t / f.life;
    if (f.k === 'txt') { const [sx, sy] = A.iso(f.x, f.y, 30 + k * 40); ctx.globalAlpha = 1 - k; ctx.font = `800 ${f.small ? 11 : 14}px "Baloo 2",sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.strokeText(f.s, sx, sy); ctx.fillStyle = f.c; ctx.fillText(f.s, sx, sy); ctx.globalAlpha = 1; }
    if (f.k === 'spark') { const [sx, sy] = A.iso(f.x + f.vx * k, f.y + f.vy * k, f.h + k * 30 - k * k * 40); ctx.globalAlpha = 1 - k; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(sx, sy, 3, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  }
  for (const c of G.chars) A.drawBubble(ctx, c, z);
  // goal arrow
  const gt = goalTarget(); if (gt) { const [sx, sy] = A.iso(gt[0], gt[1], gt[2] + 18 + Math.abs(Math.sin(t * 4)) * 10); ctx.font = '22px "Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👇', sx, sy); }
  // night tint
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (S.time >= 19 * 60) { ctx.fillStyle = 'rgba(30,20,80,.12)'; ctx.fillRect(0, 0, W, H); }
  // floor upgrades (whole-room items) get a marker at the room's label spot in build mode
  if (UI.buildMode) for (const it of D.ITEMS) if (it.art === 'floor' && S.unlocked[it.room] && G.tier(it.id) && G.canBuild(it.id)) marks.push({ it, can: true, kind: 'up', wx: it.x, wy: it.y });
  // big screen-space spot markers, always on top of characters (radius 22 CSS px = 44pt target)
  const ms = Math.max(0.6, Math.min(1, z / 1.3));
  for (const m of marks) { const [sx, sy] = toScreen(m.wx, m.wy, 10); m.x = sx; m.y = sy - 18 * ms; m.hit = 30 * ms + 4; if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) continue; ctx.save(); ctx.translate(m.x, m.y); ctx.scale(ms, ms); A.drawSpotMark(ctx, 0, 0, m.kind, m.can, t, G.costOf(m.it.id), G); ctx.restore(); }
  for (const r in D.LOCKS) if (!S.unlocked[r]) { const R = D.ROOMS[r].r; const [sx, sy] = toScreen((R[0] + R[2]) / 2, (R[1] + R[3]) / 2, 0); marks.push({ lock: r, x: sx, y: sy, hit: 44 }); }
}
UI.draw = () => draw(G.S, performance.now() / 1000);
UI.zoomBy = f => zoomAt(W / 2, H / 2, UI.cam.z * f);
$('zIn').onclick = () => UI.zoomBy(1.25); $('zOut').onclick = () => UI.zoomBy(0.8); $('zFit').onclick = () => fitCam();

// ---------- boot ----------
function start() {
  SND.unlock();
  $('title').classList.add('hide'); UI.started = true;
  SND.setMuted(G.S.settings.mute); SND.setMusic(G.S.settings.music); SND.music(true);
  const off = UI.offline; if (off) { toast(`💤 While you were away (${Math.round(off.away / 60)} min), tuition autopay brought in $${G.fmt(off.earned)}!`, 'good'); UI.offline = null; }
  if (!G.S.started) { G.S.started = true; toast('Welcome to Verity Ballet! Build a check-in kiosk to get started. 👇', 'goal'); G.save(); }
  refreshHud();
}
function boot() {
  resize(); A.loadImages();
  const had = G.load(); if (!had) G.newGame(); else UI.offline = G.offline();
  $('play').textContent = had ? 'Continue' : 'Play';
  $('buildv').textContent = 'Build ' + (window.APP_BUILD || 'dev');
  fitCam(); clampCam(); UI.dirty(); refreshHud();
  $('play').onclick = start;
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); });
  window.addEventListener('pagehide', () => G.save());
  requestAnimationFrame(frame);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
}
UI.start = start;
boot();
})();
