// Interface over the water: HUD, spot signs, gauges, log and shop panels,
// title / catch / dusk cards. Buttons are laid out once here; main.js
// hit-tests clicks against the same list that gets drawn.
import { BAITS, GEAR, SPECIES, SPOTS, VIEW, speciesById, spotById } from './config.js';
import { drawFish } from './fish-art.js';

const INK = '#17303f';
const PAPER = 'rgba(250,243,224,0.96)';
const WOOD = '#7a5a38';

export function buttonsFor(world) {
  const buttons = [];
  const add = (id, x, y, w, h, label) => buttons.push({ id, x, y, w, h, label });
  add('panel-log', 952, 9, 96, 38, 'Log · L');
  add('panel-shop', 1058, 9, 104, 38, 'Shop · B');
  add('panel-help', 1172, 9, 92, 38, 'Help · H');
  SPOTS.forEach((spot, i) => add(`spot-${spot.id}`, 16 + i * 186, 646, 174, 58, spot.name));
  if (world.panel === 'shop') {
    add('sell', 742, 124, 196, 42, 'Sell the creel');
    GEAR.forEach((track, i) => add(`gear-${track.id}`, 742, 218 + i * 64, 196, 44, `Buy ${track.name}`));
    BAITS.forEach((bait, i) => add(`bait-${bait.id}`, 742, 428 + i * 58, 196, 42, `Buy ${bait.name}`));
    add('close-panel', 742, 622, 196, 40, 'Close · Esc');
  }
  if (world.panel === 'log') {
    add('sell', 742, 560, 196, 44, 'Sell the creel');
    add('close-panel', 742, 616, 196, 40, 'Close · Esc');
  }
  if (world.panel === 'help') add('close-panel', 742, 616, 196, 40, 'Close · Esc');
  return buttons;
}

