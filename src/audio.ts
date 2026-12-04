import { mulberry32 } from './kit';
import type { WeatherId } from './weather';

/* Warm organic WebAudio soundscape — all synthesized, no samples.
 * Bed: Red River breeze / drizzle (filtered noise), soft drone pad.
 * Motifs: pentatonic đàn tranh plucks, đàn bầu bends, felt-piano notes, bronze bell.
 * Events: earthy / wooden / ceramic settling tones, gentle UI hover & glide cues.
 * Levels: auto-gain steers RMS toward ~0.135, brick-wall limiter keeps peak ≤ 0.85. */

// Vietnamese ngũ cung (Bắc mode on D): D F G A C
const SCALE = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25];

export class Soundscape {
  ctx: AudioContext | null = null;
  enabled = false;
  private master!: GainNode;
  private auto!: GainNode;
  private analyser!: AnalyserNode;
  private buf!: Float32Array;
  private windGain!: GainNode;
  private rainGain!: GainNode;
  private nightGain!: GainNode;
  private padGain!: GainNode;
  private windFilter!: BiquadFilterNode;
  private musicBus!: GainNode;
  private fxBus!: GainNode;
  private reverbIn!: GainNode;
  private rng = mulberry32(808);
  private nextNote = 0;
  private nextBell = 6;
  private lastSettle = [0, 0, 0];
  private weather: WeatherId = 'autumn';
  rms = 0; peak = 0;
  private rmsSmooth = 0;

