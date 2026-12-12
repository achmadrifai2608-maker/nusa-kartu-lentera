// NUSA — Kartu Lentera: a roguelike deckbuilder in one static page.
// Climb the drowned temple of Segara Wengi: choose a path on the map, fight
// shadow spirits whose intents you can read, draft prayer-cards that combine
// (oil then ignite, shield then slam), rest, trade, and face Rangda at the gate.
import { CARDS, STARTER_DECK, ENEMIES, ENCOUNTERS, RELICS, POTIONS, EVENTS } from './data.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
let seed = parseInt(params.get('seed') || '7', 10) || 7;
function rng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- sound: tiny synthesised WebAudio, no assets ----------
let audioCtx = null, muted = false;
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), audioCtx.currentTime + dur);
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* audio is decoration */ }
}
const sfx = {
  play: () => tone(520, 0.14, 'triangle', 0.1, 240),
  hit: () => tone(160, 0.18, 'sawtooth', 0.1, -90),
  block: () => tone(300, 0.12, 'square', 0.05, 60),
  fire: () => tone(220, 0.4, 'sawtooth', 0.09, 520),
  gold: () => { tone(880, 0.12, 'sine', 0.09); setTimeout(() => tone(1320, 0.16, 'sine', 0.09), 90); },
  hurt: () => tone(110, 0.3, 'sawtooth', 0.12, -50),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.11), i * 140)),
};

// ---------- painterly backdrop: temple silhouette, moon, fireflies ----------
function paintScene() {
  const c = $('#scene').getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#0d1734'); sky.addColorStop(0.38, '#23345e'); sky.addColorStop(0.62, '#4a3060');
  sky.addColorStop(0.8, '#7a4038'); sky.addColorStop(1, '#241418');
  c.fillStyle = sky; c.fillRect(0, 0, 1280, 720);
  // stars
  c.fillStyle = 'rgba(255,244,200,.8)';
  for (let i = 0; i < 130; i++) { const x = rng() * 1280, y = rng() * 300, r = rng() * 1.7 + 0.4; c.globalAlpha = 0.25 + rng() * 0.7; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  // moon with halo
  const halo = c.createRadialGradient(1050, 118, 10, 1050, 118, 190);
  halo.addColorStop(0, 'rgba(255,236,180,.55)'); halo.addColorStop(1, 'rgba(255,236,180,0)');
  c.fillStyle = halo; c.fillRect(830, 0, 450, 340);
  c.fillStyle = '#f7e7bb'; c.beginPath(); c.arc(1050, 118, 52, 0, 7); c.fill();
  c.fillStyle = 'rgba(210,190,140,.5)';
  [[1032, 100, 11], [1068, 134, 8], [1046, 142, 6]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
  // distant volcano + temple tiers (stepped meru roofs)
  c.fillStyle = '#1c2447';
  c.beginPath(); c.moveTo(60, 470); c.lineTo(300, 250); c.lineTo(430, 380); c.lineTo(540, 470); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,120,60,.75)'; c.beginPath(); c.arc(300, 252, 7, 0, 7); c.fill();
  const temple = (x, base, w, tiers, col) => {
    c.fillStyle = col;
    for (let i = 0; i < tiers; i++) {
      const tw = w * (1 - i * 0.16), y = base - i * 34;
      c.beginPath(); c.moveTo(x - tw / 2, y); c.lineTo(x, y - 40); c.lineTo(x + tw / 2, y); c.closePath(); c.fill();
      c.fillRect(x - tw * 0.32, y, tw * 0.64, 12);
    }
    c.fillRect(x - 3, base - tiers * 34 - 34, 6, 26);
  };
  temple(640, 500, 430, 5, '#141c3c');
  temple(210, 520, 240, 3, '#10172f');
  temple(1080, 525, 260, 4, '#10172f');
  // split gate (candi bentar) framing the arena
  c.fillStyle = '#0c1226';
  const gateHalf = (x, dir) => {
    c.beginPath(); c.moveTo(x, 560); c.lineTo(x, 300); c.lineTo(x + dir * 26, 268); c.lineTo(x + dir * 40, 330);
    c.lineTo(x + dir * 52, 560); c.closePath(); c.fill();
    for (let i = 0; i < 4; i++) c.fillRect(x + dir * (6 + i * 9), 330 + i * 52, dir * 34, 10);
  };
  gateHalf(52, 1); gateHalf(1228, -1);
  // stone floor with lantern glow pools
  const floor = c.createLinearGradient(0, 470, 0, 720);
  floor.addColorStop(0, '#3a2c3c'); floor.addColorStop(1, '#17101e');
  c.fillStyle = floor; c.fillRect(0, 470, 1280, 250);
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2;
  for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, 492 + i * 28); c.lineTo(1280, 492 + i * 28); c.stroke(); }
  for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(640 + i * 60, 470); c.lineTo(640 + i * 190, 720); c.stroke(); }
  [[215, 545], [1010, 545], [640, 500]].forEach(([x, y]) => {
    const g = c.createRadialGradient(x, y, 4, x, y, 170);
    g.addColorStop(0, 'rgba(255,176,66,.34)'); g.addColorStop(1, 'rgba(255,176,66,0)');
    c.fillStyle = g; c.fillRect(x - 180, y - 120, 360, 240);
  });
  // hanging lanterns
  [[150, 120], [330, 84], [950, 78], [1140, 130]].forEach(([x, y]) => {
    c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y); c.stroke();
    const g = c.createRadialGradient(x, y + 18, 2, x, y + 18, 62);
    g.addColorStop(0, 'rgba(255,190,80,.85)'); g.addColorStop(1, 'rgba(255,140,40,0)');
    c.fillStyle = g; c.fillRect(x - 64, y - 46, 128, 128);
    c.fillStyle = '#e8862a'; c.beginPath(); c.ellipse(x, y + 18, 15, 20, 0, 0, 7); c.fill();
    c.fillStyle = '#ffd98a'; c.beginPath(); c.ellipse(x, y + 18, 8, 13, 0, 0, 7); c.fill();
    c.fillStyle = '#5a2c10'; c.fillRect(x - 10, y - 4, 20, 5); c.fillRect(x - 10, y + 35, 20, 5);
  });
  // fireflies
  c.fillStyle = '#ffe98a';
  for (let i = 0; i < 46; i++) { c.globalAlpha = 0.3 + rng() * 0.7; c.beginPath(); c.arc(rng() * 1280, 380 + rng() * 280, 1.8, 0, 7); c.fill(); }
  c.globalAlpha = 1;
}

