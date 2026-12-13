import { about } from "../utils/content.ts";

/**
 * The alias's joke title ("Senior Vibe Coder"), owned up to: while it shows, a line strikes it through and an
 * "Oops!" sticker pops on it, just before the real name and the real role take over (`.vibe-*` in index.css, played
 * each time its `.avatar-name` span turns on). Screen readers get the correction in words.
 */
/** `side` puts the sticker beside the title instead of on its top corner, for boxes that clip above (the splash caption) */
export default function VibeRole({ side = false }: { side?: boolean }) {
    return (
        <span className="vibe-role relative inline-block">
            <span aria-hidden>{about.aliasRole}</span>
            <span className="sr-only">{about.aliasRole} (just kidding, I'm a software engineer)</span>
            <span className="vibe-strike pointer-events-none absolute inset-x-[-0.1em] top-[54%] h-[0.12em] rounded-full bg-error" aria-hidden />
            <span className={`vibe-oops pointer-events-none absolute ${side ? "left-full top-[0.4em] ml-[0.45em]" : "-right-[1.3em] -top-[0.95em]"} whitespace-nowrap rounded-full bg-error px-[0.5em] py-[0.12em] text-[0.62em] font-extrabold leading-tight text-surface shadow-md`} aria-hidden>
                Oops!
            </span>
        </span>
    );
}
