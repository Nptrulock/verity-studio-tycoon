/* tiny WebAudio synth: blips, coins, fanfares and an original music-box loop (no recorded or copyrighted music) */
(function () {
let ac = null, master = null, musicGain = null, musicOn = false, nextT = 0, step = 0, timer = null;
const S = { muted: false, music: true };
function ctx() { if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; try { ac = new AC(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination); musicGain = ac.createGain(); musicGain.gain.value = 0.11; musicGain.connect(master); } catch (e) { ac = null; } } return ac; }
function tone(f, d, type, vol, when, dest) {
  const a = ctx(); if (!a || S.muted) return; const t = (when || a.currentTime);
  const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + d + 0.02);
}
const N = n => 440 * Math.pow(2, (n - 69) / 12);
let lastCoin = 0;
const SFX = {
  tap() { tone(880, 0.06, 'triangle', 0.12); },
  build() { [72, 76, 79, 84].forEach((n, i) => tone(N(n), 0.18, 'triangle', 0.22, ac && ac.currentTime + i * 0.06)); },
  coin() { const a = ctx(); if (!a) return; if (a.currentTime - lastCoin < 0.12) return; lastCoin = a.currentTime; tone(N(88), 0.08, 'square', 0.05); tone(N(93), 0.12, 'square', 0.05, a.currentTime + 0.06); },
  promote() { [67, 71, 74, 79, 83].forEach((n, i) => tone(N(n), 0.25, 'triangle', 0.22, ac && ac.currentTime + i * 0.09)); },
  bad() { tone(220, 0.25, 'sawtooth', 0.08); tone(180, 0.3, 'sawtooth', 0.08, ac && ac.currentTime + 0.12); },
  pop() { tone(N(84), 0.07, 'sine', 0.2); tone(N(91), 0.09, 'sine', 0.15, ac && ac.currentTime + 0.05); },
  card(r) { const base = 72 + r * 2; [0, 4, 7, 12].slice(0, 2 + Math.min(2, r)).forEach((d, i) => tone(N(base + d), 0.3, 'triangle', 0.2, ac && ac.currentTime + i * 0.07)); },
  fanfare() { [60, 64, 67, 72, 67, 72, 76, 79].forEach((n, i) => tone(N(n), 0.32, 'triangle', 0.2, ac && ac.currentTime + i * 0.14)); },
};
// original 8-bar waltz in 3/4 for the music box
const MEL = [76, 79, 83, 81, 79, 76, 74, 76, 79, 78, 74, 71, 72, 76, 79, 81, 83, 84, 83, 79, 76, 74, 72, 71];
const BASS = [52, 55, 47, 50, 48, 52, 43, 47];
function sched() {
  const a = ctx(); if (!a || !musicOn) return;
  while (nextT < a.currentTime + 0.4) {
    const beat = 0.38; const m = MEL[step % MEL.length];
    if (!S.muted && S.music) { tone(N(m), 0.5, 'sine', 0.5, nextT, musicGain); tone(N(m + 12), 0.25, 'sine', 0.08, nextT, musicGain); if (step % 3 === 0) tone(N(BASS[Math.floor(step / 3) % BASS.length]), 0.9, 'triangle', 0.35, nextT, musicGain); }
    nextT += beat; step++;
  }
}
window.VS = {
  S, unlock() { const a = ctx(); if (a && a.state === 'suspended') a.resume(); },
  play(n, x) { try { SFX[n] && SFX[n](x); } catch (e) { } },
  music(on) { musicOn = on; const a = ctx(); if (!a) return; if (on && !timer) { nextT = a.currentTime + 0.1; timer = setInterval(sched, 150); } if (!on && timer) { clearInterval(timer); timer = null; } },
  setMuted(m) { S.muted = m; }, setMusic(m) { S.music = m; },
};
})();
