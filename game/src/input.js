// Keyboard and mouse, translated into intentions the world understands.
// Hold = Space or mouse button; lean = A/D or arrow keys; aim = mouse.
export class Input {
  constructor(canvas, view, handlers) {
    this.aimX = 900;
    this.aimY = 180;
    this.holdKey = false;
    this.holdMouse = false;
    this.keys = new Set();
    this.handlers = handlers;

    const toView = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) / rect.width * view.w,
        y: (event.clientY - rect.top) / rect.height * view.h,
      };
    };

    canvas.addEventListener('pointermove', (event) => {
      const p = toView(event);
      this.aimX = p.x; this.aimY = p.y;
    });
    canvas.addEventListener('pointerdown', (event) => {
      const p = toView(event);
      this.aimX = p.x; this.aimY = p.y;
      this.holdMouse = true;
      handlers.press(p.x, p.y, 'mouse');
    });
    window.addEventListener('pointerup', () => {
      if (this.holdMouse) handlers.release('mouse');
      this.holdMouse = false;
    });

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      if (event.code === 'Space') {
        event.preventDefault();
        this.holdKey = true;
        handlers.press(this.aimX, this.aimY, 'key');
      } else {
        handlers.key(event.code);
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
      if (event.code === 'Space') {
        this.holdKey = false;
        handlers.release('key');
      }
    });
  }

  get hold() { return this.holdKey || this.holdMouse; }

  get lean() {
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  snapshot() {
    return { aimX: this.aimX, aimY: this.aimY, hold: this.hold, lean: this.lean };
  }
}
