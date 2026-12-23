/**
 * Tiny Web Audio sound engine for the shell - no audio assets.
 * The soft notification chime is synthesised from two sine notes with a
 * gentle envelope, so the whole OS stays a single HTML file.
 */

let ctx: AudioContext | null = null;

function audioContext(): AudioContext | null {
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx ??= new Ctor();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Call from the first user gesture so Chromium lets later notifications chime. */
export function unlockAudio(): void {
  audioContext();
}

export type SoundKind = "info" | "success" | "error";

/**
 * Soft two-note chime. `volume` is 0..1 (the shell volume), the master gain is
 * kept low so it never sounds harsh.
 */
export function playNoticeSound(volume = 0.6, kind: SoundKind = "info"): void {
  const ac = audioContext();
  if (!ac || ac.state !== "running") return;
  const level = Math.max(0, Math.min(1, volume));
  const notes: [number, number][] =
    kind === "error"
      ? [[392.0, 0], [311.13, 0.18]]
      : kind === "success"
        ? [[523.25, 0], [783.99, 0.12]]
        : [[659.25, 0], [880.0, 0.13]];
  const master = ac.createGain();
  master.gain.value = 0.055 + 0.13 * level;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 2600;
  filter.Q.value = 0.4;
  master.connect(filter);
  filter.connect(ac.destination);
  for (const [freq, delay] of notes) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const start = ac.currentTime + delay;
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.5, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + 0.75);
  }
}
