// Web Audio API synthesizer for festive quiz sound effects (zero broken audio assets)

let audioCtx: AudioContext | null = null;
let unlockBound = false;

function enableIosPlaybackSession() {
  if (typeof navigator === "undefined") return;
  try {
    const nav = navigator as Navigator & {
      audioSession?: { type?: string };
    };
    if (nav.audioSession && nav.audioSession.type !== "playback") {
      nav.audioSession.type = "playback";
    }
  } catch {
    // Ignore on browsers that do not support navigator.audioSession
  }
}

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  enableIosPlaybackSession();
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  return audioCtx;
}

/**
 * Unlock Web Audio on the first mobile touch/pointer gesture so subsequent taps
 * play with zero latency on iOS Safari & Android Chrome.
 */
function bindMobileAudioUnlock() {
  if (typeof window === "undefined" || unlockBound) return;
  unlockBound = true;

  const unlock = () => {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    if (ctx.state !== "running") {
      ctx.resume().catch(() => {});
    }
    // Play a 1-sample silent buffer to fully unlock iOS WebKit audio pipeline
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // ignore
    }
    if (ctx.state === "running") {
      window.removeEventListener("touchstart", unlock, true);
      window.removeEventListener("pointerdown", unlock, true);
    }
  };

  window.addEventListener("touchstart", unlock, { capture: true, passive: true });
  window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
}

if (typeof window !== "undefined") {
  bindMobileAudioUnlock();
}

function withRunningAudioContext(cb: (ctx: AudioContext) => void) {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return;

  if (ctx.state === "running") {
    cb(ctx);
    return;
  }

  // On mobile (iOS Safari / Chrome), AudioContext starts "suspended" or becomes
  // "interrupted" after backgrounding. Wait for resume() before scheduling short notes.
  ctx
    .resume()
    .then(() => {
      if (ctx.state === "running") {
        cb(ctx);
      }
    })
    .catch(() => {});
}

function playTone(
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = "sine",
  gainPeak = 0.14
) {
  withRunningAudioContext((ctx) => {
    const startTime = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainPeak, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  });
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

/** Crisp Christmas jingle bell chime for interactive header bell & festive actions */
export function playBellChime(enabled = true) {
  if (!enabled) return;
  // Harmonic bell partials (E6 + B6 + E7 + second ring)
  playTone(1318.51, 0.0, 0.34, "sine", 0.09);
  playTone(1975.53, 0.0, 0.22, "triangle", 0.045);
  playTone(2637.02, 0.01, 0.18, "sine", 0.04);
  playTone(1567.98, 0.14, 0.36, "sine", 0.085);
  playTone(2349.32, 0.14, 0.22, "triangle", 0.04);
}

/** Soft crystalline chime when selecting a major card or clicking a festive button */
export function playClickSparkle(enabled = true) {
  if (!enabled) return;
  playTone(1046.5, 0, 0.14, "sine", 0.14);
  playTone(1567.98, 0.05, 0.18, "triangle", 0.12);
}

// Gentle WebAudio Music-Box BGM ("Jingle Bells" chorus, defaults OFF until user clicks)
const JINGLE_BELLS_MELODY: Array<{ f: number; beat: number; dur: number }> = [
  { f: 659.25, beat: 0, dur: 0.24 }, // E5
  { f: 659.25, beat: 1, dur: 0.24 }, // E5
  { f: 659.25, beat: 2, dur: 0.48 }, // E5
  { f: 659.25, beat: 4, dur: 0.24 }, // E5
  { f: 659.25, beat: 5, dur: 0.24 }, // E5
  { f: 659.25, beat: 6, dur: 0.48 }, // E5
  { f: 659.25, beat: 8, dur: 0.24 }, // E5
  { f: 783.99, beat: 9, dur: 0.24 }, // G5
  { f: 523.25, beat: 10, dur: 0.36 }, // C5
  { f: 587.33, beat: 11.5, dur: 0.18 }, // D5
  { f: 659.25, beat: 12, dur: 0.78 }, // E5
  { f: 698.46, beat: 16, dur: 0.24 }, // F5
  { f: 698.46, beat: 17, dur: 0.24 }, // F5
  { f: 698.46, beat: 18, dur: 0.34 }, // F5
  { f: 698.46, beat: 19.5, dur: 0.18 }, // F5
  { f: 698.46, beat: 20, dur: 0.24 }, // F5
  { f: 659.25, beat: 21, dur: 0.24 }, // E5
  { f: 659.25, beat: 22, dur: 0.24 }, // E5
  { f: 659.25, beat: 23, dur: 0.24 }, // E5
  { f: 783.99, beat: 24, dur: 0.24 }, // G5
  { f: 783.99, beat: 25, dur: 0.24 }, // G5
  { f: 698.46, beat: 26, dur: 0.24 }, // F5
  { f: 587.33, beat: 27, dur: 0.24 }, // D5
  { f: 523.25, beat: 28, dur: 0.85 }, // C5
];

let musicBoxTimer: ReturnType<typeof setTimeout> | null = null;
let musicBoxActive = false;

function scheduleMusicBoxPhrase() {
  if (!musicBoxActive) return;
  const beatSec = 0.32;
  JINGLE_BELLS_MELODY.forEach((n) => {
    playTone(n.f, n.beat * beatSec, n.dur, "sine", 0.045);
    playTone(n.f * 2, n.beat * beatSec, n.dur * 0.65, "triangle", 0.015);
  });
  musicBoxTimer = setTimeout(scheduleMusicBoxPhrase, 32 * beatSec * 1000);
}

export function startChristmasMusicBox() {
  if (musicBoxActive) return;
  musicBoxActive = true;
  scheduleMusicBoxPhrase();
}

export function stopChristmasMusicBox() {
  musicBoxActive = false;
  if (musicBoxTimer) {
    clearTimeout(musicBoxTimer);
    musicBoxTimer = null;
  }
}

export function isChristmasMusicBoxPlaying(): boolean {
  return musicBoxActive;
}
