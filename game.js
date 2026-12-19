(() => {
const $ = id => document.getElementById(id);
const cv = $('c'), cx = cv.getContext('2d');
const W = 400, H = 600, STALL = 470;
const FLAV = [{n:'Adrak',c:'#ff9f1c',l:'A'},{n:'Elaichi',c:'#2ec27e',l:'E'},{n:'Masala',c:'#b05cff',l:'M'}];
const rnd = (a, b) => a + Math.random() * (b - a);
const MODES = [
  {id:'noob',name:'Noob',emoji:'🐣',d:'Bohot easy: dheere bhoot, 5 lives, x0.5 score',speed:.7,sp:1.4,lives:5,angry:45,ramp:.6,score:.5},
  {id:'rookie',name:'Rookie',emoji:'🙂',d:'Easy: aaram se, 4 lives, x0.75 score',speed:.85,sp:1.2,lives:4,angry:25,ramp:.8,score:.75},
  {id:'pro',name:'Pro',emoji:'😎',d:'Normal: asli maza, 3 lives, x1 score',speed:1,sp:1,lives:3,angry:15,ramp:1,score:1},
  {id:'heroic',name:'Heroic',emoji:'🔥',d:'Hard: tez bhoot, jaldi gussa, x1.5 score',speed:1.25,sp:.8,lives:3,angry:6,ramp:1.2,score:1.5},
  {id:'grandmaster',name:'Grandmaster',emoji:'👑',d:'Insane: bohot tez, sirf 2 lives, x2 score',speed:1.5,sp:.65,lives:2,angry:0,ramp:1.4,score:2}
];
const STEPS = [
  {t:'Namaste! 👋 Bhoot ke pet pe letter dekho. A = Adrak 🟠. Neeche Adrak button tap karo.',g:[{c:0}]},
  {t:'Ab E = Elaichi 🟢. Elaichi button tap karo.',g:[{c:1}]},
  {t:'M = Masala 🟣. Masala button tap karo.',g:[{c:2}]},
  {t:'Do bhoot ek saath! Jo sabse neeche hai (dotted ring) wahi pehle serve hota hai.',g:[{c:1},{c:0}]},
  {t:'Ye gussa bhoot 👹 hai. Isko chai nahi dena! 🧹 Shoo button tap karo.',g:[{angry:1}]},
  {t:'Golden bhoot 💛! Iski chai pilao. Real game mein saari lives wapas milti hain.',g:[{gold:1,c:0}]},
  {t:'Combo time! 5 bhoot lagatar sahi pilao, score x2 ho jaata hai.',g:[{c:0},{c:1},{c:2},{c:0},{c:1}]}
];
const FREE_TXT = 'Free practice! Sab type ke bhoot aayenge. Is trial mein lives nahi katti. Time khatam hone tak khelo.';
const INTRO = 'Raat ke chaiwale ho tum! Bhoot ke pet ka color dekho aur wahi chai pilao.';

// Lightweight, original sound effects and ambient music generated with Web Audio.
const audio = (() => {
  let ctx = null, master = null, sfxBus = null, musicBus = null;
  let musicNodes = [], musicTimer = null, noteIndex = 0;
  let soundOn = true, musicOn = true, volume = .45;
  try {
    soundOn = localStorage.getItem('ghostchai-sound') !== 'off';
    musicOn = localStorage.getItem('ghostchai-music') !== 'off';
    const savedVolume = localStorage.getItem('ghostchai-volume');
    if (savedVolume !== null) volume = Math.max(0, Math.min(1, +savedVolume));
  } catch (e) {}

  function init() {
    if (ctx) return true;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    ctx = new AudioContext();
    master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = soundOn ? 1 : 0; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? .22 : 0; musicBus.connect(master);
    return true;
  }
  function unlock() {
    if (!init()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function tone(freq, duration, type='sine', level=.12, endFreq=null, bus=sfxBus, delay=0) {
    if (!ctx || !bus) return;
    const t = ctx.currentTime + delay, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(1,endFreq), t + duration);
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002,level), t + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(gain); gain.connect(bus); osc.start(t); osc.stop(t + duration + .03);
  }
  function sfx(name) {
    if (!soundOn) return;
    unlock();
    if (!ctx) return;
    if (name === 'click') tone(620,.055,'sine',.045,820);
    else if (name === 'ghost') tone(260,.24,'triangle',.055,390);
    else if (name === 'pour') { tone(520,.12,'sine',.05,390); tone(680,.1,'sine',.035,520,sfxBus,.08); }
    else if (name === 'correct') { [523,659,784].forEach((f,i)=>tone(f,.14,'sine',.085,null,sfxBus,i*.075)); }
    else if (name === 'wrong') { tone(210,.18,'sawtooth',.075,115); tone(145,.2,'triangle',.05,90,sfxBus,.08); }
    else if (name === 'life') { tone(160,.24,'triangle',.09,75); }
    else if (name === 'gold') { [660,784,988,1175].forEach((f,i)=>tone(f,.2,'sine',.08,null,sfxBus,i*.07)); }
    else if (name === 'shoo') { tone(520,.18,'triangle',.07,170); }
    else if (name === 'start') { [392,523,659].forEach((f,i)=>tone(f,.16,'sine',.07,null,sfxBus,i*.09)); }
    else if (name === 'win') { [523,659,784,1047].forEach((f,i)=>tone(f,.22,'sine',.08,null,sfxBus,i*.11)); }
    else if (name === 'gameover') { [440,349,262,196].forEach((f,i)=>tone(f,.28,'triangle',.075,f*.72,sfxBus,i*.17)); }
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    musicNodes.forEach(n => { try { n.stop(); } catch(e) {} });
    musicNodes = [];
  }
  function startMusic() {
    if (!musicOn || !init()) return;
    unlock(); stopMusic();
    const drone = (freq, vol) => {
      const o=ctx.createOscillator(), g=ctx.createGain();
      o.type='sine'; o.frequency.value=freq; g.gain.value=vol;
      o.connect(g); g.connect(musicBus); o.start(); musicNodes.push(o);
    };
    drone(110,.12); drone(164.81,.065);
    const melody=[220,261.63,293.66,261.63,196,220,174.61,196];
    musicTimer=setInterval(() => {
      if (!ctx || !musicOn || ctx.state !== 'running') return;
      tone(melody[noteIndex % melody.length],.42,'sine',.045,null,musicBus);
      noteIndex++;
    },520);
  }
  function setSound(on) {
    soundOn=on; if (sfxBus) sfxBus.gain.setTargetAtTime(on?1:0,ctx.currentTime,.03);
    try { localStorage.setItem('ghostchai-sound',on?'on':'off'); } catch(e) {}
  }
  function setMusic(on) {
    musicOn=on;
    if (musicBus && ctx) musicBus.gain.setTargetAtTime(on?.22:0,ctx.currentTime,.08);
    try { localStorage.setItem('ghostchai-music',on?'on':'off'); } catch(e) {}
    if (on) startMusic(); else stopMusic();
  }
  function setVolume(v) {
    volume=Math.max(0,Math.min(1,v));
    if (master && ctx) master.gain.setTargetAtTime(volume,ctx.currentTime,.04);
    try { localStorage.setItem('ghostchai-volume',String(volume)); } catch(e) {}
  }
  function refreshButtons() {
    const sb=document.getElementById('soundBtn'), mb=document.getElementById('musicBtn'), vol=document.getElementById('volume');
    if (sb) { sb.textContent=soundOn?'🔊':'🔇'; sb.classList.toggle('audio-off',!soundOn); sb.setAttribute('aria-pressed',String(soundOn)); }
    if (mb) { mb.textContent=musicOn?'🎵':'🎵̸'; mb.classList.toggle('audio-off',!musicOn); mb.setAttribute('aria-pressed',String(musicOn)); }
    if (vol) vol.value=Math.round(volume*100);
  }
  return {unlock,sfx,startMusic,setSound,setMusic,setVolume,refreshButtons,get soundOn(){return soundOn;},get musicOn(){return musicOn;}};
})();


let S = 1, ox = 0, oy = 0, dpr = 1;
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  const w = cv.clientWidth, h = cv.clientHeight;
  cv.width = w * dpr; cv.height = h * dpr;
  S = Math.min(w / W, h / H) * dpr;
  ox = (cv.width - W * S) / 2; oy = (cv.height - H * S) / 2;
}
addEventListener('resize', resize); resize();

let modeI = 2;
try { const s = localStorage.getItem('ghostchai-mode'); if (s !== null && +s >= 0 && +s < 5) modeI = +s; } catch (e) {}
const M = () => MODES[modeI];
let best = 0, tut = null, maxLives = 3;
function loadBest() { best = 0; try { best = +localStorage.getItem('ghostchai-best-' + M().id) || 0; } catch (e) {} }
loadBest();

let state = 'menu', ghosts = [], parts = [], pops = [];
let score = 0, lives = 3, combo = 0, time = 0, spawnT = 0, shake = 0, flash = 0, now = 0;

function hud() {
  $('score').textContent = score;
  if (!tut) $('lives').textContent = '❤️'.repeat(lives) + '🖤'.repeat(Math.max(0, maxLives - lives));
  const m = mult();
  $('combo').textContent = combo >= 3 ? 'x' + m + ' combo 🔥' : '';
}
const mult = () => Math.min(5, 1 + Math.floor(combo / 5));

function setHints(t) {
  document.querySelectorAll('#controls button').forEach(b => b.classList.remove('hint'));
  if (!t) return;
  (t.angry ? $('shoo') : document.querySelector('.chai[data-i="' + t.c + '"]')).classList.add('hint');
}
function begin(isTut) {
  audio.unlock(); audio.sfx('start'); if (audio.musicOn) audio.startMusic();
  ghosts = []; parts = []; pops = [];
  score = 0; combo = 0; time = 0; shake = 0; flash = 0; spawnT = .5;
  tut = isTut ? { i: -1, t: 120, q: [], pend: 0, wait: .6, qt: 0, free: false, fs: 0 } : null;
  maxLives = M().lives; lives = maxLives;
  state = 'play'; $('ov').classList.add('hide');
  $('coach').classList.toggle('hide', !isTut); $('skip').classList.toggle('hide', !isTut);
  if (isTut) $('coach').textContent = 'Trial shuru! 2 minute ka practice. Tayyar ho jao...';
  setHints(null); hud();
}
const start = () => begin(false);
function showMain(title, msg, goTxt) {
  $('title').innerHTML = title; $('msg').textContent = msg; $('go').textContent = goTxt;
  $('modeBtn').textContent = '🎯 Mode: ' + M().emoji + ' ' + M().name;
  $('mainView').classList.remove('hide'); $('modeView').classList.add('hide'); $('ov').classList.remove('hide');
}
function endTut() {
  if (!tut) return;
  audio.sfx('win');
  tut = null; state = 'over'; ghosts = []; setHints(null);
  $('coach').classList.add('hide'); $('skip').classList.add('hide');
  hud(); showMain('Trial<br>khatam! 🎓', 'Ab tum ready ho. Mode chuno aur Play dabao!', '▶ Play');
}
function buildModes() {
  const box = $('modeList'); box.innerHTML = '';
  MODES.forEach((m, i) => {
    const b = document.createElement('button');
    b.className = 'mode' + (i === modeI ? ' sel' : '');
    b.innerHTML = '<b>' + m.emoji + ' ' + m.name + '</b><small>' + m.d + '</small>';
    b.onclick = () => {
      audio.sfx('click');
      modeI = i; try { localStorage.setItem('ghostchai-mode', i); } catch (e) {}
      loadBest(); showMain('Ghost<br>Chai ☕', m.name + ' mode set! Best: ' + best + '. Play dabao!', '▶ Play');
    };
    box.appendChild(b);
  });
}
function over() {
  audio.sfx('gameover');
  state = 'over'; setHints(null);
  let msg = 'Score: ' + score + ' | Best (' + M().name + '): ' + best;
  if (score > best) { best = score; try { localStorage.setItem('ghostchai-best-' + M().id, best); } catch (e) {} msg = 'Naya record: ' + score + ' points! 🎉'; }
  setTimeout(() => { if (state === 'over') showMain('Stall<br>band! 😵', msg, 'Phir se'); }, 600);
}

function mk(o) {
  const g = { x: 0, bx: rnd(50, 350), y: -30, c: o.c != null ? o.c : Math.floor(rnd(0, 3)), ph: rnd(0, 6), st: 'in', t: 0, angry: !!o.angry, gold: !!o.gold, step: !!o.step };
  g.x = g.bx; ghosts.push(g); return g;
}
function spawn() {
  audio.sfx('ghost');
  const r = Math.random(), o = {};
  if (time > M().angry && r < .14) o.angry = 1;
  else if (lives < maxLives && r < .22) o.gold = 1;
  mk(o);
}
function tutUpdate(dt) {
  tut.t -= dt;
  if (tut.t <= 0) { endTut(); return; }
  $('lives').textContent = '⏱ ' + Math.floor(tut.t / 60) + ':' + String(Math.floor(tut.t % 60)).padStart(2, '0');
  if (tut.q.length) {
    tut.qt -= dt;
    if (tut.qt <= 0) { const d = tut.q.shift(); d.step = 1; mk(d); tut.qt = 1.2; }
  } else if (!tut.free && tut.pend === 0) {
    tut.wait -= dt;
    if (tut.wait <= 0) {
      tut.i++;
      if (tut.i >= STEPS.length) { tut.free = true; tut.fs = .5; $('coach').textContent = FREE_TXT; }
      else { const s = STEPS[tut.i]; $('coach').textContent = s.t; tut.q = s.g.map(x => Object.assign({}, x)); tut.pend = s.g.length; tut.qt = 0; }
    }
  } else if (tut.free) {
    tut.fs -= dt;
    if (tut.fs <= 0) { tut.fs = rnd(1.1, 1.8); const r = Math.random(), o = {}; if (r < .2) o.angry = 1; else if (r < .32) o.gold = 1; mk(o); }
  }
  setHints(target());
}
function target() {
  let t = null;
  for (const g of ghosts) if (g.st === 'in' && g.y > 0 && (!t || g.y > t.y)) t = g;
  return t;
}
function pop(txt, x, y, col) { pops.push({ txt, x, y, l: .9, col: col || '#ffd166' }); }
function burst(x, y, col, n) {
  for (let i = 0; i < n; i++) parts.push({ x, y, vx: rnd(-140, 140), vy: rnd(-170, 60), l: rnd(.4, .8), c: col });
}
function hurt() {
  audio.sfx('wrong');
  combo = 0; flash = .2; shake = tut ? 5 : 12; hud();
  if (tut) return;
  lives--; audio.sfx('life'); hud(); shake = 12; flash = .25;
  try { navigator.vibrate && navigator.vibrate(50); } catch (e) {}
  if (lives <= 0) over();
}
function happy(g, pts) {
  audio.sfx(g.gold ? 'gold' : 'correct');
  g.st = 'happy'; g.t = 0; combo++;
  const gain = Math.round(pts * mult() * (tut ? 1 : M().score)); score += gain;
  if (g.gold) { lives = maxLives; pop('Lives full! 💛', g.x, g.y - 30, '#ffd166'); }
  pop('+' + gain, g.x, g.y, '#fff4e0');
  burst(g.x, g.y, g.angry ? '#ff5d5d' : FLAV[g.c].c, 14);
  if (tut && g.step) { tut.pend--; if (tut.pend <= 0) tut.wait = .9; }
  hud();
}
function serve(i) {
  audio.unlock();
  if (state !== 'play') return;
  const g = target(); if (!g) return;
  if (!g.angry && g.c === i) happy(g, g.gold ? 30 : 10);
  else { pop(g.angry ? 'Ye gussa hai! 🧹' : 'Galat chai!', g.x, g.y - 20, '#ff5d5d'); hurt(); }
}
function shoo() {
  audio.unlock(); audio.sfx('shoo');
  if (state !== 'play') return;
  const g = target(); if (!g) return;
  if (g.angry) happy(g, 15);
  else { pop('Dost tha! 😢', g.x, g.y - 20, '#ff5d5d'); hurt(); }
}

document.querySelectorAll('.chai').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); audio.unlock(); audio.sfx('pour'); serve(+b.dataset.i); }));
$('shoo').addEventListener('pointerdown', e => { e.preventDefault(); audio.unlock(); shoo(); });
$('go').addEventListener('click', () => { audio.unlock(); start(); });
$('howBtn').addEventListener('click', () => { audio.unlock(); audio.sfx('click'); begin(true); });
$('skip').addEventListener('click', () => { audio.sfx('click'); endTut(); });
$('modeBtn').addEventListener('click', () => { audio.sfx('click'); buildModes(); $('mainView').classList.add('hide'); $('modeView').classList.remove('hide'); });
$('backBtn').addEventListener('click', () => { audio.sfx('click'); showMain('Ghost<br>Chai ☕', INTRO, '▶ Play'); });
showMain('Ghost<br>Chai ☕', INTRO, '▶ Play');
audio.refreshButtons();
$('soundBtn').addEventListener('click', () => { audio.unlock(); audio.setSound(!audio.soundOn); audio.refreshButtons(); audio.sfx('click'); });
$('musicBtn').addEventListener('click', () => { audio.unlock(); audio.setMusic(!audio.musicOn); audio.refreshButtons(); audio.sfx('click'); });
$('volume').addEventListener('input', e => audio.setVolume(+e.target.value / 100));
addEventListener('keydown', e => {
  if (e.key === '1') serve(0); else if (e.key === '2') serve(1); else if (e.key === '3') serve(2);
  else if (e.key === '4' || e.key === 's' || e.key === 'S') shoo();
  else if ((e.key === ' ' || e.key === 'Enter') && state !== 'play' && document.activeElement === document.body && !$('mainView').classList.contains('hide')) { e.preventDefault(); start(); }
});

