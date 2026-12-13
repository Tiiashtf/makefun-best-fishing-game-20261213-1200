// Painting Kestrel Cove: sky by the hour, jetty and angler, the waterline,
// and the underwater cross-section where the fish actually are.
import { ANGLER, SKY_KEYS, VIEW } from './config.js';
import { drawFish } from './fish-art.js';

const lerp = (a, b, t) => a + (b - a) * t;

function hexLerp(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1); const b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}

export function paletteAt(hour) {
  let a = SKY_KEYS[0]; let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (hour >= SKY_KEYS[i].hour && hour <= SKY_KEYS[i + 1].hour) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  }
  const t = b.hour === a.hour ? 0 : (hour - a.hour) / (b.hour - a.hour);
  const out = {};
  for (const k of ['top', 'mid', 'low', 'sun', 'water', 'deep']) out[k] = hexLerp(a[k], b[k], t);
  return out;
}

export function drawScene(ctx, world) {
  const pal = paletteAt(world.hour);
  drawSky(ctx, world, pal);
  drawUnderwater(ctx, world, pal);
  drawJettyAndAngler(ctx, world);
  drawLineAndBobber(ctx, world);
  drawParticles(ctx, world);
  drawWaterline(ctx, world, pal);
}

function drawSky(ctx, world, pal) {
  const { w, waterY } = VIEW;
  const grad = ctx.createLinearGradient(0, 0, 0, waterY);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, waterY);

  // Sun travels the day arc; low and huge at dawn and dusk.
  const dayT = (world.hour - 6) / 13;
  const sunX = lerp(150, 1130, dayT);
  const sunY = waterY - 26 - Math.sin(dayT * Math.PI) * 190;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255,220,160,0.55)');
  glow.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  world.sunX = sunX; // the waterline glints under it

  // Clouds drifting with the clock.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 310 + world.time * (4 + i)) % 1450) - 90;
    const cy = 44 + (i % 3) * 42;
    cloud(ctx, cx, cy, 46 + (i % 3) * 16);
  }
  // Gulls.
  ctx.strokeStyle = 'rgba(30,50,66,0.75)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    const gx = 700 + i * 150 + Math.sin(world.time * 0.24 + i * 2) * 60;
    const gy = 78 + i * 30 + Math.sin(world.time * 0.9 + i) * 7;
    const flap = Math.sin(world.time * 6 + i * 2.2) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }

  // Far hills and the lighthouse point.
  ctx.fillStyle = 'rgba(52,86,104,0.55)';
  hill(ctx, [[0, waterY], [0, 238], [210, 196], [430, 244], [640, 210], [880, 252], [1080, 222], [1280, 258], [1280, waterY]]);
  ctx.fillStyle = 'rgba(36,66,86,0.8)';
  hill(ctx, [[760, waterY], [900, 236], [1060, 252], [1280, 272], [1280, waterY]]);
  drawLighthouse(ctx, 1152, waterY, world);
  // Near shore behind the jetty.
  ctx.fillStyle = '#3f6b52';
  hill(ctx, [[0, waterY], [0, 252], [130, 262], [300, 292], [360, waterY]]);
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.34, 0, 0, Math.PI * 2);
  ctx.ellipse(x - r * 0.5, y + r * 0.1, r * 0.55, r * 0.26, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.52, y + r * 0.08, r * 0.6, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
}