// ---------- figure art: inline SVG spirits & the keeper ----------
function figureSVG(kind, hue, size = 190) {
  const body = `hsl(${hue},42%,34%)`, dark = `hsl(${hue},48%,18%)`, glow = `hsl(${hue},85%,68%)`;
  const eyes = (x1, x2, y, r = 6) => `<circle cx="${x1}" cy="${y}" r="${r}" fill="#ffe98a"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#ffe98a"/><circle cx="${x1}" cy="${y}" r="${r * 2.1}" fill="rgba(255,220,120,.22)"/><circle cx="${x2}" cy="${y}" r="${r * 2.1}" fill="rgba(255,220,120,.22)"/>`;
  const arts = {
    keeper: `<ellipse cx="100" cy="196" rx="62" ry="10" fill="rgba(0,0,0,.45)"/>
      <path d="M62 196 L74 96 Q100 78 126 96 L138 196 Z" fill="#7a2e2e"/>
      <path d="M74 96 Q100 78 126 96 L130 140 L70 140 Z" fill="#a83e32"/>
      <path d="M70 140 L130 140 L134 172 L66 172 Z" fill="#e8c87a"/>
      <circle cx="100" cy="66" r="27" fill="#e8b48a"/>
      <path d="M70 58 Q100 22 130 58 L136 66 Q100 48 64 66 Z" fill="#c9a24d"/>
      <rect x="94" y="26" width="12" height="18" rx="4" fill="#8a6a34"/>
      <circle cx="90" cy="66" r="3.4" fill="#2e1c10"/><circle cx="110" cy="66" r="3.4" fill="#2e1c10"/>
      <path d="M90 80 Q100 86 110 80" stroke="#8a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M126 104 Q152 116 158 140" stroke="#e8b48a" stroke-width="13" fill="none" stroke-linecap="round"/>
      <line x1="158" y1="140" x2="158" y2="152" stroke="#5a2c10" stroke-width="4"/>
      <ellipse cx="158" cy="170" rx="17" ry="21" fill="#e8862a"/><ellipse cx="158" cy="170" rx="9" ry="14" fill="#ffe9a8"/>
      <circle cx="158" cy="170" r="34" fill="rgba(255,176,66,.20)"/>
      <path d="M74 104 Q52 128 56 156" stroke="#e8b48a" stroke-width="13" fill="none" stroke-linecap="round"/>`,
    ghost: `<path d="M100 22 Q152 30 156 96 Q158 150 138 196 L122 168 L106 196 L92 166 L76 196 L62 168 Q44 150 46 96 Q50 30 100 22Z" fill="rgba(225,240,230,.88)"/>
      <path d="M100 22 Q152 30 156 96 Q120 74 100 78 Q76 74 46 96 Q50 30 100 22Z" fill="#2e3a34"/>
      ${eyes(80, 120, 92, 7)}<ellipse cx="100" cy="126" rx="11" ry="17" fill="#26302a"/>
      <path d="M52 118 Q26 138 22 168" stroke="rgba(225,240,230,.8)" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M148 118 Q174 138 178 168" stroke="rgba(225,240,230,.8)" stroke-width="15" fill="none" stroke-linecap="round"/>`,
    firehead: `<path d="M100 8 Q126 44 112 66 Q140 52 138 92 Q160 70 150 118 Q146 158 100 162 Q54 158 50 118 Q40 70 62 92 Q60 52 88 66 Q74 44 100 8Z" fill="#e86a1e"/>
      <path d="M100 44 Q122 74 110 92 Q130 84 126 116 Q122 144 100 146 Q78 144 74 116 Q70 84 90 92 Q78 74 100 44Z" fill="#ffb93a"/>
      ${eyes(82, 118, 112, 6)}<path d="M78 136 Q100 124 122 136 L114 148 Q100 140 86 148Z" fill="#7a2405"/>
      <path d="M72 162 Q100 182 128 162 L138 198 L62 198Z" fill="${dark}"/>`,
    mask: `<path d="M100 16 Q150 22 152 84 Q150 146 100 178 Q50 146 48 84 Q50 22 100 16Z" fill="#f0e2c8"/>
      <path d="M48 70 Q100 34 152 70 L152 44 Q100 8 48 44Z" fill="${body}"/>
      <circle cx="100" cy="38" r="10" fill="#e8a83a"/>
      ${eyes(76, 124, 86, 7)}
      <path d="M62 126 Q100 152 138 126 L128 146 Q100 164 72 146Z" fill="#8a2432"/>
      <path d="M74 132 L82 132 L78 146Z M96 140 L104 140 L100 154Z M118 132 L126 132 L122 146Z" fill="#fff"/>
      <path d="M64 178 Q100 196 136 178 L146 202 L54 202Z" fill="${dark}"/>`,
    ogre: `<path d="M44 200 L56 108 Q100 84 144 108 L156 200Z" fill="${body}"/>
      <ellipse cx="100" cy="150" rx="42" ry="40" fill="hsl(${hue},40%,44%)"/>
      <circle cx="100" cy="66" r="40" fill="hsl(${hue},44%,40%)"/>
      <path d="M64 44 Q44 16 30 22 Q44 44 58 58Z M136 44 Q156 16 170 22 Q156 44 142 58Z" fill="#e8dcc0"/>
      ${eyes(84, 116, 62, 6)}
      <path d="M72 92 Q100 106 128 92 L120 108 Q100 118 80 108Z" fill="#2e3a1e"/>
      <path d="M82 98 L90 98 L86 112Z M110 98 L118 98 L114 112Z" fill="#fff"/>
      <path d="M52 118 Q24 140 28 176" stroke="${body}" stroke-width="22" fill="none" stroke-linecap="round"/>
      <path d="M148 118 Q176 140 172 176" stroke="${body}" stroke-width="22" fill="none" stroke-linecap="round"/>`,
    imp: `<path d="M66 200 L74 122 Q100 106 126 122 L134 200Z" fill="${body}"/>
      <circle cx="100" cy="84" r="34" fill="hsl(${hue},55%,52%)"/>
      <path d="M70 62 Q50 40 40 46 Q52 68 64 76Z M130 62 Q150 40 160 46 Q148 68 136 76Z" fill="hsl(${hue},55%,42%)"/>
      ${eyes(86, 114, 82, 6)}
      <path d="M78 104 Q100 118 122 104" stroke="#5a3410" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="128" cy="146" r="15" fill="#e8a83a"/><text x="128" y="153" text-anchor="middle" font-size="17" fill="#7a4a05" font-weight="bold">◉</text>
      <path d="M74 130 Q48 146 46 172" stroke="${body}" stroke-width="15" fill="none" stroke-linecap="round"/>`,
    ape: `<path d="M36 202 L48 100 Q100 70 152 100 L164 202Z" fill="${dark}"/>
      <path d="M48 100 Q100 70 152 100 L146 140 Q100 116 54 140Z" fill="${body}"/>
      <ellipse cx="100" cy="76" rx="38" ry="42" fill="hsl(${hue},36%,30%)"/>
      <ellipse cx="100" cy="92" rx="24" ry="20" fill="hsl(${hue},40%,46%)"/>
      ${eyes(84, 116, 66, 6)}
      <path d="M82 104 Q100 114 118 104" stroke="#241408" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M46 116 Q12 146 18 190" stroke="${dark}" stroke-width="26" fill="none" stroke-linecap="round"/>
      <path d="M154 116 Q188 146 182 190" stroke="${dark}" stroke-width="26" fill="none" stroke-linecap="round"/>`,
    queen: `<path d="M52 202 L70 104 Q100 88 130 104 L148 202Z" fill="#5a1636"/>
      <path d="M70 104 Q100 88 130 104 L136 150 L64 150Z" fill="#8a2450"/>
      <circle cx="100" cy="66" r="30" fill="#e8c8a8"/>
      <path d="M64 54 Q58 6 84 22 Q92 2 100 20 Q108 2 116 22 Q142 6 136 54 Q118 36 100 38 Q82 36 64 54Z" fill="#1c1020"/>
      <circle cx="100" cy="26" r="7" fill="#e8a83a"/>
      ${eyes(88, 112, 66, 5)}
      <path d="M86 86 Q100 94 114 86" stroke="#a82e3e" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M70 112 Q38 96 30 62 M130 112 Q162 96 170 62" stroke="#e8c8a8" stroke-width="13" fill="none" stroke-linecap="round"/>
      <path d="M30 62 L18 34 M170 62 L182 34" stroke="#c9ccd8" stroke-width="5" stroke-linecap="round"/>
      <circle cx="100" cy="126" r="11" fill="#e8a83a"/>`,
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 210">${arts[kind] || arts.ghost}</svg>`;
}

// small painted card art: gradient scene + glyph per card family
function cardArt(art, type) {
  const palettes = {
    blade: ['#3a4a7a', '#141c3c', '🗡️'], shield: ['#2e5a6e', '#10262e', '🛡️'], oil: ['#6e5a1e', '#2e2408', '🫗'],
    flame: ['#a83e14', '#3c1405', '🔥'], keris: ['#5a2e6e', '#1e0f2e', '⚔️'], rain: ['#2e6e4a', '#0f2e1c', '🏹'],
    slam: ['#6e3a2e', '#2e140f', '💥'], sun: ['#c9862a', '#4a2c05', '🌅'], poison: ['#3a7a2e', '#122e0c', '☠️'],
    fog: ['#5a6a7a', '#1c242e', '🌫️'], mark: ['#8a2432', '#2e0c12', '🎯'], breath: ['#3a7a8a', '#0f2c34', '🌬️'],
    volcano: ['#8a2e14', '#2e0f05', '🌋'], leaf: ['#2e7a4a', '#0c2e1a', '🌿'], fort: ['#5a5a6e', '#1e1e2a', '🏯'],
    bolt: ['#8a7a1e', '#2e2808', '⚡'], prayer: ['#6e5a8a', '#241a34', '🙏'], wave: ['#1e5a8a', '#08243c', '🌊'],
    thorn: ['#4a6e2e', '#1a2c0f', '🌵'], eye: ['#7a2e5a', '#2e0f22', '👁️'], dagger: ['#3c3c52', '#12121e', '🔪'],
  };
  const [a, b, glyph] = palettes[art] || palettes.blade;
  return `<svg width="100%" height="78" viewBox="0 0 130 78" preserveAspectRatio="none">
    <defs><linearGradient id="g${art}${type}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    <rect width="130" height="78" fill="url(#g${art}${type})"/>
    <circle cx="104" cy="18" r="11" fill="rgba(247,231,187,.85)"/>
    <path d="M0 78 L34 40 L58 62 L86 34 L130 78Z" fill="rgba(0,0,0,.42)"/>
    <path d="M52 78 L65 44 L78 78Z" fill="rgba(0,0,0,.55)"/>
    <text x="65" y="52" text-anchor="middle" font-size="34">${glyph}</text></svg>`;
}

// ---------- run state ----------
const S = {
  screen: 'title', hp: 72, maxHp: 72, gold: 99, floor: 0,
  deck: [], relics: [], potions: [], map: [], nodeId: null, visited: new Set(),
  combat: null, score: 0, kills: 0,
};
let uid = 1;
const mkCard = (id, upgraded = false) => ({ uid: uid++, id, upgraded });
function cardDef(c) {
  const base = CARDS[c.id];
  return c.upgraded && base.up ? { ...base, ...base.up } : base;
}
function newRun() {
  S.hp = S.maxHp = 72; S.gold = 99; S.floor = 0; S.score = 0; S.kills = 0;
  S.deck = STARTER_DECK.map((id) => mkCard(id));
  S.relics = ['lentera']; S.potions = ['api'];
  S.visited = new Set(); S.nodeId = null; S.combat = null;
  buildMap();
}
function buildMap() {
  // 8 rows of rooms, branching paths, boss at the gate on top
  const kinds = ['battle', 'battle', 'event', 'battle', 'shop', 'battle', 'elite', 'rest'];
  S.map = [];
  for (let row = 0; row < 8; row++) {
    const count = row === 7 ? 1 : ri(2, 3);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      let kind = row === 7 ? 'boss' : row === 6 ? (i === 0 ? 'rest' : 'elite') : kinds[ri(0, kinds.length - 1)];
      if (row === 0) kind = 'battle';
      if (row === 3 && i === 0) kind = 'shop';
      nodes.push({ id: `${row}-${i}`, row, col: i, cols: count, kind, next: [] });
    }
    S.map.push(nodes);
  }
  for (let row = 0; row < 7; row++) {
    for (const n of S.map[row]) {
      const above = S.map[row + 1];
      const near = above.filter((m) => Math.abs(m.col / Math.max(1, m.cols - 1) - n.col / Math.max(1, n.cols - 1)) < 0.75);
      n.next = (near.length ? near : above).map((m) => m.id);
    }
    // guarantee every upper node is reachable
    for (const m of S.map[row + 1]) {
      if (!S.map[row].some((n) => n.next.includes(m.id))) S.map[row][ri(0, S.map[row].length - 1)].next.push(m.id);
    }
  }
}
const nodeById = (id) => S.map.flat().find((n) => n.id === id);
function availableNodes() {
  if (!S.nodeId) return S.map[0];
  return nodeById(S.nodeId).next.map(nodeById);
}