  private ensure() {
    if (this.ctx) return;
    const AC = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
    const ctx = new AC();
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.3;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -4; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.001; limiter.release.value = 0.12;
    this.master = ctx.createGain(); this.master.gain.value = 0;
    this.auto = ctx.createGain(); this.auto.gain.value = 0.85;
    const safety = ctx.createGain(); safety.gain.value = 0.9;
    this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 2048;
    this.buf = new Float32Array(this.analyser.fftSize);
    comp.connect(this.auto); this.auto.connect(limiter); limiter.connect(safety); safety.connect(this.master);
    this.master.connect(this.analyser); this.analyser.connect(ctx.destination);

    // simple convolution reverb (generated impulse) for warmth
    const conv = ctx.createConvolver();
    const len = ctx.sampleRate * 2.6;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    const r = mulberry32(3);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / len, 3.2) * 0.5;
    }
    conv.buffer = ir;
    this.reverbIn = ctx.createGain(); this.reverbIn.gain.value = 0.35;
    const wetLP = ctx.createBiquadFilter(); wetLP.type = 'lowpass'; wetLP.frequency.value = 3200;
    this.reverbIn.connect(conv); conv.connect(wetLP); wetLP.connect(comp);

    this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.9;
    this.musicBus.connect(comp); this.musicBus.connect(this.reverbIn);
    this.fxBus = ctx.createGain(); this.fxBus.gain.value = 0.8;
    this.fxBus.connect(comp); this.fxBus.connect(this.reverbIn);

    // noise source (brown-ish, soft)
    const nb = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
    const nd = nb.getChannelData(0);
    let last = 0;
    for (let i = 0; i < nd.length; i++) { const w = r() * 2 - 1; last = (last + 0.04 * w) / 1.04; nd[i] = last * 3.2; }
    const pinkBuf = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
    const pd = pinkBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < pd.length; i++) { const w = r() * 2 - 1; b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; pd[i] = (b0 + b1 + b2) * 0.8; }

    // breeze
    const wind = ctx.createBufferSource(); wind.buffer = nb; wind.loop = true;
    this.windFilter = ctx.createBiquadFilter(); this.windFilter.type = 'lowpass'; this.windFilter.frequency.value = 520; this.windFilter.Q.value = 0.6;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0.0;
    wind.connect(this.windFilter); this.windFilter.connect(this.windGain); this.windGain.connect(comp);
    wind.start();
    // drizzle on tiles: band-limited pink noise, gentle (no harsh hiss)
    const rain = ctx.createBufferSource(); rain.buffer = pinkBuf; rain.loop = true;
    const rbp = ctx.createBiquadFilter(); rbp.type = 'bandpass'; rbp.frequency.value = 1500; rbp.Q.value = 0.45;
    const rlp = ctx.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 3200;
    this.rainGain = ctx.createGain(); this.rainGain.gain.value = 0;
    rain.connect(rbp); rbp.connect(rlp); rlp.connect(this.rainGain); this.rainGain.connect(comp);
    rain.start();
    // night: low, soft insect-like shimmer replaced by airy low pad
    this.nightGain = ctx.createGain(); this.nightGain.gain.value = 0;
    const no = ctx.createOscillator(); no.type = 'sine'; no.frequency.value = 110;
    const no2 = ctx.createOscillator(); no2.type = 'sine'; no2.frequency.value = 164.8;
    no.connect(this.nightGain); no2.connect(this.nightGain); this.nightGain.connect(this.reverbIn);
    no.start(); no2.start();
    // warm drone pad (D – A)
    this.padGain = ctx.createGain(); this.padGain.gain.value = 0.0;
    const padLP = ctx.createBiquadFilter(); padLP.type = 'lowpass'; padLP.frequency.value = 700;
    for (const [f, t] of [[73.42, 'triangle'], [110, 'sine'], [146.83, 'sine'], [220.6, 'sine']] as [number, OscillatorType][]) {
      const o = ctx.createOscillator(); o.type = t; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = f < 100 ? 0.6 : 0.35;
      o.connect(g); g.connect(padLP); o.start();
    }
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lg = ctx.createGain(); lg.gain.value = 220;
    lfo.connect(lg); lg.connect(padLP.frequency); lfo.start();
    padLP.connect(this.padGain); this.padGain.connect(comp); this.padGain.connect(this.reverbIn);
    this.applyWeather(true);
  }

  async toggle(force?: boolean) {
    const on = force ?? !this.enabled;
    if (on) {
      this.ensure();
      if (this.ctx!.state !== 'running') { try { await this.ctx!.resume(); } catch { /* ignore */ } }
      this.enabled = true;
      const t = this.ctx!.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(1, t, 0.6);
      this.nextNote = t + 0.6;
      this.nextBell = t + 2.5;
    } else if (this.ctx) {
      this.enabled = false;
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(0, t, 0.25);
    }
    return this.enabled;
  }

  setWeather(w: WeatherId) { this.weather = w; this.applyWeather(false); }

  private applyWeather(instant: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, tc = instant ? 0.01 : 1.5;
    const w = this.weather;
    this.windGain.gain.setTargetAtTime(w === 'autumn' ? 0.16 : w === 'night' ? 0.09 : 0.08, t, tc);
    this.windFilter.frequency.setTargetAtTime(w === 'autumn' ? 560 : 420, t, tc);
    this.rainGain.gain.setTargetAtTime(w === 'drizzle' ? 0.34 : 0, t, tc);
    this.nightGain.gain.setTargetAtTime(w === 'night' ? 0.012 : 0, t, tc);
    this.padGain.gain.setTargetAtTime(w === 'night' ? 0.05 : 0.04, t, tc);
  }

  private env(g: GainNode, t: number, a: number, peak: number, d: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  /** đàn tranh pluck: bright partials, fast decay */
  private tranh(f: number, t: number, v = 0.12) {
    const c = this.ctx!;
    const g = c.createGain(); this.env(g, t, 0.004, v, 1.6);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(900, t + 1.2);
    for (const [k, a] of [[1, 1], [2, 0.45], [3, 0.22], [4, 0.1]]) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * k * (1 + (this.rng() - 0.5) * 0.002);
      const og = c.createGain(); og.gain.value = a;
      o.connect(og); og.connect(lp); o.start(t); o.stop(t + 1.8);
    }
    lp.connect(g); g.connect(this.musicBus);
  }

  /** đàn bầu: single string with expressive pitch bend & vibrato */
  private bau(f: number, t: number, v = 0.1) {
    const c = this.ctx!;
    const g = c.createGain(); this.env(g, t, 0.03, v, 2.6);
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o.frequency.setTargetAtTime(f * 1.06, t + 0.45, 0.18);
    o.frequency.setTargetAtTime(f, t + 1.2, 0.3);
    const vib = c.createOscillator(); vib.frequency.value = 5.2;
    const vg = c.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.008, t + 0.8);
    vib.connect(vg); vg.connect(o.frequency);
    const h = c.createOscillator(); h.type = 'triangle'; h.frequency.value = f * 2;
    const hg = c.createGain(); hg.gain.value = 0.12;
    h.connect(hg); hg.connect(g);
    o.connect(g); g.connect(this.musicBus);
    o.start(t); vib.start(t); h.start(t); o.stop(t + 2.8); vib.stop(t + 2.8); h.stop(t + 2.8);
  }

  /** felt piano: soft hammer, damped harmonics */
  private piano(f: number, t: number, v = 0.09) {
    const c = this.ctx!;
    const g = c.createGain(); this.env(g, t, 0.012, v, 2.2);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    for (const [k, a] of [[1, 1], [2, 0.3], [3, 0.08]]) {
      const o = c.createOscillator(); o.type = k === 1 ? 'triangle' : 'sine'; o.frequency.value = f * k;
      const og = c.createGain(); og.gain.value = a;
      o.connect(og); og.connect(lp); o.start(t); o.stop(t + 2.4);
    }
    lp.connect(g); g.connect(this.musicBus);
  }

  /** bronze bell (chuông đồng): inharmonic partials, long decay */
  bell(t?: number, v = 0.09) {
    if (!this.ctx || !this.enabled) return;
    const c = this.ctx; const tt = t ?? c.currentTime + 0.02;
    const f = 196;
    for (const [k, a, d] of [[1, 1, 5.5], [2.76, 0.4, 3.2], [5.4, 0.18, 2.0], [8.93, 0.08, 1.2], [0.5, 0.35, 6]]) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * k;
      const g = c.createGain(); this.env(g, tt, 0.006, v * a, d);
      o.connect(g); g.connect(this.musicBus); o.start(tt); o.stop(tt + d + 0.1);
    }
  }

  /** layer settling: 0 earth/stone thud · 1 wooden knock · 2 ceramic clink */
  settle(layer: number) {
    if (!this.ctx || !this.enabled) return;
    const c = this.ctx; const t = c.currentTime + 0.01;
    if (t - this.lastSettle[layer] < 0.14) return;
    this.lastSettle[layer] = t;
    const r = this.rng();
    if (layer === 0) {
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(110 + r * 20, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.3);
      const g = c.createGain(); this.env(g, t, 0.005, 0.12, 0.4);
      o.connect(g); g.connect(this.fxBus); o.start(t); o.stop(t + 0.5);
    } else if (layer === 1) {
      const f = [196, 220, 261.6, 293.7][Math.floor(r * 4)];
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 3; bp.Q.value = 3;
      const g = c.createGain(); this.env(g, t, 0.002, 0.14, 0.22);
      o.connect(bp); bp.connect(g); g.connect(this.fxBus); o.start(t); o.stop(t + 0.3);
      const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = f;
      const g2 = c.createGain(); this.env(g2, t, 0.002, 0.07, 0.35);
      o2.connect(g2); g2.connect(this.fxBus); o2.start(t); o2.stop(t + 0.4);
    } else {
      const f = SCALE[5 + Math.floor(r * 5)] * 2;
      for (const [k, a] of [[1, 1], [2.32, 0.3], [4.1, 0.12]]) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * k;
        const g = c.createGain(); this.env(g, t, 0.002, 0.045 * a, 0.7);
        o.connect(g); g.connect(this.fxBus); o.start(t); o.stop(t + 0.8);
      }
    }
  }

  hover() {
    if (!this.ctx || !this.enabled) return;
    const c = this.ctx; const t = c.currentTime + 0.005;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 880;
    const g = c.createGain(); this.env(g, t, 0.01, 0.035, 0.18);
    o.connect(g); g.connect(this.fxBus); o.start(t); o.stop(t + 0.25);
  }

  glide() {
    if (!this.ctx || !this.enabled) return;
    const c = this.ctx; const t = c.currentTime + 0.01;
    this.tranh(SCALE[3], t, 0.07); this.tranh(SCALE[5], t + 0.12, 0.06); this.tranh(SCALE[7], t + 0.24, 0.05);
  }

  click() {
    if (!this.ctx || !this.enabled) return;
    const c = this.ctx; const t = c.currentTime + 0.005;
    this.tranh(SCALE[4], t, 0.06);
  }

  update() {
    if (!this.ctx || !this.enabled) return;
    const c = this.ctx; const now = c.currentTime;
    // schedule motif a little ahead
    while (this.nextNote < now + 0.25) {
      const r = this.rng();
      const idx = Math.floor(this.rng() * SCALE.length);
      const f = SCALE[idx];
      if (r < 0.45) this.tranh(f, this.nextNote);
      else if (r < 0.7) this.piano(f, this.nextNote);
      else this.bau(SCALE[Math.min(idx, 6)], this.nextNote);
      if (this.rng() < 0.25) this.tranh(SCALE[(idx + 2) % SCALE.length], this.nextNote + 0.22, 0.07);
      this.nextNote += 1.1 + this.rng() * 1.6;
    }
    if (now > this.nextBell) { this.bell(this.nextBell, 0.07); this.nextBell = now + 16 + this.rng() * 10; }
    // metering & auto-gain toward RMS ≈ 0.135
    this.analyser.getFloatTimeDomainData(this.buf as Float32Array<ArrayBuffer>);
    let s = 0, p = 0;
    for (let i = 0; i < this.buf.length; i++) { const v = this.buf[i]; s += v * v; const a = Math.abs(v); if (a > p) p = a; }
    const rms = Math.sqrt(s / this.buf.length);
    this.rmsSmooth = this.rmsSmooth * 0.95 + rms * 0.05;
    this.rms = this.rmsSmooth; this.peak = Math.max(this.peak * 0.995, p);
    if (this.rmsSmooth > 0.01) {
      const ratio = 0.135 / this.rmsSmooth;
      const g = this.auto.gain.value * Math.pow(ratio, 0.03);
      this.auto.gain.setValueAtTime(Math.min(3.0, Math.max(0.25, g)), now);
    }
  }
}
