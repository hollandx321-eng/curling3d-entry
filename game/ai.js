// STONE SNATCHER — the three AI skips. Rae draws loose and steals by luck,
// Gus guards the door, Sana hunts your best stone and steals it on purpose:
// a soft clipping touch flips it blue without knocking it out of the house.
(function (global) {
'use strict';
const SS = global.StoneSnatcher;
function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
function shotAt(team, tx, ty, speedBoost, errPx) {
  const S = SS.state;
  tx += gauss() * errPx; ty += gauss() * errPx;
  const dx = tx - SS.HACK.x, dy = ty - SS.HACK.y, d = Math.hypot(dx, dy);
  // Speed that this arena's friction stops right at the target, plus boost.
  const speed = Math.sqrt(2 * S.arena.friction * d) * speedBoost;
  const power = Math.max(0.05, Math.min(1, (speed - 250) / 430));
  const spin = ty > SS.HOUSE.y ? -1 : 1; // curl back toward the button
  const angle = Math.atan2(dy, dx) - spin * 0.035 * (S.arena.curl / 13);
  SS.throwStone(team, angle, power, spin);
  return S;
}
function bestStone(team) {
  return SS.state.stones.filter(a => a.team === team && !a.out)
    .sort((a, b) => SS.distToButton(a) - SS.distToButton(b))[0];
}
function drawShot(team, skip, spread) {
  const off = (Math.random() - 0.5) * SS.HOUSE.r * spread;
  SS.say(skip.name + ' draws for the button…', 2);
  return shotAt(team, SS.HOUSE.x + (Math.random() - 0.5) * 36, SS.HOUSE.y + off, 1.0, skip.err);
}
// Soft clipping steal: aim at the edge of the victim so the touch flips it
// but barely moves it — it stays in the house, scoring for the thief.
function stealShot(team, skip, victim, boost) {
  const side = victim.y >= SS.HOUSE.y ? 1 : -1;
  SS.say(skip.name + ' goes for the STEAL on your best stone!', 2.2);
  return shotAt(team, victim.x - 6, victim.y + side * 15, boost || 1.03, skip.err * 0.75);
}
function throwForTeam(team, skip) {
  const S = SS.state, lastStone = S.thrown[team] === SS.STONES_PER_END - 1;
  const prey = bestStone(1 - team), mine = bestStone(team);
  const preyCounts = prey && SS.distToButton(prey) < SS.HOUSE.r + 46;
  if (skip.style === 'snatch') {
    // Sana: steal the best opposing stone whenever it matters.
    if (preyCounts && (!mine || SS.distToButton(prey) <= SS.distToButton(mine) + 30)) {
      return stealShot(team, skip, prey, lastStone ? 1.08 : 1.03);
    }
    return drawShot(team, skip, 0.35);
  }
  if (skip.style === 'guard') {
    if (!lastStone && mine && SS.inHouse(mine)) {
      SS.say('GUARD GUS blocks the door — steal THAT, if you can.', 2);
      return shotAt(team, SS.HOUSE.x - SS.HOUSE.r - 58, SS.HOUSE.y + (mine.y - SS.HOUSE.y) * 0.5, 1.0, skip.err);
    }
    if (lastStone && preyCounts) return stealShot(team, skip, prey, 1.14); // heavy steal/takeout
    return drawShot(team, skip, 0.55);
  }
  // Rookie Rae: loose draws; sometimes wanders into a steal by accident.
  if (preyCounts && Math.random() < 0.35) {
    SS.say('ROOKIE RAE lobs one at your stone — lucky steal?', 2);
    return shotAt(team, prey.x, prey.y, 1.05, skip.err);
  }
  return drawShot(team, skip, 1.15);
}
function throwForSkip() { return throwForTeam(1, SS.state.skip); }
global.StoneSnatcherAI = { throwForSkip, throwForTeam, shotAt, bestStone };
})(typeof window !== 'undefined' ? window : globalThis);