export function drawUi(ctx, world) {
  drawTopBar(ctx, world);
  drawSpotSigns(ctx, world);
  drawHint(ctx, world);
  if (world.messageT > 0 && world.phase !== 'title') drawMessage(ctx, world);
  if (world.phase === 'charging') drawPowerMeter(ctx, world);
  if (world.phase === 'fight') drawFightGauges(ctx, world);
  if (world.panel) drawPanel(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'caught' && world.lastCatch) drawCatchCard(ctx, world);
  if (world.phase === 'dayend') drawDuskCard(ctx, world);
  if (world.paused) banner(ctx, 'Paused — P to resume');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panelBox(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(8,24,36,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 16);
  ctx.strokeStyle = WOOD;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(16,38,54,0.82)';
  ctx.fillRect(0, 0, VIEW.w, 56);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 25px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Dawn at Kestrel Cove', 18, 29);

  const bait = BAITS.find((b) => b.id === world.baitId);
  const items = [
    `Day ${world.day} · ${world.clockLabel()}`,
    `Coins ${world.coins}`,
    `Creel ${world.creel.length} fish · ${world.creelWorth()}c`,
    `${bait.name} ×${world.baitCounts[world.baitId]} (Q)`,
  ];
  ctx.font = '600 20px Georgia, serif';
  ctx.fillStyle = '#eaf4f8';
  let x = 322;
  for (const item of items) {
    ctx.fillText(item, x, 29);
    x += ctx.measureText(item).width + 30;
  }
  // Daylight arc: how much of the day is left.
  const t = (world.hour - 6) / 13;
  ctx.strokeStyle = 'rgba(255,233,168,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(292, 34, 15, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(292 + Math.cos(Math.PI + t * Math.PI) * 15, 34 + Math.sin(Math.PI + t * Math.PI) * 15, 4.5, 0, Math.PI * 2);
  ctx.fill();

  for (const b of buttonsFor(world).filter((btn) => btn.id.startsWith('panel-'))) {
    const active = world.panel === b.id.slice(6);
    roundRect(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fillStyle = active ? '#ffd166' : 'rgba(240,248,255,0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,168,0.65)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = active ? INK : '#ffe9a8';
    ctx.font = '700 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
  ctx.textAlign = 'left';
}

function drawSpotSigns(ctx, world) {
  for (const b of buttonsFor(world).filter((btn) => btn.id.startsWith('spot-'))) {
    const spot = spotById(b.id.slice(5));
    const active = world.spotId === spot.id;
    ctx.save();
    ctx.shadowColor = 'rgba(8,24,36,0.5)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fillStyle = active ? '#a87f4c' : 'rgba(105,76,46,0.92)';
    ctx.fill();
    ctx.restore();
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.strokeStyle = active ? '#ffd166' : 'rgba(60,40,20,0.8)';
    ctx.lineWidth = active ? 3.4 : 2;
    ctx.stroke();
    ctx.fillStyle = active ? '#fff6da' : '#e8dcc2';
    ctx.textAlign = 'center';
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText(`${spot.key} · ${spot.name}`, b.x + b.w / 2, b.y + 22);
    ctx.font = 'italic 14.5px Georgia, serif';
    ctx.fillStyle = active ? '#ffe9a8' : 'rgba(232,220,194,0.8)';
    const note = spot.id === 'shallows' ? 'easy morning fish' : spot.id === 'reeds' ? 'pike dawn · perch dusk' : 'heavy fish, long fights';
    ctx.fillText(note, b.x + b.w / 2, b.y + 44);
  }
  ctx.textAlign = 'left';
}

function hintFor(world) {
  if (world.panel) return 'Esc closes · clicks work on every button';
  switch (world.phase) {
    case 'title': return 'Click or press Space to start the day';
    case 'idle': return 'Mouse aims · HOLD Space/click to charge · release to cast · Q bait · 1/2/3 spot';
    case 'charging': return 'Release to cast — fuller power, farther water';
    case 'flying': return '…';
    case 'waiting': return 'Watch the bobber: nibbles are lies. Strike only on the BITE! (press = reel in early)';
    case 'bite': return 'BITE! Strike — Space or click!';
    case 'fight': return 'HOLD to reel · release to ease tension · ←/→ (A/D) lean against the run';
    case 'caught': return 'Space / click to fish on';
    case 'dayend': return 'Space / click for tomorrow';
    default: return '';
  }
}

function drawHint(ctx, world) {
  const text = hintFor(world);
  ctx.font = '600 19px Georgia, serif';
  const w = ctx.measureText(text).width + 36;
  const x = VIEW.w - w - 16;
  roundRect(ctx, x, 656, w, 42, 10);
  ctx.fillStyle = 'rgba(16,38,54,0.78)';
  ctx.fill();
  ctx.fillStyle = '#eaf4f8';
  ctx.textAlign = 'center';
  ctx.fillText(text, x + w / 2, 678);
  ctx.textAlign = 'left';
}

function drawMessage(ctx, world) {
  ctx.font = 'italic 600 23px Georgia, serif';
  const w = ctx.measureText(world.message).width + 44;
  const x = (VIEW.w - w) / 2;
  roundRect(ctx, x, 68, w, 44, 12);
  ctx.fillStyle = 'rgba(250,243,224,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,56,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(world.message, VIEW.w / 2, 91);
  ctx.textAlign = 'left';
}

function drawPowerMeter(ctx, world) {
  const x = 452; const y = 118; const h = 210;
  roundRect(ctx, x - 14, y - 34, 64, h + 62, 12);
  ctx.fillStyle = 'rgba(16,38,54,0.78)';
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAST', x + 18, y - 14);
  roundRect(ctx, x, y, 36, h, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  const fillH = h * world.power;
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#7fc4a8');
  grad.addColorStop(0.65, '#ffd166');
  grad.addColorStop(1, '#e86a4a');
  roundRect(ctx, x, y + h - fillH, 36, fillH, 8);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.fillStyle = '#eaf4f8';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText(`${Math.round(world.power * 100)}%`, x + 18, y + h + 20);
  ctx.textAlign = 'left';
}

function drawFightGauges(ctx, world) {
  const f = world.fight;
  const cap = world.gearStat('line');
  const x = 330; const y = 556; const w = 620;
  roundRect(ctx, x - 18, y - 44, w + 36, 108, 14);
  ctx.fillStyle = 'rgba(16,38,54,0.85)';
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'left';
  const surge = f.surgeState === 'telegraph' ? ' — it is about to RUN!' : f.surgeState === 'run' ? ' — RUNNING!' : '';
  ctx.fillText(`${f.species.name} on the line${surge}`, x, y - 20);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#eaf4f8';
  ctx.font = '600 19px Georgia, serif';
  ctx.fillText(`stamina ${Math.round(f.stamina * 100)}%`, x + w, y - 20);
  ctx.textAlign = 'left';

  // Tension bar with the sweet zone and the snap line.
  const ty = y + 2;
  roundRect(ctx, x, ty, w, 22, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  const sweetX = x + w * (0.3 / (cap * 1.25));
  const sweetW = w * ((cap * 0.85 - 0.3) / (cap * 1.25));
  ctx.fillStyle = 'rgba(127,196,168,0.55)';
  ctx.fillRect(sweetX, ty, sweetW, 22);
  const tFrac = Math.min(1, f.tension / (cap * 1.25));
  const danger = f.tension >= cap;
  roundRect(ctx, x, ty, w * tFrac, 22, 7);
  ctx.fillStyle = danger ? (Math.sin(world.time * 20) > 0 ? '#ff5a3d' : '#ffb03d') : '#ffd166';
  ctx.fill();
  const capX = x + w * (cap / (cap * 1.25));
  ctx.fillStyle = '#ff5a3d';
  ctx.fillRect(capX - 2, ty - 5, 4, 32);
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('SNAP', capX - 18, ty + 40);
  ctx.fillStyle = '#eaf4f8';
  ctx.fillText('TENSION — keep it in the green', x, ty + 40);

  // Distance bar: fish to jetty.
  const dy = y + 48;
  roundRect(ctx, x, dy, w, 14, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  roundRect(ctx, x, dy, w * (1 - Math.min(1, f.distance)), 14, 6);
  ctx.fillStyle = '#7fc4d8';
  ctx.fill();
  ctx.fillStyle = '#eaf4f8';
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText('REEL-IN', x, dy + 30);
  ctx.textAlign = 'right';
  ctx.fillText(f.slackT > 1.2 ? 'SLACK — it will shake free!' : `${Math.max(0, Math.round(f.distance * 38))} m out`, x + w, dy + 30);
  ctx.textAlign = 'left';
}

function drawPanel(ctx, world) {
  ctx.fillStyle = 'rgba(10,26,40,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panelBox(ctx, 318, 78, 644, 596);
  if (world.panel === 'log') drawLogPanel(ctx, world);
  if (world.panel === 'shop') drawShopPanel(ctx, world);
  if (world.panel === 'help') drawHelpPanel(ctx, world);
  for (const b of buttonsFor(world).filter((btn) => ['sell', 'close-panel'].includes(btn.id) || btn.id.startsWith('gear-') || btn.id.startsWith('bait-'))) {
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fillStyle = b.id === 'close-panel' ? '#e3d5b8' : '#5d9455';
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,20,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = b.id === 'close-panel' ? INK : '#ffffff';
    ctx.font = '700 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
  ctx.textAlign = 'left';
}

function drawLogPanel(ctx, world) {
  ctx.fillStyle = INK;
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText(`Catch log — day ${world.day}`, 348, 122);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = '#5a6a72';
  ctx.fillText('What the day was worth, fish by fish.', 348, 152);
  ctx.font = '600 20px Georgia, serif';
  ctx.fillStyle = INK;
  let y = 196;
  if (!world.creel.length) {
    ctx.fillStyle = '#5a6a72';
    ctx.fillText('The creel is empty — the cove is still deciding.', 348, y);
    y += 34;
  }
  for (const c of world.creel.slice(-6)) {
    const sp = speciesById(c.speciesId);
    drawFish(ctx, sp, 398, y - 6, 74, 1, world.time * 5, {});
    ctx.fillStyle = INK;
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText(c.name, 448, y);
    ctx.font = '600 18px Georgia, serif';
    ctx.fillStyle = '#42565f';
    ctx.fillText(`${c.kg} kg · ${c.cm} cm · ${c.hour} · ${c.spot}`, 448, y + 24);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8a5a14';
    ctx.font = '700 21px Georgia, serif';
    ctx.fillText(`${c.coins}c`, 706, y + 8);
    ctx.textAlign = 'left';
    y += 44;
  }
  const totalY = 628;
  ctx.strokeStyle = WOOD;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(348, totalY - 30); ctx.lineTo(716, totalY - 30); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '700 23px Georgia, serif';
  ctx.fillText(`Creel: ${world.creel.length} fish = ${world.creelWorth()} coins`, 348, totalY + 4);
  ctx.font = '600 19px Georgia, serif';
  ctx.fillStyle = '#42565f';
  ctx.fillText(`Sold today ${world.soldToday}c · purse ${world.coins}c · landed ${world.stats.landed} all-time`, 348, totalY + 34);
  // Species checklist.
  const caughtIds = new Set(world.history.map((c) => c.speciesId));
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(`Cove species found: ${caughtIds.size} / ${SPECIES.length}`, 348, 474);
  ctx.font = '600 16.5px Georgia, serif';
  SPECIES.forEach((sp, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    ctx.fillStyle = caughtIds.has(sp.id) ? '#3d7a3d' : '#9aa5a8';
    ctx.fillText(`${caughtIds.has(sp.id) ? '✓' : '·'} ${sp.name}`, 348 + col * 200, 498 + row * 20);
  });
}

function drawShopPanel(ctx, world) {
  ctx.fillStyle = INK;
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('Marta\'s tackle shop', 348, 122);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = '#5a6a72';
  ctx.fillText(`"Sell me the day." Purse: ${world.coins} coins`, 348, 152);
  ctx.fillStyle = INK;
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(`Creel: ${world.creel.length} fish worth ${world.creelWorth()} coins`, 348, 176);
  // (sell button sits right of the subtitle line)

  ctx.font = '700 23px Georgia, serif';
  ctx.fillText('Gear — each tier changes the fight', 348, 208);
  GEAR.forEach((track, i) => {
    const y = 218 + i * 64;
    const cur = track.tiers[world.gear[track.id]];
    const next = track.tiers[world.gear[track.id] + 1];
    ctx.fillStyle = INK;
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText(`${track.name}: ${cur.name}`, 348, y + 20);
    ctx.font = '600 17.5px Georgia, serif';
    ctx.fillStyle = '#42565f';
    const effect = track.id === 'rod' ? 'farther casts reach heavy fish'
      : track.id === 'reel' ? 'faster reel-in between runs' : 'more tension before the snap';
    ctx.fillText(next ? `Next: ${next.name} — ${next.price}c · ${effect}` : `Best in the shop · ${effect}`, 348, y + 44);
  });

  ctx.fillStyle = INK;
  ctx.font = '700 23px Georgia, serif';
  ctx.fillText('Bait — one per cast, Q to choose', 348, 416);
  BAITS.forEach((bait, i) => {
    const y = 428 + i * 58;
    ctx.fillStyle = INK;
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText(`${bait.name} ×${world.baitCounts[bait.id]}`, 348, y + 20);
    ctx.font = '600 17.5px Georgia, serif';
    ctx.fillStyle = '#42565f';
    ctx.fillText(`${bait.price}c each · ${bait.note}`, 348, y + 42);
  });
}

function drawHelpPanel(ctx, world) {
  ctx.fillStyle = INK;
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('How to fish Kestrel Cove', 348, 122);
  const lines = [
    ['Aim & cast', 'Mouse aims the rod. HOLD Space or mouse to charge,'],
    ['', 'release to throw. Farther casts reach heavier fish.'],
    ['Read the bite', 'A fish circles, then nibbles — the bobber dips a little.'],
    ['', 'Those are lies. Strike (Space/click) only on the BITE!'],
    ['The fight', 'HOLD to reel. Tension in the green tires the fish;'],
    ['', 'pinned past the red SNAP line, the line breaks.'],
    ['', 'A gold arrow warns of a run — lean ←/→ against it,'],
    ['', 'and ease off (release) while it runs. Slack loses fish.'],
    ['Spots & hours', '1 Shallows · 2 Reed Channel · 3 Deep Drop.'],
    ['', 'Pike feed at dawn, perch and the eel at dusk.'],
    ['Bait & shop', 'Q chooses bait: worm, shrimp, glow lure.'],
    ['', 'Sell the creel to Marta (B) and upgrade rod, reel, line.'],
    ['The day', '06:00–19:00. Every cast costs daylight.'],
    ['', 'At dusk Marta buys the creel; the log keeps the story.'],
  ];
  let y = 176;
  for (const [head, text] of lines) {
    if (head) {
      ctx.fillStyle = '#8a5a14';
      ctx.font = '700 20px Georgia, serif';
      ctx.fillText(head, 348, y);
    }
    ctx.fillStyle = INK;
    ctx.font = '600 19.5px Georgia, serif';
    ctx.fillText(text, 520, y);
    y += 31;
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10,26,40,0.34)';
  ctx.fillRect(0, 56, VIEW.w, VIEW.h - 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,40,56,0.65)';
  ctx.font = '900 84px Georgia, serif';
  ctx.fillText('Dawn at Kestrel Cove', VIEW.w / 2 + 3, 168);
  ctx.fillStyle = '#fff6da';
  ctx.fillText('Dawn at Kestrel Cove', VIEW.w / 2, 164);
  ctx.font = 'italic 600 27px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('One jetty, three spots, ten species — and a day that ends at dusk.', VIEW.w / 2, 208);
  panelBox(ctx, 340, 238, 600, 252);
  ctx.fillStyle = INK;
  ctx.font = '600 22px Georgia, serif';
  const lines = [
    'Aim with the mouse, hold to charge, release to cast.',
    'Watch the bobber: nibbles lie — strike on the BITE!',
    'Reel against the tension, lean against the runs.',
    'Fill the creel, sell the day to Marta, upgrade your gear,',
    'and mind the light: pike at dawn, the Lantern Eel at dusk.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, 288 + i * 36));
  const pulse = 0.75 + Math.sin(world.time * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#8a5a14';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillText('Click or press Space to start day 1', VIEW.w / 2, 544);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawCatchCard(ctx, world) {
  const c = world.lastCatch;
  const sp = speciesById(c.speciesId);
  panelBox(ctx, 390, 128, 500, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a5a14';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillText(sp.rarity >= 3 ? '★ A RARE CATCH ★' : 'CAUGHT!', VIEW.w / 2, 176);
  drawFish(ctx, sp, VIEW.w / 2, 262, 300, 1, world.time * 6, {});
  ctx.fillStyle = INK;
  ctx.font = '900 42px Georgia, serif';
  ctx.fillText(c.name, VIEW.w / 2, 356);
  ctx.font = '600 24px Georgia, serif';
  ctx.fillStyle = '#42565f';
  ctx.fillText(`${c.kg} kg · ${c.cm} cm · worth ${c.coins} coins`, VIEW.w / 2, 394);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText(sp.blurb, VIEW.w / 2, 428);
  ctx.font = '700 22px Georgia, serif';
  ctx.fillStyle = '#3d7a3d';
  ctx.fillText(`Creel: ${world.creel.length} fish · ${world.creelWorth()} coins of day`, VIEW.w / 2, 466);
  ctx.fillStyle = '#8a5a14';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('Space / click to fish on', VIEW.w / 2, 500);
  ctx.textAlign = 'left';
}

function drawDuskCard(ctx, world) {
  panelBox(ctx, 360, 118, 560, 440);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText(`Dusk — day ${world.day} is done`, VIEW.w / 2, 182);
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillStyle = '#5a6a72';
  ctx.fillText('Marta weighs the creel by lantern light.', VIEW.w / 2, 218);
  const worth = world.creelWorth() + world.soldToday;
  const rows = [
    ['Fish in the creel', `${world.creel.length}`],
    ['Creel worth', `${world.creelWorth()} coins`],
    ['Sold during the day', `${world.soldToday} coins`],
    ['What the day was worth', `${worth} coins`],
    ['Purse after Marta pays', `${world.coins + world.creelWorth()} coins`],
    ['Best fish so far', world.stats.bestKg ? `${world.stats.bestKg} kg` : '—'],
    ['Landed / escaped / snapped', `${world.stats.landed} / ${world.stats.escaped} / ${world.stats.snapped}`],
  ];
  let y = 272;
  for (const [label, value] of rows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#42565f';
    ctx.font = '600 22px Georgia, serif';
    ctx.fillText(label, 440, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText(value, 840, y);
    y += 38;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a5a14';
  ctx.font = '900 25px Georgia, serif';
  ctx.fillText(`Space / click — dawn of day ${world.day + 1}`, VIEW.w / 2, y + 16);
  ctx.textAlign = 'left';
}

function banner(ctx, text) {
  ctx.fillStyle = 'rgba(10,26,40,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff6da';
  ctx.font = '900 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.w / 2, VIEW.h / 2);
  ctx.textAlign = 'left';
}
