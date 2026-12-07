import { useEffect, useRef } from "react";

export type ParticleFace = "k" | "android" | "kotlin" | "java" | "kmp";

/** Particle color per logo (r,g,b) */
const COLORS: Record<ParticleFace, string> = {
    k: "244,206,20",
    android: "61,220,132",
    kotlin: "182,156,255",
    java: "255,165,82",
    kmp: "229,140,255",
};

interface Particle {
    mode: ParticleFace;
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    age: number;
    /** Seconds the particle lives; Infinity for ones that recycle at the screen edge */
    life: number;
    seed: number;
    /** Orbit (Android): angle, radius, angular speed */
    angle: number;
    radius: number;
    spin: number;
    /** Fade-out progress once the logo has changed (1 = fully visible) */
    fade: number;
    dying: boolean;
    burst: boolean;
    /** Binary digit (0 or 1), bright or faint; it sways a little and flips now and then */
    bit: number;
    faint: boolean;
    rot: number;
    nextFlip: number;
}

const FADE_IN = 0.7; // seconds
const FADE_OUT = 0.6;
const BURST_COUNT = 24;
const rand = (min: number, max: number) => min + Math.random() * (max - min);

const SPRITE = 64;
const BIT_FONT = '600 40px "Fira Code", ui-monospace, monospace';

/**
 * A binary digit with a soft glow, bright or faint, drawn once per colour and stamped with drawImage (much cheaper
 * than drawing text with shadowBlur every frame)
 */
function makeBitSprite(rgb: string, bit: number, faint: boolean) {
    const c = document.createElement("canvas");
    c.width = c.height = SPRITE;
    const g = c.getContext("2d")!;
    g.font = BIT_FONT;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = `rgba(${rgb},0.9)`;
    g.shadowBlur = faint ? 6 : 10;
    g.fillStyle = `rgba(${rgb},${faint ? 0.55 : 0.95})`;
    g.fillText(String(bit), SPRITE / 2, SPRITE / 2 + 2);
    return c;
}

/**
 * Splash background particles on one canvas, as floating binary digits (0 and 1) that flip now and then. Each logo has its own motion:
 * K sparks rise, Android particles orbit the icon, Kotlin streaks flow diagonally, Java steam curls upward.
 * When the logo changes the old particles fade out, the new pattern fades in and a burst leaves the icon.
 */