function update(dt) {
  if (state === 'play') {
    time += dt; const m = M();
    if (tut) tutUpdate(dt);
    else {
      spawnT -= dt;
      if (spawnT <= 0) { spawn(); spawnT = Math.max(.4, (1.6 - time * .012 * m.ramp) * m.sp) * rnd(.8, 1.2); }
    }
    const v = tut ? (tut.free ? 48 : 36) : (40 + Math.min(time, 100) * .8 * m.ramp) * m.speed;
    for (const g of ghosts) {
      if (g.st === 'in') {
        g.y += v * dt * (g.angry ? 1.15 : 1);
        g.x = g.bx + Math.sin(time * 2 + g.ph) * 14;
        if (g.y > STALL - 16) {
          g.st = 'gone';
          if (tut && g.step) tut.q.push({ c: g.c, angry: g.angry, gold: g.gold });
          if (!g.gold) { pop(tut ? 'Miss! Dobara try' : 'Stall tak aa gaya!', g.x, STALL - 30, '#ff5d5d'); hurt(); }
        }
      } else g.t += dt;
    }
    ghosts = ghosts.filter(g => g.st === 'in' || (g.st === 'happy' && g.t < .5));
  }
  for (const q of parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 300 * dt; q.l -= dt; }
  parts = parts.filter(q => q.l > 0);
  for (const p of pops) { p.l -= dt; p.y -= 30 * dt; }
  pops = pops.filter(p => p.l > 0);
  shake = Math.max(0, shake - dt * 30); flash = Math.max(0, flash - dt);
}

