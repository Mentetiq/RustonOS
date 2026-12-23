/**
 * Tiny Web Audio sound engine for the shell - no audio assets.
 * Every notification sound is synthesised from sine notes with a gentle
 * envelope, so the whole OS stays a single HTML file.
 */

let ctx: AudioContext | null = null;
let ringTimer = 0;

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

export type SoundKind =
  | "info"
  | "success"
  | "error"
  | "message"
  | "call"
  | "alarm"
  | "download";

/** Note tables: [frequency, start offset, length]. */
const PATTERNS: Record<SoundKind, [number, number, number][]> = {
  info: [[659.25, 0, 0.7], [880.0, 0.13, 0.7]],
  success: [[523.25, 0, 0.6], [783.99, 0.12, 0.7]],
  error: [[392.0, 0, 0.5], [311.13, 0.18, 0.6]],
  message: [[880.0, 0, 0.4], [1174.66, 0.09, 0.5]],
  download: [[660.0, 0, 0.35], [880.0, 0.08, 0.4]],
  call: [[740.0, 0, 0.35], [880.0, 0.18, 0.35], [740.0, 0.36, 0.35], [880.0, 0.54, 0.35]],
  alarm: [[880.0, 0, 0.18], [0, 0.22, 0], [880.0, 0.3, 0.18], [0, 0.52, 0], [880.0, 0.6, 0.18]],
};

/**
 * Play a notification sound. `volume` is 0..1 (the shell volume); the master
 * gain stays low so nothing ever sounds harsh.
 */
export function playNoticeSound(volume = 0.6, kind: SoundKind = "info"): void {
  const ac = audioContext();
  if (!ac || ac.state !== "running") return;
  const level = Math.max(0, Math.min(1, volume));
  const master = ac.createGain();
  master.gain.value = 0.05 + 0.13 * level;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = kind === "alarm" || kind === "call" ? 3200 : 2600;
  filter.Q.value = 0.4;
  master.connect(filter);
  filter.connect(ac.destination);
  for (const [freq, delay, length] of PATTERNS[kind]) {
    if (!freq) continue;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const start = ac.currentTime + delay;
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.5, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }
}

/** Loop the call ringtone or alarm until `stopRingtone` is called. */
export function startRingtone(volume = 0.6, kind: "call" | "alarm" = "call"): void {
  stopRingtone();
  playNoticeSound(volume, kind);
  ringTimer = window.setInterval(
    () => playNoticeSound(volume, kind),
    kind === "alarm" ? 1500 : 2600,
  );
}

export function stopRingtone(): void {
  if (ringTimer) {
    window.clearInterval(ringTimer);
    ringTimer = 0;
  }
}
