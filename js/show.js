/* In-studio show: curtains up in Studio A */
(function () {
const D = window.VD;
const SH = {};
SH.open = function (G, UI, done) {
  const S = G.S; const se = D.SEASONS[S.season]; const sc = G.showScore(); const cast = sc.cast; const def = sc.def;
  const over = document.getElementById('over'); over.classList.remove('hide');
  over.innerHTML = `<canvas id="sh"></canvas><div class="ohud"><span>${se.icon} ${se.show} · ${def.name} (${def.i + 1}/${def.n})</span><button class="btn ghost" id="shSkip">Skip to bows</button></div><div class="mmsg" id="shm">The house lights dim...</div>`;
  const cv = document.getElementById('sh'); const ctx = cv.getContext('2d');
  const scenes = def.roles.map((r, i) => ({ role: r, t0: 1.5 + i * 2.6 }));
  const T = 1.5 + scenes.length * 2.6 + 1.5;
  let t = 0, raf = 0, last = performance.now(), ended = false; window.VS.play('fanfare');
  const audience = Array.from({ length: 26 }, (_, i) => ({ x: i, h: Math.random(), c: ['#5a7fa8', '#a87f5a', '#7b3fe4', '#2fb3b0', '#d23b45'][i % 5] }));
  const finish = () => {
    if (ended) return; ended = true; cancelAnimationFrame(raf);
    const res = G.performShow();
    const stars = '★'.repeat(res.stars) + '☆'.repeat(3 - res.stars);
    over.innerHTML = `<div class="codex" style="display:flex;align-items:center;justify-content:center"><div class="tcard" style="color:#3b2346">
      <div style="font-size:52px">${res.season.icon}</div><h1 style="font-size:26px">${res.season.show}</h1>
      <div style="font-size:40px;color:#f4a81c;letter-spacing:4px">${stars}</div>
      <p class="sub">${['The cast bowed bravely. Next season will be even better!', 'Lovely show! The families cheered.', 'Wonderful! Parents are still humming on the way to the car.', 'STANDING OVATION! Even the Mouse King cried.'][res.stars]}</p>
      <p class="sub">🎟️ ${res.audience} in the audience · +$${G.fmt(res.tickets)} tickets<br>😊 +${G.fmt(res.smiles)} smiles · ✨ +${res.glitter} glitter · ${res.cast} dancers in the cast</p>
      <p class="sub"><b>${res.tierName}</b> · version ${res.tier + 1} of ${res.tiers}<br>${res.mastered ? (res.final ? '🏆 You mastered the full show! A new season (and a new little show) begins.' : `🌟 Mastered! Next week the show grows: <b>${res.next.n}</b> joins.`) : 'Score ★★ next week to master it and add the next scene.'}</p>
      <p class="fine">Show score ${res.score}/100 · rehearsal, costumes and dancer levels all count.</p>
      <button class="big" id="shDone">${res.newSeason ? 'Next season' : 'Next week'}</button></div></div>`;
    document.getElementById('shDone').onclick = () => { over.classList.add('hide'); over.innerHTML = ''; UI.afterOverlay(); done && done(res); };
  };
  document.getElementById('shSkip').onclick = finish;
  const flakes = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 2 + 1 }));
  const draw = now => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt;
    const dpr = Math.min(2, window.devicePixelRatio || 1); const bw = Math.max(1, Math.round(cv.clientWidth * dpr)), bh = Math.max(1, Math.round(cv.clientHeight * dpr)); if (cv.width !== bw) cv.width = bw; if (cv.height !== bh) cv.height = bh;
    const W = cv.clientWidth, H = cv.clientHeight; if (W < 40 || H < 40) { raf = requestAnimationFrame(draw); return; } // not laid out yet
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // backdrop (Belding-style painted drop)
    const bg = ctx.createLinearGradient(0, 0, 0, H * 0.7);
    const pal = { nut: ['#1d2a5a', '#6a3d8f'], snow: ['#0f3d2a', '#3f7a52'], sea: ['#0d3b66', '#2a8fbd'], sun: ['#ff9a5a', '#ffd36a'] }[se.decor];
    bg.addColorStop(0, pal[0]); bg.addColorStop(1, pal[1]); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // mirrors + barre of Studio A behind the stage
    ctx.fillStyle = 'rgba(205,232,245,.18)'; ctx.fillRect(W * 0.08, H * 0.12, W * 0.84, H * 0.38);
    ctx.strokeStyle = '#c89a5c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(W * 0.08, H * 0.42); ctx.lineTo(W * 0.92, H * 0.42); ctx.stroke();
    // painted drop props
    ctx.save(); ctx.globalAlpha = 0.85;
    if (se.decor === 'nut') { // big tree with lights + stars
      ctx.fillStyle = '#1f6b3a'; for (let r = 0; r < 4; r++) { ctx.beginPath(); ctx.moveTo(W * 0.5, H * (0.08 + r * 0.08)); ctx.lineTo(W * (0.42 - r * 0.03), H * (0.2 + r * 0.08)); ctx.lineTo(W * (0.58 + r * 0.03), H * (0.2 + r * 0.08)); ctx.fill(); }
      for (let k = 0; k < 18; k++) { ctx.fillStyle = ['#ffd34d', '#ff6b8b', '#7ad7ff'][k % 3]; ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 2 + k)); ctx.beginPath(); ctx.arc(W * (0.5 + Math.sin(k * 2.3) * (0.02 + (k % 4) * 0.025)), H * (0.15 + (k % 4) * 0.08), 3, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 0.85; ctx.fillStyle = '#ffd34d'; ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⭐', W * 0.5, H * 0.09);
      ctx.fillStyle = '#5a2f1a'; ctx.fillRect(W * 0.12, H * 0.2, W * 0.12, H * 0.28); ctx.fillStyle = '#ffb347'; ctx.fillRect(W * 0.135, H * 0.24, W * 0.09, H * 0.1); // fireplace
    } else if (se.decor === 'sea') { for (let k = 0; k < 14; k++) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W * ((k * 0.13 + t * 0.01) % 1), H * (0.45 - ((t * 0.05 + k * 0.07) % 0.4)), 4 + k % 5, 0, 7); ctx.stroke(); } ctx.fillStyle = '#e06b8b'; ctx.fillRect(W * 0.15, H * 0.3, 8, H * 0.2); ctx.fillRect(W * 0.82, H * 0.28, 8, H * 0.22); }
    else if (se.decor === 'snow') { ctx.fillStyle = '#2d6b3e'; [0.15, 0.27, 0.73, 0.85].forEach(x => { ctx.beginPath(); ctx.moveTo(W * x, H * 0.18); ctx.lineTo(W * (x - 0.05), H * 0.48); ctx.lineTo(W * (x + 0.05), H * 0.48); ctx.fill(); }); }
    else { ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(W * 0.78, H * 0.2, 40, 0, 7); ctx.fill(); ctx.strokeStyle = '#3a7bd5'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, H * 0.45); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * 0.45 + Math.sin(x / 40 + t * 2) * 5); ctx.stroke(); }
    ctx.restore();
    // stage floor (gray Marley)
    ctx.fillStyle = '#8e9096'; ctx.beginPath(); ctx.moveTo(0, H * 0.78); ctx.lineTo(W, H * 0.78); ctx.lineTo(W * 0.9, H * 0.5); ctx.lineTo(W * 0.1, H * 0.5); ctx.fill();
    // spotlight
    const sp = ctx.createRadialGradient(W / 2, H * 0.62, 10, W / 2, H * 0.62, W * 0.4); sp.addColorStop(0, 'rgba(255,250,220,.35)'); sp.addColorStop(1, 'rgba(255,250,220,0)'); ctx.fillStyle = sp; ctx.fillRect(0, 0, W, H);
    // current scene
    const i = Math.min(scenes.length - 1, Math.max(0, Math.floor((t - 1.5) / 2.6)));
    const sc0 = scenes[i]; const role = sc0.role; const lt = t - sc0.t0;
    if (t > 1.2) document.getElementById('shm').textContent = `${role}${role.includes('Mouse King') ? ' 🐭👑' : role.includes('Snow') ? ' ❄️' : role.includes('Flower') ? ' 🌸' : role.includes('Mice') ? ' 🐭' : ''}`;
    const group = cast.length ? cast.filter((_, k) => k % scenes.length === i % scenes.length || cast.length < scenes.length) : [];
    const n = Math.max(3, Math.min(8, group.length || 3));
    for (let k = 0; k < n; k++) {
      const L = (group[k] && group[k].look) || { skin: '#eac0a0', hair: '#6b4226', leo: '#222' };
      const x = W * (0.2 + 0.6 * (n === 1 ? 0.5 : k / (n - 1))) + Math.sin(t * 2 + k) * 16, y = H * 0.66 - Math.abs(Math.sin(t * 3 + k)) * 18;
      const big = role.includes('Mouse King') && k === 0; const s = big ? 2.8 : 1.7;
      const col = role.includes('Mice') || role.includes('Mouse') ? '#8b8b93' : role.includes('Snow') ? '#ffffff' : role.includes('Flower') ? '#ff9ecb' : role.includes('Soldier') ? '#c0283a' : role.includes('Fish') || role.includes('Sea') ? '#4cc7c2' : role.includes('Dwarf') ? '#6a8f3a' : L.leo;
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, H * 0.7, 12 * s, 4 * s, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#f7c6d0'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x - 3 * s, y - 10 * s); ctx.lineTo(x - 6 * s, y); ctx.moveTo(x + 3 * s, y - 10 * s); ctx.lineTo(x + 6 * s, y + Math.sin(t * 6 + k) * 4); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y - 18 * s, 7 * s, 9 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(x, y - 12 * s, 12 * s, 3.5 * s, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = L.skin; ctx.lineWidth = 2.5 * s; const a = Math.sin(t * 4 + k); ctx.beginPath(); ctx.moveTo(x - 5 * s, y - 22 * s); ctx.lineTo(x - 13 * s, y - 30 * s - a * 6); ctx.moveTo(x + 5 * s, y - 22 * s); ctx.lineTo(x + 13 * s, y - 30 * s + a * 6); ctx.stroke();
      if (col === '#8b8b93') { ctx.fillStyle = '#8b8b93'; ctx.beginPath(); ctx.arc(x - 6 * s, y - 40 * s, 4 * s, 0, 7); ctx.arc(x + 6 * s, y - 40 * s, 4 * s, 0, 7); ctx.fill(); }
      ctx.fillStyle = col === '#8b8b93' ? '#8b8b93' : L.skin; ctx.beginPath(); ctx.arc(x, y - 33 * s, 8 * s, 0, 7); ctx.fill();
      if (col !== '#8b8b93') { ctx.fillStyle = L.hair; ctx.beginPath(); ctx.arc(x, y - 35 * s, 8 * s, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(x, y - 43 * s, 3 * s, 0, 7); ctx.fill(); }
      ctx.fillStyle = col === '#8b8b93' ? '#d22' : '#2b1d2e'; ctx.beginPath(); ctx.arc(x - 3 * s, y - 33 * s, 1.2 * s, 0, 7); ctx.arc(x + 3 * s, y - 33 * s, 1.2 * s, 0, 7); ctx.fill();
      if (big) { ctx.fillStyle = '#f2c94c'; ctx.beginPath(); ctx.moveTo(x - 9 * s, y - 42 * s); ctx.lineTo(x - 6 * s, y - 50 * s); ctx.lineTo(x, y - 45 * s); ctx.lineTo(x + 6 * s, y - 50 * s); ctx.lineTo(x + 9 * s, y - 42 * s); ctx.fill(); }
    }
    if (role.includes('Snow') || se.decor === 'snow') { ctx.fillStyle = '#fff'; flakes.forEach(f => { f.y += dt * (0.05 + f.s * 0.03); if (f.y > 0.8) f.y = 0; ctx.beginPath(); ctx.arc(f.x * W, f.y * H, f.s, 0, 7); ctx.fill(); }); }
    // audience silhouettes (parents in blue chairs)
    audience.forEach(a => { const x = (a.x + 0.5) / audience.length * W; const y = H * 0.9 + Math.sin(t * 5 + a.x) * (t > T - 2 ? 4 : 0.5); ctx.fillStyle = a.c; ctx.beginPath(); ctx.arc(x, y - 18, 9, 0, 7); ctx.fill(); ctx.fillRect(x - 11, y - 10, 22, 30); ctx.fillStyle = '#2fb3b0'; ctx.fillRect(x - 13, y + 8, 26, 12); });
    // curtains
    const open = Math.min(1, t / 1.4) * (t > T - 0.6 ? Math.max(0, (T - t) / 0.6) : 1);
    ctx.fillStyle = '#8a1430'; ctx.fillRect(0, 0, W * 0.5 * (1 - open) + W * 0.06, H * 0.8); ctx.fillRect(W - W * 0.5 * (1 - open) - W * 0.06, 0, W * 0.5 * (1 - open) + W * 0.06, H * 0.8);
    ctx.fillStyle = '#6b0f24'; ctx.fillRect(0, 0, W, H * 0.06);
    if (t > T - 2.2) { ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 34px "Baloo 2",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👏 Bravo! 👏', W / 2, H * 0.3); }
    if (t >= T) { finish(); return; }
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  SH.finish = finish;
};
window.VSH = SH;
})();
