// Campfire Survival — tiny synthesised sounds (WebAudio oscillators, no
// audio files): a chop, a pickup blip, a wolf growl, a hurt thud and the
// little dawn fanfare when rescue arrives. Silent until the first gesture.
export class CampfireAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx === null) {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContextClass();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx !== null && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freq, seconds, type = 'sine', volume = 0.12, slideTo = null) {
    if (this.ctx === null || this.muted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, this.ctx.currentTime + seconds);
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + seconds);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + seconds);
  }

  gather() {
    this.blip(320, 0.09, 'triangle', 0.14, 180);
  }

  pickup() {
    this.blip(660, 0.1, 'sine', 0.12, 990);
  }

  hurt() {
    this.blip(140, 0.22, 'sawtooth', 0.14, 70);
  }

  wolfDown() {
    this.blip(220, 0.25, 'square', 0.1, 90);
    this.blip(440, 0.18, 'triangle', 0.1, 660);
  }

  growl() {
    this.blip(90, 0.4, 'sawtooth', 0.08, 55);
  }

  win() {
    [523, 659, 784, 1047].forEach((freq, i) => {
      window.setTimeout(() => this.blip(freq, 0.28, 'triangle', 0.12), i * 140);
    });
  }

  lose() {
    [330, 262, 196].forEach((freq, i) => {
      window.setTimeout(() => this.blip(freq, 0.35, 'triangle', 0.1), i * 180);
    });
  }
}
