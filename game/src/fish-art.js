// Drawing every species of Kestrel Cove from its config colours and pattern.
// One painter, ten fish: body plan changes (eel, catfish, pike, bream...),
// then the pattern marks that make each species read at a glance.

function bodyPath(ctx, len, tall, eel) {
  const h = len * tall;
  ctx.beginPath();
  if (eel) {
    ctx.moveTo(-len / 2, 0);
    ctx.bezierCurveTo(-len * 0.2, -h * 0.55, len * 0.25, -h * 0.5, len / 2, -h * 0.08);
    ctx.bezierCurveTo(len * 0.25, h * 0.42, -len * 0.2, h * 0.5, -len / 2, 0);
  } else {
    ctx.moveTo(-len / 2, 0);
    ctx.bezierCurveTo(-len * 0.18, -h * 0.62, len * 0.28, -h * 0.55, len / 2, -h * 0.05);
    ctx.bezierCurveTo(len * 0.3, h * 0.5, -len * 0.16, h * 0.58, -len / 2, 0);
  }
  ctx.closePath();
}

const BODY_PLAN = {
  'glass-minnow': { tall: 0.30 }, 'copper-dace': { tall: 0.36 }, 'sunspot-bream': { tall: 0.62 },
  'reed-pike': { tall: 0.24 }, 'moon-perch': { tall: 0.46 }, 'emberfin': { tall: 0.42 },
  'velvet-catfish': { tall: 0.34 }, 'tide-runner': { tall: 0.30 }, 'kestrel-trout': { tall: 0.36 },
  'lantern-eel': { tall: 0.20, eel: true },
};

