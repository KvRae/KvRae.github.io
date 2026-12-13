/**
 * Small interface sounds, synthesized with Web Audio (no files): an achievement chime, a fanfare when everything is
 * found, and soft ticks and a boing for the expressive scrollbar. Quiet by design; muted with `setSfxMuted`
 * (`localStorage` key `kvrae-sfx-muted`, a switch in the Achievements panel). Browsers only allow sound after the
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

/** Everything found: a short fanfare, a chord and a sparkle run */
export function playFanfare() {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime + 0.02;
    [
        [67, 0], [72, 0.12], [76, 0.24], [79, 0.36],
    ].forEach(([m, d]) => note(ac, hz(m), t + d, 0.35, { type: "square", gain: 0.12 }));
    [72, 76, 79, 84].forEach((m) => note(ac, hz(m), t + 0.5, 1.4, { gain: 0.26 }));
    for (let i = 0; i < 8; i++) note(ac, hz(96 + ((i * 5) % 12)), t + 0.55 + i * 0.06, 0.25, { type: "sine", gain: 0.06 });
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