// ---------- combat ----------
function startCombat(kind) {
  const table = kind === 'boss' ? ENCOUNTERS.boss : kind === 'elite' ? ENCOUNTERS.elite
    : S.floor < 2 ? ENCOUNTERS.easy : [...ENCOUNTERS.easy, ...ENCOUNTERS.hard];
  const group = pick(table);
  const enemies = group.map((id) => {
    const e = ENEMIES[id], hp = ri(e.hp[0], e.hp[1]) + (kind === 'elite' ? 8 : 0);
    return { id, name: e.name, art: e.art, hue: e.hue, hp, maxHp: hp, block: 0, oil: 0, poison: 0, weak: 0, vuln: 0, str: 0, intent: null, dead: false };
  });
  S.combat = {
    kind, enemies, turn: 0, energy: 3, maxEnergy: 3, block: 0, strength: 0,
    draw: shuffle(S.deck.slice()), hand: [], discard: [], exhaust: [],
    powers: {}, retainBlock: false, firstAttack: true, over: false, selected: null,
  };
  if (S.relics.includes('kain')) S.combat.block += 4;
  enemies.forEach(rollIntent);
  S.screen = 'combat';
  banner(kind === 'boss' ? '⚔ RANGDA ⚔' : kind === 'elite' ? '⚔ Elite Spirit ⚔' : '⚔ Battle ⚔');
  startTurn(true);
}
function rollIntent(e) {
  const moves = ENEMIES[e.id].moves;
  const total = moves.reduce((s, m) => s + m[1], 0);
  let r = rng() * total, move = moves[0];
  for (const m of moves) { r -= m[1]; if (r <= 0) { move = m; break; } }
  e.intent = { kind: move[0], amount: move[2] };
}
function intentText(e) {
  const i = e.intent; if (!i) return '';
  const atk = (n) => Math.max(0, Math.floor((n + e.str) * (e.weak > 0 ? 0.75 : 1)));
  if (i.kind === 'atk') return `⚔️ Attack ${atk(i.amount)}`;
  if (i.kind === 'atk2') return `⚔️ Attack ${atk(i.amount)}×2`;
  if (i.kind === 'def') return `🛡️ Defend ${i.amount}`;
  if (i.kind === 'buff') return `💪 Strength +${i.amount}`;
  if (i.kind === 'debuff') return `🌫️ Weaken you`;
  if (i.kind === 'steal') return `🪙 Steal ${i.amount} gold`;
  return i.kind;
}
function drawCards(n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (!c.draw.length) { c.draw = shuffle(c.discard); c.discard = []; }
    if (c.draw.length && c.hand.length < 10) c.hand.push(c.draw.pop());
  }
}
function startTurn(first = false) {
  const c = S.combat;
  c.turn++;
  if (!c.retainBlock) c.block = 0; c.retainBlock = false;
  c.energy = c.maxEnergy + (first && S.relics.includes('lentera') ? 1 : 0);
  if (c.powers.mantra && c.turn % 2 === 0) c.energy += 1;
  if (c.powers.bara) { const alive = c.enemies.filter((e) => !e.dead); if (alive.length) pick(alive).oil += 1; }
  drawCards(5 + (first && S.relics.includes('mata') ? 1 : 0));
  render();
}
function damageEnemy(e, amount, opts = {}) {
  if (e.dead) return;
  let dmg = amount + (opts.fromCard ? S.combat.strength : 0);
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg;
  floatNum(e, dmg > 0 ? `-${dmg}` : 'Blocked', dmg > 0 ? '#ff7a5c' : '#9fd0ff');
  if (e.hp <= 0 && !e.dead) { e.dead = true; e.hp = 0; S.kills++; sfx.win(); }
}
function damagePlayer(amount) {
  const c = S.combat;
  const blocked = Math.min(c.block, amount);
  c.block -= blocked;
  const dmg = amount - blocked;
  S.hp -= dmg;
  floatNum(null, dmg > 0 ? `-${dmg}` : 'Blocked', dmg > 0 ? '#ff5c5c' : '#9fd0ff');
  if (dmg > 0) { sfx.hurt(); $('#hero').classList.remove('shake'); void $('#hero').offsetWidth; $('#hero').classList.add('shake'); }
  else sfx.block();
  if (S.hp <= 0) { S.hp = 0; gameOver(false); }
}
function needsTarget(def) {
  return (def.dmg || def.ignite || def.oil || def.poison || def.weak || def.vuln || def.dmgFromBlock || def.dmgVsAttack) && !def.all;
}
function playCard(card, target) {
  const c = S.combat, def = cardDef(card);
  if (c.over || def.cost > c.energy) return;
  if (needsTarget(def) && !target) { c.selected = card; render(); toast('Choose an enemy to target'); return; }
  c.energy -= def.cost;
  c.hand = c.hand.filter((x) => x !== card);
  c.selected = null;
  const alive = () => c.enemies.filter((e) => !e.dead);
  const targets = def.all ? alive() : target ? [target] : [];
  if (def.power) { c.powers[def.power] = (c.powers[def.power] || 0) + (def.thorns || 1); toast(`${def.name} — power active`); }
  if (def.block) { c.block += def.block + (def.blockIf && c.block > 0 ? def.blockIf : 0); sfx.block(); }
  if (def.retainBlock) c.retainBlock = true;
  if (def.heal) { S.hp = clamp(S.hp + def.heal, 0, S.maxHp); floatNum(null, `+${def.heal}`, '#8aff9a'); }
  if (def.energy) c.energy += def.energy;
  if (def.strength) c.strength += def.strength;
  if (def.selfDmg) damagePlayer(def.selfDmg);
  for (const e of targets) {
    if (def.oil) { e.oil += def.oil; floatNum(e, `🫗 Oil ${e.oil}`, '#ffd94d'); }
    if (def.poison) { e.poison += def.poison; floatNum(e, `☠️ ${e.poison}`, '#9aff7a'); }
    if (def.weak) e.weak += def.weak;
    if (def.vuln) e.vuln += def.vuln;
    let dmg = def.dmg || 0;
    if (def.dmgFromBlock) dmg = c.block + (def.bonus || 0);
    if (def.dmgVsAttack && e.intent && e.intent.kind.startsWith('atk')) dmg += def.dmgVsAttack;
    if (def.ignite && e.oil > 0) { dmg += def.ignite; e.oil = 0; sfx.fire(); floatNum(e, '🔥 IGNITE!', '#ffb93a'); }
    if (dmg > 0) {
      if (c.firstAttack && S.relics.includes('kerisKecil')) { dmg += 6; }
      const hits = def.hits || 1;
      for (let h = 0; h < hits; h++) damageEnemy(e, dmg, { fromCard: true });
      c.firstAttack = false;
      sfx.hit();
    }
  }
  if (def.weakAll) alive().forEach((e) => { e.weak += def.weakAll; });
  if (def.draw) drawCards(def.draw);
  (def.exhaust || def.power ? c.exhaust : c.discard).push(card);
  sfx.play();
  render();
  checkCombatEnd();
}
function endTurn() {
  const c = S.combat;
  if (!c || c.over) return;
  c.discard.push(...c.hand); c.hand = []; c.selected = null;
  render();
  let delay = 350;
  for (const e of c.enemies) {
    if (e.dead) continue;
    setTimeout(() => enemyAct(e), delay); delay += 620;
  }
  setTimeout(() => {
    if (S.screen !== 'combat' || c.over) return;
    for (const e of c.enemies) { e.weak = Math.max(0, e.weak - 1); e.vuln = Math.max(0, e.vuln - 1); if (!e.dead) rollIntent(e); }
    startTurn();
  }, delay + 250);
}
function enemyAct(e) {
  const c = S.combat;
  if (e.dead || c.over) return;
  if (e.poison > 0) { damageEnemy(e, e.poison); e.poison = Math.max(0, e.poison - 1); if (e.dead) { render(); checkCombatEnd(); return; } }
  const i = e.intent;
  const atk = (n) => Math.max(0, Math.floor((n + e.str) * (e.weak > 0 ? 0.75 : 1)));
  if (i.kind === 'atk' || i.kind === 'atk2') {
    const hits = i.kind === 'atk2' ? 2 : 1;
    for (let h = 0; h < hits; h++) {
      damagePlayer(atk(i.amount));
      if (c.powers.duri) damageEnemy(e, c.powers.duri);
    }
  } else if (i.kind === 'def') { e.block += i.amount; floatNum(e, `🛡️ ${e.block}`, '#9fd0ff'); }
  else if (i.kind === 'buff') { e.str += i.amount; floatNum(e, `💪 +${i.amount}`, '#ffd98a'); }
  else if (i.kind === 'debuff') { c.strength = Math.max(-3, c.strength - 1); floatNum(null, '🌫️ Strength −1', '#d6b8ff'); }
  else if (i.kind === 'steal') { const lost = Math.min(S.gold, i.amount); S.gold -= lost; floatNum(e, `🪙 +${lost}`, '#ffd94d'); }
  render();
  checkCombatEnd();
}
function checkCombatEnd() {
  const c = S.combat;
  if (!c || c.over) return;
  if (c.enemies.every((e) => e.dead)) {
    c.over = true;
    const base = c.kind === 'boss' ? 120 : c.kind === 'elite' ? ri(55, 75) : ri(18, 32);
    const gold = Math.round(base * (S.relics.includes('gelang') ? 1.25 : 1));
    S.gold += gold; S.score += gold + c.enemies.length * 40;
    if (S.relics.includes('kendi')) S.hp = clamp(S.hp + 4, 0, S.maxHp);
    sfx.gold();
    banner('✦ Victory ✦');
    setTimeout(() => { if (c.kind === 'boss') gameOver(true); else rewardScreen(gold, c.kind === 'elite'); }, 1100);
  }
}

