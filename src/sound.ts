/** Study sounds made on the spot with Web Audio, so there are no files to load. */
export type Sound = 'Off' | 'Rain' | 'Waves' | 'Hush';
let ctx: AudioContext | null = null, stopNow: (() => void) | null = null;
const audio = () => { ctx ??= new AudioContext(); void ctx.resume(); return ctx; };

export function play(sound: Sound) {
  stopNow?.(); stopNow = null;
  if (sound === 'Off') return;
  const c = audio(), len = c.sampleRate * 6, buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      low = (low + .02 * white) / 1.02;
      d[i] = sound === 'Rain' ? white * .22 + (Math.random() < .0006 ? white * 1.5 : 0) : low * 3.2;
    }
    for (let i = 0; i < 4000; i++) d[len - 4000 + i] = d[len - 4000 + i] * (1 - i / 4000) + d[i] * (i / 4000); // soften the loop point
  }
  const src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain(), out = c.createGain();
  src.buffer = buf; src.loop = true; src.loopStart = 4000 / c.sampleRate;
  filter.type = sound === 'Rain' ? 'bandpass' : 'lowpass'; filter.frequency.value = sound === 'Rain' ? 2400 : sound === 'Waves' ? 700 : 420; filter.Q.value = .4;
  src.connect(filter).connect(gain).connect(out).connect(c.destination);
  let lfo: OscillatorNode | undefined;
  if (sound === 'Waves') { lfo = c.createOscillator(); const depth = c.createGain(); lfo.frequency.value = .11; gain.gain.value = .55; depth.gain.value = .42; lfo.connect(depth).connect(gain.gain); lfo.start(); }
  out.gain.setValueAtTime(0, c.currentTime); out.gain.linearRampToValueAtTime(.45, c.currentTime + 1.2);
  src.start();
  stopNow = () => { out.gain.cancelScheduledValues(c.currentTime); out.gain.setTargetAtTime(0, c.currentTime, .15); src.stop(c.currentTime + 1); lfo?.stop(c.currentTime + 1); };
}

/** Unlock audio on the Start click so the bell can ring later. */
export const wake = () => { audio(); };
export function chime() {
  const c = audio();
  [523, 659, 784, 1047].forEach((f, i) => {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * .16;
    o.frequency.value = f; o.connect(g).connect(c.destination);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + 1.1);
    o.start(t); o.stop(t + 1.2);
  });
}
