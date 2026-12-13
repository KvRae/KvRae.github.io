import { K_PATH } from "../components/logoPath.ts";
import { ShapeDefs } from "../ide/phone/shapes.tsx";
import { ease, mix, prog, shapeClip } from "./motion.ts";
import { REEL_H, REEL_W, REVEAL, SCENES } from "./scenes.tsx";
import { HOMEPAGE } from "./script.ts";

/** Radius a shape needs to cover the stage from (x, y) */
const cover = (x: number, y: number, depth = 0.14) =>
    Math.max(Math.hypot(x, y), Math.hypot(REEL_W - x, y), Math.hypot(x, REEL_H - y), Math.hypot(REEL_W - x, REEL_H - y)) / (1 - depth);

/** The site's address in a corner, so a clip shared on its own still says where it's from */
function Mark() {
    return (
        <div className="absolute bottom-[38px] right-[48px] flex items-center gap-3 text-[26px] font-bold opacity-60">
            <svg viewBox="0 0 127 131" className="h-[34px] w-[34px]" fill="none" aria-hidden>
                <rect x="3.5" y="3.5" width="119.896" height="123.48" rx="10.5" stroke="currentColor" strokeWidth="9" />
                <path d={K_PATH} fill="currentColor" />
            </svg>
            {HOMEPAGE}
        </div>
    );
}

/** One frame of the reel at time t (seconds) */
export function ReelStage({ t }: { t: number }) {
    return (
        <div className="m3-dark relative overflow-hidden bg-surface font-sans text-on-surface select-none" style={{ width: REEL_W, height: REEL_H }} aria-hidden>
            <ShapeDefs />
            {SCENES.map((s, i) => {
                const next = SCENES[i + 1];
                const visible = t >= s.start && (!next || t < next.start + REVEAL);
                if (!visible) return null;
                const lt = t - s.start;
                // The scene opens from its origin in its shape, turning as it grows
                const k = i === 0 ? 1 : ease.emph(prog(lt, 0, REVEAL));
                const [x, y] = s.origin;
                const clip = k < 1 ? shapeClip(s.shape, x, y, cover(x, y) * k, mix(-70, 0, k)) : undefined;
                return (
                    <div key={s.id} className={`absolute inset-0 overflow-hidden ${s.bg}`} style={{ clipPath: clip, zIndex: i }}>
                        {s.render(lt)}
                        {!s.noMark && i > 0 && <Mark />}
                    </div>
                );
            })}
        </div>
    );
}
