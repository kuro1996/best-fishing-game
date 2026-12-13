// Input: mouse, touch and keyboard, all mapped into the fixed 1280x720
// logical field. The game reads this each frame; nothing here touches the
// world directly, so the same intents drive the headless autopilot.
import { FIELD } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouse = { x: FIELD.width / 2, y: 300, inside: false };
    /** True while the pointer or Space is held down (reeling). */
    this.held = false;
    /** Edge-triggered intents, consumed once per frame by the game. */
    this.pressed = false; // pointer down / Space down
    this.released = false; // pointer up / Space up
    this.keys = new Set();
    this._bind();
  }

  _toLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * FIELD.width,
      y: ((clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  _bind() {
    const canvas = this.canvas;
    canvas.addEventListener('pointermove', (event) => {
      const p = this._toLogical(event.clientX, event.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.inside = true;
    });
    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      const p = this._toLogical(event.clientX, event.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.inside = true;
      this.held = true;
      this.pressed = true;
    });
    const up = () => {
      if (this.held) this.released = true;
      this.held = false;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', () => { this.mouse.inside = false; });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      if (event.code === 'Space') {
        event.preventDefault();
        this.held = true;
        this.pressed = true;
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
      if (event.code === 'Space') {
        if (this.held) this.released = true;
        this.held = false;
      }
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.held = false;
    });
  }

  /** Was `code` pressed since the last frame? Consumes it. */
  key(code) {
    if (!this.keys.has(code)) return false;
    this.keys.delete(code);
    return true;
  }

  /** Any of these keys pressed since the last frame? */
  anyKey(codes) {
    for (const code of codes) if (this.key(code)) return true;
    return false;
  }

  /** Consume the edge-triggered intents after the game has read them. */
  endFrame() {
    this.pressed = false;
    this.released = false;
  }
}
