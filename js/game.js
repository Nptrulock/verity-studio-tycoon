/* Verity Ballet Studio Tycoon — simulation */
(function () {
const D = window.VD;
const SAVE_KEY = 'verity.tycoon.v2'; // v2: portrait build, one-class start, rounded prices
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let S = null;
const G = { D, chars: [], fx: [], listeners: {}, realT: 0, gains: [], debug: { noEvents: false } };
G.on = (ev, fn) => (G.listeners[ev] = G.listeners[ev] || []).push(fn);
const emit = (ev, a, b) => (G.listeners[ev] || []).forEach(f => f(a, b));
const toast = (msg, kind) => emit('toast', msg, kind || 'info');

// ---------- new game ----------
function looks(adult) {
  const skins = ['#f6d7c3', '#eac0a0', '#d9a37f', '#b97d58', '#8d5a3b', '#6b4430'];
  const hairs = ['#3b2a1e', '#6b4226', '#a0642c', '#e2b65a', '#f1d99a', '#1d1a1a', '#b3402e', '#7a4f9a'];
  const leos = ['#222', '#222', '#222', '#3d2b6b', '#7c3fe0', '#2a4d8f', '#1f6f63', '#b03060'];
  return { skin: pick(skins), hair: pick(hairs), leo: pick(leos), bun: Math.random() < 0.65, boy: Math.random() < 0.13, adult: !!adult, h: adult ? 1.25 : rnd(0.82, 1.08) };
}
function newStudent(lv, adult) {
  const st = {};
  const base = D.LV_REQ[lv] || 0;
  D.STATS.forEach(k => st[k] = clamp(base + rnd(-1, 4), 0, 100));
  const age = adult ? ri(22, 61) : lv === 0 ? ri(3, 5) : clamp(5 + lv + ri(0, 3), 6, 18);
  return { id: 's' + Math.random().toString(36).slice(2, 8), name: pick(D.FIRST) + ' ' + pick(D.LAST), age, adult: !!adult, lv, st, smile: 70, classes: [], ens: false, inj: 0, look: looks(adult), joined: 0, sessions: 0, sticker: -1 };
}
function fresh() {
  const s = {
    v: 2, cash: 250, smiles: 0, glitter: 0, week: 1, dow: 0, time: D.OPEN[0], dayN: 1, season: 0,
    build: {}, unlocked: {}, teachers: {}, classes: {}, students: [], applicants: [], events: [], absent: [],
    goal: 0, ach: {}, cnt: { classes: 0, shows: 0, surprises: 0, enrolled: 0, promos: 0, packs: 0, mazes: 0, tours: 0 },
    reh: 0, cost: 10, tours: {}, cards: {}, showTier: {}, showTries: 0, today: [], showReady: false, showWait: 0,
    settings: { mute: false, speed: 1, music: true }, lastSave: Date.now(), rate10: 0, appT: 30, started: false,
  };
  D.ITEMS.forEach(it => s.build[it.id] = it.start || 0);
  Object.keys(D.ROOMS).forEach(r => s.unlocked[r] = !D.LOCKS[r]);
  // onboarding: ONE teacher (Miss Hannah) and ONE class; everything else unlocks as the studio grows
  D.TEACHERS.forEach(t => { s.teachers[t.id] = { hired: t.id === 'hannah', energy: 100 }; s.cards[t.id] = t.id === 'hannah' ? { classic: 1 } : {}; });
  D.CLASSES.forEach(c => s.classes[c.id] = { teacher: null, on: !!c.starter });
  [[1], [1], [2], [1]].forEach(([lv]) => { const st = newStudent(lv); s.students.push(st); });
  return s;
}
G.newGame = function () { S = G.S = fresh(); G.chars = []; G.fx = []; S.students.forEach(st => place(st)); G.autoAssign(true); startDay(); save(); };

// ---------- derived ----------
G.tier = id => S.build[id] || 0;
const broken = id => S.events.some(e => e.id === id);
G.broken = broken;
G.eff = function () {
  const e = { checkin: 0, comfort: 0, curb: 0, smile: 0, qA: 0, qB: 0, capA: 0, capB: 0, regen: 0, tuition: 0, reg: 0, merch: 0, costume: 0, show: 0, safety: 0, idle: 0, power: 0, hvac: 0, strength: 0, lounge: 0 };
  D.ITEMS.forEach(it => {
    const t = S.build[it.id] || 0; if (!t || !S.unlocked[it.room]) return;
    for (const k in it.eff) e[k] = (e[k] || 0) + it.eff[k] * t;
    if (it.lounge) e.lounge += t;
  });
  if (broken('coffee')) e.regen -= 2 * G.tier('coffee');
  if (broken('chair')) e.comfort *= 0.5;
  if (broken('toilet')) e.smile -= 6;
  if (broken('sign')) e.curb = 0;
  return e;
};
G.stars = function () { let n = 0; D.STAR_SMILES.forEach((v, i) => { if (S.smiles >= v) n = i; }); return n; };
G.level = function () { const s = S.smiles; if (s < 40000) { let n = 1; D.STAR_SMILES.forEach((v, i) => { if (s >= v) n = i + 1; }); return n; } return 6 + Math.floor((s - 40000) / 25000); };
G.cardCopies = tid => Object.values(S.cards[tid] || {}).reduce((a, b) => a + b, 0);
G.cardLv = function (tid) { const c = G.cardCopies(tid); let L = 0; D.CARD_LV.forEach((v, i) => { if (i > 0 && c >= v) L = i; }); return Math.max(1, L); };
G.bestRarity = function (tid) { let r = 0; D.VARIANTS.forEach(v => { if ((S.cards[tid] || {})[v.id]) r = Math.max(r, v.r); }); return r; };
G.tStat = function (tid, k) { const t = D.TEACHER[tid]; return t.st[k] * (1 + 0.1 * (G.cardLv(tid) - 1)) * Math.sqrt(D.RARITY[G.bestRarity(tid)].mult); };
G.tPower = tid => Math.round(D.STATS.reduce((a, k) => a + G.tStat(tid, k), 0) * 10);
G.cardPower = (tid, vid) => { const v = D.VARIANTS.find(x => x.id === vid); return Math.round(D.STATS.reduce((a, k) => a + D.TEACHER[tid].st[k], 0) * 10 * D.RARITY[v.r].mult * (1 + 0.1 * (G.cardLv(tid) - 1))); };
G.studioPower = () => D.TEACHERS.reduce((a, t) => a + (S.teachers[t.id].hired ? G.tPower(t.id) : 0), 0);
G.cap = function (c) {
  if (c.cap) return c.cap;
  const e = G.eff(); const tb = S.classes[c.id].teacher ? Math.floor(G.cardLv(S.classes[c.id].teacher) / 2) : 0;
  return Math.round((c.room === 'A' ? 8 : 6) + (c.room === 'A' ? e.capA : e.capB) * 0.7 + tb);
};
G.roomOf = c => c.room === 'A' ? 'studioA' : 'studioB';
G.perClass = c => c.priv ? 50 : c.rate / 5; // round game numbers: $10 / 15 / 20 / 25 / 30 a class
G.quality = function (c, tid) {
  tid = tid || S.classes[c.id].teacher; if (!tid) return 0;
  const e = G.eff(); let fs = 0, m = 0;
  for (const k in c.focus) { fs += c.focus[k]; m += c.focus[k] * G.tStat(tid, k); }
  let q = m / (fs * 10);
  const t = D.TEACHER[tid]; if (c.lv[0] <= t.specLv[1] && c.lv[1] >= t.specLv[0]) q *= 1.12;
  const rq = c.room === 'A' ? e.qA : e.qB;
  q *= Math.min(1.7, 0.72 + 0.022 * rq);
  q *= 0.6 + 0.4 * (S.teachers[tid].energy / 100);
  if (c.room === 'A' && broken('speaker')) q *= 0.8;
  if (c.room === 'B' && broken('breaker')) q *= 0.7;
  if (broken('thermo')) q *= 0.85;
  if (c.room === 'A' && !G.tier('marleyA')) q *= 0.8;
  if (c.room === 'B' && !G.tier('marleyB')) q *= 0.8;
  return q;
};
G.checkinTime = function (tier) { let t = 4.2 / (1 + 0.55 * (tier - 1)); if (broken('kiosk')) t *= 4; return t; };
G.kiosks = () => D.ITEMS.filter(it => it.kiosk && G.tier(it.id) > 0);
G.enrolledIn = cid => S.students.filter(s => s.classes.includes(cid)).length;
G.classRunsThisWeek = c => S.classes[c.id].on && S.unlocked[G.roomOf(c)];
G.monthly = st => st.classes.reduce((a, cid) => a + D.CLASS[cid].rate, 0);

// ---------- placement ----------
function fits(st, c) {
  if (c.priv) return false;
  if (c.ens && !st.ens) return false;
  if (c.adult && c.id !== 'tatap' && !st.adult) return false;
  if (!c.adult && st.adult) return false;
  if (st.lv < c.lv[0] || st.lv > c.lv[1]) return false;
  return true;
}
G.fits = fits;
function place(st) {
  st.classes = st.classes.filter(cid => fits(st, D.CLASS[cid]) && S.classes[cid].on);
  const want = (st.adult ? 1 : 2) + (st.ens ? 2 : 0);
  const cands = D.CLASSES.filter(c => S.classes[c.id].on && fits(st, c) && !st.classes.includes(c.id) && S.unlocked[G.roomOf(c)] && G.enrolledIn(c.id) < G.cap(c))
    .sort((a, b) => (S.classes[b.id].teacher ? 1 : 0) - (S.classes[a.id].teacher ? 1 : 0) || (a.ens ? -1 : 0) || G.enrolledIn(a.id) - G.enrolledIn(b.id));
  for (const c of cands) {
    if (st.classes.length >= want) break;
    if (st.classes.some(x => { const o = D.CLASS[x]; return o.day === c.day && o.start < c.start + c.dur && c.start < o.start + o.dur; })) continue;
    st.classes.push(c.id);
  }
  return st.classes.length;
}
G.place = place;
G.placementFor = function (lv, adult) { const tmp = newStudent(lv, adult); tmp.classes = []; place(tmp); return tmp.classes; };
G.toggleEns = function (sid) { const st = S.students.find(s => s.id === sid); if (!st || st.adult) return; st.ens = !st.ens; place(st); toast(st.ens ? `🧥 ${st.name} joined the Verity Ballet Ensemble! (Jacket optional: $35)` : `${st.name} left the Ensemble.`); save(); };

// ---------- teacher assignment ----------
function busy(tid, c) { return D.CLASSES.some(o => o.id !== c.id && S.classes[o.id].teacher === tid && o.day === c.day && o.start < c.start + c.dur + 5 && c.start < o.start + o.dur + 5); }
G.teacherFree = (tid, c) => S.teachers[tid].hired && !busy(tid, c);
G.assign = function (cid, tid) { const c = D.CLASS[cid]; if (tid && !G.teacherFree(tid, c)) return false; S.classes[cid].teacher = tid || null; S.students.forEach(st => { if (st.classes.length < 2) place(st); }); save(); return true; };
G.cycleTeacher = function (cid) {
  const c = D.CLASS[cid]; const opts = [null].concat(D.TEACHERS.filter(t => G.teacherFree(t.id, c)).map(t => t.id));
  const cur = S.classes[cid].teacher; const i = opts.indexOf(cur); const nx = opts[(i + 1) % opts.length];
  S.classes[cid].teacher = nx; save(); return nx;
};
G.autoAssign = function (quiet) {
  let n = 0;
  D.CLASSES.filter(c => S.classes[c.id].on && !S.classes[c.id].teacher && S.unlocked[G.roomOf(c)]).forEach(c => {
    const best = D.TEACHERS.filter(t => G.teacherFree(t.id, c)).sort((a, b) => G.quality(c, b.id) - G.quality(c, a.id))[0];
    if (best) { S.classes[c.id].teacher = best.id; n++; }
  });
  if (!quiet) toast(n ? `📋 Assigned teachers to ${n} class${n > 1 ? 'es' : ''}.` : 'Every class that can have a teacher already has one.');
  save(); return n;
};
G.hire = function (tid, free) {
  const t = D.TEACHER[tid]; const ts = S.teachers[tid]; if (ts.hired) return false;
  if (!free) { if (G.stars() < t.stars || S.cash < t.hire) return false; spend(t.hire); }
  ts.hired = true; ts.energy = 100; if (!G.cardCopies(tid)) S.cards[tid].classic = 1;
  toast(`🎉 ${t.name} joined the faculty!`, 'good'); goalCheck(); achCheck(); emit('hired', tid); save(); return true;
};

// ---------- money ----------
function gain(n, x, y, label) {
  S.cash += n; G.gains.push([G.realT, n]);
  if (x != null) G.fx.push({ k: 'txt', x, y, t: 0, life: 1.6, s: label || ('+$' + fmt(n)), c: '#1f9e4b' });
}
G.gain = gain;
function spend(n) { S.cash -= n; }
function fmt(n) { n = Math.round(n); if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M'; if (n >= 1e4) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + 'K'; return n.toLocaleString('en-US'); }
G.fmt = fmt;
function addSmiles(n, x, y) { n = Math.max(0, Math.round(n)); S.smiles += n; if (x != null && n) G.fx.push({ k: 'txt', x, y, t: 0, life: 1.4, s: '+' + n + ' 😊', c: '#e0559a' }); }
G.addSmiles = addSmiles;

// ---------- building ----------
G.costOf = function (id) {
  const it = D.ITEM[id]; const t = S.build[id] || 0; if (t >= 5) return null;
  let cash = 0, prev = 0; for (let k = 0; k <= t; k++) { let v = D.nice(it.base * Math.pow(2.35, k)); if (v <= prev) v = D.NICE[D.NICE.indexOf(prev) + 1]; prev = v; cash = v; } // round 1·2.5·5 steps
  const glitter = it.lounge && t >= 3 ? (t === 3 ? 2 : 5) : 0;
  return { cash, glitter };
};
G.canBuild = function (id) { const c = G.costOf(id); return c && S.unlocked[D.ITEM[id].room] && S.cash >= c.cash && S.glitter >= c.glitter; };
G.build = function (id) {
  if (!G.canBuild(id)) return false;
  const c = G.costOf(id); spend(c.cash); S.glitter -= c.glitter; S.build[id] = (S.build[id] || 0) + 1;
  const it = D.ITEM[id];
  if (it.kiosk && S.events.some(e => e.id === 'kiosk')) { /* stays glitched */ }
  G.fx.push({ k: 'pop', id, t: 0, life: 0.7 });
  for (let i = 0; i < 14; i++) G.fx.push({ k: 'spark', x: it.x, y: it.y, vx: rnd(-1.5, 1.5), vy: rnd(-1.5, 1.5), h: rnd(10, 30), t: 0, life: rnd(0.6, 1.1), c: pick(['#ffd34d', '#ff7fb6', '#a974ff', '#6fe3c8', '#fff']) });
  emit('built', id); goalCheck(); achCheck(); save(); return true;
};
G.unlock = function (room) {
  const L = D.LOCKS[room]; if (!L || S.unlocked[room]) return false;
  if (S.cash < L.cost || G.stars() < L.stars) return false;
  spend(L.cost); S.unlocked[room] = true;
  toast(`🔓 ${D.ROOMS[room].name} is open!`, 'good'); emit('unlocked', room);
  if (room === 'studioB') { G.autoAssign(true); S.students.forEach(place); }
  save(); return true;
};
G.canAddClass = function (cid) { const c = D.CLASS[cid]; return !S.classes[cid].on && S.unlocked[G.roomOf(c)] && S.cash >= c.add && G.stars() >= (c.stars || 0); };
G.addClass = function (cid) {
  const c = D.CLASS[cid]; if (!G.canAddClass(cid)) return false;
  spend(c.add); S.classes[cid].on = true;
  const best = D.TEACHERS.filter(t => G.teacherFree(t.id, c)).sort((a, b) => G.quality(c, b.id) - G.quality(c, a.id))[0];
  if (best) S.classes[cid].teacher = best.id;
  S.students.forEach(st => { if (st.classes.length < 2) place(st); });
  toast(`🗓️ ${c.name} added on ${D.DAYS[c.day]}s!`, 'good'); goalCheck('addclass'); save(); return true;
};

// ---------- registration ----------
function newApplicant() {
  // mostly send families who fit an open class (an occasional mismatch keeps the "add a class" decision alive)
  let st, adult, lv;
  for (let k = 0; k < 12; k++) {
    adult = Math.random() < 0.14;
    lv = adult ? ri(0, 2) : Math.random() < 0.35 ? 0 : Math.random() < 0.75 ? ri(1, 2) : ri(3, 6);
    st = newStudent(lv, adult);
    if (Math.random() < 0.08) break;
    const tmp = Object.assign({}, st, { classes: [] }); if (place(tmp)) break;
  }
  st.want = adult ? 'adult ballet' : lv === 0 ? pick(['preballet', 'scarves', 'tap', 'preballet']) : pick(D.WANTS);
  st.exp = 260; st.app = true;
  S.applicants.push(st); spawnApplicant(st);
  emit('applicant', st);
}
G.newApplicant = newApplicant;
G.enroll = function (aid) {
  const i = S.applicants.findIndex(a => a.id === aid); if (i < 0) return false;
  const st = S.applicants[i];
  const tmp = Object.assign({}, st, { classes: [] }); place(tmp);
  if (!tmp.classes.length) { toast(`No open class fits ${st.name.split(' ')[0]} yet. Assign teachers, add a class, or add cubbies for more room.`, 'warn'); return false; }
  S.applicants.splice(i, 1);
  delete st.app; delete st.exp; delete st.want; st.classes = tmp.classes; st.joined = S.dayN;
  S.students.push(st); S.cnt.enrolled++;
  const ch = G.chars.find(c => c.ref === st.id && c.type === 'app');
  if (ch) { ch.type = 'student'; ch.bubble = pick(['Yay!!', 'I\'m a Verity dancer!', 'Can I start today?']); ch.bt = 2.5; walkTo(ch, 'out', D.NODES.OUT, () => ch.gone = true); }
  addSmiles(10, 1.2, 9);
  toast(`📝 ${st.name} registered! ${st.classes.map(c => D.CLASS[c].name).join(' + ')} · No registration fee.`, 'good');
  goalCheck(); achCheck(); save(); return true;
};
G.decline = function (aid) {
  const i = S.applicants.findIndex(a => a.id === aid); if (i < 0) return;
  const st = S.applicants.splice(i, 1)[0]; const ch = G.chars.find(c => c.ref === st.id);
  if (ch) { ch.bubble = 'Maybe next season!'; ch.bt = 2; walkTo(ch, 'out', D.NODES.OUT, () => ch.gone = true); }
  save();
};
G.sticker = function (sid) { const st = S.students.find(s => s.id === sid); if (!st || st.sticker === S.dayN) return false; st.sticker = S.dayN; st.smile = clamp(st.smile + 8, 0, 100); addSmiles(5); save(); return true; };

// ---------- walk graph ----------
const ADJ = {}; D.EDGES.forEach(([a, b]) => { (ADJ[a] = ADJ[a] || []).push(b); (ADJ[b] = ADJ[b] || []).push(a); });
function nearestNode(x, y) { let best = null, bd = 1e9; for (const k in D.NODES) { const [nx, ny] = D.NODES[k]; const d = (nx - x) ** 2 + (ny - y) ** 2; if (d < bd) { bd = d; best = k; } } return best; }
function roomAt(x, y) { for (const k of Object.keys(D.ROOMS)) { if (k !== 'out' && D.inRoom(k, x, y)) return k; } return 'out'; }
G.roomAt = roomAt;
function nodePath(a, b) { const prev = { [a]: null }; const q = [a]; while (q.length) { const n = q.shift(); if (n === b) break; for (const m of ADJ[n] || []) if (!(m in prev)) { prev[m] = n; q.push(m); } } const p = []; let n = b; while (n) { p.unshift(n); n = prev[n]; } return p; }
function walkTo(ch, room, pt, done) {
  const from = roomAt(ch.x, ch.y);
  const pts = [];
  if (from !== room) {
    const a = from === 'out' ? 'OUT' : (D.ROOM_NODE[from] || nearestNode(ch.x, ch.y));
    const b = D.ROOM_NODE[room] || nearestNode(pt[0], pt[1]);
    const np = nodePath(a, b);
    np.forEach((n, i) => { if (i === 0 && (from === 'lobby' || from === 'hall' || from === 'out')) { /* go straight to the graph */ } pts.push(D.NODES[n].slice()); });
    if (from === 'hall' || from === 'lobby') { const nn = nearestNode(ch.x, ch.y); const np2 = nodePath(nn, b); pts.length = 0; np2.forEach(n => pts.push(D.NODES[n].slice())); }
  }
  pts.push([pt[0], pt[1]]);
  ch.path = pts; ch.done = done || null; ch.dance = false; ch.sit = false;
}
G.walkTo = walkTo;

// ---------- characters ----------
let cid = 0;
function mk(type, ref, look, x, y) { const c = { id: ++cid, type, ref, look, x, y, path: [], speed: rnd(1.4, 1.9), dir: 1, ph: Math.random() * 6, bubble: null, bt: 0 }; G.chars.push(c); return c; }
function spawnApplicant(st) {
  const c = mk('app', st.id, st.look, D.NODES.OUT[0] + rnd(-1, 1), D.NODES.OUT[1]);
  const spots = D.SPOTS.applicants;
  const used = G.chars.filter(o => o.type === 'app' && o !== c).length;
  const p = spots[used % spots.length];
  walkTo(c, 'lobby', [p[0] + rnd(-0.1, 0.1), p[1]], () => { c.bubble = pick(['Hi! Can I sign up?', 'Do you have ' + st.want + '?', 'Is this the ballet place?', 'I want to dance!']); c.bt = 3; c.wait = true; });
  c.bubble = '❓'; c.bt = 1;
}
function teacherChar(tid) { return G.chars.find(c => c.type === 'teacher' && c.ref === tid); }
function ensureTeachers() {
  D.TEACHERS.forEach(t => { if (S.teachers[t.id].hired && !teacherChar(t.id)) { const p = loungeSpot(); const c = mk('teacher', t.id, null, p[0], p[1]); c.speed = 1.8; c.home = true; } });
}
function loungeSpot() { const a = S.unlocked.lounge ? D.SPOTS.lounge : D.SPOTS.loungeLocked; return [rnd(a[0], a[1]), rnd(a[2], a[3])]; }
function goHome(c) { const p = loungeSpot(); walkTo(c, S.unlocked.lounge ? 'lounge' : 'hall', p, () => { c.home = true; }); c.home = false; }

// ---------- day / sessions ----------
function startDay() {
  S.time = D.OPEN[S.dow]; S.absent = []; S.showReady = false;
  S.today = D.CLASSES.filter(c => c.day === S.dow && S.classes[c.id].on).sort((a, b) => a.start - b.start).map(c => ({ id: c.id, st: 'wait', att: [], late: {} }));
  S.students.forEach(s => { if (s.inj && s.inj <= S.dayN) { s.inj = 0; } });
  S.cost = clamp(S.cost + G.eff().costume * 0.5, 0, 100);
  if (S.dayN > 1) { S.glitter += 1; toast('✨ Daily sparkle: +1 glitter', 'good'); }
  G.chars = G.chars.filter(c => c.type === 'teacher');
  emit('day');
}
G.startDay = startDay;
function endDay() {
  // finish anything still open
  S.today.forEach(se => { if (se.st === 'run') finishSession(se); });
  const summary = { classes: S.today.filter(s => s.st === 'done').length, canceled: S.today.filter(s => s.st === 'cancel').length };
  if (S.dow === 5) { S.showReady = true; S.showWait = 0; emit('showday'); return; }
  S.dow++; S.dayN++; startDay(); emit('summary', summary);
}
G.endDay = endDay;
function slotPos(room, i) {
  const g = D.SPOTS.slots[room] || D.SPOTS.slots.studioA;
  const col = i % g.cols, row = Math.floor(i / g.cols) % 4;
  return [g.x0 + col * g.dx + (row % 2) * 0.4, g.y0 + row * g.dy];
}
function spawnArrivals(se) {
  const c = D.CLASS[se.id]; const room = G.roomOf(c);
  const att = S.students.filter(s => s.classes.includes(c.id) && !(s.inj > S.dayN - 1 && s.inj) && !S.absent.includes(s.id));
  se.att = att.map(s => s.id); se.ci = {};
  att.forEach((st, i) => {
    const ch = mk('student', st.id, st.look, D.NODES.OUT[0] + rnd(-2, 2), D.NODES.OUT[1] + rnd(0, 0.5));
    ch.delay = rnd(0, 13); ch.session = se.id; ch.slot = i; ch.room = room; ch.state = 'arrive'; ch.hidden = true;
    if (!st.adult && st.age < 9 && Math.random() < 0.55) { const p = mk('parent', null, looks(true), ch.x + 0.4, ch.y); p.delay = ch.delay; p.hidden = true; p.state = 'arrive'; p.session = se.id; }
  });
}
function queueAt(k) { return G.chars.filter(c => c.q === k.id).sort((a, b) => a.qi - b.qi); }
function kq(k, i) { const d = D.SPOTS.kioskQueue, g = D.SPOTS.kioskGap + i * D.SPOTS.kioskStep; return [k.x + d[0] * g, k.y + d[1] * g]; }
function joinQueue(ch) {
  const ks = G.kiosks();
  if (!ks.length) { ch.q = 'desk'; ch.qi = Date.now() + Math.random(); const n = G.chars.filter(c => c.q === 'desk').length; walkTo(ch, 'lobby', [D.SPOTS.desk.x + (n % 3) * 0.5, D.SPOTS.desk.y + Math.floor(n / 3) * D.SPOTS.desk.row], () => ch.state = 'queue'); ch.state = 'toq'; return; }
  let best = ks[0], bn = 1e9; ks.forEach(k => { const n = queueAt(k).length; if (n < bn) { bn = n; best = k; } });
  ch.q = best.id; ch.qi = Date.now() + Math.random();
  walkTo(ch, 'lobby', kq(best, bn), () => ch.state = 'queue'); ch.state = 'toq';
}
function processQueues(gm) {
  const ks = G.kiosks(); const groups = ks.map(k => ({ id: k.id, x: k.x, y: k.y, tier: G.tier(k.id) }));
  if (!ks.length) groups.push({ id: 'desk', x: D.SPOTS.desk.x, y: D.SPOTS.desk.y, tier: 0.4, desk: true });
  groups.forEach(k => {
    const q = G.chars.filter(c => c.q === k.id).sort((a, b) => a.qi - b.qi);
    q.forEach((c, i) => { if (c.state === 'queue' && !c.path.length) { const [tx, ty] = k.desk ? [k.x + (i % 3) * 0.5, k.y + Math.floor(i / 3) * D.SPOTS.desk.row] : kq(k, i); if (Math.abs(c.y - ty) + Math.abs(c.x - tx) > 0.05) c.path = [[tx, ty]]; } });
    const f = q[0]; if (!f || f.state !== 'queue') return;
    f.ct = (f.ct || 0) + gm;
    if (f.ct >= G.checkinTime(Math.max(1, k.tier))) {
      f.q = null; f.state = 'go';
      const st = S.students.find(s => s.id === f.ref); const c = D.CLASS[f.session]; const se = S.today.find(s => s.id === f.session);
      if (st && c && se) {
        const pay = Math.round(G.perClass(c) * (1 + 0.04 * G.eff().tuition));
        gain(pay, k.x, k.y - 0.2);
        const m = G.eff().merch; if (m > 0) gain(m * 0.6);
        se.ci[st.id] = true; if (S.time > c.start) se.late[st.id] = true;
        if (broken('kiosk') && Math.random() < 0.5) { f.bubble = pick(['It called me Sugar Plum!', 'Bonjour?', 'The kiosk winked at me.']); f.bt = 2; }
      }
      const room = f.room; const p = slotPos(room, f.slot);
      if (Math.random() < 0.35) walkTo(f, 'changing', [rnd(D.SPOTS.changing[0], D.SPOTS.changing[1]), rnd(D.SPOTS.changing[2], D.SPOTS.changing[3])], () => { f.wait2 = 2; f.after = () => walkTo(f, room, p, () => { f.state = 'inclass'; }); });
      else walkTo(f, room, p, () => { f.state = 'inclass'; });
    }
  });
}
function sessionTick(gm) {
  const t = S.time;
  S.today.forEach(se => {
    const c = D.CLASS[se.id]; const room = G.roomOf(c);
    if (se.st === 'wait' && t >= c.start - 18) {
      if (!S.unlocked[room]) { se.st = 'skip'; return; }
      spawnArrivals(se); se.st = 'arrive';
    }
    if (se.st === 'arrive' && t >= c.start - 6 && !se.tsent) {
      se.tsent = true; const tid = S.classes[c.id].teacher;
      if (tid && S.teachers[tid].hired) { const ch = teacherChar(tid); if (ch) { ch.home = false; ch.session = se.id; walkTo(ch, room, D.SPOTS.teach[c.room].slice(), () => { ch.state = 'teach'; }); } }
    }
    if (se.st === 'arrive' && t >= c.start) {
      const tid = S.classes[c.id].teacher;
      if (!tid || !S.teachers[tid].hired) {
        se.st = 'cancel';
        if (se.att.length) { toast(`😟 ${c.name} was canceled. No teacher! Tap 🗓️ Classes to assign one.`, 'warn'); }
        S.students.filter(s => se.att.includes(s.id)).forEach(s => s.smile = clamp(s.smile - 10, 0, 100));
        G.chars.filter(ch => ch.session === se.id && ch.type !== 'teacher').forEach(ch => { ch.q = null; ch.bubble = '😢'; ch.bt = 2; ch.hidden = false; walkTo(ch, 'out', D.NODES.OUT, () => ch.gone = true); });
      } else { se.st = 'run'; se.q = G.quality(c); emit('classStart', se.id); }
    }
    if (se.st === 'run') {
      const tid = S.classes[c.id].teacher; const ts = S.teachers[tid];
      ts.energy = clamp(ts.energy - 0.28 * gm, 0, 100);
      if (t >= c.start + c.dur) finishSession(se);
    }
  });
}
function finishSession(se) {
  const c = D.CLASS[se.id]; const tid = S.classes[c.id].teacher; const e = G.eff();
  const q = G.quality(c, tid); se.st = 'done';
  let total = 0; const room = G.roomOf(c); const ctr = D.SPOTS.center[c.room];
  const present = S.students.filter(s => se.ci && se.ci[s.id]);
  present.forEach(st => {
    const late = se.late[st.id];
    const sm = (4 + 9 * q + e.smile * 0.25 + Math.min(10, e.comfort * 0.2)) * (late ? 0.7 : 1) * (1 + 0.02 * G.cardLv(tid));
    total += sm;
    st.smile = clamp(st.smile + (45 + 45 * q + e.smile * 0.6 - st.smile) * 0.35 - (late ? 4 : 0), 0, 100);
    st.sessions++;
    let fsum = 0; for (const k in c.focus) fsum += c.focus[k];
    D.STATS.forEach(k => {
      const w = (c.focus[k] || 0) / fsum; const base = 0.25 / D.STATS.length; // every class trains a little of everything
      const g = (w * 9 + base * 9) * 0.35 * q * (G.tStat(tid, k) / 8) * (1 - st.st[k] / 115) * (c.priv ? 2.2 : 1) * (1 + 0.015 * e.strength * (k === 'strength'));
      st.st[k] = clamp(st.st[k] + g, 0, 100);
    });
    checkPromote(st);
    // injury (rare): safer floors make it rarer
    if (Math.random() < 0.004 * (G.tier(c.room === 'A' ? 'marleyA' : 'marleyB') ? 1 : 2) / (1 + 0.15 * e.safety) && !G.debug.noEvents) { st.inj = S.dayN + 2; toast(`🧊 ${st.name} rolled an ankle in ${c.name}. Ice and rest for 2 days.`, 'warn'); }
  });
  if (c.reh) S.reh = clamp(S.reh + (present.length ? 10 + 14 * q : 0), 0, 100);
  else if (c.ens) S.reh = clamp(S.reh + 5 * q, 0, 100);
  else S.reh = clamp(S.reh + (present.length ? 2.5 : 0), 0, 100);
  if (c.sew) S.cost = clamp(S.cost + 8, 0, 100);
  addSmiles(total, ctr[0], ctr[1] - 0.5);
  if (present.length) S.cnt.classes++;
  if (present.length) emit('classDone', { name: c.name, n: present.length, smiles: Math.round(total), q, tid });
  // quitting: very unhappy dancers may take a break
  present.forEach(st => { if (st.smile < 18 && Math.random() < 0.25) { S.students = S.students.filter(s => s !== st); toast(`💔 ${st.name} is taking a break from dance. (Smiles were too low.)`, 'warn'); } });
  G.chars.filter(ch => ch.session === se.id).forEach(ch => {
    if (ch.type === 'teacher') { ch.state = null; ch.session = null; goHome(ch); return; }
    ch.state = 'leave'; ch.q = null; ch.hidden = false; ch.bubble = Math.random() < 0.3 ? pick(['That was fun!', 'Bye Miss ' + (tid ? D.TEACHER[tid].name.split(' ')[1] : '') + '!', 'I got better!', '😊😊😊']) : null; ch.bt = 2;
    walkTo(ch, 'out', [D.NODES.OUT[0] + rnd(-2, 2), D.NODES.OUT[1] + 0.4], () => ch.gone = true);
  });
  goalCheck(); achCheck();
}
function checkPromote(st) {
  if (st.lv >= 8) return;
  const avg = D.STATS.reduce((a, k) => a + st.st[k], 0) / D.STATS.length;
  if (avg >= D.LV_REQ[st.lv + 1]) {
    st.lv++; S.cnt.promos++; place(st);
    toast(`🎉 ${st.name} was promoted to ${st.adult ? 'Adult ' : ''}${D.LEVELS[st.lv]}!`, 'good');
    const ch = G.chars.find(c => c.ref === st.id); if (ch) { for (let i = 0; i < 20; i++) G.fx.push({ k: 'spark', x: ch.x, y: ch.y, vx: rnd(-1, 1), vy: rnd(-1, 1), h: rnd(20, 50), t: 0, life: 1.2, c: pick(['#ffd34d', '#ff7fb6', '#a974ff']) }); ch.bubble = 'I leveled up!!'; ch.bt = 3; }
    addSmiles(25); emit('promote', st);
  }
}

// ---------- events ----------
function rollEvent() {
  const e = G.eff();
  const opts = D.EVENTS.filter(ev => {
    if (ev.kind === 'break') { if (S.events.some(x => x.id === ev.id)) return false; if (ev.need && !G.tier(ev.need)) return false; if (ev.id === 'kiosk' && !G.kiosks().length) return false; return true; }
    return true;
  });
  const wt = ev => ev.id === 'sign' ? 0.35 : ev.id === 'breaker' ? 1 / (1 + e.power * 0.3) : ev.id === 'thermo' ? 1 / (1 + e.hvac * 0.3) : ev.id === 'kiosk' ? 1.4 : ev.kind === 'fun' ? 0.8 : ev.id === 'snowday' ? (S.season < 2 ? 0.5 : 0.05) : 1;
  if (S.events.filter(x => D.EVENTS.find(d => d.id === x.id).kind === 'break').length >= 2) return;
  const tot = opts.reduce((a, o) => a + wt(o), 0); let r = Math.random() * tot; let ev = opts[0];
  for (const o of opts) { r -= wt(o); if (r <= 0) { ev = o; break; } }
  fire(ev.id);
}
function fire(id) {
  const ev = D.EVENTS.find(e => e.id === id); if (!ev) return;
  if (ev.kind === 'break') {
    const inst = { id, t: S.dayN };
    if (ev.glitch) inst.text = 'The kiosk ' + pick(D.KIOSK_GLITCHES) + ' Check-in is super slow.';
    S.events.push(inst);
    emit('event', ev, inst);
    return;
  }
  let text = ev.text;
  if (id === 'injury') { const st = pick(S.students.filter(s => !s.inj)); if (!st) return; st.inj = S.dayN + 2; text = st.name + ' ' + ev.text; }
  if (id === 'absent') { const n = ri(1, 3); const ids = S.students.filter(s => !S.absent.includes(s.id)).sort(() => Math.random() - 0.5).slice(0, n).map(s => s.id); S.absent.push(...ids); text = ids.length + ' ' + ev.text; }
  if (id === 'snowday') { S.students.forEach(s => { if (Math.random() < 0.45) S.absent.push(s.id); }); }
  if (id === 'washer' || id === 'gqt' || id === 'firstlook') { const n = id === 'gqt' ? 1 : 2; for (let i = 0; i < n; i++) if (S.applicants.length < 6) newApplicant(); if (id === 'firstlook') addSmiles(60); }
  if (id === 'review') addSmiles(100);
  if (id === 'bun') addSmiles(G.tier('bunmirror') >= 2 ? 50 : 15);
  if (id === 'vbfriday') { const m = G.eff().merch; gain(40 + m * 25); text += ` +$${fmt(40 + m * 25)}`; }
  if (id === 'ceilinghang') { if (Math.random() < 0.35) { text += ' 11 SECONDS! NEW RECORD!'; S.ach.hang11 || unlockAch('hang11'); addSmiles(80); } else { text += ' 9.8 seconds. So close!'; addSmiles(30); } }
  emit('event', ev, { id, text, fun: true });
}
G.fire = fire;
G.fix = function (id) {
  const i = S.events.findIndex(e => e.id === id); if (i < 0) return false;
  const ev = D.EVENTS.find(e => e.id === id);
  if (S.cash < ev.fix) return false;
  spend(ev.fix); S.events.splice(i, 1);
  toast(`🔧 Fixed: ${ev.title.replace(/!$/, '')}${id === 'sign' ? ' The sign is back where it belongs.' : ''}`, 'good');
  if (id === 'sign') unlockAch('signfix');
  emit('fixed', id); save(); return true;
};

// ---------- shows & tours ----------
G.showCast = function () {
  let cast = S.students.filter(s => s.ens && !s.adult && !(s.inj > 0));
  if (cast.length < 6) cast = cast.concat(S.students.filter(s => !s.ens && !s.adult && !(s.inj > 0)).slice(0, 6 - cast.length + 4));
  return cast;
};
// shows start tiny (Clara & the Nutcracker) and grow a scene at a time when you master them (★★)
G.showDef = function (si) {
  si = si == null ? S.season : si; const se = D.SEASONS[si]; const n = se.tiers.length;
  const i = Math.min(n - 1, (S.showTier || {})[se.id] || 0);
  const roles = []; se.tiers.slice(0, i + 1).forEach(t => roles.push(...t.add));
  return { i, n, name: se.tiers[i].n, roles, next: se.tiers[i + 1] || null, thr: 45 + 7 * i, final: i === n - 1 };
};
G.showStars = (score, thr) => score >= thr + 18 ? 3 : score >= thr ? 2 : score >= thr - 22 ? 1 : 0;
G.showScore = function () {
  const cast = G.showCast(); const e = G.eff(); const def = G.showDef();
  const avgLv = cast.length ? cast.reduce((a, s) => a + s.lv, 0) / cast.length : 0;
  const need = Math.max(3, def.roles.length * 2);
  const tal = Math.min(100, avgLv * 14 + Math.min(1, cast.length / need) * 40);
  const sc = 0.4 * S.reh + 0.3 * S.cost + 0.2 * tal + Math.min(10, e.show * 0.8);
  return { score: Math.round(sc), cast, tal: Math.round(tal), def, need };
};
G.performShow = function () {
  const se = D.SEASONS[S.season]; const r = G.showScore(); const e = G.eff();
  const def = r.def; const stars = G.showStars(r.score, def.thr);
  const audience = Math.round(18 + e.comfort * 2.5 + e.curb * 1.5 + r.cast.length * 2);
  const tickets = Math.round(audience * 10 * (0.6 + r.score / 120) * (1 + 0.3 * def.i) / 10) * 10;
  const sm = Math.round(r.cast.length * 15 * (stars + 1) + audience * 3);
  const gl = 1 + stars * 2;
  gain(tickets); addSmiles(sm); S.glitter += gl; S.cnt.shows++;
  r.cast.forEach(s => s.smile = clamp(s.smile + 10 * (stars + 1), 0, 100));
  const mastered = stars >= 2;
  const res = { season: se, stars, audience, tickets, smiles: sm, glitter: gl, score: r.score, cast: r.cast.length, tierName: def.name, tier: def.i, tiers: def.n, mastered, next: mastered ? def.next : null, final: def.final };
  S.showTier = S.showTier || {};
  if (mastered) { S.cnt.mastered = (S.cnt.mastered || 0) + 1; if (!def.final) S.showTier[se.id] = def.i + 1; }
  unlockAch('show1'); if (stars >= 3) unlockAch('show3'); if (se.id === 'nut') unlockAch('mk');
  goalCheck('show');
  S.tours = {}; S.week++;
  // the same show keeps growing until its full version is mastered, then the next season's show begins (tiny again)
  if (mastered && def.final) { S.season = (S.season + 1) % D.SEASONS.length; S.reh = 0; S.cost = Math.round(S.cost * 0.35); S.showTries = 0; res.newSeason = true; }
  else { S.reh = Math.round(S.reh * (mastered ? 0.3 : 0.6)); S.cost = Math.round(S.cost * (mastered ? 0.5 : 0.8)); S.showTries = mastered ? 0 : (S.showTries || 0) + 1; }
  S.showReady = false; S.dow = 0; S.dayN++; startDay();
  if (res.newSeason) toast(`${D.SEASONS[S.season].icon} A new season begins: ${D.SEASONS[S.season].name}! It starts small: ${G.showDef().name}.`, 'good');
  else if (mastered) toast(`🎭 Mastered! Next week ${se.show.split(' · ')[0]} grows: ${def.next.n} joins the show.`, 'good');
  else toast(`🎭 Keep rehearsing! Score ★★ (${def.thr}+) to add the next scene.`, 'good');
  save(); return res;
};
G.tour = function (id) {
  const T = D.TOURS.find(t => t.id === id); if (!T || S.tours[id] || Object.keys(S.tours).length >= 2) return false;
  const cast = G.showCast(); if (cast.length < 3) return false;
  const tid = D.TEACHERS.filter(t => S.teachers[t.id].hired).sort((a, b) => S.teachers[b.id].energy - S.teachers[a.id].energy)[0];
  if (!tid || S.teachers[tid.id].energy < 25) return false;
  S.teachers[tid.id].energy -= 25; S.tours[id] = true; S.cnt.tours++;
  addSmiles(T.smiles + cast.length * 5); S.reh = clamp(S.reh + 8, 0, 100);
  for (let i = 0; i < T.regs; i++) if (S.applicants.length < 6) newApplicant();
  unlockAch('tour'); save();
  return { name: T.name, smiles: T.smiles + cast.length * 5, regs: T.regs, teacher: tid.name };
};
G.sew = function () { if (S.cost >= 100) return false; S.cost = clamp(S.cost + 0.6 + G.tier('ribbon') * 0.25, 0, 100); return true; };

// ---------- cards ----------
G.codexOpen = () => G.stars() >= 1; // the card Codex opens at studio ★2
G.packCost = function (p) { const P = D.PACKS.find(x => x.id === p); if (P.cash) return { cash: Math.min(5000, D.nice(P.cash * (1 + 0.25 * S.cnt.packs))) }; return { glitter: P.glitter }; };
G.canPull = function (p) { if (!G.codexOpen()) return false; const c = G.packCost(p); return c.cash ? S.cash >= c.cash : S.glitter >= c.glitter; };
G.pull = function (p) {
  if (!G.canPull(p)) return null;
  const P = D.PACKS.find(x => x.id === p); const c = G.packCost(p);
  if (c.cash) spend(c.cash); else S.glitter -= c.glitter;
  S.cnt.packs++;
  const out = [];
  for (let i = 0; i < P.cards; i++) {
    let rar = 0; const tot = D.RARITY.reduce((a, r) => a + r.w, 0); let r = Math.random() * tot;
    for (let k = 0; k < D.RARITY.length; k++) { r -= D.RARITY[k].w; if (r <= 0) { rar = k; break; } }
    if (P.min && i === P.cards - 1 && !out.some(o => o.r >= P.min)) rar = Math.max(rar, P.min);
    const t = pick(D.TEACHERS.filter(t => S.teachers[t.id].hired || G.stars() >= t.stars)); const v = D.VARIANTS.find(v => v.r === rar);
    const before = G.cardLv(t.id); const isNew = !(S.cards[t.id][v.id]);
    S.cards[t.id][v.id] = (S.cards[t.id][v.id] || 0) + 1;
    const after = G.cardLv(t.id);
    let hired = false; if (!S.teachers[t.id].hired) { S.teachers[t.id].hired = true; S.teachers[t.id].energy = 100; hired = true; }
    out.push({ tid: t.id, vid: v.id, r: rar, isNew, lvUp: after > before, lv: after, hired });
  }
  out.filter(o => o.hired).forEach(o => { toast(`🎉 ${D.TEACHER[o.tid].name} joined the faculty from a card pack!`, 'good'); emit('hired', o.tid); });
  S.students.forEach(st => { if (st.classes.length < 2) place(st); });
  goalCheck(); achCheck(); save(); return out;
};

// ---------- goals & achievements ----------
function goalDone(id) {
  const e = S;
  switch (id) {
    case 'kiosk': return G.kiosks().length > 0;
    case 'barre': return G.tier('barreA1') > 0 || G.tier('barreA2') > 0;
    case 'enroll3': return S.cnt.enrolled >= 3;
    case 'teach': return S.cnt.classes >= 1;
    case 'smiles200': return S.smiles >= 200;
    case 'couch': return G.tier('couch') > 0;
    case 'hire': return S.teachers.noah.hired;
    case 'hire3': return D.TEACHERS.filter(t => S.teachers[t.id].hired).length >= 3;
    case 'floorA': return G.tier('marleyA') > 0;
    case 'floorLobby': return G.tier('floorLobby') > 0;
    case 'smiles150': return S.smiles >= 150;
    case 'pack': return S.cnt.packs >= 1;
    case 'classes5': return G.classCount() >= 5;
    case 'classes10': return G.classCount() >= 10;
    case 'studioB': return !!S.unlocked.studioB;
    case 'master': return (S.cnt.mastered || 0) >= 1;
    case 'glitter': return G.tier('sign') >= 3;
    case 'maze': return S.cnt.mazes >= 1;
    case 'promote': return S.cnt.promos >= 1;
    case 'addclass': return G.classCount() >= 2;
    case 'show': return S.cnt.shows >= 1;
    case 'students15': return S.students.length >= 15;
    case 'smiles2000': return S.smiles >= 2000;
  }
  return false;
}
function goalCheck() {
  let guard = 0;
  while (S.goal < D.GOALS.length && goalDone(D.GOALS[S.goal].id) && guard++ < 20) {
    const g = D.GOALS[S.goal]; S.cash += g.r; S.goal++;
    toast(`📋 Goal complete: ${g.t} · +$${g.r}`, 'goal'); emit('goal', g);
  }
}
G.goalCheck = goalCheck;
G.classCount = () => D.CLASSES.filter(c => S.classes[c.id].on).length;
// the next few things you can unlock (shown on the clipboard and in Goals)
G.unlockPath = function () {
  const out = [];
  const nextT = D.TEACHERS.filter(t => !S.teachers[t.id].hired).sort((a, b) => a.hire - b.hire)[0];
  if (nextT) out.push({ i: '👩‍🏫', t: `Hire ${nextT.name}`, need: (G.stars() < nextT.stars ? `★${nextT.stars + 1} · ` : '') + '$' + fmt(nextT.hire), ok: G.stars() >= nextT.stars && S.cash >= nextT.hire });
  const nextC = D.CLASSES.filter(c => !S.classes[c.id].on).sort((a, b) => (a.stars - b.stars) || (a.add - b.add) || (a.room > b.room ? 1 : -1))[0];
  if (nextC) out.push({ i: '🗓️', t: `Add a class (${G.classCount()} on the schedule)`, need: (G.stars() < nextC.stars ? `★${nextC.stars + 1} · ` : '') + 'from $' + fmt(nextC.add), ok: G.stars() >= nextC.stars && S.cash >= nextC.add });
  for (const r of ['lounge', 'studioB', 'storage']) if (!S.unlocked[r]) { const L = D.LOCKS[r]; out.push({ i: '🔓', t: D.ROOMS[r].name, need: (G.stars() < L.stars ? `★${L.stars + 1} · ` : '') + '$' + fmt(L.cost), ok: G.stars() >= L.stars && S.cash >= L.cost }); }
  if (!G.codexOpen()) out.push({ i: '🃏', t: 'Teacher Card Codex', need: '★2 (150 smiles)', ok: false });
  const d = G.showDef(); out.push({ i: '🎭', t: `Show: ${d.name} (${d.i + 1}/${d.n})`, need: d.next ? `★★ show adds ${d.next.n}` : 'full show! ★★ starts the next season', ok: false });
  return out;
};
function unlockAch(id) { if (S.ach[id]) return; S.ach[id] = S.dayN; S.glitter += 2; const a = D.ACH.find(x => x.id === id); toast(`🏆 ${a.i} ${a.t}! +2 glitter`, 'ach'); emit('ach', a); }
G.unlockAch = unlockAch;
function achCheck() {
  if (S.cnt.classes >= 1) unlockAch('firstplie');
  if (G.kiosks().length >= 3) unlockAch('kiosk3');
  if (G.tier('sign') >= 5) unlockAch('space');
  if (D.ITEMS.filter(i => i.lounge).every(i => G.tier(i.id) >= 3)) unlockAch('lounge3');
  if (G.tier('tank') >= 5) unlockAch('kevin');
  if (S.students.some(s => s.lv >= 4)) unlockAch('lv4');
  if (S.students.some(s => s.lv >= 8)) unlockAch('lv8');
  if (S.students.length >= 20) unlockAch('full20');
  if (S.students.length >= 40) unlockAch('full40');
  if (D.TEACHERS.every(t => S.teachers[t.id].hired)) unlockAch('allteach');
  if (S.cnt.surprises >= 10) unlockAch('surprise10');
  if (S.smiles >= 10000) unlockAch('smiles10k');
  if (S.cash >= 10000) unlockAch('rich');
}
G.achCheck = achCheck;
G.mazeDone = function (escaped, finds) {
  S.cnt.mazes++; S.cnt.surprises += finds; if (escaped) { unlockAch('maze1'); S.cost = clamp(S.cost + 10, 0, 100); }
  goalCheck(); achCheck(); save();
};
G.mazeReward = function (s) { if (s.cash) gain(s.cash); if (s.smiles) addSmiles(s.smiles); if (s.glitter) S.glitter += s.glitter; if (s.costume) S.cost = clamp(S.cost + s.costume, 0, 100); };

// ---------- main tick ----------
G.tick = function (dt) {
  if (!S) return;
  G.realT += dt;
  const sp = S.showReady ? 0 : (S.settings.speed || 0);
  const gm = dt * sp / D.MIN; // game minutes
  // characters (move in game time; idle animation in real time)
  const mv = gm;
  for (const c of G.chars) {
    c.ph += dt * 6; if (c.bt > 0) { c.bt -= dt; if (c.bt <= 0) c.bubble = null; }
    if (c.delay > 0) { c.delay -= gm; if (c.delay <= 0) { c.hidden = false; if (c.type === 'student') joinQueue(c); else if (c.type === 'parent') { const seat = parentSeat(); walkTo(c, 'lobby', seat, () => { c.sit = true; }); } } continue; }
    if (c.wait2 > 0) { c.wait2 -= gm; if (c.wait2 <= 0 && c.after) { const f = c.after; c.after = null; f(); } continue; }
    if (c.path.length) {
      const [tx, ty] = c.path[0]; const dx = tx - c.x, dy = ty - c.y; const d = Math.hypot(dx, dy); const step = c.speed * mv;
      if (dx - dy !== 0) c.dir = (dx - dy) > 0 ? 1 : -1;
      if (d <= step) { c.x = tx; c.y = ty; c.path.shift(); if (!c.path.length && c.done) { const f = c.done; c.done = null; f(); } }
      else { c.x += dx / d * step; c.y += dy / d * step; }
      c.walking = d > 0.01;
    } else c.walking = false;
    if (c.state === 'inclass') { const se = S.today.find(s => s.id === c.session); c.dance = se && se.st === 'run'; }
    if (c.type === 'teacher' && c.state === 'teach') { const se = S.today.find(s => s.id === c.session); c.dance = se && se.st === 'run'; if (c.dance && Math.random() < dt * 0.12 * sp) { c.bubble = pick(D.TEACHER[c.ref].quips); c.bt = 3.2; } }
    if (c.dance && Math.random() < dt * 0.35 * sp) G.fx.push({ k: 'txt', x: c.x, y: c.y, t: 0, life: 1.1, s: pick(['😊', '😄', '✨', '🩰', '💜']), c: '#e0559a', small: true });
    if (c.type === 'student' && c.state === 'inclass' && !c.dance && !c.bubble && Math.random() < dt * 0.02) { c.bubble = pick(D.STUDENT_QUIPS); c.bt = 2.5; }
    if (c.type === 'parent' && c.sit && !c.bubble && Math.random() < dt * 0.01) { c.bubble = pick(D.PARENT_QUIPS); c.bt = 2.5; }
  }
  G.chars = G.chars.filter(c => !c.gone);
  // parents leave with their class
  G.chars.forEach(p => { if (p.type === 'parent' && p.sit) { const se = S.today.find(s => s.id === p.session); if (!se || se.st === 'done' || se.st === 'cancel') { p.sit = false; walkTo(p, 'out', D.NODES.OUT, () => p.gone = true); } } });
  // fx
  G.fx.forEach(f => f.t += dt); G.fx = G.fx.filter(f => f.t < f.life);
  // income rate
  G.gains = G.gains.filter(g => G.realT - g[0] < 30);
  const r10 = G.gains.reduce((a, g) => a + g[1], 0) / 3; G.rate10 = r10;
  if (r10 > 0) S.rate10 = S.rate10 * 0.995 + r10 * 0.005;
  if (sp === 0) { if (S.showReady) { S.showWait += dt; } return; }
  // steady lobby trickle (snack basket, merch shelf, idle upgrades) so the $/10s pill always ticks
  G.trick = (G.trick || 0) + dt * sp;
  if (G.trick >= 2) { G.trick -= 2; const ef = G.eff(); gain(Math.max(1, Math.round(0.5 + S.students.length * 0.06 + ef.merch * 0.4 + ef.idle * 0.3))); }
  // time
  ensureTeachers();
  let left = gm;
  while (left > 0) {
    const step = Math.min(left, 1); left -= step; S.time += step;
    // teacher energy regen
    D.TEACHERS.forEach(t => { const ts = S.teachers[t.id]; if (!ts.hired) return; const ch = teacherChar(t.id); if (ch && ch.home) { const e = G.eff(); ts.energy = clamp(ts.energy + step * (S.unlocked.lounge ? 0.22 * (1 + 0.07 * Math.max(0, e.regen)) : 0.1), 0, 100); if (ts.energy < 22 && !ch.bubble && Math.random() < 0.02) { ch.bubble = 'I need coffee...'; ch.bt = 2; } } });
    sessionTick(step);
    processQueues(step);
    // applicants
    if (!broken('sign') || Math.random() < 0.2) {
      const e = G.eff();
      const rate = (1 / 300) * Math.min(2.5, 1 + 0.03 * e.curb + 0.02 * e.comfort + 0.03 * e.reg + 0.1 * G.stars()) * (S.applicants.length < 2 ? 1.4 : 1); // slower, capped growth
      if (S.applicants.length < 5 && Math.random() < rate * step) newApplicant();
    }
    S.applicants.forEach(a => a.exp -= step);
    const gone = S.applicants.filter(a => a.exp <= 0);
    gone.forEach(a => { const ch = G.chars.find(c => c.ref === a.id); if (ch) { ch.bubble = 'Going to see a movie next door instead.'; ch.bt = 2.5; walkTo(ch, 'out', D.NODES.OUT, () => ch.gone = true); } });
    if (gone.length) S.applicants = S.applicants.filter(a => a.exp > 0);
    // events (rare)
    if (!G.debug.noEvents && Math.random() < step / 700) rollEvent();
    if (S.time >= D.CLOSE[S.dow]) { endDay(); if (S.showReady) break; }
  }
  if (G.realT - (G.lastSaveT || 0) > 8) { save(); G.lastSaveT = G.realT; }
};
function parentSeat() {
  const seats = [];
  ['white_chairs', 'teal_chairs'].forEach(id => { const sd = D.SEATS[id]; if (G.tier(id)) for (let i = 0; i < 2 + G.tier(id); i++) seats.push([sd.from[0] + i * sd.step[0], sd.from[1] + i * sd.step[1]]); });
  if (G.tier('hbench')) D.SEATS.hbench.forEach(p => seats.push(p.slice()));
  const used = G.chars.filter(c => c.type === 'parent' && c.seat).map(c => c.seat.join());
  const free = seats.filter(s => !used.includes(s.join()));
  if (free.length) { const s = pick(free); return s; }
  const a = D.SPOTS.parentsAny; return [rnd(a[0], a[1]), rnd(a[2], a[3])];
}

// ---------- save / load ----------
function save() { if (!S) return; S.lastSave = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
G.save = save;
G.load = function () {
  let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { }
  if (!raw) return false;
  try {
    const s = JSON.parse(raw); if (!s || s.v !== 2) return false;
    const f = fresh();
    for (const k in f) if (!(k in s)) s[k] = f[k];
    D.ITEMS.forEach(it => { if (!(it.id in s.build)) s.build[it.id] = it.start || 0; });
    D.CLASSES.forEach(c => { if (!s.classes[c.id]) s.classes[c.id] = { teacher: null, on: !!c.starter }; });
    D.TEACHERS.forEach(t => { if (!s.teachers[t.id]) s.teachers[t.id] = { hired: false, energy: 100 }; if (!s.cards[t.id]) s.cards[t.id] = {}; });
    S = G.S = s; G.chars = []; G.fx = [];
    // restart the current day's sessions cleanly (people are not saved)
    S.today = (S.today || []).map(se => (se.st === 'arrive' || se.st === 'run') ? Object.assign(se, { st: 'skip' }) : se);
    S.applicants.forEach(a => spawnApplicant(a));
    return true;
  } catch (e) { return false; }
};
G.offline = function () {
  const away = Math.min(8 * 3600, (Date.now() - (S.lastSave || Date.now())) / 1000);
  if (away < 90) return null;
  const rate = Math.max(S.rate10, 5 + S.students.length * 0.6);
  const earned = Math.round(away / 10 * rate * 0.2 * (1 + 0.15 * G.eff().idle) / 5) * 5;
  if (earned <= 0) return null;
  S.cash += earned; save(); return { away, earned };
};
G.reset = function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } G.newGame(); };
G.SAVE_KEY = SAVE_KEY;
G.clamp = clamp; G.pick = pick; G.rnd = rnd;
window.VG = G;
})();
