// Granite & Glory — 3D curling. Shared by browser (index.html) and screenshot harness.
(function (global) {
'use strict';
const W = 1280, H = 720;
// Sheet geometry (metres, simplified): x across, z down-sheet
const SHEET = { halfW: 2.375, len: 32, hackZ: 3.5, houseZ: 25.5, houseR: 2.05, stoneR: 0.145 };
const TEAMS = [
  { name: 'MERAH', color: '#e0342b', dark: '#8f1d17', light: '#ff7a6e' },
  { name: 'BIRU', color: '#2470d8', dark: '#144a8f', light: '#6ea8f2' }
];
const STONES_PER_END = 8, ENDS = 4;

let S;
function reset(match) {
  S = {
    end: 1, hammer: 1, turnTeam: 0, thrown: [0, 0], score: [0, 0], endScores: [],
    stones: [], moving: null, phase: 'aim', aimX: 0, power: 0.62, charging: false,
    spin: 1, sweeping: false, brush: [], msg: '', msgT: 0, t: 0, aiTimer: 0,
    lastEndMsg: '', winner: null, shake: 0
  };
  if (match) S.msg = 'End 1 — bidik dengan mouse/←→, tahan SPACE untuk power, lepas untuk lempar!';
}
reset(true);

// ---------- 3D projection: broadcast camera that follows the sliding stone ----------
const CAM_HOME = { x: 0, y: 11, z: -3, f: 820, pitch: -0.70, cy: 0.48 };
const CAM = { ...CAM_HOME };
function camTarget() {
  if (S.phase === 'slide' && S.moving) {
    const st = S.moving;
    // chase-cam: low, close behind the stone, house looming ahead as it nears
    const near = Math.max(0, Math.min(1, (st.z - 14) / 11));
    return { x: st.x * 0.65, y: 5.2 - near * 0.7, z: st.z - 8.5 + near * 1.5,
             f: 980 + near * 160, pitch: -0.60 - near * 0.04, cy: 0.58 };
  }
  if (S.phase === 'over') // settle on a big house close-up for the result
    return { x: 0, y: 7, z: SHEET.houseZ - 13, f: 920, pitch: -0.62, cy: 0.44 };
  return CAM_HOME;
}
function updateCamera(snap) {
  const t = camTarget(), k = snap ? 1 : 0.08;
  for (const key of ['x', 'y', 'z', 'f', 'pitch', 'cy']) CAM[key] += (t[key] - CAM[key]) * k;
}
function project(x, y, z) {
  const dz = z - CAM.z, dy = y - CAM.y;
  const cy = Math.cos(CAM.pitch), sy = Math.sin(CAM.pitch);
  const ry = dy * cy - dz * sy, rz = dy * sy + dz * cy;
  const s = CAM.f / Math.max(1, rz);
  return { x: W / 2 + (x - CAM.x) * s, y: H * CAM.cy - ry * s, s };
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function groundPoly(ctx, pts, fill) { poly(ctx, pts.map(p => project(p[0], 0, p[1])), fill); }
function groundCircle(ctx, cx, cz, r, fill) {
  const pts = [];
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; pts.push(project(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r)); }
  poly(ctx, pts, fill);
}
function line3(ctx, a, b, color, w) {
  const p = project(...a), q = project(...b);
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
  ctx.strokeStyle = color; ctx.lineWidth = w || 2; ctx.stroke();
}

// ---------- Glory Stone ----------
// The hammer team's LAST stone of every end is the golden Glory Stone.
// If it finishes closest to the button, that end's points count DOUBLE.
function isGloryNext(team) {
  return team === S.hammer && S.thrown[0] + S.thrown[1] === STONES_PER_END * 2 - 1;
}
function gloryInPlay() { return S.stones.some(a => a.glory && !a.out); }

// ---------- physics ----------
function throwStone(team, aimX, power, spin) {
  const speed = 1.5 + power * 1.15; // m/s down sheet
  const dx = (aimX - 0) / (SHEET.houseZ - SHEET.hackZ);
  const st = {
    team, x: 0, z: SHEET.hackZ, vx: dx * speed, vz: speed, spin,
    moving: true, out: false, id: S.stones.length, glory: isGloryNext(team)
  };
  if (st.glory) { S.msg = '★ GLORY STONE EMAS meluncur — paling dekat button = skor end ×2!'; S.msgT = 4; }
  S.stones.push(st); S.moving = st; S.phase = 'slide'; S.sweeping = false;
  return st;
}
function step(dt) {
  S.t += dt;
  if (S.msgT > 0) S.msgT -= dt;
  // brush trail fades
  for (const b of S.brush) b.life -= dt * 0.25;
  S.brush = S.brush.filter(b => b.life > 0);
  if (S.phase === 'ai') {
    S.aiTimer -= dt;
    if (S.aiTimer <= 0) {
      const target = (Math.random() - 0.5) * 1.2;
      const err = (Math.random() - 0.5) * 0.14;
      throwStone(1, target, 0.55 + Math.random() * 0.22 + err, Math.random() < 0.5 ? 1 : -1);
      S.thrown[1]++;
    }
    return;
  }
  if (S.phase !== 'slide') return;
  const st = S.moving;
  let anyMoving = false;
  for (const a of S.stones) {
    if (!a.moving || a.out) continue;
    const sp = Math.hypot(a.vx, a.vz);
    if (sp < 0.02) { a.moving = false; a.vx = a.vz = 0; continue; }
    anyMoving = true;
    const sweepingThis = S.sweeping && a === st;
    const mu = sweepingThis ? 0.055 : 0.11; // friction decel m/s^2
    const curl = (sweepingThis ? 0.002 : 0.006) * a.spin * Math.min(1, sp);
    a.vx += curl * dt;
    const dec = Math.max(0, sp - mu * dt) / sp;
    a.vx *= dec; a.vz *= dec;
    a.x += a.vx * dt; a.z += a.vz * dt;
    if (Math.abs(a.x) > SHEET.halfW + 0.2 || a.z > SHEET.len - 1 || a.z < 0.5) a.out = true;
  }
  // collisions (equal mass elastic)
  for (let i = 0; i < S.stones.length; i++) for (let j = i + 1; j < S.stones.length; j++) {
    const a = S.stones[i], b = S.stones[j];
    if (a.out || b.out) continue;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = SHEET.stoneR * 2;
    if (d > 0 && d < min) {
      const nx = dx / d, nz = dz / d, push = (min - d) / 2;
      a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
      const rvx = b.vx - a.vx, rvz = b.vz - a.vz, vn = rvx * nx + rvz * nz;
      if (vn < 0) {
        a.vx += vn * nx; a.vz += vn * nz; b.vx -= vn * nx; b.vz -= vn * nz;
        a.moving = b.moving = true; anyMoving = true; S.shake = Math.min(4, -vn * 3);
        if (global.__clack) global.__clack(-vn);
      }
    }
  }
  if (S.sweeping && st && st.moving) {
    S.brush.push({ x: st.x + (Math.random() - 0.5) * 0.3, z: st.z + 0.25, life: 1 });
    if (S.brush.length > 220) S.brush.shift();
  }
  if (!anyMoving) endThrow();
}
function endThrow() {
  S.moving = null; S.sweeping = false;
  // remove out / short stones (hog line z=13 simplified: must pass z>20 or hit something — keep simple: z<18 removed)
  for (const a of S.stones) if (!a.out && a.z < 13) a.out = true;
  const total = S.thrown[0] + S.thrown[1];
  if (total >= STONES_PER_END * 2) return scoreEnd();
  S.turnTeam = 1 - S.turnTeam;
  if (S.turnTeam === 1) {
    S.phase = 'ai'; S.aiTimer = 1.1;
    S.msg = isGloryNext(1) ? '★ Batu terakhir BIRU: GLORY STONE EMAS — awas skor ×2!' : 'Giliran BIRU (AI)…';
  } else {
    S.phase = 'aim'; S.power = 0.62;
    S.msg = isGloryNext(0)
      ? '★ GLORY STONE EMAS di tanganmu — paling dekat button = skor end ×2!'
      : 'Giliranmu — batu ' + (S.thrown[0] + 1) + ' dari ' + STONES_PER_END;
  }
  S.msgT = 3;
}
function scoreEnd() {
  const inHouse = S.stones.filter(a => !a.out && Math.hypot(a.x, a.z - SHEET.houseZ) < SHEET.houseR + SHEET.stoneR)
    .sort((a, b) => Math.hypot(a.x, a.z - SHEET.houseZ) - Math.hypot(b.x, b.z - SHEET.houseZ));
  let pts = [0, 0], gloryDoubled = false;
  if (inHouse.length) {
    const win = inHouse[0].team;
    const bestOther = inHouse.find(a => a.team !== win);
    const lim = bestOther ? Math.hypot(bestOther.x, bestOther.z - SHEET.houseZ) : 1e9;
    pts[win] = inHouse.filter(a => a.team === win && Math.hypot(a.x, a.z - SHEET.houseZ) < lim).length;
    // Glory Stone closest to the button -> the whole end scores double
    if (inHouse[0].glory) { pts[win] *= 2; gloryDoubled = true; }
    S.hammer = 1 - win;
  }
  S.score[0] += pts[0]; S.score[1] += pts[1]; S.endScores.push(pts);
  S.lastEndMsg = 'End ' + S.end + ' selesai: MERAH +' + pts[0] + ' · BIRU +' + pts[1]
    + (gloryDoubled ? '  ★ GLORY STONE terdekat button — skor ×2!' : '');
  if (S.end >= ENDS) {
    S.phase = 'over';
    S.winner = S.score[0] === S.score[1] ? -1 : (S.score[0] > S.score[1] ? 0 : 1);
    S.msg = S.winner < 0 ? 'SERI!' : TEAMS[S.winner].name + ' MENANG!';
  } else {
    S.end++; S.stones = []; S.thrown = [0, 0]; S.brush = [];
    S.turnTeam = 1 - S.hammer;
    S.phase = S.turnTeam === 1 ? 'ai' : 'aim'; S.aiTimer = 1.4;
    S.msg = S.lastEndMsg + ' — End ' + S.end + ', hammer: ' + TEAMS[S.hammer].name;
  }
  S.msgT = 6;
}

// ---------- drawing ----------
function drawStone(ctx, st) {
  const p = project(st.x, 0, st.z), r = SHEET.stoneR * 1.7 * p.s;
  if (st.glory) { // golden glow so the Glory Stone reads at any distance
    const pulse = 1 + Math.sin(S.t * 5) * 0.08;
    ctx.beginPath(); ctx.ellipse(p.x, p.y - r * 0.3, r * 1.75 * pulse, r * 0.85 * pulse, 0, 0, 7);
    ctx.fillStyle = 'rgba(255,197,26,.38)'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(p.x, p.y + r * 0.1, r * 1.45 * pulse, r * 0.55 * pulse, 0, 0, 7);
    ctx.strokeStyle = '#ffb300'; ctx.lineWidth = Math.max(2, r * 0.14); ctx.stroke();
  }
  // shadow
  ctx.beginPath(); ctx.ellipse(p.x + r * 0.25, p.y + r * 0.18, r * 1.05, r * 0.42, 0, 0, 7);
  ctx.fillStyle = 'rgba(20,40,70,.28)'; ctx.fill();
  const h = r * 0.62;
  // body (cylinder): granite normally, solid gold for the Glory Stone
  const g = ctx.createLinearGradient(p.x - r, 0, p.x + r, 0);
  if (st.glory) {
    g.addColorStop(0, '#8a5a00'); g.addColorStop(0.3, '#e6a817'); g.addColorStop(0.55, '#ffe27a');
    g.addColorStop(0.75, '#ffc51a'); g.addColorStop(1, '#7a4d00');
  } else {
    g.addColorStop(0, '#565d66'); g.addColorStop(0.35, '#9aa3ad'); g.addColorStop(0.6, '#c7ced6'); g.addColorStop(1, '#4a5058');
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r, r * 0.42, 0, 0, Math.PI);
  ctx.lineTo(p.x - r, p.y - h);
  ctx.ellipse(p.x, p.y - h, r, r * 0.42, 0, Math.PI, 0, true);
  ctx.closePath(); ctx.fill();
  // speckles (sparkles on gold)
  ctx.fillStyle = st.glory ? 'rgba(255,255,220,.9)' : 'rgba(255,255,255,.35)';
  for (let i = 0; i < 7; i++) {
    const a = (st.id * 37 + i * 53) % 100 / 100;
    ctx.fillRect(p.x - r + a * r * 2, p.y - h * ((i * 29 % 70) / 100 + 0.15), Math.max(1, r * 0.07), Math.max(1, r * 0.05));
  }
  // top + coloured handle (team colour kept so the owner stays readable)
  ctx.beginPath(); ctx.ellipse(p.x, p.y - h, r, r * 0.42, 0, 0, 7);
  ctx.fillStyle = st.glory ? '#ffd94d' : '#d7dde4'; ctx.fill();
  if (st.glory) { ctx.strokeStyle = '#b97e00'; ctx.lineWidth = Math.max(1.5, r * 0.1); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(p.x, p.y - h, r * 0.72, r * 0.3, 0, 0, 7);
  ctx.fillStyle = TEAMS[st.team].color; ctx.fill();
  ctx.strokeStyle = TEAMS[st.team].dark; ctx.lineWidth = Math.max(1.5, r * 0.16);
  ctx.beginPath(); ctx.moveTo(p.x - r * 0.45, p.y - h - r * 0.28);
  ctx.quadraticCurveTo(p.x, p.y - h - r * 0.85, p.x + r * 0.45, p.y - h - r * 0.28); ctx.stroke();
  if (st.glory && r > 9) { // star badge floating over the Glory Stone
    ctx.fillStyle = '#ffb300'; ctx.font = 'bold ' + Math.round(r * 1.15) + 'px Arial';
    ctx.textAlign = 'center'; ctx.fillText('★', p.x, p.y - h - r * 1.05);
  }
}
function drawSweeper(ctx, x, z, team, phase, flip) {
  const p = project(x, 0, z), s = p.s;
  const bob = Math.sin(S.t * 14 + phase) * 0.04 * s;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 0.22 * s, 0.08 * s, 0, 0, 7);
  ctx.fillStyle = 'rgba(20,40,70,.3)'; ctx.fill();
  const hipY = p.y - 0.85 * s + bob, shY = p.y - 1.35 * s + bob, headY = p.y - 1.62 * s + bob;
  ctx.lineCap = 'round';
  // legs
  ctx.strokeStyle = '#232a35'; ctx.lineWidth = 0.13 * s;
  const sw = Math.sin(S.t * 14 + phase) * 0.18 * s;
  ctx.beginPath(); ctx.moveTo(p.x, hipY); ctx.lineTo(p.x - 0.14 * s + sw, p.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x, hipY); ctx.lineTo(p.x + 0.16 * s - sw, p.y); ctx.stroke();
  // torso (team jacket)
  ctx.strokeStyle = TEAMS[team].color; ctx.lineWidth = 0.3 * s;
  ctx.beginPath(); ctx.moveTo(p.x, hipY); ctx.lineTo(p.x + flip * 0.08 * s, shY); ctx.stroke();
  // head + cap
  ctx.beginPath(); ctx.arc(p.x + flip * 0.1 * s, headY, 0.14 * s, 0, 7); ctx.fillStyle = '#f0c297'; ctx.fill();
  ctx.beginPath(); ctx.arc(p.x + flip * 0.1 * s, headY - 0.03 * s, 0.145 * s, Math.PI, 0); ctx.fillStyle = TEAMS[team].dark; ctx.fill();
  // arms to brush + brush on ice
  const bx = p.x + flip * 0.55 * s, by = p.y - 0.05 * s;
  ctx.strokeStyle = TEAMS[team].dark; ctx.lineWidth = 0.1 * s;
  ctx.beginPath(); ctx.moveTo(p.x + flip * 0.08 * s, shY); ctx.lineTo(bx - flip * 0.2 * s, (shY + by) / 2); ctx.stroke();
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 0.05 * s;
  ctx.beginPath(); ctx.moveTo(bx - flip * 0.35 * s, by - 0.75 * s); ctx.lineTo(bx, by); ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(bx - 0.2 * s, by - 0.06 * s, 0.4 * s, 0.09 * s);
}
function draw(ctx) {
  updateCamera(false);
  // arena backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b1e3a'); bg.addColorStop(0.45, '#173a66'); bg.addColorStop(1, '#0a1626');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // crowd
  for (let i = 0; i < 260; i++) {
    const x = (i * 173) % W, y = 18 + (i * 37) % 95;
    ctx.fillStyle = ['#d8e6f5', '#f2c14e', '#e0342b', '#6ea8f2', '#ffffff'][(i * 7) % 5];
    ctx.globalAlpha = 0.5 + (i % 5) * 0.1;
    ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // banner
  ctx.fillStyle = '#0e2c52'; ctx.fillRect(0, 118, W, 34);
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 21px Arial'; ctx.textAlign = 'center';
  ctx.fillText('★ GRANITE & GLORY — KEJUARAAN CURLING 3D ★', W / 2, 142);
  ctx.save();
  if (S.shake > 0) { ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake); S.shake *= 0.8; }
  // ice sheet
  const ice = ctx.createLinearGradient(0, 150, 0, H);
  ice.addColorStop(0, '#cfe8f7'); ice.addColorStop(0.5, '#eaf6fd'); ice.addColorStop(1, '#bcdcf2');
  groundPoly(ctx, [[-SHEET.halfW - 0.7, 0], [SHEET.halfW + 0.7, 0], [SHEET.halfW + 0.7, SHEET.len], [-SHEET.halfW - 0.7, SHEET.len]], '#8fb8d8');
  groundPoly(ctx, [[-SHEET.halfW, 0], [SHEET.halfW, 0], [SHEET.halfW, SHEET.len], [-SHEET.halfW, SHEET.len]], ice);
  // pebble sparkle
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 140; i++) {
    const x = ((i * 97) % 460) / 100 - 2.3, z = (i * 61) % 40 + 1;
    const p = project(x, 0, z); ctx.fillRect(p.x, p.y, 2, 1.4);
  }
  // house rings (enlarged house)
  groundCircle(ctx, 0, SHEET.houseZ, SHEET.houseR, '#2470d8');
  groundCircle(ctx, 0, SHEET.houseZ, SHEET.houseR * 0.67, '#ffffff');
  groundCircle(ctx, 0, SHEET.houseZ, SHEET.houseR * 0.33, '#e0342b');
  groundCircle(ctx, 0, SHEET.houseZ, 0.17, '#ffffff');
  // lines
  line3(ctx, [0, 0, 1], [0, 0, SHEET.len - 1], 'rgba(36,112,216,.55)', 2);
  line3(ctx, [-SHEET.halfW, 0, SHEET.houseZ], [SHEET.halfW, 0, SHEET.houseZ], 'rgba(224,52,43,.8)', 3);
  line3(ctx, [-SHEET.halfW, 0, 10], [SHEET.halfW, 0, 10], 'rgba(224,52,43,.9)', 4); // hog line
  line3(ctx, [-SHEET.halfW, 0, SHEET.hackZ], [SHEET.halfW, 0, SHEET.hackZ], 'rgba(20,60,110,.7)', 3);
  // hack
  groundPoly(ctx, [[-0.25, SHEET.hackZ - 0.3], [0.25, SHEET.hackZ - 0.3], [0.25, SHEET.hackZ + 0.05], [-0.25, SHEET.hackZ + 0.05]], '#33414f');
  // side boards with ads
  for (const side of [-1, 1]) {
    const x = side * (SHEET.halfW + 0.75);
    poly(ctx, [project(x, 0, 2), project(x, 0, 40), project(x, 0.55, 40), project(x, 0.55, 2)], side < 0 ? '#123a6e' : '#6e1220');
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px Arial';
    for (let i = 0; i < 3; i++) {
      const p = project(x, 0.3, 6 + i * 8);
      ctx.save(); ctx.translate(p.x, p.y); 
      ctx.fillText(side < 0 ? 'ES SEGAR!' : 'GRANIT KUAT!', 0, 0); ctx.restore();
    }
  }
  // brush trail
  for (const b of S.brush) {
    const p = project(b.x, 0, b.z);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 0.16 * p.s, 0.05 * p.s, 0, 0, 7);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.55 * b.life) + ')'; ctx.fill();
  }
  // aim guide
  if (S.phase === 'aim') {
    ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(224,52,43,.85)'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, z = SHEET.hackZ + t * (SHEET.houseZ - SHEET.hackZ);
      const x = S.aimX * t + S.spin * 0.55 * t * t;
      const p = project(x, 0.02, z);
      i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
    }
    ctx.stroke(); ctx.setLineDash([]);
    const tp = project(S.aimX, 0, SHEET.houseZ);
    ctx.beginPath(); ctx.arc(tp.x, tp.y - 6, 12, 0, 7); ctx.strokeStyle = '#e0342b'; ctx.lineWidth = 3; ctx.stroke();
    drawStone(ctx, { team: 0, x: 0, z: SHEET.hackZ, id: 99, glory: isGloryNext(0) });
    drawSweeper(ctx, -0.85, SHEET.hackZ + 0.4, 0, 0, 1);
    drawSweeper(ctx, 0.85, SHEET.hackZ + 0.4, 0, 2, -1);
  }
  // stones far-to-near
  const sorted = [...S.stones].filter(a => !a.out).sort((a, b) => b.z - a.z);
  for (const st of sorted) drawStone(ctx, st);
  // sweepers beside moving stone
  if (S.phase === 'slide' && S.moving && S.moving.moving) {
    const st = S.moving;
    drawSweeper(ctx, st.x - 0.75, st.z + 0.55, st.team, 0, 1);
    drawSweeper(ctx, st.x + 0.75, st.z + 0.55, st.team, 2.4, -1);
    if (S.sweeping) {
      ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 26px Arial';
      ctx.fillText('SAPU! SAPU! 🧹', W / 2, 196);
    }
  }
  ctx.restore();
  drawHouseZoom(ctx);
  drawHUD(ctx);
}
// Broadcast-style picture-in-picture: enlarged top-down house so scoring stones read clearly.
function drawHouseZoom(ctx) {
  if (S.phase === 'over') return;
  const x = 18, y = 496, w = 236, h = 172, cx = x + w / 2, cy = y + 96, R = 62;
  rr(ctx, x, y, w, h, 14, 'rgba(8,24,48,.90)');
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 14) : ctx.rect(x, y, w, h); ctx.stroke();
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center';
  ctx.fillText('🔍 HOUSE ZOOM', cx, y + 22);
  const ring = (r, fill) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); };
  ring(R, '#2470d8'); ring(R * 0.67, '#ffffff'); ring(R * 0.33, '#e0342b'); ring(5, '#ffffff');
  ctx.strokeStyle = 'rgba(224,52,43,.8)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke();
  ctx.strokeStyle = 'rgba(36,112,216,.7)';
  ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
  const scale = R / SHEET.houseR;
  for (const st of S.stones) {
    if (st.out) continue;
    const dx = st.x * scale, dz = (SHEET.houseZ - st.z) * scale; // far side up, as seen from the hack
    if (Math.hypot(dx, dz) > R + 14) continue;
    const sr = Math.max(5, SHEET.stoneR * scale);
    if (st.glory) { // gold ring + star in the zoom, impossible to miss
      ctx.beginPath(); ctx.arc(cx + dx, cy + dz, sr + 4.5, 0, 7);
      ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx + dx, cy + dz, sr, 0, 7);
    ctx.fillStyle = st.glory ? '#ffc51a' : '#d7dde4'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx + dx, cy + dz, Math.max(3.4, SHEET.stoneR * scale * 0.68), 0, 7);
    ctx.fillStyle = TEAMS[st.team].color; ctx.fill();
    if (st.glory) {
      ctx.fillStyle = '#8a5a00'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
      ctx.fillText('★', cx + dx, cy + dz - sr - 6);
    }
  }
  if (S.phase === 'aim') {
    ctx.beginPath(); ctx.arc(cx + S.aimX * scale, cy, 7, 0, 7);
    ctx.strokeStyle = '#e0342b'; ctx.lineWidth = 2.5; ctx.stroke();
  }
}
function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
}
function drawHUD(ctx) {
  rr(ctx, 18, 162, 348, 148, 14, 'rgba(8,24,48,.88)');
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 20px Arial';
  ctx.fillText('END ' + Math.min(S.end, ENDS) + ' / ' + ENDS + '   🔨 Hammer: ' + TEAMS[S.hammer].name, 36, 192);
  TEAMS.forEach((t, i) => {
    const y = 224 + i * 34;
    ctx.fillStyle = t.color; ctx.beginPath(); ctx.arc(50, y - 7, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Arial';
    ctx.fillText(t.name + (i === 0 ? ' (Kamu)' : ' (AI)'), 70, y);
    ctx.font = 'bold 26px Arial'; ctx.fillText(String(S.score[i]), 235, y);
    // stones remaining pips — the hammer team's last pip is the gold Glory Stone
    for (let k = 0; k < STONES_PER_END - S.thrown[i]; k++) {
      const isGloryPip = i === S.hammer && S.thrown[i] + k === STONES_PER_END - 1;
      if (isGloryPip) {
        ctx.fillStyle = '#ffc51a'; ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center';
        ctx.fillText('★', 272 + k * 11, y - 1); ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = t.light; ctx.beginPath(); ctx.arc(272 + k * 11, y - 7, 3.4, 0, 7); ctx.fill();
      }
    }
  });
  // permanent Glory Stone legend
  ctx.fillStyle = '#ffc51a'; ctx.font = 'bold 14px Arial';
  ctx.fillText('★ GLORY STONE = batu hammer terakhir', 36, 292);
  ctx.fillStyle = '#ffe9a8'; ctx.font = '14px Arial';
  ctx.fillText('Paling dekat button → skor end itu ×2!', 36, 310);
  // big banner when the Glory Stone is up next or already sliding / in the house
  const gloryUp = isGloryNext(S.turnTeam) && (S.phase === 'aim' || S.phase === 'ai');
  if (S.phase !== 'over' && (gloryUp || gloryInPlay())) {
    const bw = 560, bx = W / 2 - bw / 2;
    rr(ctx, bx, 162, bw, 44, 12, 'rgba(122,77,0,.94)');
    ctx.strokeStyle = '#ffc51a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, 162, bw, 44, 12) : ctx.rect(bx, 162, bw, 44); ctx.stroke();
    ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 19px Arial'; ctx.textAlign = 'center';
    ctx.fillText(gloryInPlay()
      ? (S.phase === 'slide' ? '★ GLORY STONE EMAS MELUNCUR — terdekat = SKOR ×2 ★'
                             : '★ GLORY STONE DI HOUSE — terdekat = SKOR ×2 ★')
      : '★ GLORY STONE EMAS — skor ×2 bila terdekat button ★', W / 2, 191);
    ctx.textAlign = 'left';
  }
  // power meter
  if (S.phase === 'aim') {
    rr(ctx, W - 300, 162, 282, 118, 14, 'rgba(8,24,48,.88)');
    ctx.fillStyle = '#fff'; ctx.font = 'bold 18px Arial';
    ctx.fillText('POWER ' + Math.round(S.power * 100) + '%', W - 282, 192);
    rr(ctx, W - 282, 204, 246, 22, 10, '#22364f');
    const pg = ctx.createLinearGradient(W - 282, 0, W - 36, 0);
    pg.addColorStop(0, '#3ecf6e'); pg.addColorStop(0.65, '#ffd23e'); pg.addColorStop(1, '#e0342b');
    rr(ctx, W - 282, 204, 246 * S.power, 22, 10, pg);
    ctx.fillStyle = '#cfe3f7'; ctx.font = '15px Arial';
    ctx.fillText('Curl: ' + (S.spin > 0 ? 'kanan →' : '← kiri') + '  (Q/E ganti)', W - 282, 252);
    ctx.fillText('Bidik mouse/←→ · tahan SPACE', W - 282, 272);
  }
  if (S.phase === 'slide') {
    rr(ctx, W - 300, 162, 282, 74, 14, 'rgba(8,24,48,.88)');
    ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 19px Arial';
    ctx.fillText(S.sweeping ? 'MENYAPU! Es licin!' : 'Tahan SPACE / klik = SAPU', W - 282, 196);
    ctx.fillStyle = '#cfe3f7'; ctx.font = '15px Arial';
    ctx.fillText('Sapu = batu meluncur lebih jauh', W - 282, 220);
  }
  if (S.msg && S.msgT > 0) {
    ctx.textAlign = 'center';
    rr(ctx, W / 2 - 380, H - 64, 760, 46, 12, 'rgba(8,24,48,.9)');
    ctx.fillStyle = '#fff'; ctx.font = 'bold 19px Arial';
    ctx.fillText(S.msg, W / 2, H - 34);
  }
  if (S.phase === 'over') {
    rr(ctx, W / 2 - 320, 250, 640, 190, 20, 'rgba(8,24,48,.94)');
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 44px Arial';
    ctx.fillText('🏆 ' + S.msg, W / 2, 322);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px Arial';
    ctx.fillText('MERAH ' + S.score[0] + ' — ' + S.score[1] + ' BIRU', W / 2, 366);
    ctx.font = '18px Arial'; ctx.fillStyle = '#cfe3f7';
    ctx.fillText('Per end: ' + S.endScores.map(p => p[0] + '-' + p[1]).join(' · ') + '   ·   Tekan R main lagi', W / 2, 404);
  }
}

// demo scenes for screenshots
function demo(n) {
  reset(false);
  const put = (team, x, z, glory) => S.stones.push({ team, x, z, vx: 0, vz: 0, spin: 1, moving: false, out: false, id: S.stones.length, glory: !!glory });
  if (n === 1) { // aiming, house already has stones
    S.end = 2; S.score = [3, 2]; S.hammer = 0; S.thrown = [5, 5]; S.aimX = 0.35; S.power = 0.68;
    put(1, 0.3, 25.9); put(0, -0.55, 25.1); put(1, 0.95, 26.6); put(0, -1.25, 24.6); put(1, -0.2, 27.4);
    S.msg = 'End 2 — bidik mouse/←→, tahan SPACE untuk power!'; S.msgT = 99;
  } else if (n === 2) { // Glory Stone sliding + sweeping + brush trail
    S.end = 3; S.score = [5, 4]; S.hammer = 0; S.thrown = [8, 8]; S.phase = 'slide'; S.sweeping = true;
    put(1, 0.25, 25.7); put(0, -0.7, 25.3); put(1, 1.05, 26.4); put(0, 0.6, 27.2);
    const st = { team: 0, x: -0.35, z: 18.5, vx: 0.05, vz: 1.6, spin: 1, moving: true, out: false, id: 9, glory: true };
    S.stones.push(st); S.moving = st;
    for (let i = 0; i < 60; i++) S.brush.push({ x: -0.5 + i * 0.004 + Math.sin(i) * 0.14, z: 18.8 - i * 0.16, life: 1 - i / 70 });
    S.msg = '★ GLORY STONE EMAS meluncur — SAPU! Paling dekat button = skor ×2!'; S.msgT = 99;
  } else if (n === 3) { // crowded house, player aiming the golden Glory Stone (hammer last)
    S.end = 4; S.score = [6, 6]; S.hammer = 0; S.thrown = [7, 8]; S.phase = 'aim'; S.aimX = -0.15; S.power = 0.58;
    put(0, 0.12, 25.55); put(1, -0.42, 25.9); put(0, 0.68, 25.15); put(1, -0.95, 24.9);
    put(0, -0.25, 26.7); put(1, 1.25, 26.2); put(0, 1.5, 24.4); put(1, -1.55, 26.0);
    S.msg = '★ GLORY STONE EMAS di tanganmu — paling dekat button = skor end ×2!'; S.msgT = 99;
  } else { // game over, Glory Stone sitting closest to the button
    S.end = 4; S.score = [10, 3]; S.hammer = 1; S.thrown = [8, 8]; S.phase = 'over'; S.winner = 0;
    S.endScores = [[2, 0], [1, 2], [3, 1], [4, 0]]; S.msg = 'MERAH MENANG!';
    put(0, 0.1, 25.6, true); put(1, -0.5, 25.9); put(0, 0.7, 25.2); put(1, 1.1, 26.5);
  }
  updateCamera(true); // screenshots show the settled follow/zoom framing
}

global.Curling = {
  W, H, draw, step, demo, reset,
  get state() { return S; },
  aim(dx) { if (S.phase === 'aim') S.aimX = Math.max(-1.8, Math.min(1.8, S.aimX + dx)); },
  setAimX(x) { if (S.phase === 'aim') S.aimX = Math.max(-1.8, Math.min(1.8, x)); },
  setSpin(s) { S.spin = s; },
  charge(on) { S.charging = on; },
  tickCharge(dt) {
    if (S.phase === 'aim' && S.charging) {
      S.power += dt * 0.55;
      if (S.power > 1) S.power = 0.25;
    }
  },
  release() {
    if (S.phase !== 'aim') return;
    S.charging = false;
    const st = throwStone(0, S.aimX, S.power, S.spin);
    S.thrown[0]++;
    if (!st.glory) { S.msg = 'Meluncur! Tahan SPACE untuk menyapu!'; S.msgT = 3; }
  },
  sweep(on) { S.sweeping = on && S.phase === 'slide'; }
};
})(typeof window !== 'undefined' ? window : globalThis);
