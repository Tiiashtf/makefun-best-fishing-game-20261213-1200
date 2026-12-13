// Dawn at Kestrel Cove — entry point. Wires input, world, render and UI,
// runs the frame loop, and exposes window.game for play-tests.
import { CoveAudio } from './audio.js';
import { SPOTS, VIEW } from './config.js';
import { Input } from './input.js';
import { makeRandom, seedFromUrl } from './random.js';
import { drawScene } from './render.js';
import { applyShot } from './shots.js';
import { buttonsFor, drawUi } from './ui.js';
import { World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const audio = new CoveAudio();
const world = new World(makeRandom(seedFromUrl()), audio);

const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(world, shot);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.width = Math.round(VIEW.w * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(VIEW.h * scale * (window.devicePixelRatio || 1));
  canvas.style.width = `${VIEW.w * scale}px`;
  canvas.style.height = `${VIEW.h * scale}px`;
  canvas.style.left = `${(window.innerWidth - VIEW.w * scale) / 2}px`;
  canvas.style.top = `${(window.innerHeight - VIEW.h * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function pressButton(id) {
  if (id.startsWith('panel-')) world.togglePanel(id.slice(6));
  else if (id === 'close-panel') { world.panel = null; audio.uiClick(); }
  else if (id.startsWith('spot-')) world.setSpot(id.slice(5));
  else if (id === 'sell') world.sellCreel();
  else if (id.startsWith('gear-')) world.buyGear(id.slice(5));
  else if (id.startsWith('bait-')) world.buyBait(id.slice(5));
}

const input = new Input(canvas, VIEW, {
  press(x, y, kind) {
    audio.wake();
    if (kind === 'mouse') {
      const hit = buttonsFor(world).find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      if (hit) { pressButton(hit.id); return; }
    }
    if (world.panel) return;
    if (['title', 'caught', 'dayend', 'waiting', 'bite'].includes(world.phase)) world.pressAction();
    else if (world.phase === 'idle') world.beginCharge();
  },
  release() {
    if (world.phase === 'charging') world.releaseCast();
  },
  key(code) {
    audio.wake();
    if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
      world.setSpot(SPOTS[Number(code.slice(-1)) - 1].id);
    } else if (code === 'KeyQ') world.cycleBait();
    else if (code === 'KeyL' || code === 'Tab') world.togglePanel('log');
    else if (code === 'KeyB') world.togglePanel('shop');
    else if (code === 'KeyH') world.togglePanel('help');
    else if (code === 'Escape') { world.panel = null; }
    else if (code === 'KeyM') world.say(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
    else if (code === 'KeyP') { world.paused = !world.paused; }
    else if (code === 'KeyR' && world.phase === 'idle') {
      world.hour = Math.max(world.hour, 19);
      world.checkDayEnd();
    } else if (code === 'Enter') world.pressAction();
  },
});

let last = performance.now();
let announced = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  world.update(dt, input.snapshot());
  ctx.setTransform(canvas.width / VIEW.w, 0, 0, canvas.height / VIEW.h, 0, 0);
  drawScene(ctx, world);
  drawUi(ctx, world);
  const line = `${world.phase} ${world.clockLabel()} creel ${world.creel.length}`;
  if (line !== announced) { announced = line; status.textContent = line; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// For play-tests and screenshot rigs: the live game, honestly exposed.
window.game = {
  world, audio,
  get state() { return world.phase; },
  update: (dt) => world.update(dt, input.snapshot()),
};