export default function SplashParticles({ face, getOrigin }: { face: ParticleFace; getOrigin: () => { x: number; y: number } }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const setFaceRef = useRef<(face: ParticleFace) => void>(() => {});
    const originRef = useRef(getOrigin);
    useEffect(() => {
        originRef.current = getOrigin;
    });

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;

        // sprites[face][bit][faint ? 1 : 0]; drawn again once the mono font has loaded
        const makeSprites = () =>
            Object.fromEntries(
                (Object.keys(COLORS) as ParticleFace[]).map((f) => [f, [0, 1].map((bit) => [makeBitSprite(COLORS[f], bit, false), makeBitSprite(COLORS[f], bit, true)])])
            ) as Record<ParticleFace, HTMLCanvasElement[][]>;
        let sprites = makeSprites();
        let disposed = false;
        document.fonts?.load(BIT_FONT).then(() => {
            if (!disposed) sprites = makeSprites();
        });
        let w = 0;
        let h = 0;
        let origin = { x: 0, y: 0 };
        let current: ParticleFace = "k";
        let particles: Particle[] = [];

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5); // sharp enough for soft dots, far fewer pixels
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            origin = originRef.current();
        };
        // Fewer particles on small screens
        const countFor = (mode: ParticleFace) => {
            const base = Math.round(Math.min(Math.max((w * h) / 26000, 16), 46));
            return mode === "kotlin" ? Math.round(base * 0.7) : base;
        };

        const make = (mode: ParticleFace, initial: boolean): Particle => {
            const p: Particle = {
                mode, x: 0, y: 0, vx: 0, vy: 0, size: rand(1.5, 3.2), age: initial ? rand(0, 2) : 0, life: Infinity, seed: rand(0, 1000), angle: 0, radius: 0, spin: 0, fade: 1, dying: false, burst: false,
                bit: Math.random() < 0.5 ? 0 : 1, faint: Math.random() < 0.35, rot: 0, nextFlip: rand(0.6, 3),
            };
            switch (mode) {
                case "k": // sparks rising from below
                    p.x = rand(0, w);
                    p.y = initial ? rand(0, h) : h + rand(0, 40);
                    p.vy = -rand(22, 55);
                    break;
                case "android": // satellites on tilted rings around the icon
                    p.radius = rand(80, Math.max(140, Math.min(w, h) * 0.48));
                    p.angle = rand(0, Math.PI * 2);
                    p.spin = rand(0.12, 0.35) * (Math.random() < 0.5 ? -1 : 1) * (160 / p.radius);
                    p.size = rand(1.5, 3);
                    break;
                case "kotlin": { // diagonal streaks, top-right to bottom-left
                    const speed = rand(140, 280);
                    p.vx = -speed * 0.75;
                    p.vy = speed;
                    // Enter along the top edge or the right edge
                    if (Math.random() < w / (w + h)) {
                        p.x = rand(0, w + h * 0.75);
                        p.y = initial ? rand(0, h) : -20;
                    } else {
                        p.x = w + 20;
                        p.y = rand(-h * 0.2, h);
                    }
                    p.size = rand(1.4, 2.6);
                    break;
                }
                case "java": // steam: rises in widening waves, grows, then fades
                    p.x = rand(0, w);
                    p.y = initial ? rand(h * 0.2, h) : h + rand(0, 30);
                    p.vy = -rand(30, 60);
                    p.life = rand(4, 7);
                    p.size = rand(2, 3.5);
                    break;
                case "kmp": { // shared code: dots fan out from the icon along six paths, one per platform
                    const a = (Math.floor(rand(0, 6)) / 6) * Math.PI * 2 + Math.PI / 6 + rand(-0.08, 0.08);
                    const speed = rand(70, 130);
                    const start = initial ? rand(50, Math.max(w, h) * 0.45) : rand(50, 70);
                    p.x = origin.x + Math.cos(a) * start;
                    p.y = origin.y + Math.sin(a) * start;
                    p.vx = Math.cos(a) * speed;
                    p.vy = Math.sin(a) * speed;
                    p.life = rand(3, 5);
                    p.size = rand(1.6, 3);
                    break;
                }
            }
            return p;
        };
        const fill = (mode: ParticleFace, initial: boolean) => {
            for (let i = 0; i < countFor(mode); i++) particles.push(make(mode, initial));
        };

        const burst = (mode: ParticleFace) => {
            for (let i = 0; i < BURST_COUNT; i++) {
                const a = (i / BURST_COUNT) * Math.PI * 2 + rand(-0.12, 0.12);
                const speed = rand(220, 460);
                particles.push({ ...make(mode, false), x: origin.x + Math.cos(a) * 40, y: origin.y + Math.sin(a) * 40, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, size: rand(2.5, 4.5), life: rand(0.9, 1.3), burst: true });
            }
        };

        setFaceRef.current = (next) => {
            if (next === current) return;
            current = next;
            origin = originRef.current();
            for (const p of particles) if (!p.burst) p.dying = true;
            fill(next, false);
            // New patterns start already spread out, so the screen never looks empty
            for (let i = 0; i < Math.round(countFor(next) * 0.6); i++) particles.push(make(next, true));
            burst(next);
        };

        resize();
        fill("k", true);

        let last = performance.now();
        let frame = 0;
        const tick = (now: number) => {
            const dt = Math.min((now - last) / 1000, 0.05); // no jumps after a hidden tab
            last = now;
            ctx.clearRect(0, 0, w, h);
            ctx.globalCompositeOperation = "lighter";

            const alive: Particle[] = [];
            for (const p of particles) {
                p.age += dt;
                if (p.dying) p.fade -= dt / FADE_OUT;
                if (p.fade <= 0 || p.age > p.life) {
                    if (!p.dying && !p.burst && p.life !== Infinity && p.mode === current) alive.push(make(p.mode, false));
                    continue;
                }

                let alpha = Math.min(p.age / FADE_IN, 1) * p.fade;
                let size = p.size;

                if (p.burst) {
                    const drag = Math.exp(-2.6 * dt);
                    p.vx *= drag;
                    p.vy *= drag;
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    alpha = (1 - p.age / p.life) * p.fade;
                } else if (p.mode === "k") {
                    p.y += p.vy * dt;
                    p.x += Math.sin(p.age * 1.3 + p.seed) * 12 * dt;
                    alpha *= 0.85;
                } else if (p.mode === "android") {
                    p.angle += p.spin * dt;
                    p.x = origin.x + Math.cos(p.angle) * p.radius;
                    p.y = origin.y + Math.sin(p.angle) * p.radius * 0.42; // tilted ring
                    alpha *= 0.55 + 0.4 * Math.sin(p.angle); // dimmer on the far side of the ring
                } else if (p.mode === "kotlin") {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    // Short trail behind the head
                    const len = 0.09;
                    ctx.strokeStyle = `rgba(${COLORS.kotlin},${(alpha * 0.45).toFixed(3)})`;
                    ctx.lineWidth = size * 0.8;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p.x - p.vx * len, p.y - p.vy * len);
                    ctx.stroke();
                } else if (p.mode === "kmp") {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    alpha *= Math.sin(Math.PI * Math.min(p.age / p.life, 1));
                } else {
                    // Java steam: sideways wave that widens as it rises; grows and fades with age
                    const t = p.age / p.life;
                    p.y += p.vy * dt;
                    p.x += Math.cos(p.age * 1.1 + p.seed) * (10 + 40 * t) * dt;
                    size = p.size * (1 + t * 1.8);
                    alpha *= Math.sin(Math.PI * Math.min(t, 1)) * 0.8;
                }

                // Recycle particles that left the screen
                const off = p.y < -40 || p.y > h + 60 || p.x < -60 || p.x > w + 60;
                if (off && p.mode !== "android") {
                    if (!p.dying && !p.burst && p.mode === current) alive.push(make(p.mode, false));
                    continue;
                }

                if (p.age > p.nextFlip) {
                    p.bit = 1 - p.bit;
                    p.nextFlip = p.age + rand(0.8, 3.5);
                }
                if (alpha > 0.01) {
                    const s = size * 8; // the sprite includes the glow around the digit
                    p.rot = Math.sin(p.age * 0.9 + p.seed) * 0.16; // a gentle sway: the digits float upright
                    ctx.globalAlpha = Math.min(alpha, 1);
                    ctx.save();
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.rot);
                    ctx.drawImage(sprites[p.mode][p.bit][p.faint ? 1 : 0], -s / 2, -s / 2, s, s);
                    ctx.restore();
                }
                alive.push(p);
            }
            ctx.globalAlpha = 1;
            particles = alive;
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);

        // Stop drawing while the tab is hidden
        const onVisibility = () => {
            cancelAnimationFrame(frame);
            if (!document.hidden) {
                last = performance.now();
                frame = requestAnimationFrame(tick);
            }
        };
        window.addEventListener("resize", resize);
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            disposed = true;
            cancelAnimationFrame(frame);
            window.removeEventListener("resize", resize);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, []);

    useEffect(() => {
        setFaceRef.current(face);
    }, [face]);

    return <canvas ref={canvasRef} className="splash-canvas pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}
