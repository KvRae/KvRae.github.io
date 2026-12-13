import type { CSSProperties } from "react";
import type { ShapeName } from "../../utils/shapes.ts";

/** Id of a shape's clip path (ShapeDefs in shapes.tsx renders them) */
export const clipId = (name: ShapeName) => `m3x-clip-${name}`;

/** Clips an element to an M3 Expressive shape */
export const clipTo = (name: ShapeName): CSSProperties => ({ clipPath: `url(#${clipId(name)})` });

export type Tone = "primary" | "secondary" | "tertiary";
export const TONES: Tone[] = ["primary", "secondary", "tertiary"];

/** Container colour (as a background and as an SVG fill) and content colour for a tone */
export const TONE_CLASS: Record<Tone, { bg: string; fill: string; text: string }> = {
    primary: { bg: "bg-primary-container", fill: "fill-primary-container", text: "text-on-primary-container" },
    secondary: { bg: "bg-secondary-container", fill: "fill-secondary-container", text: "text-on-secondary-container" },
    tertiary: { bg: "bg-tertiary-container", fill: "fill-tertiary-container", text: "text-on-tertiary-container" },
};

/** Tones cycle through primary, secondary and tertiary */
export const toneAt = (i: number): Tone => TONES[i % TONES.length];
