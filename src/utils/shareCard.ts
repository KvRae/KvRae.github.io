/**
 * The easter egg share card (progress, or the master edition once all are found): a 1080×1080 PNG drawn on a canvas in M3 Expressive style, in the light or dark
 * scheme (the colour roles are read from a `.m3-dark`/`.m3-light` element, so the card follows the site's palette).
 * Square, so it shows whole in a LinkedIn comment on a phone and on desktop.
 */
import { ACHIEVEMENT_TOTAL } from "./achievements.ts";
import { about } from "./content.ts";
import { shapePath, type ShapeName } from "./shapes.ts";

export const CARD_SIZE = 1080;
const FONT = '"Bricolage Grotesque", system-ui, sans-serif';
export const SITE = __HOMEPAGE__.replace(/^https?:\/\//, "").replace(/\/$/, "");

const ROLES = [
    "surface", "surface-container", "surface-container-high", "on-surface", "on-surface-variant", "outline-variant",
    "primary", "on-primary", "primary-container", "on-primary-container",
    "secondary-container", "on-secondary-container", "tertiary-container", "on-tertiary-container",
] as const;
type Role = (typeof ROLES)[number];
export type Scheme = Record<Role, string>;

/** The colour roles in effect on an element (one inside `.m3-dark` or `.m3-light`) */
export function readScheme(el: Element): Scheme {
    const css = getComputedStyle(el);
    return Object.fromEntries(ROLES.map((r) => [r, css.getPropertyValue(`--color-${r}`).trim()])) as Scheme;
}

export interface CardIcon {
    /** The icon's <svg> markup, drawn in its own colour */
    svg: string;
    shape: ShapeName;
    /** Unlocked: drawn in colour; otherwise a dashed outline with a "?" */
    found: boolean;
}

export interface CardInput {
    scheme: Scheme;
    /** Optional: who earned it */
    name: string;
    /** The badge's icon: the trophy once all are found, an egg before */
    trophy: string;
    /** Every achievement's icon, in list order */
    icons: CardIcon[];
    /** Unlock times (ms), to say when it was finished and how long it took */
    times: number[];
}

const path = (name: ShapeName, size: number) => new Path2D(shapePath(name, size));

/** An icon's svg markup as an image in a given colour */
function svgImage(svg: string, color: string): Promise<HTMLImageElement> {
    // Set through the DOM (React's markup may already carry a style attribute), serialized as standalone SVG
    const el = new DOMParser().parseFromString(svg, "text/html").querySelector("svg")!;
    el.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    el.setAttribute("width", "96");
    el.setAttribute("height", "96");
    el.style.color = color;
    const markup = new XMLSerializer().serializeToString(el).replace(/currentColor/g, color);
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
    });
}

/** A shape centred on (x, y), turned by `turn` radians */
function shapeAt(ctx: CanvasRenderingContext2D, name: ShapeName, x: number, y: number, size: number, fill: string, turn = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.translate(-size / 2, -size / 2);
    ctx.fillStyle = fill;
    ctx.fill(path(name, size));
    ctx.restore();
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
}

const duration = (ms: number) => {
    const min = Math.max(1, Math.round(ms / 60000));
    if (min < 60) return `${min} min`;
    const h = Math.floor(min / 60);
    if (h < 48) return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
    return `${Math.round(h / 24)} days`;
};

/** The largest font size (down to `min`) at which `text` fits `width` */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, max: number, min: number, width: number) {
    let size = max;
    for (; size > min; size -= 2) {
        ctx.font = `${weight} ${size}px ${FONT}`;
        if (ctx.measureText(text).width <= width) break;
    }
    ctx.font = `${weight} ${size}px ${FONT}`;
    return size;
}

/** A small deterministic random, so the confetti lands in the same places on every redraw */
function seeded(seed: number) {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
}

/**
 * Draws the card and returns it as a PNG. Two designs: the progress card (any number found: the found ones in colour,
 * the rest as dashed "?" shapes, a progress bar) and, once all are found, the master edition (sunburst rays behind the
 * trophy, a gradient frame, a "100%" seal and confetti).
 */
