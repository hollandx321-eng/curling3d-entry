// BUTTON SHRINK — top-down sheet rendering. One clean screen: the ghost
// ring shows the original house, the live rings shrink inside it.
(function (global) {
'use strict';
const BS = global.ButtonShrink;
const { W, H, SHEET, HACK, HOUSE, STONE_R, TEAMS } = BS;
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
  const dead = !BS.inHouse(st) && !st.moving && BS.state.phase !== 'menu';
  ctx.beginPath(); ctx.ellipse(st.x + 3, st.y + 5, STONE_R, STONE_R * 0.82, 0, 0, 7);
  ctx.fillStyle = 'rgba(20,40,70,.30)'; ctx.fill();
  const g = ctx.createRadialGradient(st.x - 5, st.y - 6, 3, st.x, st.y, STONE_R + 2);
  g.addColorStop(0, '#e8edf2'); g.addColorStop(0.55, '#aeb7c1'); g.addColorStop(1, '#5c646e');
  circle(ctx, st.x, st.y, STONE_R, g);
  ctx.strokeStyle = 'rgba(30,40,55,.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(st.x, st.y, STONE_R - 0.75, 0, 7); ctx.stroke();
  circle(ctx, st.x, st.y, STONE_R * 0.62, TEAMS[st.team].color);
  ctx.strokeStyle = TEAMS[st.team].dark; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(st.x - 6, st.y + 3);
  ctx.quadraticCurveTo(st.x, st.y - 8, st.x + 6, st.y + 3); ctx.stroke();
  if (dead) { // outside the shrunken house: worth nothing, say so visually
    ctx.strokeStyle = 'rgba(224,52,43,.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(st.x - 9, st.y - 9); ctx.lineTo(st.x + 9, st.y + 9);
    ctx.moveTo(st.x + 9, st.y - 9); ctx.lineTo(st.x - 9, st.y + 9); ctx.stroke();
  }
}
function drawSweeper(ctx, x, y, team, flip) {
  const S = BS.state, bob = Math.sin(S.t * 15 + flip) * 2;
  ctx.beginPath(); ctx.ellipse(x, y + 16, 13, 5, 0, 0, 7);
  ctx.fillStyle = 'rgba(20,40,70,.3)'; ctx.fill();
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
  const S = BS.state, r = S.houseR;
  // Ghost ring: where the house started this end. The whole premise in one shape.
  ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, HOUSE.r0, 0, 7); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(10,35,70,.92)'; ctx.font = 'bold 17px Arial'; ctx.textAlign = 'center';
  ctx.fillText('ORIGINAL HOUSE', HOUSE.x, HOUSE.y - HOUSE.r0 - 12);
  // Live rings, scaled by the shrink.
  circle(ctx, HOUSE.x, HOUSE.y, r, '#2470d8');
  circle(ctx, HOUSE.x, HOUSE.y, r * 0.67, '#ffffff');
  circle(ctx, HOUSE.x, HOUSE.y, r * 0.34, '#e0342b');
  circle(ctx, HOUSE.x, HOUSE.y, Math.max(7, r * 0.09), '#ffffff');
  ctx.strokeStyle = 'rgba(10,35,70,.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.stroke();
  // Shrink pulse ring while animating.
  if (S.shrinkT < 1) {
    ctx.strokeStyle = 'rgba(255,210,62,' + (1 - S.shrinkT) + ')'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, S.houseFrom + (S.houseTo - S.houseFrom) * S.shrinkT, 0, 7); ctx.stroke();
  }
  const pct = Math.round(S.houseTo / HOUSE.r0 * 100);
  rr(ctx, HOUSE.x - 118, HOUSE.y + HOUSE.r0 + 14, 236, 40, 10, 'rgba(8,24,48,.92)');
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 21px Arial';
  ctx.fillText('HOUSE NOW ' + pct + '%', HOUSE.x, HOUSE.y + HOUSE.r0 + 41);
}
function drawSheet(ctx) {
  const ice = ctx.createLinearGradient(0, SHEET.y0, 0, SHEET.y1);
  ice.addColorStop(0, '#dceefb'); ice.addColorStop(0.5, '#f2f9fe'); ice.addColorStop(1, '#c9e2f4');
  rr(ctx, SHEET.x0 - 8, SHEET.y0 - 8, SHEET.x1 - SHEET.x0 + 16, SHEET.y1 - SHEET.y0 + 16, 18, '#7fa8c9');
  rr(ctx, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 14, ice);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 220; i++) {
    const x = SHEET.x0 + ((i * 173) % (SHEET.x1 - SHEET.x0 - 20)) + 10;
    const y = SHEET.y0 + ((i * 97) % (SHEET.y1 - SHEET.y0 - 16)) + 8;
    ctx.fillRect(x, y, 2.4, 1.6);
  }
  ctx.strokeStyle = 'rgba(36,112,216,.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.x0 + 10, HOUSE.y); ctx.lineTo(SHEET.x1 - 10, HOUSE.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(224,52,43,.85)'; ctx.lineWidth = 4; // hog line
  ctx.beginPath(); ctx.moveTo(430, SHEET.y0 + 8); ctx.lineTo(430, SHEET.y1 - 8); ctx.stroke();
  ctx.fillStyle = 'rgba(160,30,25,.9)'; ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', 430, SHEET.y0 + 26);
  ctx.strokeStyle = 'rgba(224,52,43,.7)'; ctx.lineWidth = 3; // tee line
  ctx.beginPath(); ctx.moveTo(HOUSE.x, SHEET.y0 + 8); ctx.lineTo(HOUSE.x, SHEET.y1 - 8); ctx.stroke();
  rr(ctx, HACK.x - 26, HACK.y - 20, 34, 40, 6, '#33414f'); // hack
  ctx.fillStyle = 'rgba(10,35,70,.85)'; ctx.font = 'bold 12px Arial'; ctx.fillText('HACK', HACK.x - 9, HACK.y + 38);
}
function drawHUD(ctx) {
  const S = BS.state;
  rr(ctx, 0, 0, W, 84, 0, '#0a1f3d');
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 34px Arial';
  ctx.fillText('BUTTON SHRINK', 26, 40);
  ctx.fillStyle = '#cfe3f7'; ctx.font = 'bold 16px Arial';
  ctx.fillText('the house shrinks 8% after every stone', 27, 66);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 23px Arial';
  ctx.fillText('END ' + Math.min(S.end, BS.ENDS) + ' / ' + BS.ENDS, 560, 38);
  ctx.font = 'bold 16px Arial'; ctx.fillStyle = '#ffd23e';
  ctx.fillText('HAMMER: ' + (S.hammer === 0 ? 'YOU' : S.skip.name), 560, 64);
  // scoreboard
  ctx.textAlign = 'right'; ctx.font = 'bold 25px Arial';
  ctx.fillStyle = TEAMS[0].light; ctx.fillText('YOU ' + S.score[0], 1010, 40);
  ctx.fillStyle = TEAMS[1].light; ctx.fillText(S.skip.name + ' ' + S.score[1], 1254, 40);
  ctx.font = 'bold 15px Arial'; ctx.fillStyle = '#cfe3f7';
  ctx.fillText('ARCADE ' + S.arcade + ' · STREAK ' + S.streak + ' (best ' + S.bestStreak + ')', 1254, 66);
  // stones left pips under the sheet top edge
  for (let team = 0; team < 2; team++) {
    for (let k = 0; k < BS.STONES_PER_END - S.thrown[team]; k++) {
      circle(ctx, 70 + k * 26, team === 0 ? 122 : 640, 9, TEAMS[team].color);
      circle(ctx, 70 + k * 26, team === 0 ? 122 : 640, 4.5, '#fff');
    }
  }
  ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(10,35,70,.85)'; ctx.font = 'bold 14px Arial';
  ctx.fillText('YOUR STONES', 70 + (BS.STONES_PER_END - S.thrown[0]) * 26 + 6, 127);
  if (S.msg && S.msgT > 0 && S.phase !== 'menu' && S.phase !== 'over') {
    ctx.textAlign = 'center';
    rr(ctx, W / 2 - 400, H - 52, 800, 40, 11, 'rgba(8,24,48,.92)');
    ctx.fillStyle = '#fff'; ctx.font = 'bold 19px Arial';
    ctx.fillText(S.msg, W / 2, H - 25);
  }
}
function drawMenu(ctx) {
  const S = BS.state;
  ctx.fillStyle = 'rgba(6,18,38,.78)'; ctx.fillRect(0, 84, W, H - 84);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 46px Arial';
  ctx.fillText('PICK YOUR SKIP', W / 2, 190);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 21px Arial';
  ctx.fillText('4 ends · 4 stones each · house shrinks 8% per stone · ~90-second match', W / 2, 228);
  BS.SKIPS.forEach((skip, i) => {
    const x = 190 + i * 320, y = 280;
    rr(ctx, x, y, 280, 210, 18, S.skip === skip ? '#17457e' : 'rgba(16,44,82,.95)');
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x, y, 280, 210, 18); ctx.stroke();
    circle(ctx, x + 140, y + 58, 30, TEAMS[1].color);
    circle(ctx, x + 140, y + 58, 17, '#fff');
    ctx.fillStyle = '#fff'; ctx.font = 'bold 25px Arial';
    ctx.fillText(skip.name, x + 140, y + 128);
    ctx.fillStyle = '#cfe3f7'; ctx.font = '16px Arial';
    ctx.fillText(skip.blurb, x + 140, y + 158);
    ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 17px Arial';
    ctx.fillText('CLICK or press ' + (i + 1), x + 140, y + 188);
  });
  ctx.fillStyle = '#cfe3f7'; ctx.font = '17px Arial';
  ctx.fillText('Drag back + release to throw · hold mouse while sliding to sweep · Q/E curl', W / 2, 560);
}
function drawOver(ctx) {
  const S = BS.state;
  rr(ctx, W / 2 - 330, 218, 660, 250, 22, 'rgba(8,24,48,.95)');
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(W / 2 - 330, 218, 660, 250, 22); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 46px Arial';
  ctx.fillText(S.winner < 0 ? 'DEAD LEVEL!' : S.winner === 0 ? 'YOU WIN!' : S.skip.name + ' WINS', W / 2, 292);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 30px Arial';
  ctx.fillText('YOU ' + S.score[0] + ' — ' + S.score[1] + ' ' + S.skip.name, W / 2, 342);
  ctx.font = '18px Arial'; ctx.fillStyle = '#cfe3f7';
  ctx.fillText('Ends: ' + S.endScores.map(p => p[0] + '-' + p[1]).join(' · ') +
    '   Arcade ' + S.arcade + ' · Best streak ' + S.bestStreak, W / 2, 382);
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 20px Arial';
  ctx.fillText('CLICK or press R — instant rematch · M — change skip', W / 2, 428);
}
function draw(ctx) {
  const S = BS.state;
  ctx.fillStyle = '#0a1f3d'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (S.shake > 0.2) { ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake); S.shake *= 0.82; }
  drawSheet(ctx);
  drawHouse(ctx);
  for (const b of S.brush) { // brush trail on the ice
    ctx.beginPath(); ctx.ellipse(b.x, b.y, 17, 6, 0, 0, 7);
    ctx.fillStyle = 'rgba(255,255,255,' + 0.8 * b.life + ')'; ctx.fill();
  }
  if (S.phase === 'aim') {
    drawStone(ctx, { team: 0, x: HACK.x, y: HACK.y, moving: true, out: false });
    if (S.drag) { // slingshot band + fading preview
      ctx.strokeStyle = 'rgba(224,52,43,.9)'; ctx.lineWidth = 4; ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.moveTo(HACK.x, HACK.y); ctx.lineTo(S.drag.x, S.drag.y); ctx.stroke();
      ctx.setLineDash([]);
      for (const p of BS.previewPath(S.aimAngle, S.power, S.spin)) {
        circle(ctx, p.x, p.y, 3 + p.fade * 4, 'rgba(224,52,43,' + (0.15 + p.fade * 0.75) + ')');
      }
      rr(ctx, 56, 560, 250, 64, 12, 'rgba(8,24,48,.9)');
      ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = 'bold 19px Arial';
      ctx.fillText('POWER ' + Math.round(S.power * 100) + '%', 74, 588);
      rr(ctx, 74, 598, 214, 14, 7, '#22364f');
      rr(ctx, 74, 598, 214 * S.power, 14, 7, '#ffd23e');
    } else {
      ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(10,35,70,.9)'; ctx.font = 'bold 19px Arial';
      ctx.fillText('DRAG BACK → RELEASE TO THROW', 56, 596);
      ctx.font = '15px Arial';
      ctx.fillText('Q/E curl ' + (S.spin > 0 ? 'down' : 'up') + ' · hold mouse sliding = sweep', 56, 620);
    }
  }
  const sorted = [...S.stones].filter(a => !a.out).sort((a, b) => a.y - b.y);
  for (const st of sorted) drawStone(ctx, st);
  if (S.phase === 'slide' && S.moving && S.moving.moving) {
    drawSweeper(ctx, S.moving.x + 34, S.moving.y - 34, S.moving.team, 1);
    drawSweeper(ctx, S.moving.x + 34, S.moving.y + 34, S.moving.team, -1);
    if (S.sweeping) {
      ctx.textAlign = 'center'; ctx.fillStyle = '#b97e00'; ctx.font = 'bold 27px Arial';
      ctx.fillText('SWEEP! SWEEP!', S.moving.x + 40, S.moving.y - 66);
    }
  }
  ctx.restore();
  drawHUD(ctx);
  if (S.phase === 'menu') drawMenu(ctx);
  if (S.phase === 'over') drawOver(ctx);
}
// Demo scenes for screenshots: real state, real draw code.
function demo(n) {
  BS.startMatch(2);
  const S = BS.state;
  const put = (team, x, y) => S.stones.push({ team, x, y, vx: 0, vy: 0, spin: 1, moving: false, out: false, id: S.stones.length, hitStone: true });
  if (n === 1) { // cover: house shrunk to 57%, ghost ring, dead stones crossed out
    S.end = 3; S.score = [4, 3]; S.hammer = 0; S.thrown = [3, 4]; S.phase = 'aim';
    S.houseR = S.houseFrom = S.houseTo = BS.houseRadius(7); S.shrinkT = 1;
    put(0, 972, 352); put(1, 1038, 398); put(0, 1006, 322); put(1, 940, 452);
    put(0, 1085, 300); put(1, 880, 378); put(0, 1018, 430);
    for (let i = 0; i < 46; i++) S.brush.push({ x: 470 + i * 9, y: 420 - i * 1.1 + Math.sin(i) * 7, life: 1 - i / 60 });
    S.arcade = 525; S.streak = 2; S.bestStreak = 3;
    BS.say('Your last stone — only stones inside the 56% house score!', 99);
  } else if (n === 2) { // menu: pick your skip
    BS.state.phase = 'menu'; S.end = 1; S.score = [0, 0]; S.thrown = [0, 0]; S.stones = [];
    S.houseR = S.houseFrom = S.houseTo = HOUSE.r0;
  } else if (n === 3) { // dragging: slingshot + fading preview
    S.end = 2; S.score = [2, 1]; S.hammer = 1; S.thrown = [1, 2]; S.phase = 'aim';
    S.houseR = S.houseFrom = S.houseTo = BS.houseRadius(3); S.shrinkT = 1;
    put(1, 990, 360); put(0, 1044, 412); put(1, 918, 300);
    S.drag = { x: 66, y: 452 }; S.aimAngle = Math.atan2(HACK.y - 452, HACK.x - 66) * 0.32;
    S.power = 0.72; S.spin = 1;
    BS.say('Drag back for power — preview fades, trust the curl!', 99);
  } else { // sweeping a stone into the tiny late-end house
    S.end = 4; S.score = [5, 5]; S.hammer = 0; S.thrown = [4, 4]; S.phase = 'slide'; S.sweeping = true;
    S.houseR = S.houseFrom = S.houseTo = BS.houseRadius(8); S.shrinkT = 1;
    put(1, 984, 366); put(0, 1030, 404); put(1, 940, 470); put(0, 1090, 318);
    put(1, 1008, 300); put(0, 892, 392); put(1, 1052, 448);
    const st = { team: 0, x: 760, y: 398, vx: 190, vy: -8, spin: -1, moving: true, out: false, id: 9, hitStone: false };
    S.stones.push(st); S.moving = st;
    for (let i = 0; i < 52; i++) S.brush.push({ x: 800 - i * 8, y: 404 - i * 0.4 + Math.sin(i * 1.4) * 8, life: 1 - i / 64 });
    BS.say('SWEEP! Hold mouse — carry it into the 51% house!', 99);
  }
}
global.ButtonShrinkRender = { draw, demo };
})(typeof window !== 'undefined' ? window : globalThis);
