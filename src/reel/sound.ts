import { rand } from "./motion.ts";
import { BEATS, REEL_DURATION, SCENES } from "./scenes.tsx";

/*
 * The reel's sound: no music, only an ambient bed and effects, all synthesized with WebAudio from the same timeline as
 * the pictures. scheduleReel() plays them from any point (the player calls it on play and after every seek), and the
 * MP4 export renders them in an OfflineAudioContext, so the file sounds exactly like the site.
 */

const noiseCache = new WeakMap<BaseAudioContext, { white: AudioBuffer; brown: AudioBuffer }>();

function noise(ctx: BaseAudioContext) {
    let n = noiseCache.get(ctx);
    if (!n) {
        const len = ctx.sampleRate * 2;
        const white = ctx.createBuffer(1, len, ctx.sampleRate);
        const brown = ctx.createBuffer(2, len, ctx.sampleRate);
        const w = white.getChannelData(0);
        for (let i = 0; i < len; i++) w[i] = rand(i * 0.731) * 2 - 1;
        for (let c = 0; c < 2; c++) {
            const b = brown.getChannelData(c);
            let last = 0;
            for (let i = 0; i < len; i++) {
                last = (last + 0.02 * (rand(i * 1.37 + c * 9.1) * 2 - 1)) / 1.02;
                b[i] = last * 3.2;
            }
        }
        n = { white, brown };
        noiseCache.set(ctx, n);
    }
    return n;
}

/** The instruments, all short synthesized one-shots */
class Synth {
    sources: AudioScheduledSourceNode[] = [];
    readonly ctx: BaseAudioContext;
    readonly out: AudioNode;
    constructor(ctx: BaseAudioContext, out: AudioNode) {
        this.ctx = ctx;
        this.out = out;
    }

