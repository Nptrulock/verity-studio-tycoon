/* Verity Ballet Studio Tycoon — isometric art, all drawn in code */
(function () {
const D = window.VD;
const A = {};
const TW = 64, TH = 32;
A.TW = TW; A.TH = TH;
A.iso = (gx, gy, h) => [(gx - gy) * TW / 2, (gx + gy) * TH / 2 - (h || 0)];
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
  z0 = z0 || 0; const [x, y] = P(gx, gy, z0); const rx = r * TW / 2 * 1.0, ry = r * TH / 2;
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

// ---------- static layer: ground, street, floors, walls ----------
A.drawStatic = function (ctx, S, G) {
  const night = false;
  // lawn/lot around building
  poly(ctx, [P(-3, -3), P(28, -3), P(28, 15), P(-3, 15)], '#bfe3a8');
  // parking / street
  poly(ctx, [P(-3, 12), P(28, 12), P(28, 15), P(-3, 15)], '#6f7480');
  for (let x = -2; x < 28; x += 2) poly(ctx, [P(x, 13.42), P(x + 1, 13.42), P(x + 1, 13.58), P(x, 13.58)], '#f3e27a');
  for (let i = 0; i < 6; i++) poly(ctx, [P(4 + i * 0.4, 12.05), P(4.25 + i * 0.4, 12.05), P(4.25 + i * 0.4, 14.95), P(4 + i * 0.4, 14.95)], '#f4f4f4');
  // sidewalk
  poly(ctx, [P(-1, 10), P(26, 10), P(26, 12), P(-1, 12)], '#e6e0d5', 'rgba(0,0,0,.08)');
  for (let x = 0; x < 26; x += 2) { const a = P(x, 10), b = P(x, 12); ctx.strokeStyle = 'rgba(0,0,0,.07)'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  // next door: GQT Ada-Lowell 5 hint
  poly(ctx, [P(25.2, 0), P(28, 0), P(28, 10), P(25.2, 10)], '#d8cbb5');
  // floors
  const sealed = '#c9c3b8';
  D.ROOM_ORDER.forEach(k => {
    if (k === 'out') return; const R = D.ROOMS[k]; const [x0, y0, x1, y1] = R.r;
    let col = sealed;
    if (R.floor === 'wood') col = '#dcbb8c';
    if (R.floor === 'tile') col = '#eef4f4';
    if (k === 'studioA') col = G.tier('marleyA') ? '#8e9096' : sealed;
    if (k === 'studioB') col = G.tier('marleyB') ? '#cfcac0' : sealed;
    if (k === 'lounge' && G.tier('couch') >= 3) col = '#c89ad8';
    if (k === 'storage') col = '#a99cbc';
    poly(ctx, [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], col);
    ctx.save(); ctx.beginPath(); [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)].forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.clip();
    ctx.lineWidth = 1;
    if (R.floor === 'wood') { ctx.strokeStyle = 'rgba(120,80,40,.18)'; for (let y = y0; y <= y1; y += 0.34) { const a = P(x0, y), b = P(x1, y); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } }
    if (R.floor === 'tile') { ctx.strokeStyle = 'rgba(60,120,120,.25)'; for (let x = x0; x <= x1; x += 0.5) { const a = P(x, y0), b = P(x, y1); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } for (let y = y0; y <= y1; y += 0.5) { const a = P(x0, y), b = P(x1, y); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } }
    if (k === 'studioA' && G.tier('marleyA')) { ctx.strokeStyle = 'rgba(30,30,40,.35)'; for (let y = y0 + 1; y < y1; y += 1.25) { const a = P(x0, y), b = P(x1, y); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } }
    if (k === 'studioB' && G.tier('marleyB')) { ctx.fillStyle = 'rgba(80,80,80,.18)'; for (let i = 0; i < 260; i++) { const p = P(x0 + ((i * 37) % 100) / 10, y0 + ((i * 53) % 50) / 10); ctx.fillRect(p[0], p[1], 1.5, 1.5); } ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.5; for (let x = x0 + 2; x < x1; x += 2) { const a = P(x, y0), b = P(x, y1); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } for (let y = y0 + 1.25; y < y1; y += 1.25) { const a = P(x0, y), b = P(x1, y); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } }
    const mt = k === 'studioA' ? G.tier('marleyA') : k === 'studioB' ? G.tier('marleyB') : 0;
    if (mt >= 3) { ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(-2000, -2000, 5000, 5000); }
    if (mt >= 5) { ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 10; i++) { const p = P(x0 + 1 + (i * 1.7) % (x1 - x0 - 1), y0 + 0.7 + (i * 1.3) % (y1 - y0 - 1)); ctx.beginPath(); ctx.ellipse(p[0], p[1], 22, 8, 0, 0, 7); ctx.fill(); } }
    if (R.floor === 'concrete' && k !== 'storage') { ctx.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 60; i++) { const p = P(x0 + ((i * 41) % 97) / 97 * (x1 - x0), y0 + ((i * 67) % 89) / 89 * (y1 - y0)); ctx.fillRect(p[0], p[1], 2, 1); } }
    if (k === 'storage') { ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) if ((x + y) % 2 === 0) poly(ctx, [P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], 'rgba(255,255,255,.1)'); }
    ctx.restore();
  });
  // walls: tall back walls (y=0 / x=0), low cutaway walls inside
  const tall = 78, low = 14;
  const wallSeg = (axis, c, a0, a1, h, col) => { wallRect(ctx, axis, c, a0, a1, 0, h, axis === 'n' ? col : shade(col, -0.12)); const t = axis === 'n' ? [P(a0, c, h), P(a1, c, h), P(a1, c - 0.12, h), P(a0, c - 0.12, h)] : [P(c, a0, h), P(c, a1, h), P(c - 0.12, a1, h), P(c - 0.12, a0, h)]; poly(ctx, t, '#d7b98a'); };
  D.ROOM_ORDER.forEach(k => {
    if (k === 'out') return; const R = D.ROOMS[k]; const [x0, y0, x1, y1] = R.r;
    wallSeg('n', y0, x0, x1, y0 === 0 ? tall : low, R.wall);
    wallSeg('w', x0, y0, y1, x0 === 0 ? tall : low, R.wall);
  });
  // ceiling hints on the back wall: black truss strip + round duct (Studio A look)
  wallRect(ctx, 'n', 0, 6, 25, tall - 12, tall, '#2b2b30');
  ctx.strokeStyle = '#b9bec7'; ctx.lineWidth = 7; ctx.beginPath(); const d0 = P(6.2, 0, tall - 6), d1 = P(25, 0, tall - 6); ctx.moveTo(d0[0], d0[1]); ctx.lineTo(d1[0], d1[1]); ctx.stroke();
  wallRect(ctx, 'w', 0, 0, 10, tall - 10, tall, '#2b2b30');
  // pine chair rail along the lobby/hall walls
  ctx.strokeStyle = '#c89a5c'; ctx.lineWidth = 3; ctx.beginPath(); let a = P(0.02, 3, 30), b = P(0.02, 10, 30); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  // viewing windows: Studio A <- lobby (x=6), Studio B <- hall (y=5)
  const glass = (axis, c, a0, a1) => { wallRect(ctx, axis, c, a0, a1, low, 46, 'rgba(190,225,240,.35)', '#c89a5c'); for (let s = a0 + 1; s < a1; s += 1.2) { const p0 = axis === 'n' ? P(s, c, low) : P(c, s, low), p1 = axis === 'n' ? P(s, c, 46) : P(c, s, 46); ctx.strokeStyle = '#c89a5c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); } };
  glass('w', 6, 5.4, 9.6); glass('n', 5, 17.4, 24.4);
  // doors (pine)
  const door = (axis, c, a) => wallRect(ctx, axis, c, a - 0.35, a + 0.35, 0, axis === 'n' && c === 0 ? 52 : low + 0.5, '#b98a55', '#8a6238');
  door('n', 3, 8); door('n', 3, 11.5); door('n', 3, 14); door('n', 3, 16.2); door('n', 5, 7); door('n', 5, 16.2); door('n', 3, 1.5);
  // storefront glass along the front (lobby + Studio A)
  wallRect(ctx, 'n', 10, 0, 15, 0, 10, 'rgba(160,210,235,.45)', '#7a6a5a');
  const fr = P(2.6, 10, 0), fr2 = P(3.4, 10, 0); ctx.fillStyle = '#7a6a5a'; ctx.fillRect(Math.min(fr[0], fr2[0]), fr[1] - 2, Math.abs(fr2[0] - fr[0]), 3);
  // room number plates
  D.ROOM_ORDER.forEach(k => { const n = D.ROOM_NUM[k]; if (!n) return; const R = D.ROOMS[k].r; const p = P(R[0] + 0.45, R[1] + 0.2, R[1] === 0 ? 60 : 30); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p[0] - 13, p[1] - 8, 26, 14, 4) : ctx.rect(p[0] - 13, p[1] - 8, 26, 14); ctx.fill(); ctx.fillStyle = '#5b3a7a'; ctx.font = 'bold 9px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, p[0], p[1] - 1); });
  // street lamps
  [1, 8, 15, 22].forEach(x => { const [sx, sy] = P(x, 12.2); ctx.fillStyle = '#3b3f4a'; ctx.fillRect(sx - 1.5, sy - 70, 3, 70); ctx.fillStyle = '#ffe9a6'; ctx.beginPath(); ctx.arc(sx, sy - 72, 6, 0, 7); ctx.fill(); });
};

// ---------- room decor drawn after static layer (season decor) ----------
A.drawDecor = function (ctx, S, G, t) {
  const se = D.SEASONS[S.season];
  if (se.decor === 'nut' || se.decor === 'snow') {
    // garland on the lobby back wall + small tree
    for (let i = 0; i < 12; i++) { const p = P(0.03, 3.4 + i * 0.55, 58 + Math.sin(i) * 3); ctx.fillStyle = ['#d33', '#2a2', '#fc3'][i % 3]; ctx.beginPath(); ctx.arc(p[0], p[1], 2.5, 0, 7); ctx.fill(); }
    const [x, y] = P(4.8, 9.3, 0); ctx.fillStyle = '#2f8f4a'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x, y - 46 + k * 10); ctx.lineTo(x - 12 - k * 4, y - 20 + k * 10); ctx.lineTo(x + 12 + k * 4, y - 20 + k * 10); ctx.fill(); } ctx.fillStyle = '#ffd34d'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('★', x, y - 46);
  }
  if (se.decor === 'sea') emoji(ctx, '🐠', 0.1, 6, 50, 14);
  if (se.decor === 'sun') emoji(ctx, '🌻', 0.2, 9, 40, 18);
};

