// Unified input: keyboard + mouse for PC, touch joystick and buttons for Android.
// Produces one state object per frame. Edge-triggered actions are cleared after each read.

export class Input {
  constructor(root = window) {
    this.keys = new Set();
    this.pressed = new Set();
    this.held = new Set();
    this.joy = { x: 0, y: 0, active: false };
    this.camDX = 0;
    this.camDY = 0;
    this.zoom = 0;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.joystickId = null;
    this.root = root;
    this.bind();
  }

  bind() {
    const r = this.root;
    r.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      const edge = EDGE_KEYS[e.code];
      if (edge) this.pressed.add(edge);
      if (HOLD_KEYS[e.code]) this.held.add(HOLD_KEYS[e.code]);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    });
    r.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (HOLD_KEYS[e.code]) this.held.delete(HOLD_KEYS[e.code]);
    });
    r.addEventListener('blur', () => { this.keys.clear(); this.held.clear(); });

    r.addEventListener('pointerdown', (e) => {
      if (e.target.closest && e.target.closest('[data-act], #joystick, .ui-modal, button, input, select')) return;
      if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.4) return; // joystick half
      this.dragging = true;
      this.lastX = e.clientX; this.lastY = e.clientY;
    });
    r.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.camDX += e.clientX - this.lastX;
      this.camDY += e.clientY - this.lastY;
      this.lastX = e.clientX; this.lastY = e.clientY;
    });
    const end = () => { this.dragging = false; };
    r.addEventListener('pointerup', end);
    r.addEventListener('pointercancel', end);
    r.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY); }, { passive: true });

    // Touch joystick.
    const joy = document.getElementById('joystick');
    const knob = document.getElementById('joystick-knob');
    if (joy && knob) {
      const setKnob = (dx, dy) => {
        const max = joy.clientWidth * 0.35;
        const len = Math.hypot(dx, dy);
        const k = len > max ? max / len : 1;
        knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      };
      joy.addEventListener('pointerdown', (e) => {
        this.joystickId = e.pointerId;
        joy.setPointerCapture(e.pointerId);
        this.joy.active = true;
        this.updateJoy(e, joy, setKnob);
      });
      joy.addEventListener('pointermove', (e) => { if (e.pointerId === this.joystickId) this.updateJoy(e, joy, setKnob); });
      const stop = (e) => {
        if (e.pointerId !== this.joystickId) return;
        this.joystickId = null;
        this.joy = { x: 0, y: 0, active: false };
        knob.style.transform = 'translate(0px, 0px)';
      };
      joy.addEventListener('pointerup', stop);
      joy.addEventListener('pointercancel', stop);
    }

    // On-screen action buttons (data-act="interact|jump|run|horn|handbrake|camera|map|pause").
    document.querySelectorAll('[data-act]').forEach((el) => {
      const act = el.dataset.act;
      const hold = act === 'run' || act === 'handbrake';
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (hold) this.held.add(act); else this.pressed.add(act);
      });
      const up = () => { if (hold) this.held.delete(act); };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    });
  }

  updateJoy(e, joy, setKnob) {
    const rect = joy.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const max = rect.width * 0.35;
    const len = Math.hypot(dx, dy);
    const k = len > max ? max / len : 1;
    this.joy = { x: (dx * k) / max, y: (-dy * k) / max, active: true };
    setKnob(dx, dy);
  }

  /** Current input snapshot. Clears camera deltas and one-shot actions. */
  read() {
    let mx = 0, my = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my -= 1;
    if (this.joy.active) { mx = this.joy.x; my = this.joy.y; }
    mx = Math.max(-1, Math.min(1, mx));
    my = Math.max(-1, Math.min(1, my));
    const snap = {
      move: { x: mx, y: my },
      run: this.held.has('run') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      handbrake: this.held.has('handbrake') || this.keys.has('Space'),
      jump: this.pressed.has('jump'),
      interact: this.pressed.has('interact'),
      horn: this.pressed.has('horn'),
      camera: this.pressed.has('camera'),
      map: this.pressed.has('map'),
      pause: this.pressed.has('pause'),
      camDX: this.camDX, camDY: this.camDY, zoom: this.zoom,
    };
    this.pressed.clear();
    this.camDX = 0; this.camDY = 0; this.zoom = 0;
    return snap;
  }
}

const EDGE_KEYS = {
  KeyE: 'interact', Space: 'jump', KeyH: 'horn', KeyC: 'camera', KeyM: 'map', Escape: 'pause', KeyP: 'pause',
};
const HOLD_KEYS = { ShiftLeft: 'run', ShiftRight: 'run' };
