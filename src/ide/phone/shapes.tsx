import type { CSSProperties, ReactNode } from "react";
import type { IconType } from "react-icons";
import { SHAPE_NAMES, type ShapeName, shapePath } from "../../utils/shapes.ts";
import { clipId, type Tone, TONE_CLASS } from "./tones.ts";

/* M3 Expressive shapes for the phone app: clip paths for images, filled shapes and shaped icon containers. */

/** The clip paths behind clipTo, in objectBoundingBox units so they fit any element */
export function ShapeDefs() {
    return (
        <svg aria-hidden width="0" height="0" className="absolute">
            <defs>
                {SHAPE_NAMES.map((name) => (
                    <clipPath key={name} id={clipId(name)} clipPathUnits="objectBoundingBox">
                        <path d={shapePath(name, 1)} />
                    </clipPath>
                ))}
            </defs>
        </svg>
    );
}

/** A filled shape (decoration behind avatars, numbers and icons) */
export function Shape({ name, className = "", style }: { name: ShapeName; className?: string; style?: CSSProperties }) {
    return (
        <svg aria-hidden viewBox="0 0 200 200" className={className} style={style}>
            <path d={shapePath(name)} />
        </svg>
    );
}

/**
 * An icon (or any content) on a tonal expressive shape. The shape is its own layer, so it can turn (m3x-wiggle on
 * hover of the parent) while the icon stays upright.
 */
export function ShapeIcon({ icon: Icon, shape = "cookie9", tone = "secondary", size = 40, children, className = "" }: { icon?: IconType; shape?: ShapeName; tone?: Tone; size?: number; children?: ReactNode; className?: string }) {
    return (
        <span className={`relative grid shrink-0 place-items-center ${TONE_CLASS[tone].text} ${className}`} style={{ width: size, height: size }}>
            <Shape name={shape} className={`m3x-wiggle absolute inset-0 h-full w-full ${TONE_CLASS[tone].fill}`} />
            <span className="relative grid place-items-center">{Icon ? <Icon size={Math.round(size * 0.48)} /> : children}</span>
        </span>
    );
}

/**
 * Verified badge: a scalloped M3 Expressive seal (sunny) in the primary colour with a check that draws in. Sized in
 * em, so it follows the name it sits next to; the seal pops in once and turns on hover while the check stays upright.
 */
export function VerifiedBadge({ className = "" }: { className?: string }) {
    return (
        <span role="img" aria-label="Verified" title="Verified profile" className={`verified-badge relative inline-grid shrink-0 place-items-center text-on-primary ${className}`}>
            <Shape name="sunny" className="verified-seal absolute inset-0 h-full w-full fill-primary" />
            <svg viewBox="0 0 24 24" aria-hidden className="verified-check relative h-[56%] w-[56%]">
                <path d="M5 12.5l4.3 4.3L19 7.2" pathLength={1} fill="none" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </span>
    );
}
