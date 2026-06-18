/**
 * Plays a gentle celebratory chime using the Web Audio API.
 * No external files needed — pure synthesized sound.
 */
function isSoundEnabled(): boolean {
  try { return localStorage.getItem("dhikr_sound") !== "off"; } catch { return true; }
}

export function playCelebrationSound() {
  if (!isSoundEnabled()) return;
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();

    // Notes for a short upward arpeggio: C5 → E5 → G5 → C6
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const duration = 0.18; // seconds per note
    const gap = 0.06;      // gap between notes

    notes.forEach((freq, i) => {
      const startTime = ctx.currentTime + i * (duration + gap);

      // Oscillator (sine wave for softness)
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      // Gain envelope: quick attack, smooth decay
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.22, startTime + 0.02);   // attack
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration); // decay

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    });

    // Auto-close context after all notes finish
    const totalDuration = notes.length * (duration + gap) + 0.3;
    setTimeout(() => ctx.close(), totalDuration * 1000);
  } catch {
    // Silently ignore if Web Audio API is not available
  }
}

/**
 * Plays a soft two-tone alert for warnings (lower, gentler).
 */
export function playWarningSound() {
  if (!isSoundEnabled()) return;
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const notes = [440, 370]; // A4 → F#4 (descending = warning feel)
    const duration = 0.2;

    notes.forEach((freq, i) => {
      const startTime = ctx.currentTime + i * 0.25;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.15, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration);
    });

    setTimeout(() => ctx.close(), 800);
  } catch {
    // Silently ignore
  }
}
