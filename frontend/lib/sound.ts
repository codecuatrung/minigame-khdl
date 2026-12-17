// Web Audio API synthesizer for festive quiz sound effects (zero broken audio assets)

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = "sine",
  gainPeak = 0.14
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);

  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(
    gainPeak,
    ctx.currentTime + startOffset + 0.02
  );
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    ctx.currentTime + startOffset + duration
  );

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function playCorrectSound(enabled = true) {
  if (!enabled) return;
  playTone(587.33, 0, 0.14, "triangle", 0.15); // D5
  playTone(880.0, 0.09, 0.24, "triangle", 0.16); // A5
}

export function playWrongSound(enabled = true) {
  if (!enabled) return;
  playTone(260, 0, 0.16, "sawtooth", 0.08);
  playTone(196, 0.13, 0.26, "sawtooth", 0.08);
}

export function playUnlockSound(tierIndex: number, enabled = true) {
  if (!enabled) return;
  if (tierIndex >= 2) {
    // Festive Jingle Bells motif for the final tier
    const notes = [
      { f: 659.25, t: 0.0, d: 0.14 }, // E5
      { f: 659.25, t: 0.15, d: 0.14 }, // E5
      { f: 659.25, t: 0.3, d: 0.26 }, // E5
      { f: 659.25, t: 0.58, d: 0.14 }, // E5
      { f: 659.25, t: 0.73, d: 0.14 }, // E5
      { f: 659.25, t: 0.88, d: 0.26 }, // E5
      { f: 659.25, t: 1.16, d: 0.14 }, // E5
      { f: 783.99, t: 1.31, d: 0.14 }, // G5
      { f: 523.25, t: 1.46, d: 0.18 }, // C5
      { f: 587.33, t: 1.66, d: 0.12 }, // D5
      { f: 659.25, t: 1.8, d: 0.38 }, // E5
    ];
    notes.forEach((n) => playTone(n.f, n.t, n.d, "triangle", 0.15));
  } else {
    // Sparkly chime arpeggio for tier 1 & 2
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => playTone(f, idx * 0.08, 0.28, "triangle", 0.14));
  }
}
