// Screenshot scenes (?shot=cover|bite|catch|shop&seed=N): each one puts the
// real game into a real moment — a fight, a bite, a counted catch, the shop —
// so the screenshots are renders of the game's own code, never mock-ups.
import { speciesById } from './config.js';

function giveCreel(world) {
  const rows = [
    ['copper-dace', 0.42, 27, 5, '07:12', 'Jetty Shallows'],
    ['sunspot-bream', 0.91, 39, 9, '10:03', 'Jetty Shallows'],
    ['reed-pike', 2.3, 71, 18, '06:48', 'Reed Channel'],
    ['kestrel-trout', 1.45, 52, 20, '12:20', 'Reed Channel'],
  ];
  for (const [id, kg, cm, coins, hour, spot] of rows) {
    const entry = { speciesId: id, name: speciesById(id).name, kg, cm, coins, hour, spot, day: world.day };
    world.creel.push(entry);
    world.history.push(entry);
  }
  world.stats.landed = 4;
  world.stats.bestKg = 2.3;
}

export function applyShot(world, name) {
  world.phase = 'idle';
  if (name === 'cover') {
    // Golden hour, a kestrel trout mid-fight, creel already worth fishing for.
    world.hour = 17.35;
    world.spotId = 'reeds';
    world.coins = 47;
    world.baitCounts = { worm: 5, shrimp: 3, lure: 2 };
    world.baitId = 'lure';
    world.gear = { rod: 1, reel: 1, line: 1 };
    giveCreel(world);
    const sp = speciesById('kestrel-trout');
    world.bobber = { x: 905, y: 300, vx: 0, vy: 0, dip: 0, castDist: 0.78 };
    world.fight = {
      species: sp, size: 0.56, sizeT: 0.73, kg: 1.7, distance: 0.52,
      tension: 0.72, stamina: 0.58, snapMeter: 0, slackT: 0,
      surgeState: 'telegraph', surgeT: 9, surgeDir: 1,
      x: 742, y: world.depthY(0.34), dir: 1, phase: 1.2, leapT: 0,
    };
    world.phase = 'fight';
    world.say('A kestrel trout runs for the reeds — lean against it!');
  } else if (name === 'bite') {
    // Dawn in the shallows: bobber down, emberfin on the glow lure.
    world.hour = 6.6;
    world.spotId = 'shallows';
    world.baitId = 'lure';
    world.baitCounts = { worm: 6, shrimp: 2, lure: 1 };
    const sp = speciesById('emberfin');
    world.bobber = { x: 828, y: 300, vx: 0, vy: 0, dip: 1, castDist: 0.66 };
    world.lureY = world.depthY(0.28);
    world.candidate = {
      species: sp, size: 0.4, x: 792, y: world.lureY + 12, state: 'bite',
      timer: 0, nibblesLeft: 0, nibbleT: 0, biteWindow: 9, dir: 1, phase: 0.6,
    };
    world.phase = 'bite';
    world.say('BITE! Strike now — Space or click!', 9);
  } else if (name === 'catch') {
    // The catch card: counted, weighed, priced, creel total under it.
    world.hour = 16.4;
    world.spotId = 'deep';
    world.coins = 63;
    giveCreel(world);
    const sp = speciesById('moon-perch');
    const entry = { speciesId: sp.id, name: sp.name, kg: 1.28, cm: 46, coins: 14, hour: '16:24', spot: 'The Deep Drop', day: world.day };
    world.creel.push(entry);
    world.history.push(entry);
    world.lastCatch = entry;
    world.stats.landed = 5;
    world.phase = 'caught';
    world.say('Moon Perch, 1.28 kg. Into the creel — 5 fish, 66 coins of day.', 9);
  } else if (name === 'shop') {
    // Marta's shop over a dusk cove: the day's worth and what it buys.
    world.hour = 18.2;
    world.spotId = 'deep';
    world.coins = 88;
    world.baitCounts = { worm: 4, shrimp: 3, lure: 1 };
    world.gear = { rod: 1, reel: 0, line: 1 };
    giveCreel(world);
    world.soldToday = 21;
    world.panel = 'shop';
    world.say('Marta weighs the day and names her prices.', 9);
  }
}
