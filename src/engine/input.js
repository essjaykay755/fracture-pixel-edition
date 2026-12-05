// Unified keyboard + mouse input manager with edge-triggered press tracking,
// jump/attack buffering support, and clean key remapping.

export const DEFAULT_BINDINGS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  jump: ['Space', 'KeyZ', 'KeyW', 'ArrowUp'],
  attack: ['KeyJ', 'KeyX', 'Mouse0'],
  shift: ['ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyK'],
  echo: ['KeyE', 'Tab', 'KeyI'],
  dash: ['KeyL', 'KeyC', 'Mouse2'],
  anchor: ['KeyR', 'KeyU'],
  convergence: ['KeyF', 'KeyO'],
  interact: ['KeyE', 'KeyW', 'ArrowUp', 'Enter'],
  map: ['KeyM'],
  pause: ['Escape', 'KeyP'],
  debug: ['F9'],
};

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.bindings = {};
    for (const [k, v] of Object.entries(DEFAULT_BINDINGS)) {
      this.bindings[k] = [...v];
    }
    this.downCodes = new Set();
    this.prevActions = new Set();
    this.currActions = new Set();
    this.pressedActions = new Set();
    this.releasedActions = new Set();
    this.mouseX = 320;
    this.mouseY = 180;
    this.anyKeyJustPressed = false;
    this.lastPressedCode = null;
    this._pendingCodes = new Set();
    this._onFirstGesture = [];

    this._bindEvents();
  }

  onFirstGesture(fn) {
    this._onFirstGesture.push(fn);
  }

  _fireFirstGesture() {
    if (this._onFirstGesture.length === 0) return;
    const fns = this._onFirstGesture.splice(0);
    for (const fn of fns) {
      try { fn(); } catch (_) { /* ignore */ }
    }
  }

  _normalizeKeyCode(e) {
    if (e.code && e.code !== 'Unidentified') return e.code;
    const k = e.key || '';
    if (k.length === 1 && /[a-zA-Z]/.test(k)) return 'Key' + k.toUpperCase();
    if (k.length === 1 && /[0-9]/.test(k)) return 'Digit' + k;
    if (k === ' ') return 'Space';
    return k;
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      this._fireFirstGesture();
      const code = this._normalizeKeyCode(e);
      const prevent = [
        'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'Tab', 'F9'
      ];
      if (prevent.includes(code)) e.preventDefault();
      if (!this.downCodes.has(code)) {
        this._pendingCodes.add(code);
        this.anyKeyJustPressed = true;
        this.lastPressedCode = code;
      }
      this.downCodes.add(code);
    });

    window.addEventListener('keyup', (e) => {
      const code = this._normalizeKeyCode(e);
      this.downCodes.delete(code);
    });

    window.addEventListener('blur', () => {
      this.downCodes.clear();
    });

    if (this.canvas) {
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      this.canvas.addEventListener('mousedown', (e) => {
        this._fireFirstGesture();
        const code = `Mouse${e.button}`;
        if (!this.downCodes.has(code)) {
          this._pendingCodes.add(code);
          this.anyKeyJustPressed = true;
        }
        this.downCodes.add(code);
        this._updateMouse(e);
      });
      window.addEventListener('mouseup', (e) => {
        this.downCodes.delete(`Mouse${e.button}`);
      });
      window.addEventListener('mousemove', (e) => this._updateMouse(e));
    }
  }

  _updateMouse(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.mouseX = ((e.clientX - rect.left) / rect.width) * 640;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * 360;
    }
  }

  // Called once per fixed simulation step
  poll() {
    this.prevActions = new Set(this.currActions);
    this.currActions.clear();
    this.pressedActions.clear();
    this.releasedActions.clear();

    for (const [action, codes] of Object.entries(this.bindings)) {
      let active = false;
      let freshlyPressed = false;
      for (const c of codes) {
        if (this.downCodes.has(c)) active = true;
        if (this._pendingCodes.has(c)) freshlyPressed = true;
      }
      if (active) this.currActions.add(action);
      if (freshlyPressed || (active && !this.prevActions.has(action))) {
        this.pressedActions.add(action);
      }
      if (!active && this.prevActions.has(action)) {
        this.releasedActions.add(action);
      }
    }
    this._pendingCodes.clear();
  }

  clearTransient() {
    this.anyKeyJustPressed = false;
    this.lastPressedCode = null;
  }

  isDown(action) {
    return this.currActions.has(action);
  }

  wasPressed(action) {
    return this.pressedActions.has(action);
  }

  wasReleased(action) {
    return this.releasedActions.has(action);
  }

  rebind(action, primaryCode) {
    if (!this.bindings[action]) return;
    const filtered = this.bindings[action].filter((c) => c !== primaryCode);
    this.bindings[action] = [primaryCode, ...filtered];
  }

  // Programmatic injection for automated tests
  injectKey(code, isDown) {
    if (isDown) {
      if (!this.downCodes.has(code)) this._pendingCodes.add(code);
      this.downCodes.add(code);
    } else {
      this.downCodes.delete(code);
    }
  }
}