    private env(when: number, peak: number, attack: number, decay: number, dest: AudioNode = this.out) {
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, when);
        g.gain.linearRampToValueAtTime(peak, when + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, when + attack + decay);
        g.connect(dest);
        return g;
    }
    private pan(value: number) {
        const p = this.ctx.createStereoPanner();
        p.pan.value = value;
        p.connect(this.out);
        return p;
    }
    private osc(type: OscillatorType, freq: number, when: number, dur: number, into: AudioNode, glideTo?: number, glide = dur) {
        const o = this.ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(freq, when);
        if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, when + glide);
        o.connect(into);
        o.start(when);
        o.stop(when + dur + 0.05);
        this.sources.push(o);
        return o;
    }
    private noiseSrc(when: number, dur: number, into: AudioNode, buffer = noise(this.ctx).white) {
        const s = this.ctx.createBufferSource();
        s.buffer = buffer;
        s.loop = true;
        s.connect(into);
        s.start(when, rand(when) * 1.5);
        s.stop(when + dur + 0.05);
        this.sources.push(s);
        return s;
    }

    /** Air moving past: band-passed noise sweeping up and across */
    whoosh(when: number, dur = 0.8, peak = 0.22, from = 220, to = 3800, panFrom = -0.6, panTo = 0.6) {
        const p = this.ctx.createStereoPanner();
        p.pan.setValueAtTime(panFrom, when);
        p.pan.linearRampToValueAtTime(panTo, when + dur);
        p.connect(this.out);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, when);
        g.gain.linearRampToValueAtTime(peak, when + dur * 0.55);
        g.gain.linearRampToValueAtTime(0, when + dur);
        g.connect(p);
        const bp = this.ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.Q.value = 1.1;
        bp.frequency.setValueAtTime(from, when);
        bp.frequency.exponentialRampToValueAtTime(to, when + dur);
        bp.connect(g);
        this.noiseSrc(when, dur, bp);
    }
    /** Short, light swish (an app card sliding, a marker) */
    swipe(when: number, peak = 0.1, dir = 1) {
        this.whoosh(when, 0.32, peak, 1400, 7000, -0.4 * dir, 0.5 * dir);
    }
    /** Bubble pop: a sine dropping in pitch */
    pop(when: number, freq = 620, peak = 0.16, pan = 0) {
        this.osc("sine", freq * 2.1, when, 0.2, this.env(when, peak, 0.004, 0.16, this.pan(pan)), freq, 0.07);
    }
    /** Tiny click (letters, count-up) */
    tick(when: number, freq = 2600, peak = 0.045, pan = 0) {
        this.osc("triangle", freq, when, 0.04, this.env(when, peak, 0.002, 0.035, this.pan(pan)));
    }
    /** Glassy plink (chips landing) */
    plink(when: number, freq: number, peak = 0.05, pan = 0) {
        const g = this.env(when, peak, 0.003, 0.22, this.pan(pan));
        this.osc("sine", freq, when, 0.25, g);
        this.osc("sine", freq * 2.76, when, 0.1, this.env(when, peak * 0.3, 0.002, 0.08, this.pan(pan)));
    }
    /** Low impact under something big landing */
    thump(when: number, peak = 0.38) {
        this.osc("sine", 150, when, 0.55, this.env(when, peak, 0.005, 0.5), 42, 0.35);
        const lp = this.ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 900;
        lp.connect(this.env(when, peak * 0.35, 0.002, 0.06));
        this.noiseSrc(when, 0.08, lp);
    }
    /** Digital crackle while the name glitches */
    glitch(when: number, dur: number) {
        for (let k = 0, i = 0; k < dur; k += 0.045, i++) {
            if (rand(i * 3.3 + 1) < 0.3) continue;
            const at = when + k;
            const pan = rand(i * 5.1) * 1.6 - 0.8;
            const hp = this.ctx.createBiquadFilter();
            hp.type = "bandpass";
            hp.frequency.value = 900 + rand(i * 7.7) * 5000;
            hp.Q.value = 3;
            hp.connect(this.env(at, 0.16, 0.002, 0.035, this.pan(pan)));
            this.noiseSrc(at, 0.04, hp);
            this.osc("square", 180 + rand(i * 2.9) * 1200, at, 0.04, this.env(at, 0.025, 0.002, 0.03, this.pan(-pan)));
        }
    }
    /** Connection lost: a falling blip */
    down(when: number) {
        this.osc("triangle", 900, when, 0.45, this.env(when, 0.13, 0.005, 0.42), 170, 0.38);
        this.osc("square", 450, when + 0.02, 0.3, this.env(when + 0.02, 0.018, 0.005, 0.28), 90, 0.3);
    }
    /** All good: two bright bell tones */
    chime(when: number, peak = 0.09) {
        [1318.5, 1975.5].forEach((f, i) => {
            const at = when + i * 0.09;
            this.osc("sine", f, at, 1.4, this.env(at, peak, 0.003, 1.3, this.pan(i ? 0.3 : -0.3)));
            this.osc("sine", f * 2.76, at, 0.4, this.env(at, peak * 0.15, 0.002, 0.35));
        });
    }
    /** A soft bell for each stop on the time line */
    ding(when: number, freq: number, pan = 0, peak = 0.07) {
        this.osc("sine", freq, when, 1, this.env(when, peak, 0.003, 0.9, this.pan(pan)));
        this.osc("sine", freq * 2.76, when, 0.3, this.env(when, peak * 0.25, 0.002, 0.25, this.pan(pan)));
    }
    /** Rising air under the time line drawing itself */
    riser(when: number, dur: number) {
        const bp = this.ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.Q.value = 0.8;
        bp.frequency.setValueAtTime(200, when);
        bp.frequency.exponentialRampToValueAtTime(2600, when + dur);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, when);
        g.gain.linearRampToValueAtTime(0.07, when + dur * 0.9);
        g.gain.linearRampToValueAtTime(0, when + dur + 0.15);
        g.connect(this.out);
        bp.connect(g);
        this.noiseSrc(when, dur + 0.2, bp);
    }
    /** Sparkle: a spray of high partials */
    shimmer(when: number, peak = 0.045, count = 9) {
        for (let i = 0; i < count; i++) {
            const at = when + i * 0.045;
            this.osc("sine", 2200 + rand(when * 10 + i) * 4200, at, 0.7, this.env(at, peak, 0.003, 0.6, this.pan(rand(i * 4.4 + when) * 1.6 - 0.8)));
        }
    }
}

type Cue = { t: number; play: (s: Synth, when: number) => void };

const start = (id: string) => SCENES.find((s) => s.id === id)!.start;