// ---------- rendering ----------
function banner(text) {
  const b = $('#banner'); b.textContent = text; b.style.opacity = 1;
  setTimeout(() => { b.style.opacity = 0; }, 1400);
}
let toastTimer = null;
function toast(text) {
  const t = $('#toast'); t.textContent = text; t.style.opacity = 1;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.style.opacity = 0; }, 2200);
}
function floatNum(enemy, text, color) {
  const el = document.createElement('div');
  el.className = 'floatnum'; el.textContent = text; el.style.color = color;
  let x = 215, y = 300;
  if (enemy && S.combat) {
    const idx = S.combat.enemies.indexOf(enemy);
    x = 1280 - 70 - (S.combat.enemies.length - idx) * 226 + 60; y = 290;
  }
  el.style.left = `${x + ri(-24, 24)}px`; el.style.top = `${y}px`;
  $('#stage').appendChild(el);
  setTimeout(() => el.remove(), 1100);
}
function cardHTML(card, opts = {}) {
  const def = cardDef(card);
  const rot = opts.rot || 0;
  const unplayable = opts.inHand && def.cost > S.combat.energy;
  return `<div class="card ${def.type} ${unplayable ? 'unplayable' : ''} ${opts.selected ? 'selected' : ''}"
      style="transform: rotate(${rot}deg) translateY(${Math.abs(rot) * 2.2}px)" data-uid="${card.uid}">
    <div class="cost">${def.cost}</div>
    <div class="cname">${def.name}${card.upgraded ? ' ✦' : ''}</div>
    <div class="cart">${cardArt(def.art, def.type)}</div>
    <div class="ctype">${def.type} · ${def.rarity}</div>
    <div class="ctext">${def.text}</div>
    <div class="rarity">${'◆'.repeat(def.rarity === 'rare' ? 3 : def.rarity === 'uncommon' ? 2 : 1)}</div>
  </div>`;
}
function statusChips(o, isHero) {
  const chips = [];
  if (o.block > 0) chips.push(`<span class="blockchip">🛡️ ${o.block}</span>`);
  if (o.oil) chips.push(`<span class="chip">🫗 Oil ${o.oil}</span>`);
  if (o.poison) chips.push(`<span class="chip">☠️ Poison ${o.poison}</span>`);
  if (o.weak) chips.push(`<span class="chip">🌫️ Weak ${o.weak}</span>`);
  if (o.vuln) chips.push(`<span class="chip">🎯 Vulnerable ${o.vuln}</span>`);
  if (o.str) chips.push(`<span class="chip">💪 Strength ${o.str > 0 ? '+' : ''}${o.str}</span>`);
  if (isHero && S.combat && S.combat.strength) chips.push(`<span class="chip">💪 Strength ${S.combat.strength > 0 ? '+' : ''}${S.combat.strength}</span>`);
  if (isHero && S.combat) for (const p of Object.keys(S.combat.powers)) chips.push(`<span class="chip">✦ ${CARDS[p === 'mantra' ? 'mantra' : p === 'bara' ? 'bara' : 'duri'].name}</span>`);
  return chips.length ? `<div class="statusrow">${chips.join('')}</div>` : '';
}
function renderTop() {
  $('#topbar').innerHTML = `
    <span class="title">🏮 NUSA — Kartu Lentera</span>
    <span class="stat">❤️ <span id="hpbar"><span id="hpfill" style="display:block;width:${(S.hp / S.maxHp) * 100}%"></span></span> <b>${S.hp}/${S.maxHp}</b></span>
    <span class="stat">🪙 <b>${S.gold}</b></span>
    <span class="stat">🗺️ Floor <b>${S.floor + 1}/8</b></span>
    <span class="stat">🃏 Deck <b>${S.deck.length}</b></span>
    <span id="relics">${S.relics.map((r) => `<span class="relic" title="${RELICS[r].name}: ${RELICS[r].text}">${RELICS[r].icon}</span>`).join('')}
    ${S.potions.map((p, i) => `<span class="relic potion" data-potion="${i}" title="${POTIONS[p].name}: ${POTIONS[p].text} (click to use)">${POTIONS[p].icon}</span>`).join('')}</span>
    <button class="topbtn" id="btn-deck">Deck</button>
    <button class="topbtn" id="btn-map">Map</button>
    <button class="topbtn" id="btn-mute">${muted ? '🔇' : '🔊'}</button>`;
  $('#btn-deck').onclick = () => deckScreen();
  $('#btn-map').onclick = () => { if (S.screen !== 'combat') mapScreen(); else toast('Finish the battle first'); };
  $('#btn-mute').onclick = () => { muted = !muted; renderTop(); };
  document.querySelectorAll('[data-potion]').forEach((el) => { el.onclick = () => usePotion(+el.dataset.potion); });
}
function usePotion(i) {
  const p = S.potions[i];
  if (!p || S.screen !== 'combat') { toast('Potions are for battle'); return; }
  if (p === 'api') { const alive = S.combat.enemies.filter((e) => !e.dead); if (alive.length) damageEnemy(alive[0], 12); sfx.fire(); }
  if (p === 'sembuh') { S.hp = clamp(S.hp + 12, 0, S.maxHp); floatNum(null, '+12', '#8aff9a'); }
  if (p === 'energi') S.combat.energy += 2;
  S.potions.splice(i, 1);
  render(); checkCombatEnd();
}
function render() {
  renderTop();
  const inCombat = S.screen === 'combat' && S.combat;
  $('#endturn').style.display = inCombat ? 'block' : 'none';
  $('#energy').style.display = inCombat ? 'block' : 'none';
  for (const id of ['#drawpile', '#discardpile', '#exhaustpile']) $(id).style.display = inCombat ? 'block' : 'none';
  if (!inCombat) { $('#hero').innerHTML = ''; $('#enemies').innerHTML = ''; $('#hand').innerHTML = ''; return; }
  const c = S.combat;
  $('#hero').innerHTML = `<div class="figure">${figureSVG('keeper', 0, 190)}</div><div class="shadow"></div>
    <div class="nameplate">Sinta, Lantern Keeper</div>
    <div class="hpwrap"><div class="bar"><div style="width:${(S.hp / S.maxHp) * 100}%"></div></div>
    <div class="hpnum">❤️ ${S.hp}/${S.maxHp}</div></div>${statusChips(c, true)}`;
  $('#enemies').innerHTML = c.enemies.map((e) => e.dead
    ? `<div class="enemy" style="opacity:.25"><div class="figure">${figureSVG(e.art, e.hue, 150)}</div><div class="nameplate">💀 ${e.name}</div></div>`
    : `<div class="enemy ${c.selected ? 'targetable' : ''}" data-enemy="${c.enemies.indexOf(e)}">
        <div class="intent ${e.intent.kind === 'def' ? 'def' : e.intent.kind === 'buff' ? 'buff' : e.intent.kind === 'debuff' ? 'debuff' : ''}">${intentText(e)}</div>
        <div class="figure">${figureSVG(e.art, e.hue, e.id === 'rangda' ? 215 : 185)}</div><div class="shadow"></div>
        <div class="nameplate">${e.name}</div>
        <div class="hpwrap"><div class="bar"><div style="width:${(e.hp / e.maxHp) * 100}%"></div></div>
        <div class="hpnum">❤️ ${e.hp}/${e.maxHp}</div></div>${statusChips(e)}</div>`).join('');
  document.querySelectorAll('[data-enemy]').forEach((el) => {
    el.onclick = () => { if (c.selected) playCard(c.selected, c.enemies[+el.dataset.enemy]); };
  });
  const n = c.hand.length;
  $('#hand').innerHTML = c.hand.map((card, i) =>
    cardHTML(card, { inHand: true, rot: (i - (n - 1) / 2) * 4.5, selected: c.selected === card })).join('');
  document.querySelectorAll('#hand .card').forEach((el) => {
    el.onclick = () => {
      const card = c.hand.find((x) => x.uid === +el.dataset.uid);
      if (!card) return;
      if (c.selected === card) { c.selected = null; render(); return; }
      playCard(card, null);
    };
  });
  $('#energy').innerHTML = `<div class="orb">${c.energy}/${c.maxEnergy}</div><div class="elabel">ENERGY</div>`;
  $('#drawpile').innerHTML = `<div class="stack">🃏</div><div class="plabel">Draw ${c.draw.length}</div>`;
  $('#discardpile').innerHTML = `<div class="stack" style="background:repeating-linear-gradient(45deg,#3a3a4a 0 8px,#4c4c5e 8px 16px)">♻️</div><div class="plabel">Discard ${c.discard.length}</div>`;
  $('#exhaustpile').innerHTML = `<div class="stack" style="background:repeating-linear-gradient(45deg,#4a2c2c 0 8px,#5e3a3a 8px 16px)">🔥</div><div class="plabel">Exhaust ${c.exhaust.length}</div>`;
  $('#drawpile').onclick = () => pileScreen('Draw pile', c.draw);
  $('#discardpile').onclick = () => pileScreen('Discard pile', c.discard);
  $('#exhaustpile').onclick = () => pileScreen('Exhausted', c.exhaust);
}
$('#endturn').onclick = endTurn;

