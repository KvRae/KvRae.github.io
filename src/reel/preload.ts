import { asset } from "../utils/content.ts";
import { REEL_IMAGES } from "./script.ts";

/** The recorded reel (npm run reel), offered for download when it exists (__REEL_MP4__) */
export const REEL_MP4 = asset("intro.mp4");

let loading: Promise<void> | null = null;

/** Loads and decodes the reel's pictures and fonts once, so no frame shows a half-loaded image */
export function preloadReel() {
    loading ??= Promise.all([
        ...REEL_IMAGES.map((src) => {
            const img = new Image();
            img.src = asset(src);
            return img.decode().catch(() => undefined);
        }),
        ...["400", "600", "700", "800"].map((w) => document.fonts.load(`${w} 64px "Bricolage Grotesque"`).catch(() => undefined)),
        document.fonts.load(`700 64px "Fira Code"`).catch(() => undefined),
    ]).then(() => document.fonts.ready.then(() => undefined));
    return loading;
}
