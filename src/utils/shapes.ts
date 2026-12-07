/**
 * M3 Expressive shapes as SVG paths: scalloped circles ("cookies") with a number of lobes and a lobe depth.
 * Every shape has the same 144 points, so any two of them can morph into each other (SMIL `animate` on `d`).
 */
export function cookiePath(lobes: number, size = 200, depth = 0.06) {
    const c = size / 2;
    const digits = size <= 1 ? 4 : 2;
    const points = Array.from({ length: 144 }, (_, i) => {
        const a = (i / 144) * Math.PI * 2;
        const r = c * (1 - depth + depth * Math.cos(lobes * a));
        return `${(c + r * Math.cos(a)).toFixed(digits)} ${(c + r * Math.sin(a)).toFixed(digits)}`;
    });
    return `M${points.join("L")}Z`;
}

/** The named shapes, as [lobes, depth] */
export const SHAPES = {
    cookie9: [9, 0.06],
    cookie4: [4, 0.14],
    flower: [6, 0.13],
    sunny: [12, 0.045],
    squircle: [4, 0.07],
} as const;

export type ShapeName = keyof typeof SHAPES;
export const SHAPE_NAMES = Object.keys(SHAPES) as ShapeName[];

/** A named shape in a size × size box (1 for clip paths in objectBoundingBox units) */
export const shapePath = (name: ShapeName, size = 200) => cookiePath(SHAPES[name][0], size, SHAPES[name][1]);