/** Every sound of the reel, at its time in the reel */
const CUES: Cue[] = (() => {
    const cues: Cue[] = [];
    const at = (t: number, play: Cue["play"]) => cues.push({ t, play });
    const B = BEATS;

    // Scene changes: the opening shape sweeps in
    SCENES.slice(1).forEach((s, i) => at(s.start, (x, w) => x.whoosh(w, B.reveal + 0.1, 0.2, 200, 3600, i % 2 ? 0.6 : -0.6, i % 2 ? -0.6 : 0.6)));

    // Hello
    const h = start("hello");
    at(h, (x, w) => x.thump(w, 0.3));
    at(h + 0.1, (x, w) => x.whoosh(w, 1, 0.12, 120, 1400, 0, 0));
    at(h + 0.45, (x, w) => x.pop(w, 520, 0.1));
    B.nameLetters.forEach((t, i) => at(h + t, (x, w) => x.tick(w, 1800 + i * 260, 0.06, -0.4 + i * 0.2)));
    // The joke title is struck through ("swipe"), then "Oops!" (a falling blip and a pop)
    at(h + B.strikeAt, (x, w) => x.swipe(w, 0.06, 1));
    at(h + B.oopsAt, (x, w) => { x.down(w); x.pop(w + 0.05, 460, 0.12); });
    at(h + B.swapAt - 0.45, (x, w) => x.glitch(w, 0.9));
    at(h + B.swapAt + 0.2, (x, w) => { x.thump(w, 0.32); x.shimmer(w + 0.05, 0.035, 7); });
    at(h + 3.4, (x, w) => x.pop(w, 700, 0.11, -0.2));
    at(h + 3.55, (x, w) => x.pop(w, 820, 0.11, 0.2));

    // Mission: words tap in, the cards arrive, the network drops, then everything syncs
    const m = start("mission");
    B.missionWords.forEach((t, i) => at(m + t, (x, w) => x.tick(w, 900 + (i % 4) * 120, 0.035)));
    B.offlineRows.forEach((t, i) => at(m + t, (x, w) => x.pop(w, 560 + i * 90, 0.12, 0.45)));
    at(m + B.offAt, (x, w) => x.down(w));
    at(m + B.offAt + 0.1, (x, w) => x.swipe(w, 0.07));
    at(m + B.backAt, (x, w) => x.chime(w));

    // Numbers: tiles land, the counters tick up, the countries pop in
    const n = start("numbers");
    B.stats.forEach((s, i) => {
        at(n + s.pop, (x, w) => { x.thump(w, 0.2); x.pop(w, 440 + i * 110, 0.12, -0.5 + i * 0.5); });
        s.steps.forEach((t, j) => at(n + t, (x, w) => x.tick(w, 2000 + j * 90, 0.05, -0.5 + i * 0.5)));
    });
    B.countries.forEach((t, i) => at(n + t, (x, w) => x.plink(w, 1046 + i * 196, 0.06, -0.3 + i * 0.2)));

    // Journey: the line draws with rising air, a bell at each job, a bigger one on the current role
    const j = start("journey");
    at(j + B.drawAt, (x, w) => x.riser(w, B.drawDur));
    B.jobs.forEach((t, i) => at(j + t, (x, w) => x.ding(w, 660 + i * 70, -0.7 + (1.4 * i) / Math.max(1, B.jobs.length - 1))));
    at(j + B.drawAt + B.drawDur + 0.1, (x, w) => { x.thump(w, 0.25); x.chime(w + 0.05, 0.07); });

    // Apps: each card slides in, the icon pops, the second screen swishes across
    const a = start("apps");
    for (let i = 0; i < B.appCount; i++) {
        const t0 = a + i * B.appDur;
        if (i > 0) at(t0 - 0.15, (x, w) => x.swipe(w, 0.12, i % 2 ? 1 : -1));
        at(t0 + (i === 0 ? 0.35 : 0.05), (x, w) => x.pop(w, 600 + i * 60, 0.14, -0.3));
        if (B.appHasSecondScreen[i]) at(t0 + 1.25, (x, w) => x.swipe(w, 0.06, 1));
    }

    // Stack: the three names land, the chips plink into orbit
    const st = start("stack");
    B.stackWords.forEach((t, i) => at(st + t, (x, w) => { x.thump(w, 0.16); x.pop(w, 380 + i * 120, 0.1); }));
    const plinks = [1318.5, 1568, 1760, 2093, 2349];
    B.stackChips.forEach((t, i) => at(st + t, (x, w) => x.plink(w, plinks[i % plinks.length] * (i % 3 === 2 ? 1.5 : 1), 0.035, rand(i) * 1.4 - 0.7)));

    // Play: the headline taps in, the trophy panel lands, each achievement slides in with a rising arpeggio and its seal
    const pl = start("play");
    B.playWords.forEach((t, i) => at(pl + t, (x, w) => x.tick(w, 1100 + i * 140, 0.04)));
    at(pl + 0.5, (x, w) => { x.thump(w, 0.22); x.pop(w, 480, 0.12, 0.4); });
    B.playCards.forEach((t, i) => {
        at(pl + t, (x, w) => x.swipe(w, 0.05, 1));
        [1046.5, 1318.5, 1568].forEach((f, j) => at(pl + t + 0.12 + j * 0.06, (x, w) => x.plink(w, f * (1 + i * 0.06), 0.045, 0.5)));
        at(pl + t + 0.3, (x, w) => x.pop(w, 820 + i * 60, 0.1, 0.5));
    });
    at(pl + B.playCards[B.playCards.length - 1] + 0.5, (x, w) => x.chime(w, 0.07));

    // Contact: the photo lands, the address sparkles, a last shimmer to end on
    const c = start("contact");
    at(c + 0.1, (x, w) => x.thump(w, 0.3));
    at(c + 0.3, (x, w) => x.pop(w, 520, 0.12));
    at(c + 1.7, (x, w) => { x.pop(w, 780, 0.14); x.shimmer(w + 0.1, 0.05, 10); });
    at(c + 2.3, (x, w) => x.pop(w, 900, 0.08, -0.3));
    at(c + 2.4, (x, w) => x.pop(w, 1000, 0.08, 0.3));
    at(REEL_DURATION - 1.4, (x, w) => x.shimmer(w, 0.03, 12));
    return cues.sort((p, q) => p.t - q.t);
})();

