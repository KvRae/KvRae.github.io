import type { ShapeName } from "../../utils/shapes.ts";

/*
 * Material You for the phone app: original wallpapers drawn in code (gradients and expressive shapes) and the M3
 * colour scheme generated from each wallpaper's seed colour. Tonal palettes are built in OKLCH: a tone (M3's L*,
 * 0–100) becomes an OKLCH lightness, the seed's hue and a fixed chroma per palette (tonal spot: a calm primary,
 * a quiet secondary, a tertiary 60° round the wheel), clipped into sRGB by lowering the chroma.
 */

/* ---------- Colour maths (OKLCH ↔ sRGB) ---------- */

type Rgb = [number, number, number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function oklchToRgb(l: number, c: number, hDeg: number): Rgb {
    const h = (hDeg * Math.PI) / 180;
    const a = c * Math.cos(h);
    const b = c * Math.sin(h);
    const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        fromLinear(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
        fromLinear(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
        fromLinear(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
    ];
}

function hexToOklch(hex: string): { l: number; c: number; h: number } {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => toLinear(v / 255));
    const l = Math.cbrt(0.4122214708 * r + 0.5363069929 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

const inGamut = ([r, g, b]: Rgb) => [r, g, b].every((v) => v >= -0.0005 && v <= 1.0005);
const hex = (rgb: Rgb) => `#${rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("")}`;

/** M3 tone (CIE L*, 0–100) as an OKLCH lightness: both follow the cube root of luminance */
const toneToL = (tone: number) => Math.cbrt(tone > 8 ? ((tone + 16) / 116) ** 3 : tone / 903.3);

/** A colour of a tonal palette: hue and chroma kept, chroma lowered until it fits in sRGB */
function toneColor(hue: number, chroma: number, tone: number): string {
    const l = toneToL(tone);
    if (inGamut(oklchToRgb(l, chroma, hue))) return hex(oklchToRgb(l, chroma, hue));
    let lo = 0;
    let hi = chroma;
    for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2;
        if (inGamut(oklchToRgb(l, mid, hue))) lo = mid;
        else hi = mid;
    }
    return hex(oklchToRgb(l, lo, hue));
}

/* ---------- Scheme ---------- */

export const ROLE_NAMES = [
    "primary",
    "on-primary",
    "primary-container",
    "on-primary-container",
    "secondary",
    "on-secondary",
    "secondary-container",
    "on-secondary-container",
    "tertiary",
    "on-tertiary",
    "tertiary-container",
    "on-tertiary-container",
    "surface",
    "surface-container-lowest",
    "surface-container-low",
    "surface-container",
    "surface-container-high",
    "surface-container-highest",
    "surface-bright",
    "on-surface",
    "on-surface-variant",
    "outline",
    "outline-variant",
    "inverse-surface",
    "inverse-on-surface",
    "inverse-primary",
] as const;
export type RoleName = (typeof ROLE_NAMES)[number];
export type Scheme = Record<RoleName, string>;
export type PhoneTheme = "dark" | "light";

/** The role → [light tone, dark tone] table of an M3 scheme, per palette */
const TONES: Record<RoleName, ["p" | "s" | "t" | "n" | "nv", number, number]> = {
    primary: ["p", 40, 80],
    "on-primary": ["p", 100, 20],
    "primary-container": ["p", 90, 30],
    "on-primary-container": ["p", 10, 90],
    secondary: ["s", 40, 80],
    "on-secondary": ["s", 100, 20],
    "secondary-container": ["s", 90, 30],
    "on-secondary-container": ["s", 10, 90],
    tertiary: ["t", 40, 80],
    "on-tertiary": ["t", 100, 20],
    "tertiary-container": ["t", 90, 30],
    "on-tertiary-container": ["t", 10, 90],
    surface: ["n", 98, 6],
    "surface-container-lowest": ["n", 100, 4],
    "surface-container-low": ["n", 96, 10],
    "surface-container": ["n", 94, 12],
    "surface-container-high": ["n", 92, 17],
    "surface-container-highest": ["n", 90, 22],
    "surface-bright": ["n", 98, 24],
    "on-surface": ["n", 10, 90],
    "on-surface-variant": ["nv", 30, 80],
    outline: ["nv", 50, 60],
    "outline-variant": ["nv", 80, 30],
    "inverse-surface": ["n", 20, 90],
    "inverse-on-surface": ["n", 95, 20],
    "inverse-primary": ["p", 80, 40],
};

/** Hue offset and OKLCH chroma of each palette (tonal spot) */
const PALETTES = { p: [0, 0.12], s: [0, 0.045], t: [60, 0.08], n: [0, 0.012], nv: [0, 0.022] } as const;

/** Light or dark M3 scheme from a seed colour */
export function schemeFromSeed(seed: string, theme: PhoneTheme): Scheme {
    const { h } = hexToOklch(seed);
    const out = {} as Scheme;
    for (const role of ROLE_NAMES) {
        const [palette, light, dark] = TONES[role];
        const [offset, chroma] = PALETTES[palette];
        out[role] = toneColor((h + offset) % 360, chroma, theme === "light" ? light : dark);
    }
    return out;
}

/** The three accents a palette swatch shows (tone 80 of primary, secondary and tertiary, as the system picker does) */
export function swatchFromSeed(seed: string): [string, string, string] {
    const { h } = hexToOklch(seed);
    return [toneColor(h, PALETTES.p[1], 80), toneColor(h, PALETTES.s[1] * 1.6, 80), toneColor((h + 60) % 360, PALETTES.t[1], 80)];
}

/* ---------- Wallpapers ---------- */

/** A shape of a wallpaper's artwork, in a 90 × 160 box; `fill` indexes the theme's shape colours */
export interface WallShape {
    shape: ShapeName;
    x: number;
    y: number;
    size: number;
    rotate?: number;
    fill: 0 | 1 | 2;
}

export interface Wallpaper {
    id: string;
    name: string;
    seed: string;
    light: { bg: string; fills: [string, string, string] };
    dark: { bg: string; fills: [string, string, string] };
    art: WallShape[];
}

export const DEFAULT_WALLPAPER = "default";

export const WALLPAPERS: Wallpaper[] = [
    {
        id: DEFAULT_WALLPAPER,
        name: "KvRae gold",
        seed: "#f4ce14",
        light: { bg: "linear-gradient(170deg, #fff9ee 0%, #f8ecb8 100%)", fills: ["#f4ce14", "#eee2bc", "#c5ecc9"] },
        dark: { bg: "linear-gradient(170deg, #15130b 0%, #3b3205 100%)", fills: ["#8a7406", "#4f462a", "#2f4d30"] },
        art: [
            { shape: "sunny", x: 22, y: 50, size: 46, fill: 0 },
            { shape: "cookie4", x: 58, y: 112, size: 26, rotate: 20, fill: 1 },
        ],
    },
    {
        id: "sunrise",
        name: "Sunrise",
        seed: "#e8833a",
        light: { bg: "linear-gradient(170deg, #ffe2b8 0%, #ffc49a 48%, #f9b7c4 100%)", fills: ["#ffb25c", "#ff8f6b", "#fff1d6"] },
        dark: { bg: "linear-gradient(170deg, #2a1520 0%, #4f2226 52%, #8a3f22 100%)", fills: ["#c8662c", "#e08a3c", "#5d2a33"] },
        art: [
            { shape: "sunny", x: 12, y: 58, size: 66, fill: 0 },
            { shape: "cookie9", x: -24, y: 118, size: 80, fill: 1 },
            { shape: "flower", x: 62, y: 18, size: 18, rotate: 12, fill: 2 },
        ],
    },
    {
        id: "forest",
        name: "Forest",
        seed: "#3c8c5a",
        light: { bg: "linear-gradient(180deg, #e3f4df 0%, #b9e0bf 55%, #86c399 100%)", fills: ["#5fa877", "#7fbf8e", "#2f7a4c"] },
        dark: { bg: "linear-gradient(180deg, #0d1f16 0%, #173a28 55%, #235c3c 100%)", fills: ["#2f7a4c", "#3f9461", "#14301f"] },
        art: [
            { shape: "flower", x: -18, y: 96, size: 62, rotate: 8, fill: 0 },
            { shape: "flower", x: 46, y: 112, size: 56, rotate: 30, fill: 2 },
            { shape: "cookie4", x: 56, y: 22, size: 22, rotate: 15, fill: 1 },
        ],
    },
    {
        id: "ocean",
        name: "Ocean",
        seed: "#2b78c2",
        light: { bg: "linear-gradient(200deg, #dcefff 0%, #a8d2f5 50%, #6aa8de 100%)", fills: ["#4f93d1", "#8cc4f0", "#ffffff"] },
        dark: { bg: "linear-gradient(200deg, #07162b 0%, #0f3157 55%, #17598a 100%)", fills: ["#1d6aa8", "#2b86c4", "#2a4f78"] },
        art: [
            { shape: "cookie9", x: 18, y: 100, size: 96, rotate: 10, fill: 0 },
            { shape: "cookie4", x: 10, y: 34, size: 14, fill: 2 },
            { shape: "cookie4", x: 62, y: 58, size: 9, rotate: 30, fill: 2 },
            { shape: "squircle", x: 54, y: 14, size: 22, rotate: 20, fill: 1 },
        ],
    },
    {
        id: "lavender",
        name: "Lavender",
        seed: "#8a6fd1",
        light: { bg: "linear-gradient(160deg, #f3ecff 0%, #dccdf8 50%, #c2adef 100%)", fills: ["#a58be6", "#e7dcff", "#8a6fd1"] },
        dark: { bg: "linear-gradient(160deg, #160f2b 0%, #2e2152 55%, #4a3683 100%)", fills: ["#5b44a0", "#3a2a6b", "#7c63c8"] },
        art: [
            { shape: "squircle", x: 44, y: 8, size: 50, rotate: 15, fill: 0 },
            { shape: "flower", x: -14, y: 70, size: 44, fill: 1 },
            { shape: "sunny", x: 52, y: 116, size: 32, fill: 2 },
        ],
    },
    {
        id: "coral",
        name: "Coral",
        seed: "#e45f5f",
        light: { bg: "linear-gradient(150deg, #ffe6e1 0%, #ffc2b8 50%, #f69a96 100%)", fills: ["#ef7f7a", "#ffd9d2", "#d9534f"] },
        dark: { bg: "linear-gradient(150deg, #2a0f12 0%, #56202a 55%, #8c3438 100%)", fills: ["#a83f41", "#6e2730", "#c9584f"] },
        art: [
            { shape: "cookie9", x: 40, y: -14, size: 64, fill: 0 },
            { shape: "cookie4", x: -10, y: 96, size: 50, rotate: 25, fill: 1 },
            { shape: "sunny", x: 60, y: 124, size: 22, fill: 2 },
        ],
    },
];

export const wallpaperById = (id: string) => WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0];

const WALLPAPER_KEY = "kvrae-phone-wallpaper";
export const loadWallpaper = () => wallpaperById(localStorage.getItem(WALLPAPER_KEY) ?? DEFAULT_WALLPAPER).id;
export const saveWallpaper = (id: string) => localStorage.setItem(WALLPAPER_KEY, id);

/** The scheme a wallpaper sets on the phone; the default keeps the hand-tuned gold scheme in index.css */
export const wallpaperScheme = (id: string, theme: PhoneTheme): Scheme | null => (id === DEFAULT_WALLPAPER ? null : schemeFromSeed(wallpaperById(id).seed, theme));

/** The swatch of a wallpaper: the default shows the gold scheme's own accents */
export const wallpaperSwatch = (w: Wallpaper): [string, string, string] => (w.id === DEFAULT_WALLPAPER ? ["#f4ce14", "#d3c6a1", "#acd0a9"] : swatchFromSeed(w.seed));