export async function drawShareCard({ scheme: c, name, trophy, icons, times }: CardInput): Promise<Blob> {
    await Promise.all([document.fonts.load(`800 64px ${FONT}`), document.fonts.load(`600 24px ${FONT}`)]).catch(() => undefined);
    const S = CARD_SIZE;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = S;
    const ctx = canvas.getContext("2d")!;
    const tones: [string, string][] = [
        [c["primary-container"], c["on-primary-container"]],
        [c["secondary-container"], c["on-secondary-container"]],
        [c["tertiary-container"], c["on-tertiary-container"]],
    ];
    const found = icons.filter((i) => i.found).length;
    const total = icons.length;
    const master = found === total;
    const M = 40;
    const L = M + 52;
    const tx = L + 120, ty = M + 220;

    // Background and big shapes at the edges
    ctx.fillStyle = c.surface;
    ctx.fillRect(0, 0, S, S);
    ctx.globalAlpha = master ? 0.7 : 0.45;
    shapeAt(ctx, "sunny", S - 90, 60, 560, c["primary-container"], 0.2);
    ctx.globalAlpha = 0.35;
    shapeAt(ctx, "flower", 40, S - 40, 420, c["tertiary-container"], 0.4);
    ctx.globalAlpha = 1;

    // The card itself: a large rounded surface; the master edition gets a gradient frame
    ctx.beginPath();
    ctx.roundRect(M, M, S - 2 * M, S - 2 * M, 56);
    ctx.fillStyle = c["surface-container"];
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.globalAlpha = 1;
    if (master) {
        const g = ctx.createLinearGradient(M, M, S - M, S - M);
        g.addColorStop(0, c.primary);
        g.addColorStop(0.5, c["tertiary-container"]);
        g.addColorStop(1, c.primary);
        ctx.lineWidth = 8;
        ctx.strokeStyle = g;
    } else {
        ctx.lineWidth = 2;
        ctx.strokeStyle = c["outline-variant"];
    }
    ctx.stroke();

    // Master edition: sunburst rays from the trophy, clipped to the card, and confetti around it
    if (master) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(M, M, S - 2 * M, S - 2 * M, 56);
        ctx.clip();
        const rays = 24, R = 400;
        ctx.fillStyle = c.primary;
        ctx.globalAlpha = 0.1;
        for (let i = 0; i < rays; i++) {
            const a0 = (i / rays) * Math.PI * 2, a1 = a0 + Math.PI / rays;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(tx + Math.cos(a0) * R, ty + Math.sin(a0) * R);
            ctx.lineTo(tx + Math.cos(a1) * R, ty + Math.sin(a1) * R);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
        ctx.globalAlpha = 1;
        const rand = seeded(40);
        const confetti: ShapeName[] = ["cookie4", "sunny", "flower", "cookie9"];
        for (let i = 0; i < 14; i++) {
            const ang = rand() * Math.PI * 2, dist = 150 + rand() * 60;
            const x = tx + Math.cos(ang) * dist, y = ty + Math.sin(ang) * dist * 0.85;
            if (y < M + 90 || x < M + 20) continue;
            shapeAt(ctx, confetti[i % 4], x, y, 14 + rand() * 14, i % 3 ? c.primary : c["tertiary-container"], rand() * 3);
        }
    }

    ctx.textBaseline = "alphabetic";

    // Overline
    ctx.font = `700 24px ${FONT}`;
    ctx.fillStyle = c.primary;
    ctx.letterSpacing = "4px";
    ctx.fillText(master ? "ACHIEVEMENT UNLOCKED · ALL OF THEM" : "EASTER EGG HUNT · IN PROGRESS", L, M + 72);
    ctx.letterSpacing = "0px";

    // The badge: the trophy on a cookie with a sunny halo, or the egg on a tonal flower while still hunting
    if (master) {
        shapeAt(ctx, "sunny", tx, ty, 268, c["primary-container"], 0.15);
        shapeAt(ctx, "cookie9", tx, ty, 220, c.primary);
    } else {
        shapeAt(ctx, "flower", tx, ty, 250, c["secondary-container"], 0.3);
        shapeAt(ctx, "cookie9", tx, ty, 200, c["primary-container"]);
    }
    const cup = await svgImage(trophy, master ? c["on-primary"] : c["on-primary-container"]);
    ctx.drawImage(cup, tx - 64, ty - 64, 128, 128);

    // The count, big
    const nx = L + 280;
    ctx.fillStyle = c["on-surface"];
    ctx.font = `800 190px ${FONT}`;
    ctx.letterSpacing = "-6px";
    const n = String(found);
    ctx.fillText(n, nx, ty + 50);
    const w = ctx.measureText(n).width;
    ctx.font = `800 96px ${FONT}`;
    ctx.fillStyle = c.primary;
    ctx.fillText(`/${total}`, nx + w + 6, ty + 50);
    ctx.letterSpacing = "0px";
    ctx.font = `600 30px ${FONT}`;
    ctx.fillStyle = c["on-surface-variant"];
    ctx.fillText("hidden easter eggs found", nx + 6, ty + 98);

    if (master) {
        // A "100%" seal stuck on the top-right corner
        const sx = S - M - 78, sy = M + 78;
        shapeAt(ctx, "sunny", sx, sy, 172, c.primary, 0.3);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(0.22);
        ctx.fillStyle = c["on-primary"];
        ctx.textAlign = "center";
        ctx.font = `800 44px ${FONT}`;
        ctx.fillText("100%", 0, 8);
        ctx.font = `800 15px ${FONT}`;
        ctx.letterSpacing = "2px";
        ctx.fillText("MASTER", 0, 34);
        ctx.restore();
        ctx.letterSpacing = "0px";
    } else {
        // Progress bar under the count: a filled pill on a tonal track
        const bx = nx + 6, by = ty + 124, bw = S - L - bx, bh = 16;
        pill(ctx, bx, by, bw, bh);
        ctx.fillStyle = c["surface-container-high"];
        ctx.fill();
        pill(ctx, bx, by, Math.max(bh, (bw * found) / total), bh);
        ctx.fillStyle = c.primary;
        ctx.fill();
    }

    // Headline and where
    const hy = M + 428;
    const gridW = S - 2 * L;
    ctx.fillStyle = c["on-surface"];
    ctx.letterSpacing = "-1.5px";
    const headline = master ? "I found every single one." : found === 1 ? "I found my first one. Your turn?" : `I found ${found}. Can you beat that?`;
    fit(ctx, headline, 800, 64, 40, gridW);
    ctx.fillText(headline, L, hy);
    ctx.letterSpacing = "0px";
    ctx.font = `500 30px ${FONT}`;
    ctx.fillStyle = c["on-surface-variant"];
    ctx.fillText(`On ${about.fullName.trim()}'s portfolio, ${SITE}`, L, hy + 50);

    // Every achievement on its shape: found ones in their tonal colours, the rest a dashed outline with a "?"
    const cols = 10;
    const rows = Math.ceil(icons.length / cols);
    const cell = gridW / cols;
    const size = Math.min(cell - 12, 70);
    const gy = hy + 78;
    const images = await Promise.all(icons.map((ic, i) => (ic.found ? svgImage(ic.svg, tones[i % 3][1]) : null)));
    icons.forEach((ic, i) => {
        const x = L + cell * (i % cols) + cell / 2;
        const y = gy + cell * Math.floor(i / cols) + cell / 2;
        const turn = (i * 0.37) % Math.PI;
        const img = images[i];
        if (img) {
            shapeAt(ctx, ic.shape, x, y, size, tones[i % 3][0], turn);
            const s = size * 0.5;
            ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
            return;
        }
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(turn);
        ctx.translate(-size / 2, -size / 2);
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = c["outline-variant"];
        ctx.stroke(path(ic.shape, size));
        ctx.restore();
        ctx.font = `700 26px ${FONT}`;
        ctx.textAlign = "center";
        ctx.fillStyle = c["on-surface-variant"];
        ctx.globalAlpha = 0.7;
        ctx.fillText("?", x, y + 9);
        ctx.globalAlpha = 1;
        ctx.textAlign = "start";
    });

    // Footer: who, when, how long (or how many to go); the site in a primary pill
    const fy = gy + cell * rows + 46;
    ctx.font = `700 28px ${FONT}`;
    ctx.fillStyle = c["on-surface"];
    const who = name.trim();
    ctx.fillText(master ? (who ? `Earned by ${who}` : "Earned in the wild") : who ? `Hunted by ${who}` : "Still hunting", L, fy);
    ctx.font = `500 24px ${FONT}`;
    ctx.fillStyle = c["on-surface-variant"];
    const fmt = (t: number) => new Date(t).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
    if (master && times.length) {
        const first = Math.min(...times), last = Math.max(...times);
        ctx.fillText(`${fmt(last)} · found in ${duration(last - first)}`, L, fy + 36);
    } else if (!master) {
        const left = total - found;
        ctx.fillText(`${times.length ? `Since ${fmt(Math.min(...times))} · ` : ""}${left} still hidden`, L, fy + 36);
    }
    ctx.font = `800 28px ${FONT}`;
    const pw = ctx.measureText(SITE).width + 56;
    const px = S - L - pw, py = fy - 36;
    pill(ctx, px, py, pw, 64);
    ctx.fillStyle = c.primary;
    ctx.fill();
    ctx.fillStyle = c["on-primary"];
    ctx.fillText(SITE, px + 28, py + 42);

    return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}

/** Window event that opens the share card dialog (mounted with AchievementToast) */
export const SHARE_CARD_EVENT = "kvrae-share-card";
export const openShareCard = () => window.dispatchEvent(new Event(SHARE_CARD_EVENT));

/** The text to post with the card */
export const shareCaption = (found: number) =>
    found >= ACHIEVEMENT_TOTAL
        ? `I found all ${ACHIEVEMENT_TOTAL} hidden easter eggs on ${about.fullName.trim()}'s portfolio 🏆 Can you? ${__HOMEPAGE__}`
        : `I found ${found} of the ${ACHIEVEMENT_TOTAL} hidden easter eggs on ${about.fullName.trim()}'s portfolio 🥚 Can you find more? ${__HOMEPAGE__}`;
