// Browser-safe Web Audio API sound engine for Mingle (ringtone, message chime, notification bell).

let audioCtx: AudioContext | null = null;
let ringInterval: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Unlock AudioContext on first user interaction so incoming sounds play reliably.
if (typeof window !== 'undefined') {
  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

function playTone(
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  gainPeak: number,
  type: OscillatorType = 'sine'
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

function playRingCycle(): void {
  // Warm Mingle harmonic ringtone phrase
  playTone(587.33, 0.0, 0.24, 0.14, 'sine'); // D5
  playTone(739.99, 0.18, 0.24, 0.14, 'sine'); // F#5
  playTone(880.0, 0.36, 0.32, 0.16, 'sine'); // A5
  playTone(1174.66, 0.56, 0.45, 0.14, 'triangle'); // D6
}

export function startRingtone(): void {
  if (typeof window === 'undefined') return;
  stopRingtone();
  playRingCycle();
  ringInterval = window.setInterval(() => {
    playRingCycle();
  }, 2100);
}

export function stopRingtone(): void {
  if (ringInterval !== null) {
    window.clearInterval(ringInterval);
    ringInterval = null;
  }
}

export function playMessageSound(): void {
  // Crisp soft two-note message pop
  playTone(659.25, 0.0, 0.12, 0.12, 'sine'); // E5
  playTone(987.77, 0.09, 0.18, 0.13, 'sine'); // B5
}

export function playNotificationSound(): void {
  // Gentle ascending 3-note notification bell
  playTone(523.25, 0.0, 0.15, 0.11, 'sine'); // C5
  playTone(659.25, 0.11, 0.15, 0.11, 'sine'); // E5
  playTone(783.99, 0.22, 0.26, 0.13, 'triangle'); // G5
}
