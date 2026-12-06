import type { Lang } from "../files.tsx";

const STYLES: Record<Lang, { label: string; className: string }> = {
    kotlin: { label: "kt", className: "bg-gradient-to-br from-[#8b5cf6] to-[#d946ef] text-white" },
    xml: { label: "</>", className: "bg-[#c2410c] text-white" },
    gradle: { label: "G", className: "bg-[#0f766e] text-white" },
    markdown: { label: "M↓", className: "bg-[#4b5563] text-white" },
};

/** Small colored file-type tile, in the spirit of IDE file icons. */
export default function FileIcon({ lang }: { lang: Lang }) {
    const { label, className } = STYLES[lang];
    return (
        <span className={`inline-grid h-4 w-4 shrink-0 place-items-center rounded-[3px] font-mono text-[7px] font-bold leading-none ${className}`} aria-hidden>
            {label}
        </span>
    );
}
