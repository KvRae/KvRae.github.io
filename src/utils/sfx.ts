/**
 * Small interface sounds, synthesized with Web Audio (no files): an achievement chime, a celebration when everything
 * is found (snare roll, brassy fanfare, confetti poppers, sparkles), and soft ticks and a boing for the expressive
 * scrollbar. Quiet by design; muted with `setSfxMuted` (`localStorage` key `kvrae-sfx-muted`, a switch in the
 * Achievements panel). Browsers only allow sound after the
 * visitor has interacted with the page, so a sound asked for before that is simply skipped.
 */

const MUTE_KEY = "kvrae-sfx-muted";
export const SFX_EVENT = "kvrae-sfx-muted";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

export const sfxMuted = () => localStorage.getItem(MUTE_KEY) === "1";

export function setSfxMuted(muted: boolean) {
    if (muted) localStorage.setItem(MUTE_KEY, "1");
    else localStorage.removeItem(MUTE_KEY);
    window.dispatchEvent(new Event(SFX_EVENT));
}

function audio() {
    if (sfxMuted() || typeof AudioContext === "undefined") return null;
    // Only once the page may play sound (a click or key happened), so no context is left suspended
    if (!navigator.userActivation?.hasBeenActive) return null;
    if (!ctx) {
        ctx = new AudioContext();
        master = ctx.createGain();
        master.gain.value = 0.32;
        master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
}

/** One note: an oscillator through a quick attack and an exponential release */
function note(ac: AudioContext, freq: number, at: number, dur: number, { type = "triangle" as OscillatorType, gain = 0.5, glideTo = 0 } = {}) {
    const osc = ac.createOscillator();
    const env = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, at + dur);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(env).connect(master!);
    osc.start(at);
    osc.stop(at + dur + 0.05);
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** Achievement unlocked: a bright rising arpeggio with a sparkle on top */
export function playAchievement() {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime + 0.02;
    [72, 76, 79, 84].forEach((m, i) => {
        note(ac, hz(m), t + i * 0.075, 0.5, { gain: 0.42 });
        note(ac, hz(m + 12), t + i * 0.075, 0.25, { type: "sine", gain: 0.12 });
    });
    [96, 100, 103].forEach((m, i) => note(ac, hz(m), t + 0.34 + i * 0.05, 0.3, { type: "sine", gain: 0.07 }));
}

/** A burst of filtered noise: a drum hit (low) or a confetti popper (high) */
function noiseHit(ac: AudioContext, at: number, dur: number, freq: number, gain: number) {
    const len = Math.ceil(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const band = ac.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = freq;
    band.Q.value = 0.9;
    const env = ac.createGain();
    env.gain.value = gain;
    src.connect(band).connect(env).connect(master!);
    src.start(at);
}

/**
 * Everything found (about 3.5 s, with the celebration's confetti): a snare roll that speeds up, a brassy fanfare
 * landing on a big chord with a low boom, confetti poppers, then a sparkle run up the scale.
 */
export function playFanfare() {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime + 0.03;
    // Snare roll, faster and louder towards the hit
    let at = t;
    for (let i = 0; i < 22; i++) {
        noiseHit(ac, at, 0.06, 1800, 0.12 + i * 0.012);
        at += Math.max(0.028, 0.075 - i * 0.0025);
    }
    const hit = at + 0.02;
    // Fanfare: G C E G… then the C major chord held, square + sawtooth for a brassy edge
    const brass = (m: number, when: number, dur: number, g: number) => {
        note(ac, hz(m), when, dur, { type: "sawtooth", gain: g * 0.45 });
        note(ac, hz(m), when, dur, { type: "square", gain: g * 0.35 });
        note(ac, hz(m + 12), when, dur * 0.8, { type: "triangle", gain: g * 0.4 });
    };
    [[67, 0], [72, 0.13], [76, 0.26]].forEach(([m, d]) => brass(m, hit + d, 0.22, 0.32));
    brass(79, hit + 0.39, 0.34, 0.34);
    [72, 76, 79, 84].forEach((m) => brass(m, hit + 0.62, 1.6, 0.22));
    note(ac, 55, hit + 0.62, 0.9, { type: "sine", gain: 0.5, glideTo: 38 }); // boom
    noiseHit(ac, hit + 0.62, 0.5, 120, 0.5);
    // Confetti poppers, left and right
    [0.64, 0.7, 0.9, 1.05].forEach((d) => noiseHit(ac, hit + d, 0.09, 3200, 0.35));
    // Sparkles up the scale
    const run = [84, 88, 91, 96, 100, 103, 108];
    run.forEach((m, i) => note(ac, hz(m), hit + 0.9 + i * 0.07, 0.4, { type: "sine", gain: 0.09 }));
    [96, 100, 103].forEach((m, i) => note(ac, hz(m), hit + 1.6 + i * 0.12, 0.9, { type: "sine", gain: 0.06 }));
}

/** A soft wooden tick (the scrollbar's bubble moving to the next section or line) */
export function playTick(pitch = 0) {
    const ac = audio();
    if (!ac) return;
    note(ac, 1400 + pitch * 40, ac.currentTime, 0.045, { type: "sine", gain: 0.16 });
}

/** A short springy boing (the scrollbar squashing against an end) */
export function playBoing(strength = 1) {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime;
    note(ac, 180, t, 0.22, { type: "sine", gain: 0.12 * Math.min(1, strength), glideTo: 320 });
}

/** A gentle pop (a scrollbar grab, a track click) */
export function playPop() {
    const ac = audio();
    if (!ac) return;
    note(ac, 520, ac.currentTime, 0.09, { type: "sine", gain: 0.18, glideTo: 880 });
}
