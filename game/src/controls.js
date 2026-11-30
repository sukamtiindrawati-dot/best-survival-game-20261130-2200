// Campfire Survival — keyboard and mouse input: one place that turns keys
// and clicks into the movement vector and the actions the world understands.
export class CampfireInput {
  constructor(canvas, hooks) {
    this.pressed = new Set();
    this.hooks = hooks;
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      if (event.repeat) return;
      this.pressed.add(event.code);
      this.handleKey(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.pressed.delete(event.code);
    });
    window.addEventListener('blur', () => this.pressed.clear());
    canvas.addEventListener('mousedown', (event) => {
      if (event.button !== 0) return;
      this.hooks.onClick(event.clientX, event.clientY);
    });
  }

  handleKey(code) {
    const h = this.hooks;
    if (code === 'Enter' || code === 'Space') h.onConfirm();
    if (code === 'KeyE') h.onGather();
    if (code === 'KeyF') h.onFeedFire();
    if (code === 'KeyQ') h.onEat();
    if (code === 'KeyC') h.onCook();
    if (code === 'Digit1') h.onCraft('torch');
    if (code === 'Digit2') h.onCraft('spear');
    if (code === 'Digit3') h.onCraft('shelter');
    if (code === 'KeyR') h.onRestart();
    if (code === 'KeyP') h.onPause();
    if (code === 'KeyM') h.onMute();
  }

  moveDirection() {
    let x = 0;
    let y = 0;
    if (this.pressed.has('KeyA') || this.pressed.has('ArrowLeft')) x -= 1;
    if (this.pressed.has('KeyD') || this.pressed.has('ArrowRight')) x += 1;
    if (this.pressed.has('KeyW') || this.pressed.has('ArrowUp')) y -= 1;
    if (this.pressed.has('KeyS') || this.pressed.has('ArrowDown')) y += 1;
    return { x, y };
  }
}