function drawGhost(g, isTarget) {
  const col = g.angry ? '#ff5d5d' : g.gold ? '#ffd166' : '#f4f1ff';
  let sc = 1, al = 1, yo = 0;
  if (g.st === 'happy') { sc = 1 + g.t * 1.2; al = 1 - g.t / .5; yo = -g.t * 80; }
  cx.save();
  cx.translate(g.x, g.y + yo + Math.sin(now / 250 + g.ph) * 3);
  cx.scale(sc, sc); cx.globalAlpha = Math.max(0, al);
  if (isTarget) {
    cx.beginPath(); cx.ellipse(0, 38, 26, 7, 0, 0, 6.283);
    cx.strokeStyle = '#fff4e0'; cx.lineWidth = 2; cx.setLineDash([5, 5]); cx.stroke(); cx.setLineDash([]);
  }
  cx.shadowColor = g.angry ? '#ff5d5d' : g.gold ? '#ffd166' : FLAV[g.c].c; cx.shadowBlur = 16;
  cx.beginPath(); cx.moveTo(-24, 28); cx.lineTo(-24, -4);
  cx.arc(0, -4, 24, Math.PI, 0);
  cx.lineTo(24, 28);
  const w = Math.sin(now / 150) * 3;
  cx.quadraticCurveTo(16, 18 + w, 8, 28); cx.quadraticCurveTo(0, 38 - w, -8, 28); cx.quadraticCurveTo(-16, 18 + w, -24, 28);
  cx.closePath(); cx.fillStyle = col; cx.fill(); cx.shadowBlur = 0;
  cx.fillStyle = '#14102e';
  cx.beginPath(); cx.arc(-8, -8, 3.2, 0, 6.283); cx.arc(8, -8, 3.2, 0, 6.283); cx.fill();
  if (g.angry) {
    cx.strokeStyle = '#14102e'; cx.lineWidth = 3; cx.lineCap = 'round';
    cx.beginPath(); cx.moveTo(-14, -17); cx.lineTo(-4, -12); cx.moveTo(14, -17); cx.lineTo(4, -12); cx.stroke();
    cx.beginPath(); cx.arc(0, 2, 6, Math.PI * 1.1, Math.PI * 1.9); cx.stroke();
    cx.font = 'bold 16px sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#14102e'; cx.fillText('!', 0, 24);
  } else {
    cx.beginPath(); cx.arc(0, 0, 4, 0, Math.PI); cx.strokeStyle = '#14102e'; cx.lineWidth = 2; cx.stroke();
    cx.beginPath(); cx.arc(0, 15, 10, 0, 6.283); cx.fillStyle = FLAV[g.c].c; cx.fill();
    cx.fillStyle = '#14102e'; cx.font = 'bold 13px sans-serif'; cx.textAlign = 'center'; cx.fillText(FLAV[g.c].l, 0, 20);
  }
  cx.restore();
}

