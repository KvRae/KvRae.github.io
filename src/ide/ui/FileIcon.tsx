import { useId } from "react";
import type { Lang } from "../files.tsx";
import { asset } from "../../utils/content.ts";

/*
 * File icons: a little page with a folded corner, in a gradient of the type's colour, carrying the type's own symbol
 * (the Kotlin mark, angle brackets, a cog for Gradle scripts, M↓ for Markdown, a play triangle for video). App files also wear their app's
 * launcher icon as a badge. They hop on hover (`.file-icon` in index.css).
 */
const TYPES: Record<Lang, { from: string; to: string; glyph: React.ReactNode }> = {
    kotlin: {
        from: "#7f52ff",
        to: "#e44857",
        // The Kotlin mark: a square with a triangle cut out of its right side
        glyph: <path d="M4.5 6.5h5.2L7.1 9.1l2.6 2.6H4.5z" fill="#fff" />,
    },
    xml: {
        from: "#ff9a3d",
        to: "#e0532b",
        glyph: <path d="M5.9 7.4 4.3 9.1l1.6 1.7M9.1 7.4l1.6 1.7-1.6 1.7M7.9 6.9 7.1 11.3" fill="none" stroke="#fff" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round" />,
    },
    gradle: {
        from: "#2bc4a4",
        to: "#0d7c75",
        // A cog: the build script
        glyph: (
            <g fill="none" stroke="#fff" strokeWidth="1.05" strokeLinecap="round">
                <circle cx="7.5" cy="9.1" r="1.45" />
                <path d="M7.5 6.3v.8M7.5 11.1v.8M4.7 9.1h.8M9.5 9.1h.8M5.5 7.1l.55.55M8.95 10.55l.55.55M5.5 11.1l.55-.55M8.95 7.65l.55-.55" />
            </g>
        ),
    },
    video: {
        from: "#ff5d8f",
        to: "#c2185b",
        // A play triangle
        glyph: <path d="M5.6 6.6v5l4.1-2.5z" fill="#fff" />,
    },
    markdown: {
        from: "#9aa3b2",
        to: "#5b6475",
        glyph: <path d="M4.3 11V7.3l1.6 1.9 1.6-1.9V11M9.8 7.3V11m-1.2-1.2 1.2 1.3 1.2-1.3" fill="none" stroke="#fff" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />,
    },
};

export default function FileIcon({ lang, appIcon }: { lang: Lang; appIcon?: string }) {
    const { from, to, glyph } = TYPES[lang];
    const id = useId();
    return (
        <span className="file-icon relative inline-block h-4 w-4 shrink-0" aria-hidden>
            <svg viewBox="0 0 15 16" className="h-4 w-4 overflow-visible">
                <defs>
                    <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor={from} />
                        <stop offset="1" stopColor={to} />
                    </linearGradient>
                </defs>
                {/* Page with a folded top-right corner */}
                <path d="M2.6 0.8h6.6L13 4.6v9.6a1.2 1.2 0 0 1-1.2 1.2H2.6a1.2 1.2 0 0 1-1.2-1.2V2a1.2 1.2 0 0 1 1.2-1.2z" fill={`url(#${id}g)`} />
                <path d="M9.2 0.8v2.6a1.2 1.2 0 0 0 1.2 1.2H13z" fill="#fff" fillOpacity="0.45" />
                {/* A soft shine along the top */}
                <path d="M2.6 1.6h5.8v1.1H2.2V2a.4.4 0 0 1 .4-.4z" fill="#fff" fillOpacity="0.18" />
                {glyph}
            </svg>
            {appIcon && (
                <img src={asset(appIcon)} alt="" className="absolute -bottom-1 -right-1 h-[9px] w-[9px] rounded-[2.5px] object-cover ring-1 ring-ide-panel" loading="lazy" />
            )}
        </span>
    );
}