// ---------- items ----------
const goldish = t => t >= 5 ? '#f2c94c' : t >= 4 ? '#e9c46a' : null;
A.drawItem = function (ctx, it, tier, G, t, S) {
  const x = it.x, y = it.y; const tm = t;
  const brk = (id) => G.broken(id);
  switch (it.art) {
    case 'sign': {
      const [sx, sy] = P(x, y, 0);
      const w = 70 + tier * 16, h = 26 + tier * 4;
      if (brk('sign')) { ctx.save(); ctx.translate(sx, sy); ctx.rotate(0.18); ctx.fillStyle = '#5b2a8c'; ctx.fillRect(-w / 2, -8, w, 14); ctx.restore(); ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💥', sx + w / 2, sy - 6); break; }
      ctx.fillStyle = '#555'; ctx.fillRect(sx - w / 2 + 8, sy - 34, 3, 34); ctx.fillRect(sx + w / 2 - 11, sy - 34, 3, 34);
      const top = sy - 34 - h;
      if (tier <= 1) { ctx.fillStyle = '#c79a62'; ctx.fillRect(sx - w / 2, top, w, h); ctx.fillStyle = '#4a2f12'; ctx.font = 'bold 13px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('verity ballet?', sx, top + h / 2); break; }
      if (tier === 2) { ctx.fillStyle = '#fff'; ctx.fillRect(sx - w / 2, top, w, h); ctx.strokeStyle = '#7b3fe4'; ctx.strokeRect(sx - w / 2, top, w, h); ctx.fillStyle = '#7b3fe4'; ctx.font = 'bold 15px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Verity Ballet', sx, top + h / 2 + 1); break; }
      const g = ctx.createLinearGradient(sx - w / 2, top, sx + w / 2, top + h); g.addColorStop(0, '#3a1466'); g.addColorStop(0.5, '#7a3fc4'); g.addColorStop(1, '#341060');
      ctx.fillStyle = g; ctx.fillRect(sx - w / 2, top, w, h); ctx.strokeStyle = tier >= 4 ? '#f2c94c' : '#20093c'; ctx.lineWidth = 2; ctx.strokeRect(sx - w / 2, top, w, h);
      for (let i = 0; i < 18 + tier * 8; i++) { const a = (i * 97.3 + Math.floor(tm * 3) * (i % 3)) % 1; ctx.fillStyle = `rgba(255,255,255,${0.3 + ((i * 13 + Math.floor(tm * 4)) % 7) / 10})`; ctx.fillRect(sx - w / 2 + ((i * 53) % w), top + ((i * 29) % h), 1.6, 1.6); }
      ctx.fillStyle = '#fff'; ctx.font = `italic bold ${15 + tier}px Georgia,serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Verity Ballet', sx + 6, top + h / 2 + 1);
      ctx.font = `${12 + tier}px sans-serif`; ctx.fillText('🩰', sx - w / 2 + 14, top + h / 2);
      if (tier >= 5) { ctx.strokeStyle = `rgba(255,240,150,${0.4 + 0.3 * Math.sin(tm * 3)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx - 30, top - 120); ctx.moveTo(sx, top); ctx.lineTo(sx + 30, top - 120); ctx.stroke(); }
      break;
    }
    case 'decals': { for (let i = 0; i < 2 + tier; i++) { const p = P(7.5 + i * 1.3, 10, 18 + (tier >= 4 ? Math.sin(tm * 2 + i) * 3 : 0)); ctx.fillStyle = tier >= 3 ? '#fff6b0' : '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1] - 10, 2.5, 0, 7); ctx.fill(); ctx.fillRect(p[0] - 1, p[1] - 8, 2, 8); ctx.beginPath(); ctx.moveTo(p[0] - 6, p[1] - 6); ctx.lineTo(p[0] + 6, p[1] - 9); ctx.lineWidth = 1.5; ctx.strokeStyle = ctx.fillStyle; ctx.stroke(); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + 7, p[1] - 2); ctx.stroke(); } break; }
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
        if (it.color !== '#2fb3b0') box(ctx, cx - 0.17, cy, 0.06, 0.34, 10, col, 9); else box(ctx, cx + 0.17, cy, 0.06, 0.34, 10, col, 9);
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
    case 'mural': {
      const n = [0, 3, 8, 14, 20][tier - 1] || 0; const cols = ['#f28db2', '#f6c344', '#b18cf0', '#ff9a76', '#79c6f0', '#ffffff'];
      for (let i = 0; i < n; i++) { const yy = 3.5 + ((i * 0.83) % 5.8), h = 34 + ((i * 17) % 34); const [sx, sy] = P(0.02, yy, h); ctx.strokeStyle = '#4f9a5a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(sx, sy + 3); ctx.lineTo(sx, sy + 14); ctx.stroke(); flower(ctx, sx, sy, 3.2 + (i % 3), cols[i % cols.length]); }
      if (tier >= 4) { const [sx, sy] = P(0.02, 3.8, 52); ctx.strokeStyle = '#4f9a5a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + 46); ctx.stroke(); flower(ctx, sx, sy, 8, '#f8c81c'); }
      if (tier >= 3) { const [sx, sy] = P(0.02, 6.6, 64); ctx.save(); ctx.translate(sx, sy); ctx.transform(1, -0.5, 0, 1, 0, 0); ctx.fillStyle = '#6b4f8a'; ctx.font = 'italic 9px Georgia,serif'; ctx.textAlign = 'center'; ctx.fillText('passion with purpose', 0, 0); ctx.restore(); }
      if (tier >= 5 && Math.floor(tm * 2) % 3 === 0) emoji(ctx, '🌸', 0.3, 5 + Math.sin(tm) * 2, 50 + Math.sin(tm * 2) * 10, 10);
      break;
    }
    case 'merch': {
      box(ctx, x, y, 0.9, 0.35, 6, '#c89a5c'); ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; const a = P(x - 0.45, y, 30), b = P(x + 0.45, y, 30); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      const n = Math.min(6, 1 + tier); for (let i = 0; i < n; i++) { const p = P(x - 0.4 + i * 0.16, y, 29); ctx.fillStyle = tier >= 3 && i % 2 ? '#222' : '#7b3fe4'; ctx.fillRect(p[0] - 3, p[1], 6, 14); }
      if (tier >= 5) emoji(ctx, '🛗', x + 0.5, y, 30, 12);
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
    case 'lights': { const n = 2 + tier; for (let i = 0; i < n; i++) { const a = P(7 + i * 7 / n, 5.3, 110), b = P(7 + i * 7 / n, 9.6, 110); ctx.strokeStyle = tier >= 4 ? `hsl(${(i * 50 + tm * 30) % 360},90%,75%)` : '#fffbe6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } if (tier >= 5) { ctx.fillStyle = `rgba(120,255,200,${0.15 + 0.08 * Math.sin(tm)})`; poly(ctx, [P(6, 5, 120), P(15, 5, 120), P(15, 10, 100), P(6, 10, 100)], ctx.fillStyle); } break; }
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
    case 'lamp': { const [sx, sy] = P(x, y, 0); ctx.fillStyle = '#555'; ctx.fillRect(sx - 1, sy - 34, 2, 34); if (tier === 1) emoji(ctx, '🔦', x, y, 6, 10); else if (tier === 3) { ctx.fillStyle = `hsl(${(tm * 40) % 360},80%,60%)`; ctx.beginPath(); ctx.ellipse(sx, sy - 38, 5, 8, 0, 0, 7); ctx.fill(); } else if (tier >= 4) { ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(sx, sy - 40, 7, 0, 7); ctx.fill(); for (let i = 0; i < 6; i++) { const a = tm * 2 + i; ctx.fillStyle = `hsla(${i * 60},90%,70%,.7)`; ctx.fillRect(sx + Math.cos(a) * 22, sy - 30 + Math.sin(a) * 10, 3, 3); } } else { ctx.fillStyle = '#ffe9a6'; ctx.beginPath(); ctx.moveTo(sx - 7, sy - 32); ctx.lineTo(sx + 7, sy - 32); ctx.lineTo(sx + 4, sy - 42); ctx.lineTo(sx - 4, sy - 42); ctx.fill(); } if (tier >= 5) { const g = ctx.createLinearGradient(0, sy - 90, 0, sy - 50); g.addColorStop(0, `rgba(120,255,180,${0.35 + 0.15 * Math.sin(tm)})`); g.addColorStop(1, 'rgba(160,100,255,0)'); ctx.fillStyle = g; poly(ctx, [P(10, 0, 74), P(13, 0, 74), P(13, 3, 40), P(10, 3, 40)], g); } break; }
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