function draw() {
  const w = cv.width, h = cv.height;
  const g = cx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a1a63'); g.addColorStop(1, '#14102e');
  cx.fillStyle = g; cx.fillRect(0, 0, w, h);
  cx.save();
  cx.translate(ox + (shake ? rnd(-shake, shake) : 0), oy);
  cx.scale(S, S);
  // moon + stars
  cx.fillStyle = 'rgba(255,244,224,.4)';
  for (let i = 0; i < 30; i++) cx.fillRect((i * 97) % W, (i * 53) % 400, 2, 2);
  cx.beginPath(); cx.arc(320, 70, 34, 0, 6.283); cx.fillStyle = '#fff4e0'; cx.shadowColor = '#fff4e0'; cx.shadowBlur = 30; cx.fill(); cx.shadowBlur = 0;
  cx.beginPath(); cx.arc(332, 62, 30, 0, 6.283); cx.fillStyle = '#2a1a63'; cx.fill();
  // ground
  cx.fillStyle = '#0d0a22'; cx.fillRect(0, STALL + 60, W, H);
  // stall
  cx.fillStyle = '#6b3f2a'; cx.fillRect(40, STALL + 30, 320, 80);
  cx.fillStyle = '#4a2a1b'; cx.fillRect(40, STALL + 30, 320, 8);
  for (let i = 0; i < 8; i++) { cx.fillStyle = i % 2 ? '#fff4e0' : '#ff6f59'; cx.beginPath(); cx.moveTo(30 + i * 42.5, STALL - 20); cx.lineTo(72.5 + i * 42.5, STALL - 20); cx.lineTo(70 + i * 42.5, STALL + 12); cx.arc(51 + i * 42.5, STALL + 12, 19, 0, Math.PI); cx.lineTo(30 + i * 42.5, STALL - 20); cx.fill(); }
  // kettle + steam
  cx.fillStyle = '#c9c9d6'; cx.beginPath(); cx.arc(300, STALL + 20, 16, 0, 6.283); cx.fill(); cx.fillRect(290, STALL + 2, 20, 6);
  cx.strokeStyle = 'rgba(255,244,224,.5)'; cx.lineWidth = 3; cx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { cx.beginPath(); cx.moveTo(292 + i * 8, STALL - 2); cx.quadraticCurveTo(288 + i * 8 + Math.sin(now / 300 + i) * 5, STALL - 14, 292 + i * 8, STALL - 26); cx.stroke(); }
  cx.font = '30px sans-serif'; cx.textAlign = 'center'; cx.fillText('🧑‍🍳', 130, STALL + 28);
  // ghosts
  const t = state === 'play' ? target() : null;
  for (const gh of ghosts) drawGhost(gh, gh === t);
  // particles
  for (const q of parts) { cx.globalAlpha = Math.max(0, q.l * 1.5); cx.fillStyle = q.c; cx.fillRect(q.x, q.y, 4, 4); }
  cx.globalAlpha = 1;
  for (const p of pops) { cx.globalAlpha = Math.min(1, p.l * 2); cx.fillStyle = p.col; cx.font = 'bold 20px Fredoka,Trebuchet MS,sans-serif'; cx.textAlign = 'center'; cx.fillText(p.txt, p.x, p.y); }
  cx.globalAlpha = 1;
  cx.restore();
  if (flash) { cx.fillStyle = 'rgba(255,93,93,' + flash * 1.2 + ')'; cx.fillRect(0, 0, w, h); }
}

let last = performance.now();
function loop(ts) { const dt = Math.min(.033, (ts - last) / 1000); last = ts; now = ts; update(dt); draw(); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
})();
