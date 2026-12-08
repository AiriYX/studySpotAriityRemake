import { readJson, writeJson } from './storage';

/** Study sounds made on the spot with Web Audio, so there are no files to download. */
export const SOUNDS = ['Off', 'Rain', 'Waves', 'Hush'] as const;
export type Sound = (typeof SOUNDS)[number];

const LOOP_SECONDS = 6;
const FADE_SAMPLES = 4000;
const VOLUME = 0.45;
const VOLUME_KEY = 'studyspot-sound-volume';

const FILTERS: Record<Exclude<Sound, 'Off'>, { type: BiquadFilterType; frequency: number }> = {
  Rain: { type: 'bandpass', frequency: 2400 },
  Waves: { type: 'lowpass', frequency: 700 },
  Hush: { type: 'lowpass', frequency: 420 },
};

let context: AudioContext | null = null;
/** Every background sound passes through this, so one control sets the volume for all. */
let master: GainNode | null = null;
let level = savedVolume();
let stopCurrent: (() => void) | null = null;

function savedVolume() {
  const saved = readJson<number>(localStorage, VOLUME_KEY);
  return typeof saved === 'number' && saved >= 0 && saved <= 1 ? saved : 1;
}

/** The background sound volume, from 0 (silent) to 1 (full). */
export const getSoundVolume = () => level;

/** Sets the background sound volume, and remembers it. The chime isn't affected. */
export function setSoundVolume(next: number) {
  level = Math.min(1, Math.max(0, next));
  writeJson(localStorage, VOLUME_KEY, level);
  if (context && master) master.gain.setTargetAtTime(level, context.currentTime, 0.03);
}

/** Browsers only allow sound after a click, so call this from one. */
export function unlockAudio() {
  context ??= new AudioContext();
  if (!master) {
    master = context.createGain();
    master.gain.value = level;
    master.connect(context.destination);
  }
  void context.resume();
  return context;
}

export function playSound(sound: Sound) {
  stopCurrent?.();
  stopCurrent = null;
  if (sound === 'Off') return;

  const audio = unlockAudio();
  const output: AudioNode = master ?? audio.destination;
  const noise = audio.createBufferSource();
  noise.buffer = makeNoise(audio, sound);
  noise.loop = true;
  noise.loopStart = FADE_SAMPLES / audio.sampleRate;

  const filter = audio.createBiquadFilter();
  filter.type = FILTERS[sound].type;
  filter.frequency.value = FILTERS[sound].frequency;
  filter.Q.value = 0.4;

  const swell = audio.createGain();
  const swellMotion = sound === 'Waves' ? makeWaveMotion(audio, swell) : null;

  const volume = audio.createGain();
  volume.gain.setValueAtTime(0, audio.currentTime);
  volume.gain.linearRampToValueAtTime(VOLUME, audio.currentTime + 1.2);

  noise.connect(filter).connect(swell).connect(volume).connect(output);
  noise.start();

  stopCurrent = () => {
    volume.gain.cancelScheduledValues(audio.currentTime);
    volume.gain.setTargetAtTime(0, audio.currentTime, 0.15);
    noise.stop(audio.currentTime + 1);
    swellMotion?.stop(audio.currentTime + 1);
  };
}

/** Rain is bright hiss with a few loud drops. Waves and hush are a low rumble. */
function makeNoise(audio: AudioContext, sound: Sound) {
  const length = audio.sampleRate * LOOP_SECONDS;
  const buffer = audio.createBuffer(2, length, audio.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = buffer.getChannelData(channel);
    let rumble = 0;
    for (let i = 0; i < length; i++) {
      const hiss = Math.random() * 2 - 1;
      rumble = (rumble + 0.02 * hiss) / 1.02;
      const raindrop = Math.random() < 0.0006 ? hiss * 1.5 : 0;
      samples[i] = sound === 'Rain' ? hiss * 0.22 + raindrop : rumble * 3.2;
    }
    blendLoopPoint(samples);
  }
  return buffer;
}

/** Fades the end into the start so the loop doesn't click. */
function blendLoopPoint(samples: Float32Array) {
  const fadeStart = samples.length - FADE_SAMPLES;
  for (let i = 0; i < FADE_SAMPLES; i++) {
    const progress = i / FADE_SAMPLES;
    samples[fadeStart + i] = samples[fadeStart + i] * (1 - progress) + samples[i] * progress;
  }
}

/** Slowly turns the volume up and down, about one wave every nine seconds. */
function makeWaveMotion(audio: AudioContext, swell: GainNode) {
  const motion = audio.createOscillator();
  const depth = audio.createGain();
  motion.frequency.value = 0.11;
  swell.gain.value = 0.55;
  depth.gain.value = 0.42;
  motion.connect(depth).connect(swell.gain);
  motion.start();
  return motion;
}

const CHIME_NOTES = [523, 659, 784, 1047]; // C, E, G, C

export function playChime() {
  const audio = unlockAudio();
  CHIME_NOTES.forEach((frequency, i) => {
    const start = audio.currentTime + i * 0.16;
    const note = audio.createOscillator();
    const volume = audio.createGain();
    note.frequency.value = frequency;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.18, start + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 1.1);
    note.connect(volume).connect(audio.destination);
    note.start(start);
    note.stop(start + 1.2);
  });
}