export function drawFish(ctx, sp, x, y, len, dir, phase, opts = {}) {
  const plan = BODY_PLAN[sp.id] || { tall: 0.36 };
  const h = len * plan.tall;
  const wag = Math.sin(phase) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(wag * 0.35 + (opts.tilt || 0));

  const body = opts.silhouette ? 'rgba(16,44,62,0.55)' : sp.body;
  const belly = opts.silhouette ? 'rgba(16,44,62,0.35)' : sp.belly;
  const fin = opts.silhouette ? 'rgba(16,44,62,0.5)' : sp.fin;

  // Tail fin, wagging with the swim phase.
  ctx.save();
  ctx.translate(-len / 2 + 2, 0);
  ctx.rotate(wag);
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-len * 0.24, -h * 0.52);
  ctx.quadraticCurveTo(-len * 0.15, 0, -len * 0.24, h * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.05, -h * 0.85, len * 0.24, -h * 0.4);
  ctx.quadraticCurveTo(len * 0.05, -h * 0.3, -len * 0.12, -h * 0.42);
  ctx.fill();

  // Body with a belly gradient.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  bodyPath(ctx, len, plan.tall, plan.eel);
  ctx.fillStyle = grad;
  ctx.fill();
  if (!opts.silhouette) {
    ctx.strokeStyle = 'rgba(10,30,44,0.35)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    ctx.stroke();
  }

  if (!opts.silhouette) drawPattern(ctx, sp, len, h, plan);

  // Pectoral fin.
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(len * 0.16, h * 0.14);
  ctx.rotate(0.5 + wag * 0.7);
  ctx.beginPath();
  ctx.ellipse(0, len * 0.07, len * 0.05, len * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gill curve and eye (the eye is what makes it alive in a screenshot).
  if (!opts.silhouette) {
    ctx.strokeStyle = 'rgba(10,30,44,0.4)';
    ctx.lineWidth = Math.max(1, len * 0.014);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10222e';
    ctx.beginPath();
    ctx.arc(len * 0.38, -h * 0.14, Math.max(1.6, len * 0.035), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(len * 0.39, -h * 0.17, Math.max(0.7, len * 0.014), 0, Math.PI * 2);
    ctx.fill();
  }

  if (opts.flash) {
    bodyPath(ctx, len, plan.tall, plan.eel);
    ctx.fillStyle = `rgba(255,240,190,${opts.flash})`;
    ctx.fill();
  }
  ctx.restore();
}

function drawPattern(ctx, sp, len, h, plan) {
  ctx.save();
  bodyPath(ctx, len, plan.tall, plan.eel);
  ctx.clip();
  const ink = 'rgba(12,34,48,0.45)';
  switch (sp.pattern) {
    case 'spots': // sunspot bream: one bold sun-spot and speckles
      ctx.fillStyle = 'rgba(160,90,20,0.75)';
      ctx.beginPath(); ctx.arc(len * 0.02, -h * 0.05, h * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ink;
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.38 + i * len * 0.09, Math.sin(i * 2.4) * h * 0.28, len * 0.016, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'stripes': // reed pike: pale reed-slashes
      ctx.strokeStyle = 'rgba(230,238,190,0.8)';
      ctx.lineWidth = len * 0.03;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(-len * 0.4 + i * len * 0.15, -h * 0.5);
        ctx.lineTo(-len * 0.34 + i * len * 0.15, h * 0.5);
        ctx.stroke();
      }
      break;
    case 'bars': // moon perch: dusk bars
      ctx.fillStyle = 'rgba(40,56,96,0.55)';
      for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.34 + i * len * 0.19, -h * 0.6, len * 0.07, h * 1.2);
      break;
    case 'flame': // emberfin: flame tongues from the tail
      ctx.fillStyle = 'rgba(255,170,60,0.85)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        const bx = -len * 0.46 + i * len * 0.16;
        ctx.moveTo(bx, h * 0.4);
        ctx.quadraticCurveTo(bx + len * 0.1, -h * 0.1, bx + len * 0.03, -h * (0.34 + (i % 2) * 0.16));
        ctx.quadraticCurveTo(bx - len * 0.05, 0, bx, h * 0.4);
        ctx.fill();
      }
      break;
    case 'stripe': // tide runner: one racing stripe
      ctx.fillStyle = 'rgba(240,255,255,0.85)';
      ctx.fillRect(-len / 2, -h * 0.1, len, h * 0.2);
      ctx.fillStyle = 'rgba(20,80,110,0.7)';
      ctx.fillRect(-len / 2, h * 0.1, len, h * 0.09);
      break;
    case 'speckle': // kestrel trout: river speckles and a rose band
      ctx.fillStyle = 'rgba(196,106,74,0.5)';
      ctx.fillRect(-len / 2, -h * 0.08, len, h * 0.22);
      ctx.fillStyle = ink;
      for (let i = 0; i < 26; i++) {
        const px = -len * 0.44 + ((i * 37) % 88) / 100 * len;
        const py = Math.sin(i * 5.1) * h * 0.36;
        ctx.beginPath(); ctx.arc(px, py, len * 0.013, 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 'scales': // copper dace: scale arcs
      ctx.strokeStyle = 'rgba(120,64,28,0.5)';
      ctx.lineWidth = Math.max(1, len * 0.012);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.36 + i * len * 0.12 + (r % 2) * len * 0.05, -h * 0.28 + r * h * 0.28, len * 0.055, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
      break;
    case 'glow': { // lantern eel: lit tail lantern
      const g = ctx.createRadialGradient(-len * 0.44, 0, 1, -len * 0.44, 0, len * 0.22);
      g.addColorStop(0, 'rgba(190,255,220,0.95)');
      g.addColorStop(1, 'rgba(120,255,200,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(-len * 0.44, 0, len * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(170,255,215,0.9)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.arc(-len * 0.3 + i * len * 0.15, h * 0.18, len * 0.018, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    default: break; // plain (glass minnow) and whiskers drawn outside the clip
  }
  ctx.restore();

  if (sp.pattern === 'whiskers') { // velvet catfish barbels
    ctx.strokeStyle = 'rgba(230,228,245,0.9)';
    ctx.lineWidth = Math.max(1.2, len * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, s * h * 0.08);
      ctx.quadraticCurveTo(len * 0.62, s * h * 0.3, len * 0.58, s * h * 0.62);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(len * 0.44, s * h * 0.16);
      ctx.quadraticCurveTo(len * 0.56, s * h * 0.42, len * 0.5, s * h * 0.7);
      ctx.stroke();
    }
  }
}
