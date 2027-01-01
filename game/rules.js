// STONE SNATCHER — rules, state and stone physics.
// THE ONE RULE: the first opponent stone your thrown stone touches is
// STOLEN — it flips to your colour and scores for you. One steal per throw.
// The AI can steal yours right back.
(function (global) {
'use strict';
const W = 1280, H = 720;
const SHEET = { x0: 46, x1: 1234, y0: 104, y1: 652 };
const HACK = { x: 158, y: 378 };
const HOUSE = { x: 1002, y: 378, r: 188 };
const STONE_R = 15, STONES_PER_END = 4, HOG_X = 470;
const MODES = [
  { id: 'quick', name: 'QUICK MATCH', sub: '4 ends vs AI', ends: 4 },
  { id: 'champ', name: 'CHAMPIONSHIP', sub: '8 ends vs AI', ends: 8 },
  { id: 'drill', name: '12-SHOT DRILLS', sub: 'Gold target · score 600', ends: 0 },
  { id: 'duel', name: '2P HOTSEAT DUEL', sub: '4 ends · same keyboard', ends: 4 }
];
const ARENAS = [
  { id: 'club', name: 'CLUB ICE', sub: 'Classic sheet · medium ice', friction: 140, curl: 13 },
  { id: 'aurora', name: 'AURORA DOME', sub: 'Slick ice · big curl', friction: 116, curl: 19 },
  { id: 'neon', name: 'MIDNIGHT NEON', sub: 'Heavy ice · straight stones', friction: 164, curl: 8 }
];
const SKIPS = [
  { name: 'ROOKIE RAE', style: 'draw', err: 46, blurb: 'Loose draws, lucky steals' },
  { name: 'GUARD GUS', style: 'guard', err: 26, blurb: 'Guards the house door' },
  { name: 'SNATCHER SANA', style: 'snatch', err: 13, blurb: 'Steals your best stone' }
];
const TEAMS = [
  { name: 'YOU', color: '#e0342b', dark: '#8f1d17', light: '#ff8a7e' },
  { name: 'AI', color: '#2470d8', dark: '#144a8f', light: '#7db3f5' }
];
const DRILL_ZONES = [ { r: 42, pts: 100 }, { r: 95, pts: 50 }, { r: 150, pts: 25 } ];
const DRILL_SHOTS = 12, DRILL_TARGET = 600;

function loadStats() {
  const d = { steals: 0, takeouts: 0, bestStreak: 0, drillBest: 0 };
  try {
    const raw = global.localStorage && localStorage.getItem('stone-snatcher-stats');
    if (raw) Object.assign(d, JSON.parse(raw));
  } catch (e) {}
  return d;
}
function saveStats() {
  try {
    if (global.localStorage) localStorage.setItem('stone-snatcher-stats', JSON.stringify(S.stats));
  } catch (e) {}
}

let S;
function freshState() {
  return {
    phase: 'menu', pausedFrom: null,
    sel: { mode: 1, arena: 0, skip: 2 }, menuRow: 0,
    mode: MODES[1], arena: ARENAS[0], skip: SKIPS[2],
    end: 1, endsTotal: 8, hammer: 0, turn: 1,
    thrown: [0, 0], score: [0, 0], endScores: [], stones: [], moving: null,
    thrower: null, stealDone: false, steals: [0, 0], takeouts: [0, 0],
    drag: null, aimAngle: 0, power: 0.55, spin: 1, kbAim: false, sweeping: false,
    brush: [], particles: [], banner: null, msg: '', msgT: 0, t: 0,
    aiTimer: 0, pauseT: 0, shake: 0, winner: null, lastPts: [0, 0],
    streak: 0, drillShot: 1, drillScore: 0, drillLast: null, stats: loadStats()
  };
}
S = freshState();

function teamName(i) {
  if (S.mode.id === 'duel') return i === 0 ? 'P1 RED' : 'P2 BLUE';
  if (S.mode.id === 'drill') return i === 0 ? 'YOU' : 'TARGET';
  return i === 0 ? 'YOU' : S.skip.name;
}
function say(text, secs) { S.msg = text; S.msgT = secs || 3; }
function thrownTotal() { return S.thrown[0] + S.thrown[1]; }
function distToButton(st) { return Math.hypot(st.x - HOUSE.x, st.y - HOUSE.y); }
function inHouse(st) { return !st.out && distToButton(st) < HOUSE.r + STONE_R; }

function startGame() {
  const stats = S.stats, sel = S.sel;
  S = freshState(); S.stats = stats; S.sel = sel;
  S.mode = MODES[sel.mode]; S.arena = ARENAS[sel.arena]; S.skip = SKIPS[sel.skip];
  S.endsTotal = S.mode.ends || 1;
  S.hammer = S.mode.id === 'duel' ? 1 : 0; // you (or P2) throw last in end 1
  S.turn = 1 - S.hammer;
  if (S.mode.id === 'drill') {
    S.turn = 0; S.phase = 'aim';
    say('DRILLS: 12 shots at the gold target. 100 / 50 / 25 — reach 600!', 4);
  } else if (S.turn === 1 && S.mode.id !== 'duel') {
    S.phase = 'ai'; S.aiTimer = 0.9;
    say(S.mode.name + ' · ' + S.arena.name + ' — touch a stone, steal it!', 4);
  } else {
    S.phase = 'aim';
    say(S.mode.name + ' · ' + S.arena.name + ' — ' + teamName(S.turn) + ' to throw. Touch a stone, steal it!', 4);
  }
  return S;
}
function toMenu() { const stats = S.stats, sel = S.sel; S = freshState(); S.stats = stats; S.sel = sel; S.mode = MODES[sel.mode]; S.arena = ARENAS[sel.arena]; S.skip = SKIPS[sel.skip]; }
function togglePause() {
  if (S.phase === 'paused') { S.phase = S.pausedFrom || 'aim'; S.pausedFrom = null; }
  else if (['aim', 'slide', 'ai', 'endpause', 'drillpause'].includes(S.phase)) {
    S.pausedFrom = S.phase; S.phase = 'paused'; S.sweeping = false;
  }
}

function throwStone(team, angle, power, spin) {
  const speed = 250 + power * 430;
  const st = {
    team, x: HACK.x, y: HACK.y, vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed, spin, moving: true, out: false,
    id: S.stones.length + Math.random(), hitStone: false, stolen: false, flipT: 0
  };
  S.houseSnapshot = S.stones.filter(inHouse).map(a => a.id);
  S.stones.push(st); S.moving = st; S.thrower = team; S.stealDone = false;
  S.phase = 'slide'; S.sweeping = false; S.drag = null; S.kbAim = false;
  if (S.mode.id !== 'drill') S.thrown[team]++;
  return st;
}
function previewPath(angle, power, spin) {
  // Fading trajectory preview: friction + curl, stops well short of the house.
  let x = HACK.x, y = HACK.y;
  const sp0 = 250 + power * 430;
  let vx = Math.cos(angle) * sp0, vy = Math.sin(angle) * sp0;
  const pts = [], dt = 1 / 30;
  for (let i = 0; i < 92; i++) {
    const sp = Math.hypot(vx, vy); if (sp < 30) break;
    vy += spin * S.arena.curl * Math.min(1, sp / 300) * dt;
    const dec = Math.max(0, sp - S.arena.friction * dt) / sp; vx *= dec; vy *= dec;
    x += vx * dt; y += vy * dt;
    if (i % 2 === 0) pts.push({ x, y, fade: 1 - i / 92 });
  }
  return pts;
}
function burst(x, y, colors, n) {
  for (let i = 0; i < (n || 26); i++) {
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 170;
    S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
      life: 0.7 + Math.random() * 0.6, color: colors[i % colors.length], r: 2 + Math.random() * 3.4 });
  }
}
// THE STEAL: first opponent stone the thrown stone touches flips colour.
function steal(victim) {
  const thief = S.thrower;
  S.stealDone = true;
  victim.team = thief; victim.stolen = true; victim.flipT = 1.4;
  S.steals[thief]++;
  if (thief === 0) { S.stats.steals++; saveStats(); }
  burst(victim.x, victim.y, ['#ffd23e', TEAMS[thief].color, '#ffffff'], 34);
  const who = S.mode.id === 'duel' ? teamName(thief) + ' STEALS IT!'
    : thief === 0 ? 'STOLEN!' : 'STOLEN BY ' + S.skip.name.split(' ')[1] + '!';
  const sub = S.mode.id === 'duel' ? 'That stone flips colour — it scores for ' + teamName(thief) + ' now'
    : thief === 0 ? 'That stone is YOURS now — it scores for you'
    : 'Your stone flipped blue — it scores for ' + S.skip.name + ' now';
  S.banner = { text: who, sub, t: 2.2, color: TEAMS[thief].color };
  say(who + ' ' + sub + '.', 2.6);
  if (global.__stealSound) global.__stealSound();
}
function step(dt) {
  if (S.phase === 'paused') return;
  S.t += dt;
  if (S.msgT > 0) S.msgT -= dt;
  if (S.banner) { S.banner.t -= dt; if (S.banner.t <= 0) S.banner = null; }
  for (const b of S.brush) b.life -= dt * 0.22;
  S.brush = S.brush.filter(b => b.life > 0);
  for (const p of S.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt; }
  S.particles = S.particles.filter(p => p.life > 0);
  for (const st of S.stones) if (st.flipT > 0) st.flipT -= dt;
  if (S.phase === 'ai') {
    S.aiTimer -= dt;
    if (S.aiTimer <= 0) global.StoneSnatcherAI.throwForSkip();
    return;
  }
  if (S.phase === 'endpause') { S.pauseT -= dt; if (S.pauseT <= 0) nextEnd(); return; }
  if (S.phase === 'drillpause') { S.pauseT -= dt; if (S.pauseT <= 0) nextDrillShot(); return; }
  if (S.phase !== 'slide') return;
  let anyMoving = false;
  for (const a of S.stones) {
    if (!a.moving || a.out) continue;
    const sp = Math.hypot(a.vx, a.vy);
    if (sp < 7) { a.moving = false; a.vx = a.vy = 0; continue; }
    anyMoving = true;
    const swept = S.sweeping && a === S.moving;
    a.vy += (swept ? S.arena.curl * 0.38 : S.arena.curl) * a.spin * Math.min(1, sp / 300) * dt;
    const dec = Math.max(0, sp - (swept ? S.arena.friction * 0.55 : S.arena.friction) * dt) / sp;
    a.vx *= dec; a.vy *= dec; a.x += a.vx * dt; a.y += a.vy * dt;
    if (a.x > SHEET.x1 - 6 || a.y < SHEET.y0 + 4 || a.y > SHEET.y1 - 4 || a.x < SHEET.x0) {
      a.out = true; a.moving = false;
    }
  }
  collide();
  if (S.sweeping && S.moving && S.moving.moving && !S.moving.out) {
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
        // Steal check BEFORE the bounce: thrown stone touching an opponent.
        if (!S.stealDone && S.thrower !== null && S.mode.id !== 'drill') {
          const victim = a === S.moving ? b : b === S.moving ? a : null;
          if (victim && victim.team !== S.thrower) steal(victim);
        }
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
  // Takeout: an opponent stone that started the throw in the house and is
  // no longer in it (and was not stolen) was knocked out by this throw.
  if (S.thrower !== null && S.mode.id !== 'drill' && S.houseSnapshot) {
    for (const id of S.houseSnapshot) {
      const a = S.stones.find(x => x.id === id);
      if (a && a.team !== S.thrower && !inHouse(a)) {
        S.takeouts[S.thrower]++;
        if (S.thrower === 0) { S.stats.takeouts++; saveStats(); }
        say('TAKEOUT! ' + teamName(S.thrower) + ' knocks a stone out of the house.', 2.2);
      }
    }
    S.houseSnapshot = null;
  }
  if (st && !st.out && st.x < HOG_X && !st.hitStone) { st.out = true; say('Hog line! Stone removed.', 2); }
  if (S.mode.id === 'drill') return scoreDrillShot(st);
  if (thrownTotal() >= STONES_PER_END * 2) return scoreEnd();
  S.turn = 1 - S.turn;
  if (S.mode.id !== 'duel' && S.turn === 1) { S.phase = 'ai'; S.aiTimer = 0.55; }
  else {
    S.phase = 'aim'; S.power = 0.55;
    say(teamName(S.turn) + ' — stone ' + (S.thrown[S.turn] + 1) + ' of 4. ' +
      (S.steals[0] + S.steals[1] ? 'Steals so far ' + S.steals[0] + '-' + S.steals[1] + '.' : 'Touch their stone to steal it!'), 2.4);
  }
  S.thrower = null;
}
function scoreDrillShot(st) {
  let pts = 0;
  if (st && !st.out) {
    const d = distToButton(st);
    for (const z of DRILL_ZONES) if (d <= z.r) { pts = z.pts; break; }
  }
  S.drillLast = pts; S.drillScore += pts;
  if (pts === 100) { burst(HOUSE.x, HOUSE.y, ['#ffd23e', '#ffffff', '#e0342b'], 40); }
  S.banner = { text: pts ? '+' + pts + (pts === 100 ? ' BULLSEYE!' : '') : 'NO SCORE',
    sub: 'Shot ' + S.drillShot + ' of ' + DRILL_SHOTS + ' · total ' + S.drillScore + ' / ' + DRILL_TARGET,
    t: 1.6, color: pts ? '#b97e00' : '#5c646e' };
  say(S.banner.text + ' — drill total ' + S.drillScore + ' of ' + DRILL_TARGET + '.', 2);
  if (global.__stealSound && pts === 100) global.__stealSound();
  S.phase = 'drillpause'; S.pauseT = 1.25; S.thrower = null;
}
function nextDrillShot() {
  if (S.drillShot >= DRILL_SHOTS) {
    S.phase = 'over';
    S.winner = S.drillScore >= DRILL_TARGET ? 0 : 1;
    if (S.drillScore > S.stats.drillBest) { S.stats.drillBest = S.drillScore; saveStats(); }
    return;
  }
  S.drillShot++; S.stones = []; S.brush = []; S.phase = 'aim'; S.power = 0.55;
  say('Drill shot ' + S.drillShot + ' of ' + DRILL_SHOTS + ' — gold centre is 100.', 2.2);
}
function scoreEnd() {
  const inside = S.stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  const pts = [0, 0];
  if (inside.length) {
    const win = inside[0].team;
    const bestOther = inside.find(a => a.team !== win);
    const lim = bestOther ? distToButton(bestOther) : 1e9;
    pts[win] = inside.filter(a => a.team === win && distToButton(a) < lim).length;
    S.hammer = 1 - win; // hammer passes to the team that did not score
  }
  S.lastPts = pts; S.score[0] += pts[0]; S.score[1] += pts[1]; S.endScores.push(pts);
  S.streak = pts[0] > 0 ? S.streak + 1 : 0;
  if (S.streak > S.stats.bestStreak) { S.stats.bestStreak = S.streak; saveStats(); }
  say('END ' + S.end + ': ' + teamName(0) + ' +' + pts[0] + ' · ' + teamName(1) + ' +' + pts[1] +
      (inside.length ? ' — steals ' + S.steals[0] + '-' + S.steals[1] : ' — blank end, hammer stays.'), 3.4);
  S.phase = 'endpause'; S.pauseT = 1.9; S.thrower = null;
}
function nextEnd() {
  if (S.end >= S.endsTotal) {
    S.phase = 'over';
    S.winner = S.score[0] === S.score[1] ? -1 : (S.score[0] > S.score[1] ? 0 : 1);
    saveStats();
    return;
  }
  S.end++; S.stones = []; S.thrown = [0, 0]; S.brush = []; S.particles = [];
  S.turn = 1 - S.hammer;
  say('END ' + S.end + ' of ' + S.endsTotal + ' — hammer: ' + teamName(S.hammer) + '. Touch a stone, steal it!', 3);
  if (S.mode.id !== 'duel' && S.turn === 1) { S.phase = 'ai'; S.aiTimer = 1; } else S.phase = 'aim';
}
global.StoneSnatcher = {
  W, H, SHEET, HACK, HOUSE, HOG_X, STONE_R, STONES_PER_END, MODES, ARENAS, SKIPS, TEAMS,
  DRILL_ZONES, DRILL_SHOTS, DRILL_TARGET,
  get state() { return S; },
  startGame, toMenu, togglePause, step, throwStone, previewPath, distToButton, inHouse, say, teamName,
  setDrag(d) { S.drag = d; },
  sweep(on) { S.sweeping = on && S.phase === 'slide'; },
  setSpin(s) { S.spin = s; }
};
})(typeof window !== 'undefined' ? window : globalThis);