// ---------- screens ----------
function showScreen(html) { const s = $('#screen'); s.innerHTML = html; s.classList.add('on'); }
function hideScreen() { $('#screen').classList.remove('on'); }
function titleScreen() {
  S.screen = 'title'; render();
  showScreen(`<h1>🏮 NUSA</h1><h2>KARTU LENTERA</h2>
    <div class="sub">A roguelike deckbuilder. Sinta the lantern keeper climbs the drowned temple of
    Segara Wengi — read each spirit's <b>intent</b>, spend your <b>energy</b>, and draft prayer-cards that
    combine: oil then ignite, shield then slam. Eight floors of rooms stand between you and
    <b>Rangda</b>, keeper of the gate.</div>
    <button class="bigbtn" id="btn-start">🕯️ Begin the Climb</button>
    <div class="keys"><b>Click</b> a card to play it · <b>1–9</b> play by number · <b>E</b> end turn ·
    <b>M</b> map · <b>D</b> deck<br>Every run differs: the map, the spirits and the cards you draft are dealt fresh.</div>`);
  $('#btn-start').onclick = () => { newRun(); mapScreen(); };
}
const NODE_ICON = { battle: '⚔️', elite: '👹', boss: '👑', rest: '🔥', shop: '🛒', event: '❓' };
const NODE_NAME = { battle: 'Battle', elite: 'Elite', boss: 'RANGDA', rest: 'Rest', shop: 'Shop', event: 'Mystery' };
function mapScreen() {
  S.screen = 'map'; S.combat = null; render();
  const avail = new Set(availableNodes().map((n) => n.id));
  const pos = (n) => ({ x: 150 + (n.cols === 1 ? 0.5 : n.col / (n.cols - 1)) * 680, y: 505 - n.row * 66 });
  let lines = '';
  for (const n of S.map.flat()) for (const mId of n.next) {
    const a = pos(n), b = pos(nodeById(mId));
    const lit = S.visited.has(n.id) && avail.has(mId);
    lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${lit ? '#ffd94d' : 'rgba(200,180,220,.34)'}" stroke-width="${lit ? 4 : 2.5}" stroke-dasharray="7 6"/>`;
  }
  showScreen(`<h2>🗺️ The Drowned Temple</h2>
    <div class="sub">Choose your path upward. ⚔️ battle · 👹 elite (relic) · 🔥 rest · 🛒 shop · ❓ mystery · 👑 Rangda</div>
    <div id="mapwrap"><svg id="mapsvg">${lines}</svg>
    ${S.map.flat().map((n) => { const p = pos(n); return `
      <div class="node ${n.kind === 'boss' ? 'boss' : ''} ${S.visited.has(n.id) ? 'done' : ''} ${avail.has(n.id) ? 'avail' : ''}"
        style="left:${p.x}px;top:${p.y}px" data-node="${n.id}" title="${NODE_NAME[n.kind]}">${S.visited.has(n.id) ? '✓' : NODE_ICON[n.kind]}</div>
      <div class="nodelabel" style="left:${p.x}px;top:${p.y}px">${NODE_NAME[n.kind]}</div>`; }).join('')}
    </div>`);
  document.querySelectorAll('[data-node]').forEach((el) => {
    el.onclick = () => { if (avail.has(el.dataset.node)) enterNode(nodeById(el.dataset.node)); };
  });
}
function enterNode(n) {
  S.nodeId = n.id; S.visited.add(n.id); S.floor = n.row;
  hideScreen();
  if (n.kind === 'battle' || n.kind === 'elite' || n.kind === 'boss') startCombat(n.kind);
  else if (n.kind === 'rest') restScreen();
  else if (n.kind === 'shop') shopScreen();
  else eventScreen();
}
function draftChoices(n = 3) {
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
  const weighted = [];
  for (const id of pool) { const w = CARDS[id].rarity === 'rare' ? 1 : CARDS[id].rarity === 'uncommon' ? 3 : 5; for (let i = 0; i < w; i++) weighted.push(id); }
  const out = [];
  while (out.length < n) { const id = pick(weighted); if (!out.includes(id)) out.push(id); }
  return out;
}
function rewardScreen(gold, elite) {
  S.screen = 'reward'; render();
  const choices = draftChoices(3).map((id) => mkCard(id));
  const relic = elite ? pick(Object.keys(RELICS).filter((r) => !S.relics.includes(r))) : null;
  if (relic) S.relics.push(relic);
  const potion = rng() < 0.4 && S.potions.length < 3 ? pick(Object.keys(POTIONS)) : null;
  if (potion) S.potions.push(potion);
  showScreen(`<h2>✦ Victory ✦</h2>
    <div class="sub">You claim <b>🪙 ${gold} gold</b>${relic ? ` and the relic <b>${RELICS[relic].icon} ${RELICS[relic].name}</b> — ${RELICS[relic].text}` : ''}${potion ? `, plus <b>${POTIONS[potion].icon} ${POTIONS[potion].name}</b>` : ''}.<br>Draft one card into your deck:</div>
    <div class="choiceRow">${choices.map((c) => cardHTML(c)).join('')}</div>
    <button class="bigbtn" id="btn-skip">Skip — keep the deck lean</button>`);
  document.querySelectorAll('.choiceRow .card').forEach((el, i) => {
    el.onclick = () => { S.deck.push(choices[i]); sfx.gold(); toast(`${cardDef(choices[i]).name} added to your deck`); mapScreen(); };
  });
  $('#btn-skip').onclick = () => mapScreen();
}
function restScreen() {
  S.screen = 'rest'; render();
  showScreen(`<h2>🔥 Resting Place</h2>
    <div class="sub">A brazier still burns in the flooded hall. The water is warm here, and for a moment the spirits keep their distance.</div>
    <div class="panel" style="margin-top:22px">
      <button class="optbtn" id="rest-heal">🌿 Rest — heal ${Math.floor(S.maxHp * 0.3)} HP (now ${S.hp}/${S.maxHp})</button>
      <button class="optbtn" id="rest-up">🔨 Smith — upgrade a card in your deck</button>
    </div>`);
  $('#rest-heal').onclick = () => { S.hp = clamp(S.hp + Math.floor(S.maxHp * 0.3), 0, S.maxHp); mapScreen(); };
  $('#rest-up').onclick = () => pickCardScreen('Choose a card to upgrade ✦', S.deck.filter((c) => !c.upgraded), (c) => { c.upgraded = true; mapScreen(); });
}
function pickCardScreen(title, cards, onPick) {
  showScreen(`<h2>${title}</h2><div id="deckgrid">${cards.map((c) => cardHTML(c)).join('') || '<p class="sub">Nothing to choose.</p>'}</div>
    <button class="bigbtn" id="btn-back">Back</button>`);
  document.querySelectorAll('#deckgrid .card').forEach((el, i) => { el.onclick = () => onPick(cards[i]); });
  $('#btn-back').onclick = () => mapScreen();
}
function shopScreen() {
  S.screen = 'shop'; render();
  const stock = draftChoices(3).map((id) => ({ card: mkCard(id), price: CARDS[id].rarity === 'rare' ? 150 : CARDS[id].rarity === 'uncommon' ? 90 : 55 }));
  const draw = () => {
    renderTop();
    showScreen(`<h2>🛒 Pedagang Bayangan</h2>
      <div class="sub">"Cards for the climb, keeper. Gold is heavy; prayers are light." &nbsp;🪙 <b>${S.gold}</b></div>
      <div class="choiceRow">${stock.map((s, i) => `<div style="text-align:center">${cardHTML(s.card)}
        <button class="topbtn" data-buy="${i}" ${S.gold < s.price || s.sold ? 'disabled style="opacity:.4"' : ''} style="margin-top:10px;font-size:17px">${s.sold ? 'Sold' : `Buy 🪙 ${s.price}`}</button></div>`).join('')}</div>
      <div style="display:flex;gap:16px;margin-top:24px">
        <button class="bigbtn" id="shop-remove" ${S.gold < 75 ? 'disabled style="opacity:.45"' : ''}>Remove a card 🪙 75</button>
        <button class="bigbtn" id="shop-leave">Leave</button>
      </div>`);
    document.querySelectorAll('[data-buy]').forEach((el) => {
      el.onclick = () => { const s = stock[+el.dataset.buy]; if (S.gold >= s.price && !s.sold) { S.gold -= s.price; s.sold = true; S.deck.push(s.card); sfx.gold(); draw(); } };
    });
    $('#shop-remove').onclick = () => { if (S.gold >= 75) pickCardScreen('Choose a card to remove', S.deck.slice(), (c) => { S.gold -= 75; S.deck = S.deck.filter((x) => x !== c); mapScreen(); }); };
    $('#shop-leave').onclick = () => mapScreen();
  };
  draw();
}
function eventScreen() {
  S.screen = 'event'; render();
  const ev = pick(EVENTS);
  showScreen(`<h2>❓ ${ev.title}</h2><div class="panel" style="margin-top:20px"><p>${ev.body}</p>
    ${ev.choices.map((ch, i) => `<button class="optbtn" data-ev="${i}">${ch.label}</button>`).join('')}</div>`);
  document.querySelectorAll('[data-ev]').forEach((el) => {
    el.onclick = () => {
      const act = ev.choices[+el.dataset.ev].act;
      if (act === 'well') { S.hp -= 8; const r = pick(Object.keys(RELICS).filter((x) => !S.relics.includes(x))); if (r) { S.relics.push(r); toast(`Found ${RELICS[r].icon} ${RELICS[r].name}`); } }
      if (act === 'drink' || act === 'rest') S.hp = clamp(S.hp + (act === 'drink' ? 10 : 14), 0, S.maxHp);
      if (act === 'trade' && S.gold >= 30) { S.gold -= 30; const rare = pick(Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'rare')); S.deck.push(mkCard(rare)); toast(`Drafted ${CARDS[rare].name}`); }
      if (act === 'sacrifice' && S.deck.length > 5) { S.deck.splice(ri(0, S.deck.length - 1), 1); S.hp = clamp(S.hp + 12, 0, S.maxHp); }
      if (act === 'offer') { const c = pick(S.deck.filter((x) => !x.upgraded)); if (c) { c.upgraded = true; toast(`${cardDef(c).name} upgraded ✦`); } }
      if (act === 'steal') { S.gold += 45; S.hp -= 6; sfx.gold(); }
      if (S.hp <= 0) { S.hp = 0; gameOver(false); return; }
      mapScreen();
    };
  });
}
function deckScreen() {
  const prev = S.screen;
  showScreen(`<h2>🃏 Your Deck (${S.deck.length})</h2>
    <div id="deckgrid">${S.deck.slice().sort((a, b) => cardDef(a).cost - cardDef(b).cost).map((c) => cardHTML(c)).join('')}</div>
    <button class="bigbtn" id="btn-close">Close</button>`);
  $('#btn-close').onclick = () => { if (prev === 'combat') { hideScreen(); render(); } else if (prev === 'map') mapScreen(); else titleScreen(); };
}
function pileScreen(title, cards) {
  showScreen(`<h2>${title} (${cards.length})</h2>
    <div id="deckgrid">${cards.map((c) => cardHTML(c)).join('') || '<p class="sub">Empty.</p>'}</div>
    <button class="bigbtn" id="btn-close">Close</button>`);
  $('#btn-close').onclick = () => { hideScreen(); render(); };
}
function gameOver(won) {
  S.screen = 'over'; S.combat = null; render();
  if (won) sfx.win();
  showScreen(`<h1>${won ? '🌅 DAWN' : '💀 THE DARK'}</h1>
    <div class="sub">${won
      ? 'Rangda bows and steps aside. The gate opens, the flood recedes, and Sinta hangs her lantern on the highest tier as the sun returns to Segara Wengi.'
      : 'The lantern gutters out on the wet stone. The temple keeps its keeper — this time.'}<br><br>
      Floors climbed <b>${S.floor + 1}/8</b> · Spirits defeated <b>${S.kills}</b> · Deck <b>${S.deck.length} cards</b> · Score <b>${S.score + S.floor * 100 + (won ? 500 : 0)}</b></div>
    <button class="bigbtn" id="btn-again">🕯️ Climb Again</button>`);
  $('#btn-again').onclick = () => { seed = (Date.now() % 100000) + 1; newRun(); mapScreen(); };
}

