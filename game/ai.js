// BUTTON SHRINK — the three AI skips. Each reads the shrunken house
// differently: Rae draws loose, Gus guards the door, Hana takes out.
(function (global) {
'use strict';
const BS = global.ButtonShrink;
function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
function shotAt(tx, ty, speedBoost, errPx) {
  const S = BS.state;
  tx += gauss() * errPx; ty += gauss() * errPx;
  const dx = tx - BS.HACK.x, dy = ty - BS.HACK.y, d = Math.hypot(dx, dy);
  // Speed that friction (140 px/s^2) stops right at the target, plus boost.
  const speed = Math.sqrt(2 * 140 * d) * speedBoost;
  const power = Math.max(0.05, Math.min(1, (speed - 360) / 320));
  const spin = ty > BS.HOUSE.y ? -1 : 1; // curl back toward the button
  const angle = Math.atan2(dy, dx) - spin * 0.035; // aim off for the curl
  BS.throwStone(1, angle, power, spin);
  return S;
}
function bestStone(team) {
  return BS.state.stones.filter(a => a.team === team && !a.out)
    .sort((a, b) => BS.distToButton(a) - BS.distToButton(b))[0];
}
function throwForSkip() {
  const S = BS.state, skip = S.skip, lastStone = S.thrown[1] === BS.STONES_PER_END - 1;
  const mine = bestStone(0), theirs = bestStone(1);
  const house = BS.HOUSE, r = S.houseTo;
  if (skip.style === 'takeout' && mine && BS.inHouse(mine) && (!theirs || BS.distToButton(mine) < BS.distToButton(theirs))) {
    BS.say('HAMMER HANA goes for the takeout!', 2);
    return shotAt(mine.x, mine.y, 1.22, skip.err * 0.7);
  }
  if (skip.style === 'guard' && !lastStone && theirs && BS.inHouse(theirs)) {
    BS.say('GUARD GUS blocks the door of the shrinking house.', 2);
    return shotAt(house.x - r - 64, house.y + (theirs.y - house.y) * 0.5, 1.0, skip.err);
  }
  if (skip.style === 'guard' && mine && BS.inHouse(mine) && lastStone) {
    return shotAt(mine.x, mine.y, 1.16, skip.err * 0.8);
  }
  // Draw: aim inside where the house WILL be after this stone shrinks it.
  const futureR = BS.houseRadius(S.thrown[0] + S.thrown[1] + 1);
  const off = (Math.random() - 0.5) * futureR * (skip.style === 'draw' ? 1.1 : 0.55);
  BS.say(skip.name + ' draws for the ' + Math.round(futureR / house.r0 * 100) + '% house…', 2);
  return shotAt(house.x + (Math.random() - 0.5) * 30, house.y + off, 1.0, skip.err);
}
global.ButtonShrinkAI = { throwForSkip, shotAt, bestStone };
})(typeof window !== 'undefined' ? window : globalThis);
