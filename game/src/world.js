// The cove simulation: clock, cast, bite, fight, creel, shop economy.
// Rendering reads this state; input.js feeds it intentions. No DOM in here.
import { ANGLER, BAITS, DAY, GEAR, SPECIES, SPOTS, VIEW, speciesById, spotById } from './config.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

export class World {
  constructor(rng, audio) {
    this.rng = rng;
    this.audio = audio;
    this.phase = 'title'; // title idle charging flying waiting bite fight caught dayend
    this.panel = null; // null | log | shop | help
    this.paused = false;
    this.time = 0;
    this.day = 1;
    this.hour = DAY.startHour;
    this.coins = DAY.startCoins;
    this.spotId = 'shallows';
    this.gear = { rod: 0, reel: 0, line: 0 };
    this.baitCounts = { worm: 8, shrimp: 2, lure: 0 };
    this.baitId = 'worm';
    this.creel = []; // today's unsold catch
    this.history = []; // every catch this save, for the log
    this.soldToday = 0;
    this.stats = { casts: 0, hooked: 0, landed: 0, escaped: 0, snapped: 0, bestKg: 0 };
    this.aimAngle = -0.72; // radians, up-right
    this.power = 0;
    this.chargeDir = 1;
    this.bobber = { x: 0, y: 0, vx: 0, vy: 0, dip: 0, castDist: 0 };
    this.lureY = VIEW.waterY;
    this.candidate = null; // the fish reading your bait
    this.fight = null;
    this.lastCatch = null;
    this.message = '';
    this.messageT = 0;
    this.ripples = [];
    this.drops = [];
    this.floaters = [];
    this.ambient = [];
    this.seedAmbient();
    this.say('Dawn over Kestrel Cove. The water is glass.');
  }

