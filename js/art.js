/* Verity Ballet Studio Tycoon — isometric art, all drawn in code */
(function () {
const D = window.VD;
const A = {};
// portrait dimetric projection: the long axis (x, rear -> storefront) runs DOWN the screen,
// y (right neighbor wall -> left neighbor wall) runs right -> left. Vectors are px per tile at zoom 1.
const PJ = (window.VL && window.VL.PROJ) || { x: [8, 24], y: [-30, 10] };
const PXx = PJ.x[0], PXy = PJ.x[1], PYx = PJ.y[0], PYy = PJ.y[1];
const TW = 64, TH = 32;
A.TW = TW; A.TH = TH; A.PJ = PJ;
A.iso = (gx, gy, h) => [gx * PXx + gy * PYx, gx * PXy + gy * PYy - (h || 0)];
A.depth = (gx, gy) => gx * PXy + gy * PYy; // screen-down depth used for painter's sort
const shade = (hex, f) => { let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); const n = parseInt(c, 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } return `rgb(${r | 0},${g | 0},${b | 0})`; };
A.shade = shade;
function poly(ctx, pts, fill, stroke, lw) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); } }
A.poly = poly;
const P = A.iso;
function box(ctx, gx, gy, w, d, h, col, z0) {
  z0 = z0 || 0; const x0 = gx - w / 2, x1 = gx + w / 2, y0 = gy - d / 2, y1 = gy + d / 2;
  poly(ctx, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], shade(col, -0.18));
  poly(ctx, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x1, y0, z0 + h)], shade(col, -0.32));
  poly(ctx, [P(x0, y0, z0 + h), P(x1, y0, z0 + h), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], col, 'rgba(0,0,0,.12)', 0.6);
}
A.box = box;
function cyl(ctx, gx, gy, r, h, col, z0) {
  z0 = z0 || 0; const [x, y] = P(gx, gy, z0); const rx = r * 30, ry = r * 13;
  ctx.fillStyle = shade(col, -0.2); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, y - h); ctx.ellipse(x, y - h, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y - h, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
A.cyl = cyl;
function emoji(ctx, e, gx, gy, h, size) { const [x, y] = P(gx, gy, h); ctx.font = `${size}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y); }
A.emoji = emoji;
function wallRect(ctx, axis, c, a0, a1, h0, h1, fill, stroke) { // axis 'n' = plane y=c spanning x a0..a1; 'w' = plane x=c spanning y a0..a1
  const pts = axis === 'n' ? [P(a0, c, h0), P(a1, c, h0), P(a1, c, h1), P(a0, c, h1)] : [P(c, a0, h0), P(c, a1, h0), P(c, a1, h1), P(c, a0, h1)];
  poly(ctx, pts, fill, stroke, 1.2);
}
A.wallRect = wallRect;
function flower(ctx, x, y, r, col) { ctx.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, r * 0.7, r * 0.55, a, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(x, y, r * 0.5, 0, 7); ctx.fill(); }

// ---------- painting onto a wall plane (sign, mural, decals): local px box -> wall ----------
// 'w' plane x=c is read from +x (the street side / camera): local left = high y. 'n' plane y=c: local left = low x.
function onWall(ctx, axis, c, a0, a1, h0, h1, W, H, fn) {
  ctx.save();
  if (axis === 'w') { const o = P(c, a1, h1), e = P(c, a0, h1); ctx.transform((e[0] - o[0]) / W, (e[1] - o[1]) / W, 0, (h1 - h0) / H, o[0], o[1]); }
  else { const o = P(a0, c, h1), e = P(a1, c, h1); ctx.transform((e[0] - o[0]) / W, (e[1] - o[1]) / W, 0, (h1 - h0) / H, o[0], o[1]); }
  fn(ctx, W, H); ctx.restore();
}
A.onWall = onWall;
// simple dancer silhouettes (no likeness): poses for the sign and window decals
function dancer(ctx, x, y, s, pose, col) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 2.4;
  const ln = (pts) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); };
  if (pose === 'leap') { ctx.beginPath(); ctx.arc(2, -16, 2.6, 0, 7); ctx.fill(); ln([[1, -13], [-1, -4]]); ln([[-1, -4], [-12, -6], [-17, -3]]); ln([[-1, -4], [9, -1], [15, -6]]); ln([[0, -11], [-8, -17], [-12, -20]]); ln([[0, -11], [8, -16], [13, -19]]); }
  else if (pose === 'arabesque') { ctx.beginPath(); ctx.arc(-3, -18, 2.6, 0, 7); ctx.fill(); ln([[-2, -15], [0, -7]]); ln([[0, -7], [0, 4]]); ln([[0, -7], [12, -10], [17, -12]]); ln([[-1, -13], [-10, -15]]); ln([[-1, -13], [6, -19], [10, -22]]); }
  else { ctx.beginPath(); ctx.arc(-4, -12, 2.6, 0, 7); ctx.fill(); ln([[-3, -9], [0, -2]]); ln([[0, -2], [8, -2], [9, 4]]); ln([[0, -2], [-6, 3], [-12, 4]]); ln([[-2, -7], [-9, -14], [-11, -19]]); ln([[-2, -7], [5, -10]]); }
  ctx.restore();
}
A.dancer = dancer;
const imgCache = {};
function offscreen(key, W, H, fn) { if (imgCache[key]) return imgCache[key]; const c = document.createElement('canvas'); c.width = W; c.height = H; fn(c.getContext('2d'), W, H); imgCache[key] = c; return c; }

// ---------- static layer: ground, front strip, floors, walls (all from window.VL) ----------
A.drawStatic = function (ctx, S, G) {
  const L = window.VL, F = L.FRONT, WL = L.WALL;
  const rect = (r, fill, stroke) => poly(ctx, [P(r[0], r[1]), P(r[2], r[1]), P(r[2], r[3]), P(r[0], r[3])], fill, stroke);
  // neighbors (existing tenant spaces) along both long walls
  F.neighbors.forEach(r => { rect(r, '#d8cfc0'); for (let x = r[0] + 1; x < r[2]; x += 1.2) { const a = P(x, r[1]), b = P(x + 1, r[3]); ctx.strokeStyle = 'rgba(0,0,0,.06)'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } });
  { const lb = F.neighbors[0]; const p = P((lb[0] + lb[2]) / 2, (lb[1] + lb[3]) / 2); ctx.fillStyle = 'rgba(80,70,60,.45)'; ctx.font = '600 10px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('existing tenant space', p[0], p[1] + 3); }
  // front strip: covered walkway, sidewalk (+hopscotch), parking lot, W Main St
  const yA = F.neighbors[1][1], yB = F.neighbors[0][3];
  rect([F.walkway[0], yA, F.walkway[1], yB], '#dcd6cc', 'rgba(0,0,0,.08)');
  rect([F.sidewalk[0], yA, F.sidewalk[1], yB], '#e9e4da', 'rgba(0,0,0,.08)');
  for (let y = yA + 1; y < yB; y += 1.5) { const a = P(F.sidewalk[0], y), b = P(F.sidewalk[1], y); ctx.strokeStyle = 'rgba(0,0,0,.07)'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  { const [hx, hy] = F.hopscotch; const cols = ['#ff9ecb', '#7fd0ff', '#ffe07f', '#9be38f', '#c9a0ff']; for (let i = 0; i < 6; i++) { const yy = hy + i * 0.5, w = (i % 3 === 1) ? 0.5 : 0.25; poly(ctx, [P(hx + 0.35 - w, yy), P(hx + 0.35 + w, yy), P(hx + 0.35 + w, yy + 0.45), P(hx + 0.35 - w, yy + 0.45)], null, cols[i % 5], 1.6); } }
  rect([F.lot[0], yA, F.lot[1], yB], '#7d828c');
  for (let y = yA; y <= yB; y += F.stalls.step) { const a = P(F.stalls.x0, y), b = P(F.stalls.x1, y); ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  rect([F.street[0], yA, F.street[1], yB], '#5f646e');
  const mid = (F.street[0] + F.street[1]) / 2; for (let y = yA; y < yB; y += 1.4) poly(ctx, [P(mid - 0.06, y), P(mid + 0.06, y), P(mid + 0.06, y + 0.7), P(mid - 0.06, y + 0.7)], '#f3e27a');
  for (let i = 0; i < 6; i++) { const y = F.crosswalk[0] + i * (F.crosswalk[1] - F.crosswalk[0]) / 6; poly(ctx, [P(F.street[0] + 0.1, y), P(F.street[1] - 0.1, y), P(F.street[1] - 0.1, y + 0.14), P(F.street[0] + 0.1, y + 0.14)], '#f4f4f4'); }
  { const p = P(F.street[1] - 0.5, (yA + yB) / 2 + 3); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = 'bold 12px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('W MAIN ST', p[0], p[1]); }
  // floors
  const sealed = '#c9c3b8';
  D.ROOM_ORDER.forEach(k => {
    if (k === 'out') return; const R = D.ROOMS[k];
    [R.r].concat(R.more || []).forEach(([x0, y0, x1, y1]) => {
      // tiered, upgradeable floors: studios (bare concrete -> Marley -> sprung -> show floor -> fancy -> stage),
      // lobby + hall (sealed concrete -> wood-look plank -> oak -> herringbone/tile -> runner -> marble)
      const FT = { studioA: 'marleyA', studioB: 'marleyB', lobby: 'floorLobby', hall: 'floorHall' }[k];
      const ft = FT ? G.tier(FT) : 0; const studio = k === 'studioA' || k === 'studioB';
      let col = sealed;
      if (R.floor === 'wood') col = '#dcbb8c';
      if (R.floor === 'tile') col = '#eef4f4';
      if (studio) col = ['#bdb7ad', k === 'studioB' ? '#cfcac0' : '#8e9096', '#7d8088', '#2f3038', '#26262e', '#b8834e'][ft];
      if (!studio && FT) col = ['#c9c3b8', '#d9c3a0', '#c99a62', '#b9844c', '#b9844c', '#f1ece4'][ft];
      if (k === 'lounge' && G.tier('couch') >= 3) col = '#c89ad8';
      if (k === 'storage') col = '#a99cbc';
      poly(ctx, [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], col);
      ctx.save(); ctx.beginPath(); [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)].forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.clip();
      ctx.lineWidth = 1;
      const line = (a, b) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
      const speck = (n, c) => { ctx.fillStyle = c; for (let i = 0; i < n; i++) { const p = P(x0 + ((i * 37) % 997) / 997 * (x1 - x0), y0 + ((i * 53) % 991) / 991 * (y1 - y0)); ctx.fillRect(p[0], p[1], 1.5, 1.5); } };
      if (R.floor === 'wood') { ctx.strokeStyle = 'rgba(120,80,40,.18)'; for (let y = y0; y <= y1; y += 0.34) line(P(x0, y), P(x1, y)); }
      if (R.floor === 'tile') { ctx.strokeStyle = 'rgba(60,120,120,.25)'; for (let x = x0; x <= x1; x += 0.5) line(P(x, y0), P(x, y1)); for (let y = y0; y <= y1; y += 0.5) line(P(x0, y), P(x1, y)); }
      if ((FT && ft === 0) || (!FT && R.floor === 'concrete' && k !== 'storage')) { speck(studio ? 260 : 120, 'rgba(0,0,0,.07)'); if (studio) { ctx.strokeStyle = 'rgba(0,0,0,.12)'; for (let x = x0 + 4; x < x1; x += 4) line(P(x, y0), P(x, y1)); ctx.strokeStyle = 'rgba(60,50,40,.18)'; line(P(x0 + 2, y0 + 1), P(x0 + 4.5, y0 + 2.2)); line(P(x0 + 4.5, y0 + 2.2), P(x0 + 5.2, y0 + 4)); } }
      if (studio && ft >= 1) {
        ctx.strokeStyle = ft >= 3 ? 'rgba(255,255,255,.08)' : 'rgba(30,30,40,.35)'; for (let y = 1.25; y < y1; y += 1.25) if (y > y0) line(P(x0, y), P(x1, y));
        if (k === 'studioB' && ft === 1) { speck(420, 'rgba(80,80,80,.2)'); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.5; for (let x = x0 + 2; x < x1; x += 2) line(P(x, y0), P(x, y1)); ctx.lineWidth = 1; }
        if (ft >= 2) { ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(-4000, -4000, 9000, 9000); } // sprung: a soft sheen
        if (ft >= 4 && ft < 5) { ctx.strokeStyle = '#e8c15a'; ctx.lineWidth = 3; poly(ctx, [P(x0 + 0.5, y0 + 0.5), P(x1 - 0.5, y0 + 0.5), P(x1 - 0.5, y1 - 0.5), P(x0 + 0.5, y1 - 0.5)], null, '#e8c15a', 3); ctx.lineWidth = 1; }
        if (ft >= 5) { ctx.strokeStyle = 'rgba(90,50,20,.35)'; for (let y = y0; y <= y1; y += 0.4) line(P(x0, y), P(x1, y)); ctx.fillStyle = 'rgba(255,245,200,.35)'; for (let i = 0; i < 4; i++) { const p = P(x0 + 2 + i * (x1 - x0 - 4) / 3, (y0 + y1) / 2); ctx.beginPath(); ctx.ellipse(p[0], p[1], 46, 22, 0, 0, 7); ctx.fill(); } }
      }
      if (!studio && FT && ft >= 1) {
        if (ft <= 2) { ctx.strokeStyle = ft === 1 ? 'rgba(120,80,40,.22)' : 'rgba(90,55,25,.3)'; for (let y = y0; y <= y1; y += 0.34) line(P(x0, y), P(x1, y)); for (let y = y0, j = 0; y < y1; y += 0.34, j++) for (let x = x0 + (j % 3) * 0.7; x < x1; x += 2.1) line(P(x, y), P(x, y + 0.34)); }
        if (ft === 3 && k === 'hall') { for (let x = Math.floor(x0); x < x1; x++) for (let y = Math.floor(y0); y < y1; y++) poly(ctx, [P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], (x + y) % 2 ? '#f4f0e8' : '#3b3540'); }
        else if (ft >= 3 && ft <= 4) { ctx.strokeStyle = 'rgba(80,45,15,.35)'; for (let x = x0; x < x1; x += 0.6) for (let y = y0; y < y1; y += 0.6) { line(P(x, y), P(x + 0.3, y + 0.3)); line(P(x + 0.3, y + 0.3), P(x, y + 0.6)); } }
        if (ft === 4) { const ym = k === 'hall' ? (y0 + y1) / 2 : 11.5; poly(ctx, [P(x0, ym - 0.6), P(x1, ym - 0.6), P(x1, ym + 0.6), P(x0, ym + 0.6)], 'rgba(110,52,200,.75)', '#ffcf3a', 1.5); }
        if (ft >= 5) { ctx.strokeStyle = 'rgba(150,140,130,.3)'; for (let i = 0; i < 30; i++) { const a = P(x0 + (i * 1.7) % (x1 - x0), y0 + (i * 0.9) % (y1 - y0)); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(a[0] + 10, a[1] + 4, a[0] + 22, a[1] - 3); ctx.stroke(); } ctx.strokeStyle = '#d8b04a'; ctx.lineWidth = 1.5; for (let x = x0; x <= x1; x += 2) line(P(x, y0), P(x, y1)); for (let y = y0; y <= y1; y += 2) line(P(x0, y), P(x1, y)); }
      }
      if (k === 'storage') { for (let x = Math.floor(x0); x < x1; x++) for (let y = Math.floor(y0); y < y1; y++) if ((x + y) % 2 === 0) poly(ctx, [P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], 'rgba(255,255,255,.1)'); }
      ctx.restore();
    });
  });
  // walls
  const H = h => h === 'tall' ? WL.tall : h === 'near' ? WL.near : h === 'low' ? WL.low : h;
  const wallSeg = (w) => { const h = H(w.h), col = (D.ROOMS[w.col] || {}).wall || '#f4f2ee'; ctx.save(); if (w.alpha) ctx.globalAlpha = w.alpha; wallRect(ctx, w.axis, w.c, w.a0, w.a1, 0, h, w.axis === 'n' ? col : shade(col, -0.12)); const t = w.axis === 'n' ? [P(w.a0, w.c, h), P(w.a1, w.c, h), P(w.a1, w.c - 0.12, h), P(w.a0, w.c - 0.12, h)] : [P(w.c, w.a0, h), P(w.c, w.a1, h), P(w.c - 0.12, w.a1, h), P(w.c - 0.12, w.a0, h)]; poly(ctx, t, '#d7b98a'); ctx.restore(); };
  L.WALLS.forEach(wallSeg);
  // black open ceiling hint (truss strip) + round silver duct + LED strip on the tall walls
  L.TRUSS.forEach(t => wallRect(ctx, t.axis, t.c, t.a0, t.a1, WL.tall - 12, WL.tall, '#2b2b30'));
  L.DUCT.forEach(([x0, y0, x1, y1]) => { ctx.strokeStyle = '#b9bec7'; ctx.lineWidth = 7; ctx.beginPath(); const a = P(x0, y0, WL.tall - 6), b = P(x1, y1, WL.tall - 6); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.strokeStyle = '#fffbe6'; ctx.lineWidth = 1.5; const c = P(x0, y0, WL.tall - 13), d = P(x1, y1, WL.tall - 13); ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.stroke(); });
  // pine rail
  L.RAIL.forEach(r => { ctx.strokeStyle = '#c89a5c'; ctx.lineWidth = 3; const a = r.axis === 'n' ? P(r.a0, r.c, r.h) : P(r.c, r.a0, r.h), b = r.axis === 'n' ? P(r.a1, r.c, r.h) : P(r.c, r.a1, r.h); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
  // viewing windows (pine framed)
  L.WINDOWS.forEach(({ axis, c, a0, a1 }) => { wallRect(ctx, axis, c, a0, a1, WL.low, 46, 'rgba(190,225,240,.35)', '#c89a5c'); for (let s = a0 + 1.2; s < a1; s += 1.4) { const p0 = axis === 'n' ? P(s, c, WL.low) : P(c, s, WL.low), p1 = axis === 'n' ? P(s, c, 46) : P(c, s, 46); ctx.strokeStyle = '#c89a5c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); } const t0 = axis === 'n' ? P(a0, c, 46) : P(c, a0, 46), t1 = axis === 'n' ? P(a1, c, 46) : P(c, a1, 46); ctx.strokeStyle = '#c89a5c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(t0[0], t0[1]); ctx.lineTo(t1[0], t1[1]); ctx.stroke(); });
  // doors (pine)
  L.DOORS.forEach(d => { wallRect(ctx, d.axis, d.c, d.a - 0.4, d.a + 0.4, 0, d.tall ? 52 : WL.low + 18, '#b98a55', '#8a6238'); if (d.exit) { const p = d.axis === 'n' ? P(d.a, d.c, 58) : P(d.c, d.a, 58); ctx.fillStyle = '#d22'; ctx.fillRect(p[0] - 8, p[1] - 4, 16, 7); ctx.fillStyle = '#fff'; ctx.font = 'bold 5px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('EXIT', p[0], p[1] + 1.5); } });
  // class lists + light switch taped up in Studio A between the window and the door
  L.TAPED.forEach(tp => { [-0.25, 0.25].forEach((o, i) => wallRect(ctx, tp.axis, tp.c, tp.a + o - 0.16, tp.a + o + 0.16, 24 + i * 2, 40 + i * 2, '#ffffff', '#bbb')); wallRect(ctx, tp.axis, tp.c, tp.a + 0.55, tp.a + 0.65, 28, 33, '#f4f4f4', '#999'); });
  // room number plates
  D.ROOM_ORDER.forEach(k => { const n = D.ROOM_NUM[k]; if (!n) return; const pl = (window.VL.PLATES || {})[k]; const R = D.ROOMS[k].r; const p = pl ? P(pl[0], pl[1], pl[2]) : P(R[0] + 0.45, R[1] + 0.25, 30); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p[0] - 13, p[1] - 8, 26, 14, 4) : ctx.rect(p[0] - 13, p[1] - 8, 26, 14); ctx.fill(); ctx.fillStyle = '#5b2a8c'; ctx.font = 'bold 9px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, p[0], p[1]); ctx.textBaseline = 'alphabetic'; });
  // storefront facade on W Main St (cream stucco, red band, dark-framed tinted glass, 2173 transom, brick edge)
  drawFacade(ctx);
  // parking-lot lamps
  F.lamps.forEach(([x, y]) => { const [sx, sy] = P(x, y); ctx.fillStyle = '#3b3f4a'; ctx.fillRect(sx - 1.5, sy - 70, 3, 70); ctx.fillStyle = '#ffe9a6'; ctx.beginPath(); ctx.arc(sx, sy - 72, 6, 0, 7); ctx.fill(); });
};
function drawFacade(ctx) {
  const F = window.VL.FRONT, x = F.x;
  // brick at the right edge (viewer's right = low y)
  wallRect(ctx, 'w', x, F.brick[0], F.brick[1], 0, F.red[1], '#a65a43', '#7a3e2e');
  ctx.save(); ctx.globalAlpha = 0.5;
  // stucco piers between panes + band above the glass
  wallRect(ctx, 'w', x, F.y0, F.y1, F.band[0], F.band[1], F.stucco, '#d8ccb4');
  ctx.globalAlpha = 0.85; wallRect(ctx, 'w', x, F.y0, F.y1, F.red[0], F.red[1], F.redCol); ctx.globalAlpha = 0.5;
  F.glass.forEach(([a0, a1]) => wallRect(ctx, 'w', x, a0, a1, 0, F.band[0], 'rgba(60,80,100,.35)', '#222'));
  ctx.restore();
  // glass doors + 2173 transom
  const [d0, d1] = F.door; wallRect(ctx, 'w', x, d0, d1, 0, 34, 'rgba(60,80,100,.4)', '#111'); wallRect(ctx, 'w', x, d0, d1, 34, F.band[0], 'rgba(40,50,60,.7)', '#111');
  onWall(ctx, 'w', x, d0, d1, 34, F.band[0], 100, 40, (c, W, H) => { c.fillStyle = '#fff'; c.font = 'bold 26px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(F.transom, W / 2, H / 2 + 2); });
  // small purple QR posters near the doors
  F.qr.forEach(a => wallRect(ctx, 'w', x, a - 0.2, a + 0.2, 10, 20, '#7b3fe4', '#4a1f8a'));
  // covered walkway: white soffit edge + white square column
  const [cx, cy] = F.column; box(ctx, cx, cy, 0.35, 0.35, F.red[1], '#f6f4ef');
  ctx.save(); ctx.globalAlpha = 0.35; poly(ctx, [P(x, F.y0 - 1.2, F.red[1]), P(F.walkway[1], F.y0 - 1.2, F.red[1]), P(F.walkway[1], F.y1 + 1.6, F.red[1]), P(x, F.y1 + 1.6, F.red[1])], '#ffffff'); ctx.restore();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; const s0 = P(F.walkway[1], F.y0 - 1.2, F.red[1]), s1 = P(F.walkway[1], F.y1 + 1.6, F.red[1]); ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s1[0], s1[1]); ctx.stroke();
}

// ---------- room decor drawn after static layer (season decor) ----------
A.drawDecor = function (ctx, S, G, t) {
  const se = D.SEASONS[S.season], DC = window.VL.DECOR;
  if (se.decor === 'nut' || se.decor === 'snow') {
    const g = DC.garland; for (let i = 0; i < g.n; i++) { const a = g.a0 + i * g.step; const p = g.axis === 'n' ? P(a, g.c, g.h + Math.sin(i) * 3) : P(g.c, a, g.h + Math.sin(i) * 3); ctx.fillStyle = ['#d33', '#2a2', '#fc3'][i % 3]; ctx.beginPath(); ctx.arc(p[0], p[1], 2.5, 0, 7); ctx.fill(); }
    const [x, y] = P(DC.tree[0], DC.tree[1], 0); ctx.fillStyle = '#2f8f4a'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x, y - 46 + k * 10); ctx.lineTo(x - 12 - k * 4, y - 20 + k * 10); ctx.lineTo(x + 12 + k * 4, y - 20 + k * 10); ctx.fill(); } ctx.fillStyle = '#ffd34d'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⭐', x, y - 46);
  }
  if (se.decor === 'sea') emoji(ctx, '🐠', DC.fish[0], DC.fish[1], DC.fish[2], 14);
  if (se.decor === 'sun') emoji(ctx, '🌻', DC.sunflower[0], DC.sunflower[1], DC.sunflower[2], 18);
};

// ---------- storefront sign + mural canvases (cached; drawn onto wall planes) ----------
function signCanvas(SG, tier) {
  return offscreen('sign' + Math.min(tier, 4), 900, 150, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, SG.bg[0]); g.addColorStop(0.5, SG.bg[1]); g.addColorStop(1, SG.bg[2]);
    c.fillStyle = '#1c0838'; c.fillRect(0, 0, W, H); c.fillStyle = g; c.fillRect(6, 6, W - 12, H - 12);
    // gold glitter
    const n = tier >= 4 ? 1400 : 800; for (let i = 0; i < n; i++) { const x = (i * 7919) % W, y = (i * 104729) % H; const r = ((i * 31) % 10) / 10; c.fillStyle = r > 0.7 ? 'rgba(255,236,160,.95)' : r > 0.35 ? 'rgba(242,201,76,.8)' : 'rgba(255,255,255,.55)'; c.fillRect(x, y, r > 0.85 ? 2.4 : 1.4, r > 0.85 ? 2.4 : 1.4); }
    // leaping dancer silhouettes
    if (SG.dancers) { dancer(c, 120, 112, 3.6, 'leap', '#ffffff'); dancer(c, 790, 118, 3.4, 'arabesque', '#ffffff'); }
    // white script 'Verity' + small caps 'BALLET'
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 6;
    c.font = 'italic 700 92px "Snell Roundhand","Segoe Script","Brush Script MT","Lucida Handwriting",cursive'; c.fillText(SG.script, W / 2, 92);
    c.shadowBlur = 0; c.font = '600 26px Georgia,"Times New Roman",serif'; const caps = SG.caps.split('').join(' '); c.fillText(caps, W / 2 + 4, 130);
    c.strokeStyle = 'rgba(242,201,76,.9)'; c.lineWidth = 3; c.strokeRect(3, 3, W - 6, H - 6);
  });
}
A.signCanvas = signCanvas;
function muralCanvas(M, tier) {
  const k = Math.min(tier, 4);
  return offscreen('mural' + k, 660, 300, (c, W, H) => {
    c.fillStyle = M.wall; c.fillRect(0, 0, W, H);
    const flower = (u, v, r, kind, col, halo) => { const x = u * W, y = v * H, R = r * H;
      if (halo) { const hg = c.createRadialGradient(x, y, R * 0.3, x, y, R * 2.1); hg.addColorStop(0, col + '55'); hg.addColorStop(1, col + '00'); c.fillStyle = hg; c.beginPath(); c.arc(x, y, R * 2.1, 0, 7); c.fill(); }
      c.fillStyle = '#5fa36a'; [[-1.3, 0.9], [1.2, 1.0]].forEach(([dx, dy]) => { c.beginPath(); c.ellipse(x + dx * R, y + dy * R, R * 0.7, R * 0.28, dx > 0 ? 0.5 : -0.5, 0, 7); c.fill(); });
      const petals = kind === 'daisy' ? 12 : kind === 'bell' ? 5 : kind === 'dahlia' ? 16 : kind === 'peony' ? 10 : 6;
      for (let ring = kind === 'dahlia' || kind === 'peony' ? 2 : 1; ring >= 1; ring--) for (let i = 0; i < petals; i++) { const a = i / petals * Math.PI * 2 + ring * 0.3; const rr = R * (ring === 2 ? 1 : 0.68); c.fillStyle = ring === 2 ? col : (kind === 'daisy' ? '#ffffff' : col); c.globalAlpha = ring === 2 ? 0.85 : 1; c.beginPath(); c.ellipse(x + Math.cos(a) * rr * 0.55, y + Math.sin(a) * rr * 0.55, rr * (kind === 'daisy' ? 0.5 : 0.48), rr * (kind === 'daisy' ? 0.16 : 0.3), a, 0, 7); c.fill(); }
      c.globalAlpha = 1; c.fillStyle = kind === 'anemone' ? '#2b2a4a' : '#f6c344'; c.beginPath(); c.arc(x, y, R * (kind === 'daisy' ? 0.2 : 0.24), 0, 7); c.fill(); };
    if (tier >= 3) M.flowers.forEach(f => flower(f[0], f[1], f[2], f[3], f[4], tier >= 4));
    if (tier >= 4) { for (let i = 0; i < 160; i++) { c.fillStyle = ['#f28db2', '#ff9a7a', '#7a6be0', '#2fb3b0', '#5fa36a'][i % 5]; c.globalAlpha = 0.55; c.beginPath(); c.arc((i * 7919) % W, (i * 104729) % H, 1 + (i % 3), 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = 'rgba(70,90,90,.6)'; c.font = 'italic 12px Georgia,serif'; c.textAlign = 'right'; c.fillText('~ artist', W - 18, H - 10); }
    // hand lettering
    const pencil = tier <= 1; const rows = M.lines.length + 1, lh = (H - 24) / rows;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    M.lines.forEach(([txt, style], i) => {
      const y = 18 + lh * (i + 0.5);
      c.font = style === 'caps' ? '800 38px "Baloo 2","Arial Black",sans-serif' : style === 'script' ? 'italic 700 36px "Segoe Script","Brush Script MT","Lucida Handwriting",cursive' : '600 22px Georgia,serif';
      if (pencil) { c.strokeStyle = 'rgba(90,90,90,.55)'; c.lineWidth = 1; c.strokeText(txt, W / 2, y); }
      else { c.lineWidth = 5; c.strokeStyle = 'rgba(47,140,135,.55)'; c.strokeText(txt, W / 2, y); c.fillStyle = '#ffffff'; c.fillText(txt, W / 2, y); }
    });
    // ribbon banner
    const ry = 18 + lh * (rows - 0.5), rw = 220;
    if (!pencil) { c.fillStyle = '#ffffff'; c.strokeStyle = 'rgba(47,140,135,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2 - rw / 2 - 18, ry - 14); c.lineTo(W / 2 + rw / 2 + 18, ry - 14); c.lineTo(W / 2 + rw / 2 + 4, ry); c.lineTo(W / 2 + rw / 2 + 18, ry + 14); c.lineTo(W / 2 - rw / 2 - 18, ry + 14); c.lineTo(W / 2 - rw / 2 - 4, ry); c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = pencil ? 'rgba(90,90,90,.6)' : '#2f8c87'; c.font = '700 20px Georgia,serif'; c.fillText(M.ref, W / 2, ry + 1);
  });
}
A.muralCanvas = muralCanvas;

// ---------- items ----------
const goldish = t => t >= 5 ? '#f2c94c' : t >= 4 ? '#e9c46a' : null;
A.drawItem = function (ctx, it, tier, G, t, S) {
  const x = it.x, y = it.y; const tm = t;
  const brk = (id) => G.broken(id);
  switch (it.art) {
    case 'sign': {
      const SG = window.VL.SIGN, fx = window.VL.FRONT.x + 0.02;
      if (brk('sign')) { // it fell off: lying on the walkway, tilted
        const [sx, sy] = P(fx + 0.8, (SG.y0 + SG.y1) / 2, 0); const img = signCanvas(SG, 3);
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.42); ctx.drawImage(img, -110, -20, 220, 37); ctx.restore(); ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💥', sx + 60, sy - 30); break;
      }
      if (tier <= 1) { onWall(ctx, 'w', fx, 3.0, 5.0, SG.h0, SG.h1 - 2, 200, 60, (c, W, H) => { c.fillStyle = '#c79a62'; c.fillRect(0, 0, W, H); c.fillStyle = '#4a2f12'; c.font = 'bold 30px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('verity ballet?', W / 2, H / 2); }); break; }
      if (tier === 2) { onWall(ctx, 'w', fx, SG.y0 + 1, SG.y1 - 1, SG.h0 + 2, SG.h1 - 2, 400, 70, (c, W, H) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.strokeStyle = '#7b3fe4'; c.lineWidth = 4; c.strokeRect(2, 2, W - 4, H - 4); c.fillStyle = '#7b3fe4'; c.font = 'bold 40px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Verity Ballet', W / 2, H / 2 + 2); }); break; }
      const img = signCanvas(SG, tier);
      onWall(ctx, 'w', fx, SG.y0, SG.y1, SG.h0, SG.h1, img.width, img.height, (c) => { c.drawImage(img, 0, 0); if (tier >= 4) { for (let i = 0; i < 26; i++) { const k = (i * 7 + Math.floor(tm * 5)) % 13; if (k > 3) continue; c.fillStyle = 'rgba(255,240,170,.95)'; const px = (i * 131) % img.width, py = (i * 61) % img.height; c.fillRect(px - 3, py - 0.6, 6, 1.2); c.fillRect(px - 0.6, py - 3, 1.2, 6); } } });
      if (tier >= 5) { const [sx, sy] = P(fx, (SG.y0 + SG.y1) / 2, SG.h1); ctx.strokeStyle = `rgba(255,240,150,${0.4 + 0.3 * Math.sin(tm * 3)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 30, sy - 120); ctx.moveTo(sx, sy); ctx.lineTo(sx + 30, sy - 120); ctx.stroke(); }
      break;
    }
    case 'decals': { // big white dancer decals on the Studio A glass: arabesque (left), leap (middle), lunge (right)
      const F = window.VL.FRONT; const n = Math.min(3, 1 + tier);
      F.decals.slice(3 - n).forEach((d, i) => { const bob = tier >= 4 ? Math.sin(tm * 2 + i) * 2 : 0;
        onWall(ctx, 'w', F.x + 0.03, d.y - 0.9, d.y + 0.9, 6 + bob, 38 + bob, 60, 60, (c, W, H) => { c.globalAlpha = tier === 1 ? 0.6 : 0.95; dancer(c, W / 2, H * 0.72, 1.55, d.pose, tier >= 3 ? '#fff6c8' : '#ffffff'); if (tier >= 5 && Math.floor(tm * 2) % 2) { c.font = '14px sans-serif'; c.fillText('👋', W * 0.75, H * 0.25); } }); });
      break;
    }
    case 'mural': { // 1 Peter 4:10 hand-lettered mural with watercolor flowers (Noah's photo)
      const M = window.VL.MURAL; const img = muralCanvas(M, tier);
      { // upright, camera-facing panel on the y=13 wall so the verse stays legible in portrait
        const [bx, by] = P((M.a0 + M.a1) / 2, M.c, 0); const w = 138, hh = w * img.height / img.width; const top = by - M.h0 - hh;
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(bx - w / 2 + 3, top + 3, w, hh);
        ctx.drawImage(img, bx - w / 2, top, w, hh); ctx.strokeStyle = '#c89a5c'; ctx.lineWidth = 1.5; ctx.strokeRect(bx - w / 2, top, w, hh);
        if (tier >= 5) { ctx.fillStyle = `rgba(255,220,150,${0.08 + 0.05 * Math.sin(tm)})`; ctx.fillRect(bx - w / 2, top, w, hh); } }
      if (tier >= 5 && Math.floor(tm * 2) % 3 === 0) emoji(ctx, '🌸', M.a0 + 0.5 + ((tm * 0.3) % 3), M.c - 0.3, 40 + Math.sin(tm * 2) * 10, 10);
      break;
    }
    case 'merch': { // wall-mounted clothes rail (hoodies, Ensemble jackets) + white wire shelf (totes, sunflower)
      const a0 = x - 0.7, a1 = x + 0.7, c = y + 0.2;
      const rail = (h) => { const p = P(a0, c, h), q = P(a1, c, h); ctx.strokeStyle = '#777'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); };
      if (tier === 1) { box(ctx, x, y, 0.5, 0.35, 8, '#c89a5c'); emoji(ctx, '👕', x, y, 14, 10); break; }
      rail(48); const n = Math.min(7, 2 + tier);
      for (let i = 0; i < n; i++) { const hx = a0 + 0.12 + i * (a1 - a0 - 0.24) / Math.max(1, n - 1); const top = P(hx, c - 0.02, 47); const col = tier >= 3 && i % 3 === 2 ? '#222' : i % 2 ? '#2b1d3a' : '#5b2a8c'; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(top[0] - 4, top[1] + 2); ctx.lineTo(top[0] + 4, top[1] + 2); ctx.lineTo(top[0] + 5, top[1] + 18); ctx.lineTo(top[0] - 5, top[1] + 18); ctx.closePath(); ctx.fill(); if (col === '#5b2a8c') { ctx.fillStyle = '#ffb3d9'; ctx.fillRect(top[0] - 1.5, top[1] + 7, 3, 3); } }
      if (tier >= 4) { const p = P(a0, c, 18), q = P(a1, c, 18); ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); emoji(ctx, '🌻', a1 - 0.2, c - 0.05, 28, 12); emoji(ctx, '👜', a0 + 0.35, c - 0.05, 24, 10); emoji(ctx, '🩰', x, c - 0.05, 23, 9); }
      if (tier >= 5) { const [sx, sy] = P(x, c, 60); ctx.fillStyle = 'rgba(255,240,180,.25)'; ctx.beginPath(); ctx.moveTo(sx, sy - 20); ctx.lineTo(sx - 30, sy + 40); ctx.lineTo(sx + 30, sy + 40); ctx.fill(); }
      break;
    }
    case 'kiosk': {
      if (tier === 1) { box(ctx, x, y, 0.3, 0.3, 14, '#b98a55'); box(ctx, x, y, 0.28, 0.06, 10, '#fff', 14); break; }
      box(ctx, x, y, 0.32, 0.32, 22, tier >= 4 ? '#f3e9ff' : '#e7e7ea');
      const [sx, sy] = P(x, y, 34); const gl = brk('kiosk') && Math.floor(tm * 6) % 2;
      ctx.fillStyle = '#222'; ctx.fillRect(sx - 10, sy - 9, 20, 15);
      ctx.fillStyle = gl ? '#ff3b6b' : tier >= 5 ? `hsl(${(tm * 80) % 360},80%,65%)` : tier >= 3 ? '#7fd9ff' : '#b9e6ff'; ctx.fillRect(sx - 8, sy - 7, 16, 11);
      ctx.fillStyle = '#5b2a8c'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(gl ? '¿?!' : 'CHECK IN', sx, sy - 1);
      if (tier >= 4) emoji(ctx, '🎀', x, y, 46, 12);
      break;
    }
    case 'chairs': {
      const n = tier <= 1 ? 1 : 3 + tier; const len = it.len;
      for (let i = 0; i < n; i++) { const yy = y - len / 2 + (i + 0.5) * len / n; const cx = it.axis === 'y' ? x : x - len / 2 + (i + 0.5) * len / n, cy = it.axis === 'y' ? yy : y;
        const col = tier === 1 ? '#a0a0a0' : tier >= 5 ? '#7b3fe4' : (it.color === '#2fb3b0' ? (i % 2 ? '#2fb3b0' : '#4cc7c2') : it.color);
        box(ctx, cx, cy, 0.34, 0.34, 9, col); if (tier >= 4) box(ctx, cx, cy, 0.3, 0.3, 2, '#ff9ecb', 9);
        if (it.axis === 'x') box(ctx, cx, cy + 0.17, 0.34, 0.06, 10, col, 9); // backs toward +y (white chairs on the wall, teal chairs facing the window)
        else if (it.color !== '#2fb3b0') box(ctx, cx - 0.17, cy, 0.06, 0.34, 10, col, 9); else box(ctx, cx + 0.17, cy, 0.06, 0.34, 10, col, 9);
      }
      break;
    }
    case 'table': { box(ctx, x, y, 0.9, 0.6, 13, tier >= 5 ? '#d9a865' : '#e0b679'); if (tier >= 2) { box(ctx, x + 0.65, y, 0.3, 0.3, 8, '#c99a5c'); box(ctx, x + 0.78, y, 0.05, 0.3, 14, '#c99a5c', 8); } if (tier >= 4) emoji(ctx, '🍪', x, y, 18, 11); if (tier >= 1) emoji(ctx, '📝', x - 0.15, y, 16, 9); break; }
    case 'tree': {
      cyl(ctx, x, y, 0.32, 70, tier >= 2 ? '#d9c39a' : '#e8e3da');
      if (tier >= 2) { ctx.strokeStyle = '#a8865a'; ctx.lineWidth = 1; const [sx, sy] = P(x, y, 0); for (let h = 4; h < 70; h += 4) { ctx.beginPath(); ctx.ellipse(sx, sy - h, 10.2, 5, 0, 0, Math.PI); ctx.stroke(); } }
      if (tier >= 3) cyl(ctx, x + 0.7, y + 0.5, 0.22, 10, '#b07a45');
      if (tier >= 4) { for (let i = 0; i < 12; i++) { const [sx, sy] = P(x, y, 8 + i * 5); ctx.fillStyle = `hsla(${50 + i * 20},100%,70%,${0.5 + 0.5 * Math.sin(tm * 4 + i)})`; ctx.beginPath(); ctx.arc(sx + Math.sin(i * 1.7) * 9, sy, 2, 0, 7); ctx.fill(); } }
      if (tier >= 5) { emoji(ctx, '😊', x, y, 40, 14); ctx.fillStyle = '#5fb760'; const [sx, sy] = P(x, y, 74); ctx.beginPath(); ctx.ellipse(sx, sy, 26, 12, 0, 0, 7); ctx.fill(); }
      break;
    }
    case 'woodsign': { const [sx, sy] = P(x, y, 58); const r = 7 + tier * 1.5; ctx.fillStyle = tier >= 3 ? '#6b4423' : '#7a5230'; ctx.beginPath(); ctx.ellipse(sx, sy, r, r * 0.9, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#3b2412'; ctx.stroke(); ctx.fillStyle = tier >= 3 ? '#ffd76a' : '#e8c26a'; ctx.font = `bold ${Math.round(r * 0.55)}px Georgia,serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('VB', sx, sy - 1); ctx.font = `${Math.round(r * 0.3)}px sans-serif`; ctx.fillText('EST 2023', sx, sy + r * 0.5); if (tier >= 4) { ctx.fillStyle = 'rgba(255,240,180,.25)'; ctx.beginPath(); ctx.moveTo(sx, sy - 40); ctx.lineTo(sx - r * 1.6, sy + r); ctx.lineTo(sx + r * 1.6, sy + r); ctx.fill(); } if (tier >= 5) { ctx.strokeStyle = 'rgba(200,230,255,.8)'; ctx.strokeRect(sx - r - 3, sy - r - 3, r * 2 + 6, r * 2 + 6); } break; }
    case 'coffee': {
      box(ctx, x, y, 0.55, 0.4, 14, '#c89a5c');
      if (tier <= 1) { emoji(ctx, '🫙', x, y, 22, 10); }
      else { box(ctx, x, y, 0.28, 0.26, tier >= 3 ? 16 : 12, tier >= 4 ? '#c0c0c8' : '#222', 14); if (tier >= 4) emoji(ctx, tier >= 5 ? '⛲' : '🤖', x, y, 40, 12); }
      const [sx, sy] = P(x, y, 34);
      if (brk('coffee')) { for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(90,90,90,.55)'; ctx.beginPath(); ctx.arc(sx + Math.sin(tm * 2 + i) * 4, sy - 6 - ((tm * 12 + i * 8) % 22), 4 + i, 0, 7); ctx.fill(); } }
      else { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.2; for (let i = 0; i < 2; i++) { ctx.beginPath(); const o = (tm * 10 + i * 6) % 12; ctx.moveTo(sx + i * 4 - 2, sy - o); ctx.quadraticCurveTo(sx + i * 4 + 2, sy - o - 4, sx + i * 4 - 2, sy - o - 8); ctx.stroke(); } }
      break;
    }
    case 'poster': { const w = 0.55, h0 = 18, h1 = 44; wallRect(ctx, 'n', y - 0.1, x - w, x + w, h0, h1, tier >= 3 ? '#fff8e0' : '#fff', tier >= 2 ? '#c89a5c' : '#bbb'); wallRect(ctx, 'n', y - 0.11, x - w + 0.08, x + w - 0.08, h0 + 3, h1 - 3, it.color); const [sx, sy] = P(x, y - 0.11, 31); ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.id === 'poster1' ? '🐭' : it.id === 'poster2' ? '🧜' : '🍎', sx, sy + (tier >= 5 ? Math.sin(tm * 3) * 2 : 0)); if (tier >= 4) { ctx.fillStyle = '#222'; ctx.font = 'italic 5px sans-serif'; ctx.fillText('~signed~', sx + 6, sy + 8); } break; }
    case 'bench': { const col = it.color || (tier >= 5 ? '#ff8fc1' : tier >= 3 ? '#d9a865' : '#c89a5c'); if (it.color) { box(ctx, x, y, 0.4, 0.9, 9, '#fff'); for (let i = 0; i < 3; i++) box(ctx, x, y - 0.3 + i * 0.3, 0.42, 0.12, 1, col, 9); } else box(ctx, x, y, it.room === 'changing' ? 1.2 : 1.6, 0.35, 9, col); if (tier >= 3 && !it.color) box(ctx, x, y, 1.4, 0.3, 2, '#9b7ad8', 9); if (tier >= 5) emoji(ctx, it.color ? '🎶' : '🤗', x, y, 22, 11); break; }
    case 'fountain': { box(ctx, x, y, 0.4, 0.3, 18, '#d9dde3'); emoji(ctx, tier >= 5 ? '🍋' : tier >= 4 ? '🫧' : '💧', x, y, 26, 9); break; }
    case 'barre': {
      const len = it.len * Math.min(1, 0.45 + tier * 0.14); const col = it.color || (tier >= 5 ? '#f2c94c' : tier >= 4 ? '#d9a865' : tier === 1 ? '#a88a6a' : '#c89a5c');
      const ends = it.axis === 'x' ? [[x - len / 2, y], [x + len / 2, y]] : [[x, y - len / 2], [x, y + len / 2]];
      ends.forEach(([ex, ey]) => box(ctx, ex, ey, 0.08, 0.08, 26, '#f0f0f0'));
      const rods = tier >= 3 ? [16, 24] : [22];
      rods.forEach(h => { const a = P(ends[0][0], ends[0][1], h), b = P(ends[1][0], ends[1][1], h); ctx.strokeStyle = col; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
      if (tier >= 5) { const p = P(x, y, 30); ctx.fillStyle = `rgba(255,230,120,${0.5 + 0.5 * Math.sin(tm * 3)})`; ctx.font = '9px sans-serif'; ctx.fillText('✨', p[0], p[1]); }
      break;
    }
    case 'mirror': {
      const len = it.len * Math.min(1, 0.2 + tier * 0.2); const h1 = tier >= 3 ? 62 : 48;
      if (it.wall === 'n') wallRect(ctx, 'n', y, x - len / 2, x + len / 2, 6, h1, 'rgba(205,232,245,.92)', '#9aa'); else wallRect(ctx, 'w', x, y - len / 2, y + len / 2, 6, h1, 'rgba(205,232,245,.92)', '#9aa');
      const a = it.wall === 'n' ? P(x - len / 4, y, h1 - 8) : P(x, y - len / 4, h1 - 8), b = it.wall === 'n' ? P(x - len / 4 + 0.6, y, 14) : P(x, y - len / 4 + 0.6, 14);
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      if (tier >= 5) { const p = it.wall === 'n' ? P(x, y, h1 + 8) : P(x, y, h1 + 8); ctx.fillStyle = '#7b3fe4'; ctx.font = 'bold 9px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; const msgs = ['You look great!', 'Nice turnout!', 'Gorgeous lines!']; ctx.fillText(msgs[Math.floor(tm / 3) % 3], p[0], p[1]); }
      break;
    }
    case 'floor': break;
    case 'speaker': { if (tier === 1) { emoji(ctx, '📱', x, y, 8, 12); break; } box(ctx, x, y, 0.3, 0.3, 14 + tier * 4, '#222'); const [sx, sy] = P(x, y, 8 + tier * 2); ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(sx - 4, sy, 3, 0, 7); ctx.fill(); if (tier >= 5) emoji(ctx, '🎹', x + 0.4, y, 14, 14); if ((it.id === 'speakerA' && brk('speaker'))) emoji(ctx, '🔇', x, y, 40, 11); else if (Math.floor(tm * 2) % 2) emoji(ctx, '🎵', x + 0.2, y, 34 + tier * 4, 9); break; }
    case 'cubby': { box(ctx, x, y, 0.8, 0.35, 10 + tier * 5, tier >= 4 ? '#f2e8ff' : '#e9e3d6'); const n = tier + 1; for (let i = 0; i < n; i++) { const p = P(x - 0.3 + i * 0.6 / n, y + 0.18, 6 + (i % 2) * 8); ctx.fillStyle = ['#ff8fc1', '#7fd0ff', '#ffd34d', '#9be38f', '#b18cf0', '#ff9a76'][i % 6]; ctx.fillRect(p[0] - 3, p[1] - 4, 6, 5); } break; }
    case 'stools': { for (let i = 0; i < Math.min(4, tier + 1); i++) cyl(ctx, x - 0.4 + i * 0.35, y, 0.12, tier >= 5 ? 16 : 10, tier >= 4 ? '#b06ad8' : '#c89a5c'); if (tier >= 5) emoji(ctx, '👑', x, y, 22, 9); break; }
    case 'lights': { const R = D.ROOMS[it.room].r; const n = 2 + tier; for (let i = 0; i < n; i++) { const lx = R[0] + 0.8 + i * (R[2] - R[0] - 1.6) / n; const a = P(lx, R[1] + 0.3, 110), b = P(lx, R[3] - 0.4, 110); ctx.strokeStyle = tier >= 4 ? `hsl(${(i * 50 + tm * 30) % 360},90%,75%)` : '#fffbe6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } if (tier >= 5) { ctx.fillStyle = `rgba(120,255,200,${0.15 + 0.08 * Math.sin(tm)})`; poly(ctx, [P(R[0], R[1], 120), P(R[2], R[1], 120), P(R[2], R[3], 100), P(R[0], R[3], 100)], ctx.fillStyle); } break; }
    case 'balls': { box(ctx, x, y, 1.0, 0.25, 4, '#c89a5c', 34); for (let i = 0; i < Math.min(6, tier + 1); i++) { const p = P(x - 0.4 + i * 0.17, y, 44); ctx.fillStyle = ['#7fa8ff', '#ff8fc1', '#9be38f', '#ffd34d', '#b18cf0', '#7fd0ff'][i]; ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, 7); ctx.fill(); } if (tier >= 5) emoji(ctx, '🏐', x - 0.6, y + 0.5, 6, 14); break; }
    case 'mat': { box(ctx, x, y, 1.0 + tier * 0.1, 0.6, 2 + tier * 0.6, tier >= 5 ? '#ffffff' : '#3a77d4'); if (tier >= 5) emoji(ctx, '☁️', x, y, 10, 12); break; }
    case 'vanity': { box(ctx, x, y, 0.7, 0.35, 12, '#fff'); const [sx, sy] = P(x, y, 30); ctx.fillStyle = '#cfe8f5'; ctx.beginPath(); ctx.ellipse(sx, sy, 9, 11, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#c89a5c'; ctx.stroke(); if (tier >= 3) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 12, sy + Math.sin(a) * 13, 1.6, 0, 7); ctx.fill(); } if (tier >= 5) emoji(ctx, '🤖', x + 0.4, y, 18, 11); break; }
    case 'sewing': { box(ctx, x, y, 0.6, 0.4, 12, '#e0b679'); emoji(ctx, tier >= 5 ? '🤖' : tier >= 4 ? '🪡' : '🧵', x, y, 20, 11); if (tier >= 2) emoji(ctx, '🎀', x + 0.2, y + 0.1, 15, 8); break; }
    case 'couch': {
      const cols = ['#e3c99a', '#d23b45', '#7a2a8c', '#f2c94c', '#ffffff']; const c = cols[tier - 1];
      const bob = tier >= 5 ? 8 + Math.sin(tm * 2) * 3 : 0;
      if (tier === 1) { cyl(ctx, x, y, 0.32, 10, '#b06ad8', bob); break; }
      box(ctx, x, y, 1.3, 0.55, 9, c, bob); box(ctx, x, y - 0.25, 1.3, 0.12, 20, shade(c, -0.1), bob); box(ctx, x - 0.62, y, 0.1, 0.55, 14, shade(c, -0.1), bob); box(ctx, x + 0.62, y, 0.1, 0.55, 14, shade(c, -0.1), bob);
      if (tier >= 4) emoji(ctx, tier >= 5 ? '☁️' : '💆', x, y + 0.4, 6 + bob, 13);
      break;
    }
    case 'fridge': { box(ctx, x, y, 0.4, 0.4, tier === 1 ? 10 : 18 + tier * 5, tier >= 3 ? '#ffe3f0' : '#f6f6f6'); emoji(ctx, ['🧊', '🥤', '🍓', '🫖', '☕'][tier - 1], x, y, 22 + tier * 6, 10); if (tier >= 5) { const [sx, sy] = P(x, y, 44); ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + 20 + Math.sin(tm * 8) * 2); ctx.stroke(); } break; }
    case 'snacks': { box(ctx, x, y, 0.6, 0.3, 12 + tier * 5, '#c89a5c'); emoji(ctx, ['🥜', '🧺', '🥣', '🧀', '🍫'][tier - 1], x, y, 18 + tier * 5, 11); if (tier >= 5) { for (let i = 0; i < 3; i++) cyl(ctx, x, y + 0.5, 0.3 - i * 0.08, 4, '#6b3a1e', 4 + i * 6); } break; }
    case 'tank': { box(ctx, x, y, 0.7, 0.35, 10, '#c89a5c'); box(ctx, x, y, 0.65, 0.3, 10 + tier * 3, 'rgba(120,200,255,.6)', 10); emoji(ctx, ['🐟', '🐠', '🧜', '🦈', '🐋'][tier - 1], x + Math.sin(tm) * 0.15, y, 18 + tier * 2, 10); if (tier >= 5) { const [sx, sy] = P(x, y, 44); ctx.fillStyle = '#2b5f8a'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('KEVIN', sx, sy); } break; }
    case 'lamp': { const LR = D.ROOMS.lounge.r; const [sx, sy] = P(x, y, 0); ctx.fillStyle = '#555'; ctx.fillRect(sx - 1, sy - 34, 2, 34); if (tier === 1) emoji(ctx, '🔦', x, y, 6, 10); else if (tier === 3) { ctx.fillStyle = `hsl(${(tm * 40) % 360},80%,60%)`; ctx.beginPath(); ctx.ellipse(sx, sy - 38, 5, 8, 0, 0, 7); ctx.fill(); } else if (tier >= 4) { ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(sx, sy - 40, 7, 0, 7); ctx.fill(); for (let i = 0; i < 6; i++) { const a = tm * 2 + i; ctx.fillStyle = `hsla(${i * 60},90%,70%,.7)`; ctx.fillRect(sx + Math.cos(a) * 22, sy - 30 + Math.sin(a) * 10, 3, 3); } } else { ctx.fillStyle = '#ffe9a6'; ctx.beginPath(); ctx.moveTo(sx - 7, sy - 32); ctx.lineTo(sx + 7, sy - 32); ctx.lineTo(sx + 4, sy - 42); ctx.lineTo(sx - 4, sy - 42); ctx.fill(); } if (tier >= 5) { const g = ctx.createLinearGradient(0, sy - 90, 0, sy - 50); g.addColorStop(0, `rgba(120,255,180,${0.35 + 0.15 * Math.sin(tm)})`); g.addColorStop(1, 'rgba(160,100,255,0)'); ctx.fillStyle = g; poly(ctx, [P(LR[0], LR[1], 74), P(LR[2], LR[1], 74), P(LR[2], LR[3], 40), P(LR[0], LR[3], 40)], g); } break; }
    case 'loungeart': { box(ctx, x, y, 0.1, 0.5, 26, '#8a6238'); const [sx, sy] = P(x + 0.06, y, 26); if (tier >= 4) emoji(ctx, tier >= 5 ? '🐭' : '🏆', x + 0.2, y, 36 + (tier >= 5 ? Math.sin(tm * 2) * 3 : 0), tier >= 5 ? 22 : 16); else emoji(ctx, ['✏️', '🩰', '🦙'][tier - 1], x + 0.08, y, 16, 13); if (tier >= 5) { ctx.fillStyle = 'rgba(120,200,255,.25)'; ctx.beginPath(); ctx.arc(sx + 6, sy - 12, 16, 0, 7); ctx.fill(); } break; }
    case 'karaoke': { box(ctx, x, y, 0.5, 0.35, 10, '#333'); emoji(ctx, ['🪈', '📻', '🎤', '🎭', '🎆'][tier - 1], x, y, 22, 12); if (tier >= 5 && Math.floor(tm * 3) % 2) for (let i = 0; i < 5; i++) { const [sx, sy] = P(x, y, 30); ctx.fillStyle = `hsl(${i * 70},90%,65%)`; ctx.fillRect(sx + Math.cos(i + tm) * 16, sy - 10 - i * 4, 3, 3); } break; }
    case 'footspa': { if (tier >= 4) { cyl(ctx, x, y, 0.45, 8, '#7fd0ff'); emoji(ctx, tier >= 5 ? '🛟' : '♨️', x, y, 14, 12); } else { cyl(ctx, x, y, 0.22, 7, tier === 1 ? '#bbb' : '#9fd8f5'); emoji(ctx, tier === 1 ? '🧊' : '🫧', x, y, 12, 9); } break; }
    case 'toilet': { if (tier === 1) { cyl(ctx, x, y, 0.15, 10, '#7a8a9a'); break; } box(ctx, x, y - 0.1, 0.32, 0.12, 20, '#f8f8f8'); cyl(ctx, x, y + 0.08, 0.16, 10, '#f8f8f8'); if (tier >= 4) emoji(ctx, '🔥', x + 0.2, y, 8, 7); if (tier >= 5) { emoji(ctx, '👑', x, y, 30, 11); if (Math.floor(tm * 2) % 2) emoji(ctx, '🎶', x + 0.3, y, 36, 8); } if (it.id === 'toilet1' && G.broken('toilet')) emoji(ctx, '💦', x, y, 26, 12); break; }
    case 'sink': { box(ctx, x, y, 0.4, 0.3, 14, '#f8f8f8'); emoji(ctx, ['🧴', '🚰', '💨', '👋', '🎵'][tier - 1], x, y, 22, 9); break; }
    case 'fresh': { emoji(ctx, ['🪟', '🌬️', '🕯️', '🌿', '🎄'][tier - 1], x, y, 14, 12); break; }
    case 'odesk': { box(ctx, x, y, tier >= 3 ? 1.1 : 0.8, 0.45, tier >= 4 ? 18 : 12, tier >= 5 ? '#3b3f4a' : '#c89a5c'); if (tier >= 5) emoji(ctx, '🛰️', x, y, 26, 12); else emoji(ctx, '📋', x, y, 16, 9); break; }
    case 'computer': { box(ctx, x, y, 0.4, 0.3, 10, '#c89a5c'); emoji(ctx, ['📓', '💻', '🖥️', '🖥️', '🤖'][tier - 1], x, y, 20, 12); break; }
    case 'piggy': { emoji(ctx, ['🫙', '🐷', '🐖', '🐷', '🐷'][tier - 1], x, y, 10, 14 + tier); if (tier >= 4) emoji(ctx, '✨', x + 0.2, y, 22, 8); if (tier >= 5) emoji(ctx, '🩰', x, y + 0.2, 4, 8); break; }
    case 'panel': { box(ctx, x, y, 0.4, 0.15, 30, '#9aa0a8'); if (tier >= 5) emoji(ctx, '⚡', x, y, 40 + Math.sin(tm * 9) * 2, 12); if (G.broken('breaker')) emoji(ctx, '💥', x, y, 34, 11); break; }
    case 'hvac': { box(ctx, x, y, 0.8, 0.6, 16 + tier * 3, '#b9bec7'); emoji(ctx, ['🌀', '❄️', '🌬️', '🌡️', '🌈'][tier - 1], x, y, 26 + tier * 3, 11); if (G.broken('thermo')) emoji(ctx, '🥵', x, y, 46, 12); break; }
    case 'rack': {
      if (tier === 1) { box(ctx, x, y, 0.6, 0.4, 10, '#c9a26a'); break; }
      const w = tier >= 3 ? 1.4 : 1.0; const a = P(x - w / 2, y, 34), b = P(x + w / 2, y, 34);
      box(ctx, x - w / 2, y, 0.06, 0.06, 34, '#888'); box(ctx, x + w / 2, y, 0.06, 0.06, 34, '#888');
      ctx.strokeStyle = '#888'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      const n = 4 + tier; for (let i = 0; i < n; i++) { const p = P(x - w / 2 + (i + 0.5) * w / n, y, 32); const sw = tier >= 4 ? Math.sin(tm * 2 + i) * 2 : 0; ctx.fillStyle = [it.color, '#fff', '#b18cf0', '#ff9a76', '#79c6f0'][i % 5]; ctx.beginPath(); ctx.moveTo(p[0] + sw, p[1]); ctx.lineTo(p[0] - 5 + sw, p[1] + 18); ctx.lineTo(p[0] + 5 + sw, p[1] + 18); ctx.fill(); ctx.fillRect(p[0] - 7 + sw, p[1] + 9, 14, 3); }
      if (tier >= 5) { const [sx, sy] = P(x, y, 20); const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 26); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.4, `hsla(${(tm * 60) % 360},90%,65%,.6)`); g.addColorStop(1, 'rgba(120,60,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 26, 0, 7); ctx.fill(); }
      break;
    }
    case 'bins': { for (let i = 0; i < Math.min(4, tier + 1); i++) box(ctx, x, y, 0.5, 0.4, 8, ['#e8e8e8', '#7fd0ff', '#ff8fc1', '#9be38f'][i], i * 8); if (tier >= 5 && Math.floor(tm) % 2) emoji(ctx, '🎵', x + 0.3, y, 40, 8); break; }
    case 'mkhead': { const s = 10 + tier * 3; const [sx, sy] = P(x, y, 12 + s); box(ctx, x, y, 0.5, 0.4, 12, '#c89a5c'); ctx.fillStyle = '#8b8b93'; ctx.beginPath(); ctx.arc(sx - s * 0.7, sy - s * 0.7, s * 0.5, 0, 7); ctx.arc(sx + s * 0.7, sy - s * 0.7, s * 0.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(sx, sy, s, 0, 7); ctx.fill(); ctx.fillStyle = '#ffb3c6'; ctx.beginPath(); ctx.arc(sx, sy + s * 0.4, s * 0.18, 0, 7); ctx.fill(); ctx.fillStyle = '#d22'; const wink = tier >= 5 && Math.floor(tm * 1.5) % 4 === 0; ctx.fillRect(sx - s * 0.45, sy - s * 0.15, s * 0.2, wink ? 1.5 : s * 0.2); ctx.fillRect(sx + s * 0.25, sy - s * 0.15, s * 0.2, s * 0.2); ctx.fillStyle = '#f2c94c'; ctx.beginPath(); ctx.moveTo(sx - s * 0.6, sy - s * 0.8); ctx.lineTo(sx - s * 0.4, sy - s * 1.3); ctx.lineTo(sx, sy - s * 0.95); ctx.lineTo(sx + s * 0.4, sy - s * 1.3); ctx.lineTo(sx + s * 0.6, sy - s * 0.8); ctx.fill(); break; }
    case 'snow': { box(ctx, x, y, 0.5, 0.4, 14, '#cfd6e0'); const n = tier * 3; for (let i = 0; i < n; i++) { const [sx, sy] = P(x + Math.sin(i * 7) * 0.8, y + Math.cos(i * 3) * 0.5, 20 + ((tm * 18 + i * 13) % 50)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx, sy, 1.6, 0, 7); ctx.fill(); } break; }
  }
};

// ---------- spots (empty/locked markers) ----------
A.drawSpot = function (ctx, it, z, t, can, cost) {
  const [sx, sy] = P(it.x, it.y, 0); const pul = 0.5 + 0.5 * Math.sin(t * 3);
  ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = can ? `rgba(40,190,90,${0.6 + 0.4 * pul})` : 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(sx, sy, 20, 10, 0, 0, 7); ctx.stroke(); ctx.restore();
  const r = 9 + (can ? pul * 1.5 : 0);
  ctx.fillStyle = can ? '#2fbf63' : 'rgba(120,110,140,.85)'; ctx.beginPath(); ctx.arc(sx, sy - 14, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('+', sx, sy - 13);
};
A.drawSpotRing = function (ctx, it, t, can) { const [sx, sy] = P(it.x, it.y, 0); const pul = 0.5 + 0.5 * Math.sin(t * 3); ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = can ? `rgba(40,190,90,${0.6 + 0.4 * pul})` : 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(sx, sy, 20, 10, 0, 0, 7); ctx.stroke(); ctx.restore(); };
// screen-space marker (CSS px): 44pt circle, drawn after characters so nobody covers it
A.drawSpotMark = function (ctx, x, y, kind, can, t, cost, G) {
  const pul = 0.5 + 0.5 * Math.sin(t * 3); const r = kind === 'up' ? 17 : 22 + (can ? pul * 1.5 : 0);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
  ctx.fillStyle = can ? '#2fbf63' : 'rgba(120,110,140,.9)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${kind === 'up' ? 17 : 26}px "Baloo 2",sans-serif`; ctx.fillText(kind === 'up' ? '▲' : '+', x, y + 1);
  if (cost) { const lab = (cost.glitter ? '✨' + cost.glitter + ' ' : '') + (cost.cash ? '$' + G.fmt(cost.cash) : ''); if (lab) { ctx.font = 'bold 12px "Baloo 2",sans-serif'; const w = ctx.measureText(lab).width + 12; ctx.fillStyle = can ? '#fff' : 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y + r - 2, w, 16, 8) : ctx.rect(x - w / 2, y + r - 2, w, 16); ctx.fill(); ctx.fillStyle = can ? '#1d8a45' : '#5b3a7a'; ctx.fillText(lab, x, y + r + 6.5); } }
  ctx.textBaseline = 'alphabetic';
};
A.drawUpgradeBadge = function (ctx, it, t) { const [sx, sy] = P(it.x, it.y, 0); const b = Math.sin(t * 4) * 2; ctx.fillStyle = '#2fbf63'; ctx.beginPath(); ctx.arc(sx + 14, sy - 26 + b, 7, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('▲', sx + 14, sy - 26 + b); };
A.drawTierPips = function (ctx, it, tier) { const [sx, sy] = P(it.x, it.y, 0); for (let i = 0; i < 5; i++) { ctx.fillStyle = i < tier ? '#ffcf3a' : 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(sx - 10 + i * 5, sy + 6, 1.8, 0, 7); ctx.fill(); } };
A.drawLock = function (ctx, room, S, G, t, can) {
  const R = D.ROOMS[room].r; const L = D.LOCKS[room];
  poly(ctx, [P(R[0], R[1], 1), P(R[2], R[1], 1), P(R[2], R[3], 1), P(R[0], R[3], 1)], 'rgba(60,40,80,.55)');
  const [sx, sy] = P((R[0] + R[2]) / 2, (R[1] + R[3]) / 2, 0);
  ctx.font = '26px "Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🔒', sx, sy - 14);
  const label = (G.stars() < L.stars ? '★' + L.stars + ' · ' : '') + '$' + G.fmt(L.cost);
  ctx.font = 'bold 12px "Baloo 2",sans-serif'; const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = can ? '#2fbf63' : '#fff'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(sx - w / 2, sy + 4, w, 18, 9) : ctx.rect(sx - w / 2, sy + 4, w, 18); ctx.fill();
  ctx.fillStyle = can ? '#fff' : '#5b3a7a'; ctx.fillText(label, sx, sy + 13.5);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 11px "Baloo 2",sans-serif'; ctx.fillText(D.ROOMS[room].name, sx, sy - 34);
};

// ---------- characters ----------
const imgs = {};
A.loadImages = function () { D.TEACHERS.forEach(t => { const im = new Image(); im.src = t.img; imgs[t.id] = im; }); };
A.teacherImg = id => imgs[id];
A.drawChar = function (ctx, c, t, S) {
  if (c.hidden) return;
  const [sx, sy0] = P(c.x, c.y, 0);
  const L = c.look || {}; const teacher = c.type === 'teacher';
  const sc = teacher ? 1.2 : (L.h || 1);
  const bob = c.walking ? Math.abs(Math.sin(c.ph * 1.6)) * 2 : c.dance ? Math.abs(Math.sin(c.ph)) * 4 : 0;
  const sy = sy0 - bob;
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(sx, sy0, 7 * sc, 3.2 * sc, 0, 0, 7); ctx.fill();
  const body = teacher ? window.VD.TEACHER[c.ref].color : c.type === 'parent' ? (L.leo === '#222' ? '#5a7fa8' : '#a87f5a') : (L.leo || '#222');
  const tights = teacher ? '#333' : c.type === 'parent' ? '#3b4a6b' : (L.boy ? '#222' : '#f7c6d0');
  // legs
  ctx.strokeStyle = tights; ctx.lineWidth = 2.4 * sc; ctx.lineCap = 'round';
  const lk = c.walking ? Math.sin(c.ph * 1.6) * 3 : c.dance ? Math.sin(c.ph * 0.5) * 4 : 0;
  ctx.beginPath(); ctx.moveTo(sx - 2 * sc, sy - 9 * sc); ctx.lineTo(sx - 2.5 * sc - lk, sy - 1); ctx.moveTo(sx + 2 * sc, sy - 9 * sc); ctx.lineTo(sx + 2.5 * sc + lk, sy - 1); ctx.stroke();
  // torso
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(sx, sy - 14 * sc, 5 * sc, 6.5 * sc, 0, 0, 7); ctx.fill();
  if (!teacher && c.type === 'student' && !L.boy && !L.adult) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(sx, sy - 10 * sc, 7.5 * sc, 2.4 * sc, 0, 0, 7); ctx.fill(); }
  // arms
  const up = c.dance ? Math.sin(c.ph * 0.5) : -0.6;
  ctx.strokeStyle = teacher ? body : (L.skin || '#eac0a0'); ctx.lineWidth = 2 * sc;
  ctx.beginPath(); ctx.moveTo(sx - 4 * sc, sy - 17 * sc); ctx.lineTo(sx - 9 * sc, sy - 17 * sc - up * 8 * sc); ctx.moveTo(sx + 4 * sc, sy - 17 * sc); ctx.lineTo(sx + 9 * sc, sy - 17 * sc - up * 8 * sc); ctx.stroke();
  // head
  const hy = sy - 27 * sc, hr = (teacher ? 8.5 : 6.5) * sc;
  if (teacher && imgs[c.ref] && imgs[c.ref].complete && imgs[c.ref].naturalWidth) {
    ctx.save(); ctx.beginPath(); ctx.arc(sx, hy, hr, 0, 7); ctx.closePath(); ctx.clip(); ctx.drawImage(imgs[c.ref], sx - hr, hy - hr, hr * 2, hr * 2); ctx.restore();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, hy, hr, 0, 7); ctx.stroke(); ctx.strokeStyle = body; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(sx, hy, hr + 1.5, 0, 7); ctx.stroke();
  } else {
    ctx.fillStyle = L.skin || '#eac0a0'; ctx.beginPath(); ctx.arc(sx, hy, hr, 0, 7); ctx.fill();
    ctx.fillStyle = L.hair || '#6b4226'; ctx.beginPath(); ctx.arc(sx, hy - 1.5, hr, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    if (L.bun && !L.boy) { ctx.beginPath(); ctx.arc(sx, hy - hr - 1.5, 2.8 * sc, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#2b1d2e'; ctx.beginPath(); ctx.arc(sx - 2.3 * sc, hy + 0.5, 0.95 * sc, 0, 7); ctx.arc(sx + 2.3 * sc, hy + 0.5, 0.95 * sc, 0, 7); ctx.fill();
    ctx.strokeStyle = '#a3344f'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(sx, hy + 2.2, 2 * sc, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,150,.35)'; ctx.beginPath(); ctx.arc(sx - 4 * sc, hy + 2, 1.4 * sc, 0, 7); ctx.arc(sx + 4 * sc, hy + 2, 1.4 * sc, 0, 7); ctx.fill();
  }
  if (c.type === 'app') { ctx.fillStyle = '#ffcf3a'; ctx.font = 'bold 12px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', sx, hy - hr - 5 + Math.sin(t * 5) * 2); }
  const st = c.type === 'student' && S.students.find(s => s.id === c.ref);
  if (st && st.inj) { ctx.font = '9px sans-serif'; ctx.fillText('🧊', sx + 7, sy - 4); }
};
A.drawBubble = function (ctx, c, z) {
  if (!c.bubble || c.hidden) return;
  const [sx, sy] = P(c.x, c.y, 0); const top = sy - (c.type === 'teacher' ? 48 : 40);
  ctx.font = '600 11px "Baloo 2",sans-serif'; const words = c.bubble.split(' '); const lines = []; let cur = '';
  words.forEach(w => { if (ctx.measureText(cur + ' ' + w).width > 120 && cur) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); lines.push(cur);
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 14, h = lines.length * 13 + 8;
  ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.strokeStyle = 'rgba(91,58,122,.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(sx - w / 2, top - h, w, h, 8) : ctx.rect(sx - w / 2, top - h, w, h); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 4, top); ctx.lineTo(sx, top + 6); ctx.lineTo(sx + 4, top); ctx.fill();
  ctx.fillStyle = '#3b2346'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; lines.forEach((l, i) => ctx.fillText(l, sx, top - h + 4 + i * 13));
};
window.VA = A;
})();
