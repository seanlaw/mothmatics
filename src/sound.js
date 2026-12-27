// Every sound is made on the fly with Web Audio, so there are no audio files.
let ctx = null;

// [frequency Hz, start s, length s, waveform, volume]
const SOUNDS = {
  move: [[210, 0, 0.05, 'sine', 0.1]],
  munch: [[330, 0, 0.06, 'triangle', 0.25], [494, 0.06, 0.07, 'triangle', 0.25], [659, 0.13, 0.1, 'triangle', 0.2]],
  warn: [[740, 0, 0.07, 'sine', 0.12], [622, 0.1, 0.09, 'sine', 0.12]],
  mend: [[880, 0, 0.04, 'sine', 0.12], [988, 0.05, 0.04, 'sine', 0.12], [880, 0.1, 0.04, 'sine', 0.12]],
  oops: [[233, 0, 0.16, 'triangle', 0.3], [175, 0.15, 0.3, 'triangle', 0.3]],
  clear: [392, 494, 587, 740, 880].map((f, i) => [f, i * 0.09, 0.2, 'triangle', 0.22]),
};

export function play(name) {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!SOUNDS[name] || !AudioContext) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    for (const [freq, at, length, wave, volume] of SOUNDS[name]) {
      const t = ctx.currentTime + at;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + length);
    }
  } catch {
    // Sound is a bonus. The game plays fine without it.
  }
}