// ---------- keyboard ----------
document.addEventListener('keydown', (ev) => {
  if (S.screen === 'combat' && S.combat) {
    if (ev.key === 'Enter' || ev.key.toLowerCase() === 'e') endTurn();
    const n = parseInt(ev.key, 10);
    if (n >= 1 && n <= 9 && S.combat.hand[n - 1]) playCard(S.combat.hand[n - 1], null);
    if (ev.key.toLowerCase() === 'd') deckScreen();
  } else if (ev.key.toLowerCase() === 'm' && S.screen !== 'title') mapScreen();
});

// ---------- boot & deterministic screenshot states ----------
paintScene();
const shot = params.get('shot');
if (shot) {
  newRun();
  if (shot === 'map') { S.nodeId = S.map[1][0].id; S.visited = new Set([S.map[0][0].id, S.map[1][0].id]); S.floor = 1; S.hp = 58; S.gold = 164; mapScreen(); }
  else if (shot === 'reward') {
    S.floor = 2; S.hp = 61; S.gold = 187; S.relics.push('kerisKecil');
    S.deck.push(mkCard('api'), mkCard('racun'), mkCard('perisai', true));
    rewardScreen(64, true);
  } else {
    // combat / boss: a rich mid-fight tableau — hand, energy, intents, piles
    S.floor = shot === 'boss' ? 7 : 3; S.hp = shot === 'boss' ? 49 : 58; S.gold = 164;
    S.relics.push('kerisKecil', 'mata'); S.potions = ['api', 'energi'];
    S.deck.push(mkCard('api'), mkCard('racun'), mkCard('perisai', true), mkCard('keris'), mkCard('hujan'), mkCard('minyak'));
    startCombat(shot === 'boss' ? 'boss' : 'elite');
    const c = S.combat;
    if (shot !== 'boss') {
      c.enemies[0].oil = 3; c.enemies[0].poison = 4; c.enemies[0].hp -= 22;
      c.block = 9; c.energy = 3;
      c.hand = [mkCard('api'), mkCard('tebas'), mkCard('perisai', true), mkCard('racun'), mkCard('keris')];
      c.discard = [mkCard('tangkis'), mkCard('minyak')];
    } else {
      c.enemies[0].oil = 5; c.enemies[0].vuln = 2; c.enemies[0].hp = 96; c.block = 12; c.strength = 2;
      c.powers = { bara: 1 };
      c.hand = [mkCard('gelombang'), mkCard('api'), mkCard('benteng'), mkCard('tusuk'), mkCard('napas')];
      c.discard = [mkCard('tebas'), mkCard('tangkis'), mkCard('lemah')];
    }
    render();
  }
} else {
  newRun();
  titleScreen();
}
