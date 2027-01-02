// Phase 56: soft sounds of the menus, made here (no files): paper, leather, wood and metal.
const KEY = 'tbd_ui_sound_off';

export type UiSound = 'paper' | 'leather' | 'wood' | 'metal' | 'tap';

interface Hit {
  /** Seconds after the start, and how long it lasts. */
  at: number;
  for: number;
  /** Middle of the noise in Hz, how narrow it is, and how loud. */
  hz: number;
  q: number;
  vol: number;
  /** A note under the noise. */
  note?: number;
}

const SOUNDS: Record<UiSound, Hit[]> = {
  paper: [{ at: 0, for: 0.09, hz: 4200, q: 0.7, vol: 0.1 }, { at: 0.07, for: 0.13, hz: 5600, q: 0.8, vol: 0.07 }],
  leather: [{ at: 0, for: 0.12, hz: 620, q: 1.1, vol: 0.2 }, { at: 0.09, for: 0.1, hz: 980, q: 1.6, vol: 0.1 }],
  wood: [{ at: 0, for: 0.06, hz: 420, q: 2.2, vol: 0.28, note: 150 }, { at: 0.07, for: 0.06, hz: 340, q: 2.2, vol: 0.18, note: 118 }],
  metal: [{ at: 0, for: 0.05, hz: 3400, q: 4, vol: 0.12, note: 1480 }, { at: 0.05, for: 0.16, hz: 5200, q: 7, vol: 0.06, note: 2210 }],
  tap: [{ at: 0, for: 0.035, hz: 700, q: 1.6, vol: 0.16, note: 190 }],
};

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

export function uiSoundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== '1';
  } catch {
    return true;
  }
}

export function setUiSound(on: boolean): void {
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, '1');
  } catch {
    // storage blocked: it stays on
  }
}

export function uiSound(name: UiSound): void {
  if (!uiSoundOn()) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    if (!noise) {
      noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.25), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    for (const hit of SOUNDS[name]) {
      const t = ctx.currentTime + hit.at;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(hit.vol, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + hit.for);
      gain.connect(ctx.destination);
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = hit.hz;
      band.Q.value = hit.q;
      band.connect(gain);
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.connect(band);
      src.start(t, Math.random() * 0.05, hit.for);
      if (!hit.note) continue;
      const tone = ctx.createOscillator();
      const quiet = ctx.createGain();
      tone.type = 'triangle';
      tone.frequency.setValueAtTime(hit.note, t);
      quiet.gain.value = 0.35;
      tone.connect(quiet).connect(gain);
      tone.start(t);
      tone.stop(t + hit.for);
    }
  } catch {
    // no sound on this device
  }
}
