// STONE SNATCHER — top-down sheet rendering for 3 arenas. The stolen stone
// keeps a gold halo so the flip is readable at a glance, in game and in shots.
(function (global) {
'use strict';
const SS = global.StoneSnatcher;
const { W, H, SHEET, HACK, HOUSE, STONE_R, TEAMS } = SS;
const THEMES = {
  club:   { bg: '#0a1f3d', edge: '#7fa8c9', ice: ['#dceefb', '#f2f9fe', '#c9e2f4'],
            rings: ['#2470d8', '#ffffff', '#e0342b', '#ffffff'], ink: 'rgba(10,35,70,.9)',
            line: 'rgba(36,112,216,.5)', brush: '255,255,255', speckle: 'rgba(255,255,255,.55)' },
  aurora: { bg: '#06222e', edge: '#14586b', ice: ['#bfe8e2', '#e6fbf4', '#a8d8e8'],
            rings: ['#0e7c86', '#ffffff', '#7b3fd4', '#ffffff'], ink: 'rgba(4,44,54,.92)',
            line: 'rgba(14,124,134,.55)', brush: '190,255,230', speckle: 'rgba(255,255,255,.6)' },
  neon:   { bg: '#070714', edge: '#2a2a5e', ice: ['#14142e', '#1b1b3d', '#101024'],
            rings: ['#00d5ff', '#101024', '#ff2e88', '#ffffff'], ink: 'rgba(190,240,255,.95)',
            line: 'rgba(0,213,255,.45)', brush: '0,213,255', speckle: 'rgba(120,140,255,.35)' }
};
function theme() { return THEMES[SS.state.arena.id]; }
function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill();
}
function drawStone(ctx, st) {
  const S = SS.state;
  if (st.stolen) { // gold halo: this stone was flipped, it scores for its new team
    const pulse = 3 + Math.sin(S.t * 6) * 1.6;
    ctx.strokeStyle = 'rgba(255,210,62,.95)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(st.x, st.y, STONE_R + 5 + pulse, 0, 7); ctx.stroke();
    if (st.flipT > 0) {
      ctx.strokeStyle = 'rgba(255,210,62,' + Math.min(1, st.flipT) + ')'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(st.x, st.y, STONE_R + 12 + (1.4 - st.flipT) * 46, 0, 7); ctx.stroke();
    }
  }
  ctx.beginPath(); ctx.ellipse(st.x + 3, st.y + 5, STONE_R, STONE_R * 0.82, 0, 0, 7);
  ctx.fillStyle = 'rgba(10,20,40,.35)'; ctx.fill();
  const g = ctx.createRadialGradient(st.x - 5, st.y - 6, 3, st.x, st.y, STONE_R + 2);
  g.addColorStop(0, '#e8edf2'); g.addColorStop(0.55, '#aeb7c1'); g.addColorStop(1, '#5c646e');
  circle(ctx, st.x, st.y, STONE_R, g);
  ctx.strokeStyle = 'rgba(30,40,55,.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(st.x, st.y, STONE_R - 0.75, 0, 7); ctx.stroke();
  circle(ctx, st.x, st.y, STONE_R * 0.62, TEAMS[st.team].color);
  ctx.strokeStyle = TEAMS[st.team].dark; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(st.x - 6, st.y + 3);
  ctx.quadraticCurveTo(st.x, st.y - 8, st.x + 6, st.y + 3); ctx.stroke();
  if (st.stolen) { // star badge
    ctx.fillStyle = '#ffd23e'; ctx.strokeStyle = '#8a6400'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3.4 : 7.4;
      const px = st.x + 13 + Math.cos(a) * r, py = st.y - 14 + Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
function drawSweeper(ctx, x, y, team, flip) {
  const S = SS.state, bob = Math.sin(S.t * 15 + flip) * 2;
  ctx.beginPath(); ctx.ellipse(x, y + 16, 13, 5, 0, 0, 7);
  ctx.fillStyle = 'rgba(10,20,40,.3)'; ctx.fill();
  ctx.strokeStyle = '#232a35'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x - 7, y + 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x + 8, y + 16); ctx.stroke();
  ctx.strokeStyle = TEAMS[team].color; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x, y + 4 + bob * 0.3); ctx.lineTo(x + flip * 3, y - 16 + bob * 0.3); ctx.stroke();
  circle(ctx, x + flip * 4, y - 25 + bob * 0.3, 7.5, '#f0c297');
  ctx.beginPath(); ctx.arc(x + flip * 4, y - 27 + bob * 0.3, 7.8, Math.PI, 0);
  ctx.fillStyle = TEAMS[team].dark; ctx.fill();
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x + flip * 4, y - 12); ctx.lineTo(x + 30, y + 12 + bob); ctx.stroke();
  ctx.fillStyle = '#ffd23e'; ctx.fillRect(x + 20, y + 9 + bob, 21, 6);
}
function drawHouse(ctx) {
  const S = SS.state, th = theme();
  if (S.mode.id === 'drill') { // gold target: 25 / 50 / 100 zones
    circle(ctx, HOUSE.x, HOUSE.y, 150, '#8a6400');
    circle(ctx, HOUSE.x, HOUSE.y, 146, '#ffd23e');
    circle(ctx, HOUSE.x, HOUSE.y, 95, '#fff3c4');
    circle(ctx, HOUSE.x, HOUSE.y, 42, '#ffb400');
    circle(ctx, HOUSE.x, HOUSE.y, 13, '#e0342b');
    ctx.textAlign = 'center'; ctx.font = 'bold 22px Arial';
    ctx.fillStyle = '#6b4e00'; ctx.fillText('25', HOUSE.x, HOUSE.y - 112);
    ctx.fillText('50', HOUSE.x, HOUSE.y - 60);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 19px Arial'; ctx.fillText('100', HOUSE.x, HOUSE.y + 7);
    rr(ctx, HOUSE.x - 130, HOUSE.y + 162, 260, 38, 10, 'rgba(8,24,48,.92)');
    ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 19px Arial';
    ctx.fillText('TARGET ' + SS.DRILL_TARGET + ' IN ' + SS.DRILL_SHOTS + ' SHOTS', HOUSE.x, HOUSE.y + 187);
    return;
  }
  circle(ctx, HOUSE.x, HOUSE.y, HOUSE.r, th.rings[0]);
  circle(ctx, HOUSE.x, HOUSE.y, HOUSE.r * 0.67, th.rings[1]);
  circle(ctx, HOUSE.x, HOUSE.y, HOUSE.r * 0.34, th.rings[2]);
  circle(ctx, HOUSE.x, HOUSE.y, Math.max(8, HOUSE.r * 0.09), th.rings[3]);
  ctx.strokeStyle = S.arena.id === 'neon' ? 'rgba(0,213,255,.8)' : 'rgba(10,35,70,.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, HOUSE.r, 0, 7); ctx.stroke();
  ctx.fillStyle = th.ink; ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center';
  ctx.fillText('THE HOUSE', HOUSE.x, HOUSE.y - HOUSE.r - 12);
}
function drawSheet(ctx) {
  const S = SS.state, th = theme();
  const ice = ctx.createLinearGradient(0, SHEET.y0, 0, SHEET.y1);
  ice.addColorStop(0, th.ice[0]); ice.addColorStop(0.5, th.ice[1]); ice.addColorStop(1, th.ice[2]);
  rr(ctx, SHEET.x0 - 8, SHEET.y0 - 8, SHEET.x1 - SHEET.x0 + 16, SHEET.y1 - SHEET.y0 + 16, 18, th.edge);
  rr(ctx, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 14, ice);
  if (S.arena.id === 'aurora') { // aurora ribbons over the dome ice
    for (let b = 0; b < 3; b++) {
      ctx.beginPath();
      for (let x = SHEET.x0; x <= SHEET.x1; x += 24) {
        const y = SHEET.y0 + 34 + b * 26 + Math.sin(x / 150 + b * 1.7) * 17;
        x === SHEET.x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = ['rgba(64,255,170,.34)', 'rgba(120,90,255,.30)', 'rgba(64,200,255,.28)'][b];
      ctx.lineWidth = 15 - b * 3; ctx.stroke();
    }
  }
  ctx.fillStyle = th.speckle;
  for (let i = 0; i < 170; i++) {
    const x = SHEET.x0 + ((i * 173) % (SHEET.x1 - SHEET.x0 - 20)) + 10;
    const y = SHEET.y0 + ((i * 97) % (SHEET.y1 - SHEET.y0 - 16)) + 8;
    ctx.fillRect(x, y, 2.4, 1.6);
  }
  ctx.strokeStyle = th.line; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.x0 + 10, HOUSE.y); ctx.lineTo(SHEET.x1 - 10, HOUSE.y); ctx.stroke();
  ctx.strokeStyle = S.arena.id === 'neon' ? '#ff2e88' : 'rgba(224,52,43,.85)';
  ctx.lineWidth = 4; // hog line
  ctx.beginPath(); ctx.moveTo(SS.HOG_X, SHEET.y0 + 8); ctx.lineTo(SS.HOG_X, SHEET.y1 - 8); ctx.stroke();
  ctx.fillStyle = S.arena.id === 'neon' ? '#ff7ab0' : 'rgba(160,30,25,.9)';
  ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center';
  ctx.textAlign = 'left'; ctx.fillText('HOG LINE', SS.HOG_X + 8, SHEET.y1 - 14); ctx.textAlign = 'center';
  ctx.strokeStyle = S.arena.id === 'neon' ? 'rgba(255,46,136,.6)' : 'rgba(224,52,43,.55)';
  ctx.lineWidth = 3; // tee line
  ctx.beginPath(); ctx.moveTo(HOUSE.x, SHEET.y0 + 8); ctx.lineTo(HOUSE.x, SHEET.y1 - 8); ctx.stroke();
  rr(ctx, HACK.x - 26, HACK.y - 20, 34, 40, 6, '#33414f');
  ctx.fillStyle = th.ink; ctx.font = 'bold 12px Arial'; ctx.fillText('HACK', HACK.x - 9, HACK.y + 38);
}
function drawHUD(ctx) {
  const S = SS.state, drill = S.mode.id === 'drill';
  rr(ctx, 0, 0, W, 92, 0, theme().bg);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 32px Arial';
  ctx.fillText('STONE SNATCHER', 24, 38);
  ctx.fillStyle = '#e8f2fc'; ctx.font = 'bold 16px Arial';
  ctx.fillText('touch a stone, steal it', 25, 63);
  ctx.fillStyle = '#9fc3e8'; ctx.font = 'bold 13px Arial';
  ctx.fillText(S.mode.name + ' · ' + S.arena.name + (drill || S.mode.id === 'duel' ? '' : ' · vs ' + S.skip.name), 25, 83);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 23px Arial';
  ctx.fillText(drill ? 'DRILL SHOT ' + Math.min(S.drillShot, SS.DRILL_SHOTS) + ' / ' + SS.DRILL_SHOTS
                     : 'END ' + Math.min(S.end, S.endsTotal) + ' / ' + S.endsTotal, 628, 38);
  ctx.font = 'bold 16px Arial'; ctx.fillStyle = '#ffd23e';
  ctx.fillText(drill ? 'GOLD TARGET ' + SS.DRILL_TARGET : 'HAMMER: ' + SS.teamName(S.hammer), 628, 63);
  ctx.font = 'bold 13px Arial'; ctx.fillStyle = '#9fc3e8';
  ctx.fillText(S.phase === 'paused' ? 'PAUSED — press P' : 'Q/E curl · hold mouse/space = sweep · P pause', 628, 83);
  ctx.textAlign = 'right'; ctx.font = 'bold 24px Arial';
  if (drill) {
    ctx.fillStyle = '#ffd23e'; ctx.fillText('DRILL ' + S.drillScore, 1256, 38);
    ctx.font = 'bold 15px Arial'; ctx.fillStyle = '#e8f2fc';
    ctx.fillText('best ' + Math.max(S.stats.drillBest, S.drillScore) + ' · need ' + SS.DRILL_TARGET, 1256, 63);
  } else {
    ctx.fillStyle = TEAMS[0].light; ctx.fillText(SS.teamName(0) + ' ' + S.score[0], 1018, 38);
    ctx.fillStyle = TEAMS[1].light; ctx.fillText(SS.teamName(1) + ' ' + S.score[1], 1256, 38);
    ctx.font = 'bold 16px Arial'; ctx.fillStyle = '#ffd23e';
    ctx.fillText('STEALS ' + S.steals[0] + '-' + S.steals[1] + ' · TAKEOUTS ' + S.takeouts[0] + '-' + S.takeouts[1], 1256, 63);
  }
  ctx.font = 'bold 13px Arial'; ctx.fillStyle = '#9fc3e8';
  ctx.fillText('streak ' + S.streak + ' (best ' + S.stats.bestStreak + ') · lifetime steals ' + S.stats.steals, 1256, 83);
  if (!drill && S.phase !== 'menu' && S.phase !== 'over') for (let team = 0; team < 2; team++) { // stones-left pips
    for (let k = 0; k < SS.STONES_PER_END - S.thrown[team]; k++) {
      circle(ctx, 70 + k * 26, team === 0 ? 126 : 632, 9, TEAMS[team].color);
      circle(ctx, 70 + k * 26, team === 0 ? 126 : 632, 4.5, '#fff');
    }
    ctx.textAlign = 'left'; ctx.fillStyle = theme().ink; ctx.font = 'bold 13px Arial';
    ctx.fillText(SS.teamName(team) + ' STONES', 70 + (SS.STONES_PER_END - S.thrown[team]) * 26 + 6, team === 0 ? 131 : 637);
  }
  if (S.msg && S.msgT > 0 && S.phase !== 'menu' && S.phase !== 'over') {
    ctx.textAlign = 'center';
    rr(ctx, W / 2 - 420, H - 52, 840, 40, 11, 'rgba(8,24,48,.92)');
    ctx.fillStyle = '#fff'; ctx.font = 'bold 18px Arial';
    ctx.fillText(S.msg, W / 2, H - 25);
  }
}
function drawBanner(ctx) {
  const S = SS.state;
  if (!S.banner) return;
  const a = Math.min(1, S.banner.t / 0.5);
  ctx.save(); ctx.globalAlpha = a;
  rr(ctx, W / 2 - 300, 112, 600, 86, 16, 'rgba(8,24,48,.94)');
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.roundRect(W / 2 - 300, 112, 600, 86, 16); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 44px Arial';
  ctx.fillText(S.banner.text, W / 2, 158);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 17px Arial';
  ctx.fillText(S.banner.sub, W / 2, 185);
  ctx.restore();
}
// Menu geometry, shared with index.html click handling.
const MENU = {
  modes: SS.MODES.map((m, i) => ({ x: 55 + i * 296, y: 164, w: 282, h: 84 })),
  arenas: SS.ARENAS.map((a, i) => ({ x: 55 + i * 395, y: 278, w: 380, h: 84 })),
  skips: SS.SKIPS.map((s, i) => ({ x: 55 + i * 395, y: 392, w: 380, h: 84 })),
  start: { x: 430, y: 492, w: 420, h: 56 }
};
const OVER = {
  rematch: { x: 400, y: 548, w: 230, h: 52 },
  menu: { x: 650, y: 548, w: 230, h: 52 }
};
function card(ctx, r, title, sub, selected, rowActive, dim) {
  rr(ctx, r.x, r.y, r.w, r.h, 14, selected ? '#17457e' : 'rgba(13,36,68,.96)');
  ctx.strokeStyle = selected ? '#ffd23e' : rowActive ? 'rgba(255,210,62,.55)' : 'rgba(140,180,225,.5)';
  ctx.lineWidth = selected ? 3.5 : 2;
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 14); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = dim ? '#7d94b0' : '#fff'; ctx.font = 'bold 20px Arial';
  ctx.fillText(title, r.x + r.w / 2, r.y + 36);
  ctx.fillStyle = dim ? '#63798f' : '#cfe3f7'; ctx.font = '15px Arial';
  ctx.fillText(sub, r.x + r.w / 2, r.y + 62);
  if (selected) { ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 16px Arial'; ctx.fillText('✓', r.x + r.w - 20, r.y + 26); }
}
function drawMenu(ctx) {
  const S = SS.state;
  ctx.fillStyle = 'rgba(5,15,32,.9)'; ctx.fillRect(0, 92, W, H - 92);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 40px Arial';
  ctx.fillText('TOUCH A STONE. STEAL IT.', W / 2, 140);
  const skipDim = S.sel.mode === 2 || S.sel.mode === 3;
  const rows = [
    ['MODE — 8 ends, 3 arenas, 12 drills, or a 2P duel', MENU.modes, SS.MODES, S.sel.mode, false],
    ['ARENA — ice speed and curl change', MENU.arenas, SS.ARENAS, S.sel.arena, false],
    ['AI SKIP' + (skipDim ? ' (not used in drills / 2P)' : ' — Sana steals your best stone'), MENU.skips, SS.SKIPS, S.sel.skip, skipDim]
  ];
  rows.forEach(([label, rects, items, sel, dim], row) => {
    ctx.textAlign = 'left'; ctx.fillStyle = S.menuRow === row ? '#ffd23e' : '#9fc3e8';
    ctx.font = 'bold 14px Arial'; ctx.fillText(label, 55, rects[0].y - 8);
    items.forEach((it, i) => card(ctx, rects[i], it.name, it.sub || it.blurb, sel === i, S.menuRow === row, dim));
  });
  rr(ctx, MENU.start.x, MENU.start.y, MENU.start.w, MENU.start.h, 14, '#e0342b');
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(MENU.start.x, MENU.start.y, MENU.start.w, MENU.start.h, 14); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 26px Arial';
  ctx.fillText('▶ START — ' + SS.MODES[S.sel.mode].name, W / 2, MENU.start.y + 37);
  ctx.fillStyle = '#e8f2fc'; ctx.font = '16px Arial';
  ctx.fillText('Drag back + release to throw · hold mouse/space while sliding to sweep · Q/E curl · arrows fine-aim, Enter throws', W / 2, 584);
  ctx.fillStyle = '#9fc3e8'; ctx.font = '15px Arial';
  ctx.fillText('Click cards, or ↑↓ pick a row, ←→ change, Enter start · lifetime: ' + S.stats.steals + ' steals · ' +
    S.stats.takeouts + ' takeouts · best streak ' + S.stats.bestStreak + ' · drill best ' + S.stats.drillBest, W / 2, 612);
  ctx.fillText('First opponent stone your stone touches flips to your colour and scores for you. One steal per throw — the AI steals too.', W / 2, 640);
}
function drawOver(ctx) {
  const S = SS.state, drill = S.mode.id === 'drill';
  ctx.fillStyle = 'rgba(5,15,32,.72)'; ctx.fillRect(0, 92, W, H - 92);
  rr(ctx, W / 2 - 400, 140, 800, 478, 22, 'rgba(8,24,48,.97)');
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(W / 2 - 400, 140, 800, 478, 22); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 46px Arial';
  ctx.fillText(drill ? (S.winner === 0 ? 'TARGET SMASHED!' : 'DRILLS DONE')
    : S.winner < 0 ? 'DEAD LEVEL!' : SS.teamName(S.winner) + (S.winner === 0 && S.mode.id !== 'duel' ? ' WIN!' : ' WINS!'), W / 2, 208);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 32px Arial';
  ctx.fillText(drill ? 'DRILL ' + S.drillScore + ' / ' + SS.DRILL_TARGET + '  (best ' + S.stats.drillBest + ')'
    : SS.teamName(0) + ' ' + S.score[0] + ' — ' + S.score[1] + ' ' + SS.teamName(1), W / 2, 256);
  if (!drill) { // score per end
    const n = S.endScores.length, bw = Math.min(84, 720 / Math.max(1, n));
    const x0 = W / 2 - bw * n / 2;
    S.endScores.forEach((p, i) => {
      rr(ctx, x0 + i * bw + 3, 292, bw - 6, 86, 10, 'rgba(23,69,126,.9)');
      ctx.fillStyle = '#9fc3e8'; ctx.font = 'bold 13px Arial';
      ctx.fillText('END ' + (i + 1), x0 + i * bw + bw / 2, 316);
      ctx.fillStyle = TEAMS[0].light; ctx.font = 'bold 24px Arial';
      ctx.fillText(String(p[0]), x0 + i * bw + bw / 2, 344);
      ctx.fillStyle = TEAMS[1].light; ctx.fillText(String(p[1]), x0 + i * bw + bw / 2, 370);
    });
  } else {
    ctx.fillStyle = '#cfe3f7'; ctx.font = '20px Arial';
    ctx.fillText(S.winner === 0 ? '600+ in 12 shots — gold-target sharp.' : 'Reach ' + SS.DRILL_TARGET + ' to pass. Sweep late, trust the curl.', W / 2, 330);
  }
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 21px Arial';
  ctx.fillText('STEALS ' + S.steals[0] + '-' + S.steals[1] + ' · TAKEOUTS ' + S.takeouts[0] + '-' + S.takeouts[1] +
    ' · best streak ' + S.stats.bestStreak, W / 2, 428);
  ctx.fillStyle = '#cfe3f7'; ctx.font = '16px Arial';
  ctx.fillText(S.mode.name + ' · ' + S.arena.name + (drill || S.mode.id === 'duel' ? '' : ' · vs ' + S.skip.name) +
    ' · lifetime steals ' + S.stats.steals, W / 2, 460);
  rr(ctx, OVER.rematch.x, OVER.rematch.y, OVER.rematch.w, OVER.rematch.h, 13, '#e0342b');
  rr(ctx, OVER.menu.x, OVER.menu.y, OVER.menu.w, OVER.menu.h, 13, '#17457e');
  ctx.fillStyle = '#fff'; ctx.font = 'bold 21px Arial';
  ctx.fillText('↻ REMATCH (R)', OVER.rematch.x + 115, OVER.rematch.y + 34);
  ctx.fillText('MENU (M)', OVER.menu.x + 115, OVER.menu.y + 34);
}
function draw(ctx) {
  const S = SS.state, th = theme();
  ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (S.shake > 0.2) { ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake); S.shake *= 0.82; }
  drawSheet(ctx);
  drawHouse(ctx);
  for (const b of S.brush) {
    ctx.beginPath(); ctx.ellipse(b.x, b.y, 17, 6, 0, 0, 7);
    ctx.fillStyle = 'rgba(' + th.brush + ',' + 0.8 * b.life + ')'; ctx.fill();
  }
  if (S.phase === 'aim') {
    drawStone(ctx, { team: S.turn, x: HACK.x, y: HACK.y, moving: true, out: false, stolen: false, flipT: 0 });
    if (S.drag || S.kbAim) {
      const pts = SS.previewPath(S.aimAngle, S.power, S.spin);
      if (S.drag) {
        ctx.strokeStyle = 'rgba(224,52,43,.9)'; ctx.lineWidth = 4; ctx.setLineDash([7, 6]);
        ctx.beginPath(); ctx.moveTo(HACK.x, HACK.y); ctx.lineTo(S.drag.x, S.drag.y); ctx.stroke();
        ctx.setLineDash([]);
      }
      for (const p of pts) circle(ctx, p.x, p.y, 2.5 + p.fade * 4, 'rgba(224,52,43,' + (0.08 + p.fade * 0.8) + ')');
      // A stone sitting on the preview line is a steal waiting to happen.
      for (const st of S.stones) {
        if (st.out || st.team === S.turn || S.mode.id === 'drill') continue;
        if (pts.some(p => Math.hypot(p.x - st.x, p.y - st.y) < 34)) {
          ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
          ctx.beginPath(); ctx.arc(st.x, st.y, STONE_R + 9, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          ctx.textAlign = 'center'; ctx.fillStyle = '#b97e00'; ctx.font = 'bold 17px Arial';
          ctx.fillText('STEAL?', st.x, st.y - STONE_R - 16);
        }
      }
      rr(ctx, 56, 548, 250, 64, 12, 'rgba(8,24,48,.9)');
      ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = 'bold 19px Arial';
      ctx.fillText('POWER ' + Math.round(S.power * 100) + '% · curl ' + (S.spin > 0 ? 'down' : 'up'), 74, 576);
      rr(ctx, 74, 586, 214, 14, 7, '#22364f');
      rr(ctx, 74, 586, 214 * S.power, 14, 7, '#ffd23e');
    } else {
      ctx.textAlign = 'left'; ctx.fillStyle = th.ink; ctx.font = 'bold 19px Arial';
      ctx.fillText(SS.teamName(S.turn) + ': DRAG BACK → RELEASE TO THROW', 56, 584);
      ctx.font = '15px Arial';
      ctx.fillText('Q/E curl ' + (S.spin > 0 ? 'down' : 'up') + ' · arrows fine-aim · touch their stone = steal it', 56, 608);
    }
  }
  const sorted = [...S.stones].filter(a => !a.out).sort((a, b) => a.y - b.y);
  for (const st of sorted) drawStone(ctx, st);
  for (const p of S.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    circle(ctx, p.x, p.y, p.r, p.color);
  }
  ctx.globalAlpha = 1;
  if (S.phase === 'slide' && S.moving && S.moving.moving && !S.moving.out) {
    drawSweeper(ctx, S.moving.x + 34, S.moving.y - 34, S.moving.team, 1);
    drawSweeper(ctx, S.moving.x + 34, S.moving.y + 34, S.moving.team, -1);
    if (S.sweeping) {
      ctx.textAlign = 'center'; ctx.fillStyle = '#b97e00'; ctx.font = 'bold 27px Arial';
      ctx.fillText('SWEEP! SWEEP!', S.moving.x + 40, S.moving.y - 66);
    }
  }
  ctx.restore();
  drawHUD(ctx);
  drawBanner(ctx);
  if (S.phase === 'menu') drawMenu(ctx);
  if (S.phase === 'over') drawOver(ctx);
  if (S.phase === 'paused') {
    ctx.fillStyle = 'rgba(5,15,32,.66)'; ctx.fillRect(0, 92, W, H - 92);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 52px Arial';
    ctx.fillText('PAUSED', W / 2, 360);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Arial';
    ctx.fillText('Press P to resume · R rematch · M menu', W / 2, 402);
  }
}
// Demo scenes for screenshots: real state, real draw code.
function demo(n) {
  const S0 = SS.state;
  const put = (team, x, y, extra) => {
    const st = Object.assign({ team, x, y, vx: 0, vy: 0, spin: 1, moving: false, out: false,
      id: Math.random(), hitStone: true, stolen: false, flipT: 0 }, extra || {});
    SS.state.stones.push(st); return st;
  };
  const brushTrail = (x0, y0, dx, dy, n2) => {
    for (let i = 0; i < n2; i++) SS.state.brush.push(
      { x: x0 + i * dx, y: y0 + i * dy + Math.sin(i * 1.3) * 7, life: 1 - i / (n2 + 14) });
  };
  if (n === 1) { // cover: the steal moment — flipped stone, gold halo, banner
    S0.sel = { mode: 0, arena: 0, skip: 2 }; SS.startGame();
    const S = SS.state;
    S.end = 3; S.score = [4, 3]; S.hammer = 0; S.turn = 0; S.thrown = [4, 4];
    S.steals = [2, 1]; S.takeouts = [1, 0]; S.streak = 2; S.stats.bestStreak = 3; S.stats.steals = 17;
    put(0, 986, 358, { stolen: true, flipT: 1.1 });   // was blue, just flipped red
    put(1, 1048, 412); put(0, 1018, 318); put(1, 938, 456); put(0, 1090, 302);
    put(0, 954, 384); // the thief stone, resting against the stone it stole
    put(1, 1078, 452);
    S.thrower = 0; S.stealDone = true; S.phase = 'endpause'; S.pauseT = 99;
    S.banner = { text: 'STOLEN!', sub: 'That stone is YOURS now — it scores for you', t: 2.2, color: '#e0342b' };
    burstDemo(S, 986, 358);
    brushTrail(500, 428, 9, -0.9, 48);
    SS.say('Touch a stone, steal it — it flips to YOUR colour and scores for you!', 99);
  } else if (n === 2) { // menu: mode / arena / skip on one screen
    S0.sel = { mode: 1, arena: 1, skip: 2 }; SS.toMenu();
    const S = SS.state; S.menuRow = 0;
    put(0, 986, 358, { stolen: true }); put(1, 1048, 412); put(0, 1018, 318);
  } else if (n === 3) { // drills: gold target, drag preview on Aurora ice
    S0.sel = { mode: 2, arena: 1, skip: 2 }; SS.startGame();
    const S = SS.state;
    S.drillShot = 7; S.drillScore = 350; S.stats.drillBest = 525;
    S.drag = { x: 66, y: 456 }; S.aimAngle = -0.015; S.power = 0.42; S.spin = -1;
    SS.say('Drills: gold centre 100 · inner 50 · outer 25 — reach 600 in 12 shots!', 99);
  } else { // championship, final end, Midnight Neon, sweeping the hammer
    S0.sel = { mode: 1, arena: 2, skip: 2 }; SS.startGame();
    const S = SS.state;
    S.end = 8; S.score = [6, 6]; S.hammer = 0; S.turn = 0; S.thrown = [4, 4];
    S.steals = [3, 3]; S.takeouts = [2, 1]; S.streak = 1; S.stats.bestStreak = 4; S.stats.steals = 23;
    put(1, 984, 364); put(0, 1032, 406, { stolen: true }); put(1, 940, 470);
    put(0, 1092, 316); put(1, 1010, 298); put(0, 892, 392); put(1, 1054, 450);
    const st = put(0, 768, 400, { vx: 210, vy: -10, spin: -1, moving: true });
    S.moving = st; S.thrower = 0; S.phase = 'slide'; S.sweeping = true;
    brushTrail(806, 406, -8, -0.4, 52);
    SS.say('END 8 of 8 — hammer stone sliding. SWEEP! Steal the blue stone on the button!', 99);
  }
}
function burstDemo(S, x, y) {
  const colors = ['#ffd23e', '#e0342b', '#ffffff'];
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * Math.PI * 2, v = 46 + (i % 5) * 26;
    S.particles.push({ x: x + Math.cos(a) * v * 0.42, y: y + Math.sin(a) * v * 0.42,
      vx: Math.cos(a) * 30, vy: Math.sin(a) * 30, life: 0.9, color: colors[i % 3], r: 2.6 + (i % 3) });
  }
}
global.StoneSnatcherRender = { draw, demo, MENU, OVER };
})(typeof window !== 'undefined' ? window : globalThis);
