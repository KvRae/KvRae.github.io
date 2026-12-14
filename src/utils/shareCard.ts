/**
 * The "all achievements found" share card: a 1080×1080 PNG drawn on a canvas in M3 Expressive style, in the light or dark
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
}

export interface CardInput {
    scheme: Scheme;
    /** Optional: who earned it */
    name: string;
    /** Every achievement's icon, in list order (trophy first) */
    trophy: string;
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

/** Draws the card and returns it as a PNG */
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

    // Background and big turning shapes at the edges
    ctx.fillStyle = c.surface;
    ctx.fillRect(0, 0, S, S);
    ctx.globalAlpha = 0.55;
    shapeAt(ctx, "sunny", S - 90, 60, 560, c["primary-container"], 0.2);
    ctx.globalAlpha = 0.35;
    shapeAt(ctx, "flower", 40, S - 40, 420, c["tertiary-container"], 0.4);
    ctx.globalAlpha = 1;

    // The card itself: a large rounded surface with an outline
    const M = 40;
    ctx.beginPath();
    ctx.roundRect(M, M, S - 2 * M, S - 2 * M, 56);
    ctx.fillStyle = c["surface-container"];
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    ctx.strokeStyle = c["outline-variant"];
    ctx.stroke();

    const L = M + 52;
    ctx.textBaseline = "alphabetic";

    // Overline
    ctx.font = `700 24px ${FONT}`;
    ctx.fillStyle = c.primary;
    ctx.letterSpacing = "4px";
    ctx.fillText("ACHIEVEMENT UNLOCKED · ALL OF THEM", L, M + 72);
    ctx.letterSpacing = "0px";

    // Trophy on a cookie, with a sunny halo behind it
    const tx = L + 120, ty = M + 220;
    shapeAt(ctx, "sunny", tx, ty, 268, c["primary-container"], 0.15);
    shapeAt(ctx, "cookie9", tx, ty, 220, c.primary);
    const cup = await svgImage(trophy, c["on-primary"]);
    ctx.drawImage(cup, tx - 64, ty - 64, 128, 128);

    // The count, big
    const nx = L + 280;
    ctx.fillStyle = c["on-surface"];
    ctx.font = `800 190px ${FONT}`;
    ctx.letterSpacing = "-6px";
    const all = String(ACHIEVEMENT_TOTAL);
    ctx.fillText(all, nx, ty + 50);
    const w = ctx.measureText(all).width;
    ctx.font = `800 96px ${FONT}`;
    ctx.fillStyle = c.primary;
    ctx.fillText(`/${all}`, nx + w + 6, ty + 50);
    ctx.letterSpacing = "0px";
    ctx.font = `600 30px ${FONT}`;
    ctx.fillStyle = c["on-surface-variant"];
    ctx.fillText("hidden easter eggs found", nx + 6, ty + 98);

    // Headline and where
    const hy = M + 428;
    ctx.fillStyle = c["on-surface"];
    ctx.font = `800 64px ${FONT}`;
    ctx.letterSpacing = "-1.5px";
    ctx.fillText("I found every single one.", L, hy);
    ctx.letterSpacing = "0px";
    ctx.font = `500 30px ${FONT}`;
    ctx.fillStyle = c["on-surface-variant"];
    ctx.fillText(`On ${about.fullName.trim()}'s portfolio, ${SITE}`, L, hy + 50);

    // Every achievement's icon on its shape, cycling the tonal containers
    const cols = 10;
    const rows = Math.ceil(icons.length / cols);
    const gridW = S - 2 * L;
    const cell = gridW / cols;
    const size = Math.min(cell - 12, 70);
    const gy = hy + 78;
    const images = await Promise.all(icons.map((ic, i) => svgImage(ic.svg, tones[i % 3][1])));
    icons.forEach((ic, i) => {
        const x = L + cell * (i % cols) + cell / 2;
        const y = gy + cell * Math.floor(i / cols) + cell / 2;
        shapeAt(ctx, ic.shape, x, y, size, tones[i % 3][0], (i * 0.37) % Math.PI);
        const s = size * 0.5;
        ctx.drawImage(images[i], x - s / 2, y - s / 2, s, s);
    });

    // Footer: who, when, how long; the site in a primary pill
    const fy = gy + cell * rows + 46;
    ctx.font = `700 28px ${FONT}`;
    ctx.fillStyle = c["on-surface"];
    const who = name.trim();
    ctx.fillText(who ? `Earned by ${who}` : "Earned in the wild", L, fy);
    if (times.length) {
        const first = Math.min(...times), last = Math.max(...times);
        const date = new Date(last).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
        ctx.font = `500 24px ${FONT}`;
        ctx.fillStyle = c["on-surface-variant"];
        ctx.fillText(`${date} · found in ${duration(last - first)}`, L, fy + 36);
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
export const shareCaption = () =>
    `I found all ${ACHIEVEMENT_TOTAL} hidden easter eggs on ${about.fullName.trim()}'s portfolio 🏆 Can you? ${__HOMEPAGE__}`;