function hill(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

function drawLighthouse(ctx, x, waterY, world) {
  ctx.save();
  ctx.translate(x, waterY);
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(-13, 0); ctx.lineTo(-9, -86); ctx.lineTo(9, -86); ctx.lineTo(13, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c4553f';
  ctx.fillRect(-11, -62, 22, 14);
  ctx.fillRect(-10, -34, 20, 13);
  ctx.fillStyle = '#33424f';
  ctx.fillRect(-10, -98, 20, 13);
  ctx.beginPath(); ctx.moveTo(-13, -98); ctx.lineTo(0, -112); ctx.lineTo(13, -98); ctx.closePath(); ctx.fill();
  const lit = world.hour > 17.4 || world.hour < 6.8;
  ctx.fillStyle = lit ? '#ffe9a0' : '#9fc4d4';
  ctx.fillRect(-6, -95, 12, 8);
  if (lit) {
    const beam = ctx.createLinearGradient(0, -91, -260, -60);
    beam.addColorStop(0, 'rgba(255,233,160,0.4)');
    beam.addColorStop(1, 'rgba(255,233,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -95); ctx.lineTo(-280, -118); ctx.lineTo(-280, -38); ctx.lineTo(0, -86);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawUnderwater(ctx, world, pal) {
  const { w, h, waterY, floorY } = VIEW;
  const grad = ctx.createLinearGradient(0, waterY, 0, h);
  grad.addColorStop(0, pal.water);
  grad.addColorStop(1, pal.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, waterY, w, h - waterY);

  // Light shafts slanting from the sun side.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 380 + i * 165 + Math.sin(world.time * 0.3 + i * 1.7) * 22;
    const shaft = ctx.createLinearGradient(x, waterY, x + 90, floorY);
    shaft.addColorStop(0, 'rgba(255,240,190,0.13)');
    shaft.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(x, waterY); ctx.lineTo(x + 54, waterY); ctx.lineTo(x + 150, floorY); ctx.lineTo(x + 60, floorY);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Sandy floor with a drop-off toward the deep spot.
  ctx.fillStyle = '#c9b183';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, floorY - 46);
  ctx.quadraticCurveTo(420, floorY - 58, 700, floorY - 26);
  ctx.quadraticCurveTo(980, floorY + 6, 1280, floorY - 8);
  ctx.lineTo(1280, h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,96,60,0.5)';
  for (let i = 0; i < 26; i++) {
    const px = (i * 173) % 1280;
    ctx.beginPath();
    ctx.ellipse(px, floorY - 16 + ((i * 29) % 34), 9 + (i % 4) * 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSpotDressing(ctx, world);

  // Ambient fish: silhouettes in the distance, true colours nearer.
  for (const a of world.ambient) {
    const y = world.depthY(a.depth) + Math.sin(world.time * 1.6 + a.phase) * 7;
    const near = a.depth > 0.32;
    drawFish(ctx, a.species, a.x, y, a.size * (near ? 205 : 150), a.dir,
      world.time * 6 + a.phase, { silhouette: !near });
  }

  // The fish reading your bait, and the one on the line.
  const c = world.candidate;
  if (c && (world.phase === 'waiting' || world.phase === 'bite')) {
    drawFish(ctx, c.species, c.x, c.y, c.size * 310, c.dir, world.time * 7 + c.phase, {});
  }
  const f = world.fight;
  if (f && world.phase === 'fight') {
    let y = f.y;
    let tilt = 0;
    if (f.leapT > 0) { // clear of the water, twisting
      const t = 1 - f.leapT / 0.7;
      y = VIEW.waterY - Math.sin(t * Math.PI) * 95;
      tilt = (t - 0.5) * 1.5;
    }
    const flash = f.surgeState === 'telegraph' ? 0.35 + Math.sin(world.time * 18) * 0.2 : 0;
    drawFish(ctx, f.species, f.x, y, f.size * 350, f.dir, world.time * 11 + f.phase, { flash, tilt });
    if (f.surgeState === 'telegraph') drawSurgeArrow(ctx, f);
  }

  // Bubbles rising from the floor.
  ctx.fillStyle = 'rgba(220,245,255,0.5)';
  for (let i = 0; i < 22; i++) {
    const bx = 350 + ((i * 211) % 880);
    const by = floorY - ((world.time * (16 + (i % 5) * 6) + i * 67) % (floorY - waterY - 30));
    ctx.beginPath(); ctx.arc(bx + Math.sin(world.time * 2 + i) * 4, by, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
}

// Reeds, rocks and kelp tell you which spot you are fishing.
function drawSpotDressing(ctx, world) {
  const { waterY, floorY } = VIEW;
  // Rocks everywhere, bigger toward the deep.
  ctx.fillStyle = '#5d6d72';
  for (const [rx, rs] of [[430, 34], [640, 26], [900, 46], [1120, 58], [1230, 40]]) {
    ctx.beginPath();
    ctx.ellipse(rx, floorY - 12, rs, rs * 0.52, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.ellipse(rx - rs * 0.3, floorY - 12 - rs * 0.3, rs * 0.4, rs * 0.16, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d6d72';
  }
  // Reed beds at the channel (and a fringe at the shallows).
  const reedBeds = world.spotId === 'reeds' ? [520, 760, 1010] : world.spotId === 'shallows' ? [1080] : [];
  for (const baseX of reedBeds) {
    for (let i = 0; i < 9; i++) {
      const x = baseX + (i - 4) * 13;
      const sway = Math.sin(world.time * 1.3 + i * 1.4 + baseX) * 7;
      ctx.strokeStyle = i % 2 ? '#4a7d4e' : '#5d9455';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(x, floorY - 24);
      ctx.quadraticCurveTo(x + sway * 0.4, (floorY + waterY) / 2, x + sway, waterY - 34 - (i % 4) * 13);
      ctx.stroke();
      ctx.fillStyle = '#7a5a38';
      ctx.fillRect(x + sway - 2.5, waterY - 52 - (i % 4) * 13, 5, 17);
    }
  }
  // Kelp ribbons in the deep.
  if (world.spotId === 'deep') {
    for (const baseX of [560, 830, 1080]) {
      for (let i = 0; i < 4; i++) {
        const x = baseX + (i - 1.5) * 22;
        ctx.strokeStyle = 'rgba(46,110,84,0.85)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(x, floorY - 14);
        for (let s = 1; s <= 4; s++) {
          ctx.lineTo(x + Math.sin(world.time * 1.1 + s * 1.3 + i) * 17, floorY - 14 - s * 62);
        }
        ctx.stroke();
      }
    }
  }
  // Starfish and shells on the sand.
  ctx.fillStyle = '#e08a5a';
  star(ctx, 505, floorY + 4, 13);
  ctx.fillStyle = '#d96a7c';
  star(ctx, 985, floorY + 10, 10);
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad; const py = y + Math.sin(a) * rad * 0.7;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

function drawSurgeArrow(ctx, f) {
  const dir = f.surgeDir;
  const x = f.x + dir * (f.size * 210 + 34);
  const y = Math.min(f.y, VIEW.waterY + 60);
  ctx.save();
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = 'rgba(90,50,0,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + dir * 30, y);
  ctx.lineTo(x - dir * 6, y - 17);
  ctx.lineTo(x - dir * 6, y - 6);
  ctx.lineTo(x - dir * 30, y - 6);
  ctx.lineTo(x - dir * 30, y + 6);
  ctx.lineTo(x - dir * 6, y + 6);
  ctx.lineTo(x - dir * 6, y + 17);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawJettyAndAngler(ctx, world) {
  const { deckY } = ANGLER;
  // Piles down into the water.
  ctx.fillStyle = '#5d4630';
  for (const px of [46, 150, 254, 348]) ctx.fillRect(px, deckY + 8, 17, VIEW.floorY - deckY - 30);
  ctx.fillStyle = 'rgba(30,60,80,0.35)';
  for (const px of [46, 150, 254, 348]) ctx.fillRect(px, VIEW.waterY, 17, VIEW.floorY - VIEW.waterY - 38);
  // Deck planks.
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(8, deckY, 392, 15);
  ctx.fillStyle = '#75552f';
  for (let x = 8; x < 400; x += 34) ctx.fillRect(x, deckY, 3, 15);
  ctx.fillStyle = '#9c7a50';
  ctx.fillRect(8, deckY, 392, 4);
  // A creel basket and a lantern on the deck.
  drawCreel(ctx, 118, deckY, world.creel.length);
  drawLantern(ctx, 356, deckY, world);

  drawAngler(ctx, world);
}

function drawCreel(ctx, x, deckY, count) {
  ctx.save();
  ctx.translate(x, deckY);
  ctx.fillStyle = '#a87f4c';
  ctx.beginPath();
  ctx.moveTo(-30, 0); ctx.lineTo(-24, -34); ctx.lineTo(24, -34); ctx.lineTo(30, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,62,30,0.8)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 3, -i * 8.5); ctx.lineTo(30 - i * 3, -i * 8.5); ctx.stroke(); }
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, -34, 22, Math.PI, Math.PI * 2); ctx.stroke();
  // Tails poking out, one per fish (up to five shown).
  for (let i = 0; i < Math.min(count, 5); i++) {
    ctx.fillStyle = ['#c97e46', '#5d7d4a', '#8fa3c8', '#e8b64c', '#3e8ea6'][i];
    ctx.save();
    ctx.translate(-16 + i * 8, -36);
    ctx.rotate(-0.5 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-7, -15); ctx.lineTo(7, -15);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawLantern(ctx, x, deckY, world) {
  ctx.save();
  ctx.translate(x, deckY);
  ctx.fillStyle = '#4a3a28';
  ctx.fillRect(-3, -52, 6, 52);
  const lit = world.hour > 16.8 || world.hour < 7.2;
  if (lit) {
    const glow = ctx.createRadialGradient(0, -62, 2, 0, -62, 52);
    glow.addColorStop(0, 'rgba(255,214,130,0.85)');
    glow.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-54, -116, 108, 108);
  }
  ctx.fillStyle = '#33424f';
  ctx.fillRect(-10, -76, 20, 5);
  ctx.fillStyle = lit ? '#ffd982' : '#b9cdd6';
  ctx.fillRect(-8, -71, 16, 18);
  ctx.strokeStyle = '#33424f';
  ctx.lineWidth = 2;
  ctx.strokeRect(-8, -71, 16, 18);
  ctx.restore();
}

function drawAngler(ctx, world) {
  const x = ANGLER.x;
  const deckY = ANGLER.deckY;
  const lean = world.phase === 'fight' ? clamp(world.fight.tension, 0, 1) * -7 : 0;
  const bob = Math.sin(world.time * 1.8) * 1.6;
  ctx.save();
  ctx.translate(x, deckY + bob * 0.3);
  // Legs and boots.
  ctx.strokeStyle = '#3d4a5c';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-13, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -52); ctx.lineTo(17, -4); ctx.stroke();
  ctx.fillStyle = '#2c2c30';
  ctx.fillRect(-22, -7, 19, 7);
  ctx.fillRect(10, -7, 19, 7);
  // Oilskin coat.
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(-17 + lean * 0.4, -52);
  ctx.quadraticCurveTo(-20 + lean, -96, -8 + lean, -112);
  ctx.lineTo(15 + lean, -112);
  ctx.quadraticCurveTo(22 + lean, -82, 18, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,78,20,0.55)';
  ctx.fillRect(-17 + lean * 0.4, -66, 36, 6);
  // Head, sou'wester hat, beard.
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(4 + lean, -124, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a8d90';
  ctx.beginPath(); ctx.arc(9 + lean, -114, 9, 0.15, Math.PI * 0.95); ctx.fill();
  ctx.fillStyle = '#c78f2e';
  ctx.beginPath(); ctx.ellipse(3 + lean, -134, 24, 6.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3 + lean, -135, 13.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#20303c';
  ctx.beginPath(); ctx.arc(12 + lean, -126, 2.2, 0, Math.PI * 2); ctx.fill();
  // Arms to the rod grip.
  const grip = { x: 34 + lean, y: -96 + bob };
  ctx.strokeStyle = '#c78f2e';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(8 + lean, -104); ctx.lineTo(grip.x - 4, grip.y + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12 + lean, -100); ctx.lineTo(grip.x + 7, grip.y - 3); ctx.stroke();
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(grip.x + 7, grip.y - 3, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The rod itself, bending under tension.
  const tip = world.rodTip();
  const gripAbs = { x: ANGLER.x + 34 + lean, y: deckY - 96 };
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripAbs.x - 16, gripAbs.y + 13);
  const bend = world.phase === 'fight' ? clamp(world.fight.tension, 0, 1.2) * 46 : world.phase === 'charging' ? world.power * 22 : 6;
  ctx.quadraticCurveTo(
    lerp(gripAbs.x, tip.x, 0.55), lerp(gripAbs.y, tip.y, 0.55) + bend * 0.4,
    tip.x, tip.y + bend * 0.55,
  );
  ctx.stroke();
  world.rodTipDrawn = { x: tip.x, y: tip.y + bend * 0.55 };
  // Reel spool.
  ctx.fillStyle = '#b08a4f';
  ctx.beginPath(); ctx.arc(gripAbs.x + 2, gripAbs.y + 10, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(gripAbs.x + 2, gripAbs.y + 10, 8, 0, Math.PI * 2); ctx.stroke();
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function drawLineAndBobber(ctx, world) {
  const tip = world.rodTipDrawn || world.rodTip();
  const phase = world.phase;
  if (!['flying', 'waiting', 'bite', 'fight'].includes(phase)) return;
  const b = world.bobber;
  ctx.strokeStyle = 'rgba(240,248,255,0.85)';
  ctx.lineWidth = 1.6;

  if (phase === 'flying') {
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) - 26, b.x, b.y);
    ctx.stroke();
    drawBobber(ctx, b.x, b.y, 0);
    return;
  }
  if (phase === 'waiting' || phase === 'bite') {
    const bobY = VIEW.waterY + Math.sin(world.time * 2.6) * 2.5 + b.dip * 17;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, VIEW.waterY) + 34, b.x, bobY);
    ctx.stroke();
    // Leader down to the bait.
    ctx.strokeStyle = 'rgba(220,240,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(b.x, bobY);
    ctx.quadraticCurveTo(b.x + Math.sin(world.time * 1.7) * 7, (bobY + world.lureY) / 2, b.x, world.lureY);
    ctx.stroke();
    drawBobber(ctx, b.x, bobY, b.dip);
    drawBait(ctx, world, b.x, world.lureY);
    if (phase === 'bite') drawBiteMark(ctx, b.x, bobY - 58, world.time);
    return;
  }
  // Fight: a taut line from rod tip to the fish's mouth.
  const f = world.fight;
  const mouthX = f.x + f.dir * f.size * 185;
  const mouthY = f.leapT > 0 ? VIEW.waterY - Math.sin((1 - f.leapT / 0.7) * Math.PI) * 95 : f.y;
  const taut = clamp(f.tension, 0, 1);
  ctx.strokeStyle = f.tension >= world.gearStat('line') ? 'rgba(255,120,100,0.95)' : 'rgba(245,250,255,0.92)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(
    (tip.x + mouthX) / 2, lerp(Math.max(tip.y, mouthY) + 60, Math.min(tip.y, mouthY), taut),
    mouthX, mouthY,
  );
  ctx.stroke();
}

function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(x) * 0.08 + dip * 0.5);
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(0, 2, 8, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath(); ctx.arc(0, 2, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(40,40,40,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 2, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-1.6, -15, 3.2, 8);
  ctx.restore();
}

function drawBait(ctx, world, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (world.baitId === 'lure') {
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 30);
    glow.addColorStop(0, 'rgba(160,255,210,0.9)');
    glow.addColorStop(1, 'rgba(160,255,210,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b8ffd9';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 4.5, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (world.baitId === 'shrimp') {
    ctx.strokeStyle = '#f2a18c';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 7, -0.4, Math.PI * 1.25); ctx.stroke();
  } else {
    ctx.strokeStyle = '#c98a7a';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, 3);
    ctx.quadraticCurveTo(-2, -5, 3, 2);
    ctx.quadraticCurveTo(7, 7, 10, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBiteMark(ctx, x, y, time) {
  const pop = 1 + Math.sin(time * 16) * 0.14;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pop, pop);
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#7a4a00';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 27, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7a2d12';
  ctx.font = '900 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 3);
  ctx.restore();
}

function drawParticles(ctx, world) {
  ctx.strokeStyle = 'rgba(230,248,255,0.75)';
  for (const r of world.ripples) {
    ctx.lineWidth = 2;
    ctx.globalAlpha = Math.max(0, 0.8 - r.t * 0.55);
    ctx.beginPath();
    ctx.ellipse(r.x, r.y + 3, r.r, r.r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(225,246,255,0.9)';
  for (const d of world.drops) {
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 2.6);
    ctx.font = '700 25px Georgia, serif';
    ctx.fillStyle = 'rgba(20,40,56,0.75)';
    ctx.fillText(f.text, f.x + 2, f.y + 2);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawWaterline(ctx, world, pal) {
  const { w, waterY } = VIEW;
  // Sun glitter path.
  const sx = world.sunX || 800;
  ctx.fillStyle = 'rgba(255,226,160,0.5)';
  for (let i = 0; i < 30; i++) {
    const gx = sx + Math.sin(i * 12.9 + world.time * 1.4) * (26 + i * 4.5);
    const gy = waterY + 4 + i * 3.4;
    ctx.fillRect(gx - 13 + (i % 5) * 3, gy, 15 + (i % 4) * 7, 2.2);
  }
  // Wavelets along the surface.
  ctx.strokeStyle = 'rgba(235,250,255,0.8)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 16) {
    const y = waterY + Math.sin(x * 0.045 + world.time * 2.2) * 2.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,235,250,0.35)';
  ctx.beginPath();
  for (let x = 0; x <= w; x += 16) {
    const y = waterY + 13 + Math.sin(x * 0.038 + world.time * 1.7 + 2) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}
