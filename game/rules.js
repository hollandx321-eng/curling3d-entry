// BUTTON SHRINK — rules, state and stone physics.
// The house shrinks 8% after every stone thrown. Only stones still inside
// the shrunken house when the end finishes can score.
(function (global) {
'use strict';
const W = 1280, H = 720;
const SHEET = { x0: 46, x1: 1234, y0: 104, y1: 652 };
const HACK = { x: 158, y: 378 };
const HOUSE = { x: 1002, y: 378, r0: 188 };
const STONE_R = 15, STONES_PER_END = 4, ENDS = 4, SHRINK = 0.92;
const FRICTION = 140, SWEEP_FRICTION = 78; // px/s^2 deceleration
const TEAMS = [
  { name: 'YOU', color: '#e0342b', dark: '#8f1d17', light: '#ff8a7e' },
  { name: 'AI', color: '#2470d8', dark: '#144a8f', light: '#7db3f5' }
];
const SKIPS = [
  { name: 'ROOKIE RAE', style: 'draw', err: 46, blurb: 'Loose draws, big misses' },
  { name: 'GUARD GUS', style: 'guard', err: 26, blurb: 'Guards the shrinking door' },
  { name: 'HAMMER HANA', style: 'takeout', err: 15, blurb: 'Smashes your best stone' }
];

let S;
function houseRadius(thrown) { return HOUSE.r0 * Math.pow(SHRINK, thrown); }
function resetMatch(skipIndex) {
  S = {
    phase: 'menu', skip: SKIPS[skipIndex || 0], end: 1, hammer: 0, turn: 1,
    thrown: [0, 0], score: [0, 0], endScores: [], stones: [], moving: null,
    houseR: HOUSE.r0, houseFrom: HOUSE.r0, houseTo: HOUSE.r0, shrinkT: 1,
    drag: null, aimAngle: 0, power: 0, spin: 1, sweeping: false, brush: [],
    msg: '', msgT: 0, t: 0, matchT: 0, aiTimer: 0, pauseT: 0, shake: 0,
    arcade: 0, streak: 0, bestStreak: +(global.localStorage && localStorage.getItem('button-shrink-best') || 0),
    winner: null, lastPts: [0, 0]
  };
  return S;
}
resetMatch(1);
function startMatch(skipIndex) {
  const best = S.bestStreak;
  resetMatch(skipIndex); S.bestStreak = best;
  S.phase = 'aim'; S.turn = 1 - S.hammer;
  say('END 1 — drag back, release to throw. The house shrinks 8% per stone!', 4);
  if (S.turn === 1) { S.phase = 'ai'; S.aiTimer = 0.9; }
}
function say(text, secs) { S.msg = text; S.msgT = secs || 3; }
function thrownTotal() { return S.thrown[0] + S.thrown[1]; }
function distToButton(st) { return Math.hypot(st.x - HOUSE.x, st.y - HOUSE.y); }
function inHouse(st) { return !st.out && distToButton(st) < S.houseTo + STONE_R; }

function throwStone(team, angle, power, spin) {
  const speed = 360 + power * 320;
  const st = {
    team, x: HACK.x, y: HACK.y, vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed, spin, moving: true, out: false,
    id: S.stones.length, hitStone: false
  };
  S.stones.push(st); S.moving = st; S.phase = 'slide'; S.sweeping = false;
  S.thrown[team]++;
  // The premise, the instant the stone leaves: the house shrinks 8%.
  S.houseFrom = S.houseR; S.houseTo = houseRadius(thrownTotal()); S.shrinkT = 0;
  if (global.__shrinkSound) global.__shrinkSound();
  say('HOUSE SHRINKS! Now ' + Math.round(S.houseTo / HOUSE.r0 * 100) + '% of original', 1.6);
  return st;
}
function previewPath(angle, power, spin) {
  // Fading trajectory preview: simulate friction + curl, stop early.
  let x = HACK.x, y = HACK.y;
  let vx = Math.cos(angle) * (360 + power * 320), vy = Math.sin(angle) * (360 + power * 320);
  const pts = [], dt = 1 / 30;
  for (let i = 0; i < 46; i++) {
    const sp = Math.hypot(vx, vy); if (sp < 30) break;
    vy += spin * 13 * Math.min(1, sp / 300) * dt;
    const dec = Math.max(0, sp - FRICTION * dt) / sp; vx *= dec; vy *= dec;
    x += vx * dt; y += vy * dt;
    if (i % 2 === 0) pts.push({ x, y, fade: 1 - i / 46 });
  }
  return pts;
}
function step(dt) {
  S.t += dt;
  if (S.msgT > 0) S.msgT -= dt;
  if (S.shrinkT < 1) {
    S.shrinkT = Math.min(1, S.shrinkT + dt / 0.8);
    const k = 1 - Math.pow(1 - S.shrinkT, 3);
    S.houseR = S.houseFrom + (S.houseTo - S.houseFrom) * k;
  }
  for (const b of S.brush) b.life -= dt * 0.22;
  S.brush = S.brush.filter(b => b.life > 0);
  if (S.phase === 'ai') {
    S.aiTimer -= dt;
    if (S.aiTimer <= 0) global.ButtonShrinkAI.throwForSkip();
    return;
  }
  if (S.phase === 'endpause') {
    S.pauseT -= dt;
    if (S.pauseT <= 0) nextEnd();
    return;
  }
  if (S.phase !== 'slide') return;
  S.matchT += dt;
  let anyMoving = false;
  for (const a of S.stones) {
    if (!a.moving || a.out) continue;
    const sp = Math.hypot(a.vx, a.vy);
    if (sp < 7) { a.moving = false; a.vx = a.vy = 0; continue; }
    anyMoving = true;
    const swept = S.sweeping && a === S.moving && a.team === 0;
    a.vy += (swept ? 5 : 13) * a.spin * Math.min(1, sp / 300) * dt;
    const dec = Math.max(0, sp - (swept ? SWEEP_FRICTION : FRICTION) * dt) / sp;
    a.vx *= dec; a.vy *= dec; a.x += a.vx * dt; a.y += a.vy * dt;
    if (a.x > SHEET.x1 - 6 || a.y < SHEET.y0 + 4 || a.y > SHEET.y1 - 4 || a.x < SHEET.x0) a.out = true;
  }
  collide();
  if (S.sweeping && S.moving && S.moving.moving && S.moving.team === 0) {
    S.brush.push({ x: S.moving.x + 26, y: S.moving.y + (Math.random() - 0.5) * 26, life: 1 });
    if (S.brush.length > 240) S.brush.shift();
  }
  if (!anyMoving) endThrow();
}
function collide() {
  for (let i = 0; i < S.stones.length; i++) for (let j = i + 1; j < S.stones.length; j++) {
    const a = S.stones[i], b = S.stones[j];
    if (a.out || b.out) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = STONE_R * 2;
    if (d > 0 && d < min) {
      const nx = dx / d, ny = dy / d, push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vn < 0) {
        a.vx += vn * nx; a.vy += vn * ny; b.vx -= vn * nx; b.vy -= vn * ny;
        a.moving = b.moving = true; a.hitStone = b.hitStone = true;
        S.shake = Math.min(5, -vn / 60);
        if (global.__clack) global.__clack(-vn / 300);
      }
    }
  }
}
function endThrow() {
  const st = S.moving; S.moving = null; S.sweeping = false;
  if (st && !st.out && st.x < 430 && !st.hitStone) { st.out = true; say('Hog line! Stone removed.', 2); }
  if (thrownTotal() >= STONES_PER_END * 2) return scoreEnd();
  S.turn = 1 - S.turn;
  if (S.turn === 1) { S.phase = 'ai'; S.aiTimer = 0.55; }
  else { S.phase = 'aim'; S.power = 0; say('Your stone ' + (S.thrown[0] + 1) + ' of 4 — house at ' + Math.round(S.houseTo / HOUSE.r0 * 100) + '%', 2.4); }
}
function scoreEnd() {
  const inside = S.stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  const pts = [0, 0];
  if (inside.length) {
    const win = inside[0].team;
    const bestOther = inside.find(a => a.team !== win);
    const lim = bestOther ? distToButton(bestOther) : 1e9;
    pts[win] = inside.filter(a => a.team === win && distToButton(a) < lim).length;
    S.hammer = 1 - win;
  }
  S.lastPts = pts; S.score[0] += pts[0]; S.score[1] += pts[1]; S.endScores.push(pts);
  const mineIn = inside.filter(a => a.team === 0).length;
  S.arcade += pts[0] * 100 + mineIn * 25;
  S.streak = pts[0] > 0 ? S.streak + 1 : 0;
  if (S.streak > S.bestStreak) {
    S.bestStreak = S.streak;
    if (global.localStorage) localStorage.setItem('button-shrink-best', String(S.bestStreak));
  }
  say('END ' + S.end + ': YOU +' + pts[0] + ' · ' + S.skip.name + ' +' + pts[1] +
      (inside.length ? '' : ' — nobody inside the shrunken house!'), 3.4);
  S.phase = 'endpause'; S.pauseT = 1.8;
}
function nextEnd() {
  if (S.end >= ENDS) {
    S.phase = 'over';
    S.winner = S.score[0] === S.score[1] ? -1 : (S.score[0] > S.score[1] ? 0 : 1);
    return;
  }
  S.end++; S.stones = []; S.thrown = [0, 0]; S.brush = [];
  S.houseR = S.houseFrom = S.houseTo = HOUSE.r0; S.shrinkT = 1;
  S.turn = 1 - S.hammer;
  say('END ' + S.end + ' — house restored… then it shrinks again. Hammer: ' + (S.hammer === 0 ? 'YOU' : S.skip.name), 3);
  if (S.turn === 1) { S.phase = 'ai'; S.aiTimer = 1; } else S.phase = 'aim';
}
global.ButtonShrink = {
  W, H, SHEET, HACK, HOUSE, STONE_R, STONES_PER_END, ENDS, TEAMS, SKIPS,
  get state() { return S; },
  startMatch, step, throwStone, previewPath, houseRadius, distToButton, inHouse, say,
  setDrag(d) { S.drag = d; },
  sweep(on) { S.sweeping = on && S.phase === 'slide'; },
  setSpin(s) { S.spin = s; }
};
})(typeof window !== 'undefined' ? window : globalThis);