/** Ambient bed level at reel time t: fades in, swells a little at each scene change, fades out at the end */
const AMBIENT = 0.5;

/**
 * Plays the reel's sound from reel time `from`, which happens at context time `at`, into `dest`. Returns a stop
 * function (the player stops and reschedules on pause and seek).
 */
export function scheduleReel(ctx: BaseAudioContext, dest: AudioNode, from: number, at: number) {
    const bus = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    bus.gain.value = 1.7;
    bus.connect(comp).connect(dest);
    const synth = new Synth(ctx, bus);
    const when = (t: number) => at + (t - from);

    for (const cue of CUES) if (cue.t >= from - 0.01) cue.play(synth, when(cue.t));

    // Ambient bed: brown-noise air and a low, slowly breathing drone, filtered
    const remaining = REEL_DURATION - from;
    if (remaining > 0) {
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 520;
        lp.Q.value = 0.6;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.08;
        const depth = ctx.createGain();
        depth.gain.value = 180;
        lfo.connect(depth).connect(lp.frequency);
        const amb = ctx.createGain();
        lp.connect(amb).connect(bus);

        const air = ctx.createBufferSource();
        air.buffer = noise(ctx).brown;
        air.loop = true;
        const airGain = ctx.createGain();
        airGain.gain.value = 0.22;
        air.connect(airGain).connect(lp);
        const drone = ctx.createGain();
        drone.gain.value = 0.05;
        drone.connect(lp);
        const tones = [55, 82.4, 110.6].map((f) => {
            const o = ctx.createOscillator();
            o.frequency.value = f;
            o.connect(drone);
            return o;
        });

        // Level over time
        const g = amb.gain;
        const level = (t: number) => AMBIENT * Math.min(1, t / 2.5, (REEL_DURATION - t) / 1.8);
        g.setValueAtTime(Math.max(0, level(from)), at);
        if (from < 2.5) g.linearRampToValueAtTime(AMBIENT, when(2.5));
        for (const s of SCENES.slice(1)) {
            if (s.start < from) continue;
            g.setValueAtTime(AMBIENT, when(s.start));
            g.linearRampToValueAtTime(AMBIENT * 1.6, when(s.start + 0.5));
            g.linearRampToValueAtTime(AMBIENT, when(s.start + 1.8));
        }
        const fadeAt = Math.max(from, REEL_DURATION - 1.8);
        g.setValueAtTime(level(fadeAt), when(fadeAt));
        g.linearRampToValueAtTime(0, when(REEL_DURATION));

        const end = when(REEL_DURATION) + 0.1;
        for (const src of [air, lfo, ...tones]) {
            src.start(at, src === air ? from % 2 : undefined);
            src.stop(end);
            synth.sources.push(src);
        }
    }

    return () => {
        const now = ctx.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setTargetAtTime(0, now, 0.015);
        for (const s of synth.sources) {
            try {
                s.stop(now + 0.1);
            } catch {
                /* not started yet or already stopped */
            }
        }
        setTimeout(() => bus.disconnect(), 200);
    };
}

/** Renders the whole soundtrack (for the MP4 export) */
export async function renderReelAudio(sampleRate = 48000) {
    const ctx = new OfflineAudioContext(2, Math.ceil((REEL_DURATION + 0.2) * sampleRate), sampleRate);
    scheduleReel(ctx, ctx.destination, 0, 0);
    return ctx.startRendering();
}
