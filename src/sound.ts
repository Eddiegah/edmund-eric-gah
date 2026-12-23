/** A Shepard tone: a chord that seems to fall forever as you zoom out, and rise forever as you zoom in. */
export class Drone {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private voices: { o: OscillatorNode; g: GainNode; n: number }[] = [];
  private on = false;

  toggle() {
    this.on = !this.on;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.out = this.ctx.createGain(); this.out.gain.value = 0;
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1100;
      this.out.connect(lp).connect(this.ctx.destination);
      for (let n = 0; n < 14; n++) { // seven octaves, each with a fifth
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = n % 2 ? "sine" : "triangle"; g.gain.value = 0; o.connect(g).connect(this.out); o.start();
        this.voices.push({ o, g, n });
      }
    }
    void this.ctx.resume();
    this.out.gain.setTargetAtTime(this.on ? 0.16 : 0, this.ctx.currentTime, 0.4);
    return this.on;
  }

  set(p: number) {
    if (!this.ctx || !this.on) return;
    const now = this.ctx.currentTime;
    for (const { o, g, n } of this.voices) {
      const oct = ((((n >> 1) - p * 0.5) % 7) + 7) % 7;
      o.frequency.setTargetAtTime(32.7 * 2 ** oct * (n % 2 ? 1.5 : 1), now, 0.03);
      g.gain.setTargetAtTime(Math.exp(-(((oct - 2.6) / 1.35) ** 2)) * (n % 2 ? 0.3 : 0.5), now, 0.05);
    }
  }
}
