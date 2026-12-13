import type * as ToneLib from 'tone';

type Kit = {
  tone: typeof ToneLib;
  keys: ToneLib.PolySynth;
  thud: ToneLib.MembraneSynth;
  swish: ToneLib.NoiseSynth;
  sweep: ToneLib.Filter;
  tick: ToneLib.MetalSynth;
};

const scale = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6'];
const arpeggio = ['C5', 'E5', 'G5', 'B5', 'C6'];

let kit: Promise<Kit> | undefined;
let enabled = true;
let unlocked = false;
let step = 0;
let last = 0;

async function build(): Promise<Kit> {
  const tone = await import('tone');
  await tone.start();
  const out = new tone.Limiter(-3).toDestination();
  const master = new tone.Volume(-8).connect(out);
  const room = new tone.Reverb({ decay: 1.6, wet: 0.22 }).connect(master);
  const keys = new tone.PolySynth(tone.Synth, {
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.004, decay: 0.14, sustain: 0, release: 0.12 },
  }).connect(room);
  const thud = new tone.MembraneSynth({ pitchDecay: 0.06, octaves: 5 }).connect(master);
  const sweep = new tone.Filter(3200, 'bandpass', -12).connect(master);
  const swish = new tone.NoiseSynth({
    noise: { type: 'pink' },
    envelope: { attack: 0.03, decay: 0.28, sustain: 0, release: 0.05 },
  }).connect(sweep);
  const tick = new tone.MetalSynth({
    envelope: { attack: 0.001, decay: 0.035, release: 0.01 },
    harmonicity: 5.1,
    modulationIndex: 14,
    resonance: 4200,
    octaves: 1.2,
  }).connect(master);
  tick.volume.value = -26;
  keys.volume.value = -6;
  return { tone, keys, thud, swish, sweep, tick };
}

function unlock(): void {
  if (unlocked) {
    return;
  }
  unlocked = true;
  kit ??= build();
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
}

function play(run: (ready: Kit) => void): void {
  if (!enabled || !unlocked) {
    return;
  }
  void kit?.then(run).catch(() => undefined);
}

export const sound = {
  toggle(): boolean {
    enabled = !enabled;
    return enabled;
  },
  flip(): void {
    play(({ tone, swish, sweep }) => {
      const now = tone.now();
      sweep.frequency.setValueAtTime(3600, now);
      sweep.frequency.exponentialRampToValueAtTime(420, now + 0.3);
      swish.triggerAttackRelease(0.3, now);
    });
  },
  pop(): void {
    play(({ tone, keys }) => {
      step = (step + 1) % scale.length;
      keys.triggerAttackRelease(scale[step] ?? 'C5', 0.08, tone.now());
    });
  },
  tick(): void {
    const now = Date.now();
    if (now - last < 60) {
      return;
    }
    last = now;
    play(({ tone, tick }) => tick.triggerAttackRelease('C6', 0.03, tone.now()));
  },
  thud(): void {
    play(({ tone, thud }) => thud.triggerAttackRelease('C1', 0.2, tone.now()));
  },
  chime(): void {
    play(({ tone, keys }) => {
      arpeggio.forEach((note, k) => keys.triggerAttackRelease(note, 0.18, tone.now() + k * 0.07));
    });
  },
  buzz(milliseconds: number): void {
    if (enabled && typeof navigator !== 'undefined') {
      navigator.vibrate?.(milliseconds);
    }
  },
};