  // ---------- helpers ----------
  say(text, seconds = 4) { this.message = text; this.messageT = seconds; }
  clockLabel() {
    const h = Math.floor(this.hour);
    const m = Math.floor((this.hour - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  gearStat(track) {
    const tier = GEAR.find((g) => g.id === track).tiers[this.gear[track]];
    return tier.castPower ?? tier.reelSpeed ?? tier.tensionCap;
  }
  creelWorth() { return this.creel.reduce((sum, c) => sum + c.coins, 0); }
  rodTip() {
    const bend = this.phase === 'fight' ? clamp(this.fight.tension, 0, 1) * 0.35 : 0;
    const a = this.aimAngle + bend * 0.6;
    return { x: ANGLER.x + 34 + Math.cos(a) * 118, y: ANGLER.deckY - 96 + Math.sin(a) * 118 };
  }
  depthY(depth01) { return VIEW.waterY + 26 + depth01 * (VIEW.floorY - VIEW.waterY - 70); }

  seedAmbient() {
    this.ambient = [];
    for (let i = 0; i < 15; i++) {
      const sp = this.rng.pick(SPECIES);
      this.ambient.push({
        species: sp, x: this.rng.range(330, 1240), depth: clamp(sp.depth + this.rng.range(-0.12, 0.12), 0.06, 0.95),
        dir: this.rng.chance(0.5) ? 1 : -1, speed: this.rng.range(14, 42),
        size: this.rng.range(sp.size[0], sp.size[1]), phase: this.rng.range(0, 6.28),
      });
    }
  }

  // ---------- choices the player makes ----------
  setSpot(id) {
    if (!['idle', 'title'].includes(this.phase)) { this.say('Reel in first — then move along the jetty.'); return; }
    this.spotId = id;
    this.audio.uiClick();
    this.say(`${spotById(id).name}. ${spotById(id).note}`);
    this.seedAmbient();
  }

  cycleBait() {
    const ids = BAITS.map((b) => b.id);
    let i = ids.indexOf(this.baitId);
    for (let n = 0; n < ids.length; n++) {
      i = (i + 1) % ids.length;
      if (this.baitCounts[ids[i]] > 0) break;
    }
    this.baitId = ids[i];
    this.audio.uiClick();
    const bait = BAITS.find((b) => b.id === this.baitId);
    this.say(`On the hook: ${bait.name} (×${this.baitCounts[this.baitId]}). ${bait.note}`);
  }

  togglePanel(name) {
    if (this.phase === 'fight' || this.phase === 'bite') { this.say('Not now — fish on!'); return; }
    this.panel = this.panel === name ? null : name;
    this.audio.uiClick();
  }

  sellCreel() {
    if (!this.creel.length) { this.say('The creel is empty. Marta shrugs kindly.'); return; }
    const worth = this.creelWorth();
    this.coins += worth;
    this.soldToday += worth;
    this.say(`Marta pays ${worth} coins for ${this.creel.length} fish. Fair and square.`);
    this.creel = [];
    this.audio.coin();
  }

  buyGear(trackId) {
    const track = GEAR.find((g) => g.id === trackId);
    const next = track.tiers[this.gear[trackId] + 1];
    if (!next) { this.say(`Your ${track.name.toLowerCase()} is already the best Marta stocks.`); return; }
    if (this.coins < next.price) { this.say(`The ${next.name} costs ${next.price} coins. You have ${this.coins}.`); return; }
    this.coins -= next.price;
    this.gear[trackId] += 1;
    this.say(`Bought: ${next.name}. Feel the difference on the next cast.`);
    this.audio.coin();
  }

  buyBait(baitId) {
    const bait = BAITS.find((b) => b.id === baitId);
    if (this.coins < bait.price) { this.say(`A ${bait.name} is ${bait.price} coins. You have ${this.coins}.`); return; }
    this.coins -= bait.price;
    this.baitCounts[baitId] += 1;
    this.say(`+1 ${bait.name} (now ×${this.baitCounts[baitId]}).`);
    this.audio.coin();
  }

  // ---------- the cast ----------
  beginCharge() {
    if (this.phase !== 'idle' || this.panel) return;
    if (this.baitCounts[this.baitId] <= 0) {
      const anyBait = BAITS.some((b) => this.baitCounts[b.id] > 0);
      if (anyBait) { this.cycleBait(); return; }
      if (this.coins >= 1) { this.say('No bait left — press B for Marta\'s shop.'); this.panel = 'shop'; return; }
      this.baitCounts.worm += 3;
      this.say('Marta slips you three worms. "Pay me in stories."');
      this.baitId = 'worm';
    }
    this.phase = 'charging';
    this.power = 0;
    this.chargeDir = 1;
  }

  releaseCast() {
    if (this.phase !== 'charging') return;
    this.baitCounts[this.baitId] -= 1;
    this.stats.casts += 1;
    this.hour = Math.min(DAY.endHour, this.hour + DAY.castMinutes / 60);
    const tip = this.rodTip();
    const speed = (430 + 760 * this.power) * this.gearStat('rod');
    this.bobber = {
      x: tip.x, y: tip.y,
      vx: Math.cos(this.aimAngle) * speed, vy: Math.sin(this.aimAngle) * speed,
      dip: 0, castDist: 0,
    };
    this.phase = 'flying';
    this.audio.castWhoosh();
  }

  landBobber() {
    const b = this.bobber;
    b.y = VIEW.waterY;
    b.castDist = clamp((b.x - ANGLER.x) / 900, 0.08, 1);
    this.lureY = VIEW.waterY + 30;
    this.splash(b.x, VIEW.waterY, 14);
    this.audio.splash(false);
    this.phase = 'waiting';
    this.planBite();
    const spot = spotById(this.spotId);
    this.say(b.castDist > 0.72 ? 'A long cast — out where the big shadows cruise.'
      : b.castDist < 0.3 ? 'A short cast, close under the jetty.'
      : `The bobber settles over the ${spot.name.toLowerCase()}. Watch it.`);
  }

  // Which fish reads the bait, and how it will behave: approach, nibble, bite.
  planBite() {
    const rows = SPECIES.map((sp) => {
      let w = 1;
      if (!sp.spots.includes(this.spotId)) w *= 0.04;
      const feeding = this.hour >= sp.hours[0] && this.hour <= sp.hours[1];
      w *= feeding ? 1 : 0.05;
      w *= sp.baits.includes(this.baitId) ? 2.2 : 0.22;
      const depthMatch = 1 - Math.abs(sp.depth - spotById(this.spotId).depth);
      w *= 0.35 + depthMatch;
      w *= 1 / (1 + sp.rarity * 1.15);
      if (sp.rarity >= 3) w *= 0.35 + this.bobber.castDist; // heavy fish want a long cast
      return { sp, weight: w };
    });
    const sp = this.rng.weighted(rows).sp;
    const tempted = sp.baits.includes(this.baitId);
    this.candidate = {
      species: sp,
      size: this.rng.range(sp.size[0], sp.size[1]),
      x: clamp(this.bobber.x + this.rng.range(-260, 260), 360, 1230),
      y: this.depthY(sp.depth),
      state: 'approach',
      timer: this.rng.range(2.2, tempted ? 4.2 : 6.5),
      nibblesLeft: this.rng.int(1, 3),
      nibbleT: 0,
      dir: 1, phase: this.rng.range(0, 6.28),
    };
  }

  reelInEmpty(reason) {
    this.candidate = null;
    this.fight = null;
    this.phase = 'idle';
    if (reason) this.say(reason);
    this.checkDayEnd();
  }

  // A press (Space / click) means different things by phase — that reading
  // of the bobber is the game: too early scares, on the bite hooks.
  pressAction() {
    if (this.panel) return;
    if (this.phase === 'title') { this.phase = 'idle'; this.say('Aim with the mouse. Hold to charge, release to cast.'); return; }
    if (this.phase === 'caught') { this.phase = 'idle'; this.checkDayEnd(); return; }
    if (this.phase === 'dayend') { this.nextDay(); return; }
    if (this.phase === 'waiting' && this.candidate) {
      const c = this.candidate;
      if (c.state === 'approach') { this.reelInEmpty('You reel in early. The cove keeps its secrets.'); this.audio.plip(); }
      else if (c.state === 'nibble') {
        this.splash(this.bobber.x, VIEW.waterY, 10);
        this.audio.escape();
        this.reelInEmpty('Too soon — that was only a nibble. It bolts.');
      }
      return;
    }
    if (this.phase === 'bite' && this.candidate) this.hookFish();
  }

  hookFish() {
    const c = this.candidate;
    const sp = c.species;
    const sizeT = (c.size - sp.size[0]) / Math.max(0.01, sp.size[1] - sp.size[0]);
    this.fight = {
      species: sp, size: c.size, sizeT,
      kg: lerp(sp.kg[0], sp.kg[1], sizeT) * this.rng.range(0.92, 1.08),
      distance: clamp(0.35 + this.bobber.castDist * 0.65, 0.4, 1),
      tension: 0.45, stamina: 1, snapMeter: 0, slackT: 0,
      surgeState: 'calm', surgeT: this.rng.range(1.2, 2.2), surgeDir: 1,
      x: this.bobber.x, y: c.y, dir: -1, phase: c.phase, leapT: 0,
    };
    this.candidate = null;
    this.stats.hooked += 1;
    this.hour = Math.min(DAY.endHour, this.hour + 0.1);
    this.phase = 'fight';
    this.splash(this.bobber.x, VIEW.waterY, 22);
    this.audio.hookSet();
    this.audio.splash(true);
    this.say(`Hooked! Something ${sp.strength > 1 ? 'heavy' : 'lively'} — hold to reel, ease off on the runs.`);
  }

  landFish() {
    const f = this.fight;
    const sp = f.species;
    const coins = Math.max(1, Math.round(sp.coins * (0.55 + f.sizeT * 0.9)));
    const cm = Math.round(f.size * 100);
    const entry = { speciesId: sp.id, name: sp.name, kg: +f.kg.toFixed(2), cm, coins, hour: this.clockLabel(), spot: spotById(this.spotId).name, day: this.day };
    this.creel.push(entry);
    this.history.push(entry);
    this.lastCatch = entry;
    this.stats.landed += 1;
    this.stats.bestKg = Math.max(this.stats.bestKg, entry.kg);
    this.fight = null;
    this.phase = 'caught';
    this.splash(ANGLER.x + 150, VIEW.waterY, 30);
    this.audio.caught(sp.rarity);
    this.floaters.push({ x: ANGLER.x + 170, y: VIEW.waterY - 90, text: `+1 ${sp.name} · ${coins} coins`, t: 0, color: '#ffe9a8' });
    this.say(`${sp.name}, ${entry.kg} kg. Into the creel — ${this.creel.length} fish, ${this.creelWorth()} coins of day.`);
  }

  loseFish(kind) {
    if (kind === 'snap') { this.stats.snapped += 1; this.audio.snap(); this.say('The line sings — and snaps. A stronger line would hold that.'); }
    else { this.stats.escaped += 1; this.audio.escape(); this.say('Slack line… it shakes the hook and is gone.'); }
    this.fight = null;
    this.phase = 'idle';
    this.checkDayEnd();
  }

  checkDayEnd() {
    if (this.hour >= DAY.endHour && ['idle', 'caught'].includes(this.phase)) {
      this.phase = 'dayend';
      this.audio.dayEnd();
    }
  }

  nextDay() {
    // Marta buys the creel at dusk; the log keeps the story.
    const worth = this.creelWorth();
    this.coins += worth;
    this.soldToday = 0;
    this.creel = [];
    this.day += 1;
    this.hour = DAY.startHour;
    this.phase = 'idle';
    this.seedAmbient();
    this.say(`Day ${this.day}. Dawn again, and the cove resets its table.`);
  }

  // ---------- per-frame ----------
  update(dt, input) {
    if (this.paused) return;
    this.time += dt;
    if (this.messageT > 0) this.messageT -= dt;
    this.updateAmbient(dt);
    this.updateParticles(dt);

    if (this.phase === 'idle' || this.phase === 'charging') {
      const tipBase = { x: ANGLER.x + 34, y: ANGLER.deckY - 96 };
      const wanted = Math.atan2(input.aimY - tipBase.y, Math.max(60, input.aimX - tipBase.x));
      this.aimAngle = clamp(wanted, -1.25, -0.18);
    }
    if (this.phase === 'charging') {
      this.power += this.chargeDir * dt / 1.05;
      if (this.power >= 1) { this.power = 1; this.chargeDir = -1; }
      if (this.power <= 0.12 && this.chargeDir < 0) this.chargeDir = 1;
    }
    if (this.phase === 'flying') {
      const b = this.bobber;
      b.vy += 980 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y >= VIEW.waterY && b.vy > 0) {
        if (b.x > 1245) { b.x = 1245; }
        this.landBobber();
      }
    }
    if (this.phase === 'waiting' || this.phase === 'bite') this.updateBite(dt);
    if (this.phase === 'fight') this.updateFight(dt, input);
  }

  updateBite(dt) {
    const c = this.candidate;
    if (!c) return;
    const bob = this.bobber;
    bob.dip = Math.max(0, bob.dip - dt * 2.2);
    const lureTarget = this.depthY(spotById(this.spotId).depth * 0.8);
    this.lureY = lerp(this.lureY, lureTarget, dt * 0.7);

    if (c.state === 'approach') {
      const tx = bob.x + Math.sin(this.time * 0.7 + c.phase) * 46;
      c.dir = tx >= c.x ? 1 : -1;
      c.x += clamp(tx - c.x, -1, 1) * 95 * dt;
      c.y = lerp(c.y, this.lureY + 16, dt * 0.8);
      c.timer -= dt;
      if (c.timer <= 0) { c.state = 'nibble'; c.nibbleT = this.rng.range(0.7, 1.3); }
    } else if (c.state === 'nibble') {
      c.x = lerp(c.x, bob.x - 26, dt * 2.4);
      c.y = lerp(c.y, this.lureY + 12, dt * 2.4);
      c.nibbleT -= dt;
      if (c.nibbleT <= 0) {
        bob.dip = 0.45;
        this.ripple(bob.x, VIEW.waterY, 26);
        this.audio.plip();
        c.nibblesLeft -= 1;
        if (c.nibblesLeft <= 0) {
          c.state = 'bite';
          this.phase = 'bite';
          c.biteWindow = c.species.rarity >= 3 ? 0.8 : 1.05;
          bob.dip = 1;
          this.splash(bob.x, VIEW.waterY, 12);
          this.audio.bite();
          this.say('BITE! Strike now — Space or click!', 1.6);
        } else {
          c.nibbleT = this.rng.range(0.8, 1.6);
          this.say('A nibble… wait for the real take.', 1.8);
        }
      }
    } else if (c.state === 'bite') {
      c.biteWindow -= dt;
      bob.dip = 1;
      if (c.biteWindow <= 0) {
        this.audio.escape();
        this.reelInEmpty('Gone — it took the bait and left a ripple.');
      }
    }
  }

  updateFight(dt, input) {
    const f = this.fight;
    const sp = f.species;
    const cap = this.gearStat('line');
    // Surge cycle: calm -> telegraph (fish flashes, arrow shows) -> run.
    f.surgeT -= dt;
    if (f.surgeState === 'calm' && f.surgeT <= 0) {
      f.surgeState = 'telegraph';
      f.surgeT = 0.55;
      f.surgeDir = this.rng.chance(0.5) ? -1 : 1;
      this.audio.plip();
    } else if (f.surgeState === 'telegraph' && f.surgeT <= 0) {
      f.surgeState = 'run';
      f.surgeT = this.rng.range(0.8, 1.4) * (0.6 + f.stamina * 0.6);
      this.splash(f.x, VIEW.waterY, 10);
    } else if (f.surgeState === 'run' && f.surgeT <= 0) {
      f.surgeState = 'calm';
      f.surgeT = this.rng.range(1.4, 2.6) * (1.3 - f.stamina * 0.5);
    }
    const running = f.surgeState === 'run';
    const leanHelp = running && input.lean === -f.surgeDir ? 0.55 : 1; // lean against the run
    const leanWrong = running && input.lean === f.surgeDir ? 1.35 : 1;

    if (input.hold) {
      const sweet = f.tension > 0.3 && f.tension < cap * 0.85;
      f.distance -= dt * 0.085 * this.gearStat('reel') * (sweet ? 1.25 : 0.8) * (running ? 0.25 : 1);
      f.tension += dt * (0.34 + sp.strength * 0.30) * leanHelp * leanWrong * (running ? 1.7 : 1);
      if (Math.random() < dt * 9) this.audio.reelClick();
    } else {
      f.tension -= dt * 0.55;
    }
    if (running) {
      f.distance += dt * 0.055 * sp.strength * (0.5 + f.stamina * 0.7);
      f.tension += dt * 0.30 * sp.strength * leanHelp * leanWrong;
    }
    f.tension = clamp(f.tension, 0, cap * 1.25);
    // Stamina drains while you keep honest pressure on.
    if (f.tension > 0.35 && f.tension < cap) f.stamina = clamp(f.stamina - dt * 0.055, 0.12, 1);
    // Snap: tension pinned past the line's cap.
    if (f.tension >= cap) {
      f.snapMeter += dt;
      if (Math.random() < dt * 4) this.audio.strain();
      if (f.snapMeter > 0.55) { this.loseFish('snap'); return; }
    } else {
      f.snapMeter = Math.max(0, f.snapMeter - dt * 1.6);
    }
    // Slack: no pressure at all and it shakes free.
    if (f.tension < 0.07) {
      f.slackT += dt;
      if (f.slackT > 2.6) { this.loseFish('escape'); return; }
    } else f.slackT = 0;

    f.distance = clamp(f.distance, 0, 1.05);
    const nearX = ANGLER.x + 150;
    f.x = lerp(nearX, Math.max(this.bobber.x, nearX + 240), clamp(f.distance, 0, 1));
    const targetY = this.depthY(sp.depth * (0.35 + f.distance * 0.65)) + Math.sin(this.time * 7 + f.phase) * 12;
    f.y = lerp(f.y, targetY, dt * 3);
    f.dir = f.surgeState === 'calm' ? -1 : f.surgeDir;
    // Trout and runners leap when close and fresh.
    if ((sp.id === 'kestrel-trout' || sp.id === 'tide-runner') && f.distance < 0.45 && f.stamina > 0.5 && this.rng.chance(dt * 0.25)) {
      f.leapT = 0.7;
      this.splash(f.x, VIEW.waterY, 16);
      this.audio.splash(false);
    }
    if (f.leapT > 0) f.leapT -= dt;
    if (f.distance <= 0.015) this.landFish();
  }

  updateAmbient(dt) {
    for (const a of this.ambient) {
      a.x += a.dir * a.speed * dt;
      if (a.x < 320) { a.x = 320; a.dir = 1; }
      if (a.x > 1250) { a.x = 1250; a.dir = -1; }
    }
    if (this.rng.chance(dt * 0.05)) this.audio.gull();
  }

  splash(x, y, n) {
    this.ripple(x, y, 34);
    for (let i = 0; i < n; i++) {
      this.drops.push({
        x, y, vx: this.rng.range(-95, 95), vy: this.rng.range(-230, -60),
        t: 0, life: this.rng.range(0.35, 0.7), r: this.rng.range(1.4, 3.4),
      });
    }
  }

  ripple(x, y, r) { this.ripples.push({ x, y, r: 6, max: r, t: 0 }); }

  updateParticles(dt) {
    for (const r of this.ripples) { r.t += dt; r.r = lerp(r.r, r.max, dt * 2.4); }
    this.ripples = this.ripples.filter((r) => r.t < 1.4);
    for (const d of this.drops) { d.t += dt; d.vy += 720 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
    this.drops = this.drops.filter((d) => d.t < d.life && d.y < VIEW.waterY + 6);
    for (const f of this.floaters) { f.t += dt; f.y -= dt * 34; }
    this.floaters = this.floaters.filter((f) => f.t < 2.6);
  }
}
