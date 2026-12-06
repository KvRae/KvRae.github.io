import type { ReactNode } from "react";
import { FiPlay } from "react-icons/fi";
import { PLATFORM_LABELS, type ProjectPlatform, storeLabel } from "../utils/projects.ts";

export function Chip({ children }: { children: ReactNode }) {
    return (
        <span className="inline-flex items-center rounded-lg border border-outline-variant bg-surface-container-high px-2.5 py-1 text-xs font-medium text-on-surface-variant">
            {children}
        </span>
    );
}

export function PlatformBadge({ platform }: { platform: ProjectPlatform }) {
    return (
        <span className="inline-flex items-center rounded-full bg-primary-container px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-on-primary-container">
            {PLATFORM_LABELS[platform]}
        </span>
    );
}

export function StoreButton({ url, compact = false }: { url: string; compact?: boolean }) {
    return (
        <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-2 rounded-full bg-primary font-semibold text-on-primary shadow-sm transition hover:brightness-110 active:brightness-95 ${
                compact ? "px-3.5 py-1.5 text-xs" : "px-5 py-2.5 text-sm"
            }`}
        >
            <FiPlay className="shrink-0" />
            {storeLabel(url)}
        </a>
    );
}

/** Rounded-square "launcher icon" with the project's initial (stand-in until real app icons exist). */
export function AppIcon({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
    const sizes = { sm: "h-9 w-9 rounded-xl text-base", md: "h-12 w-12 rounded-2xl text-xl", lg: "h-16 w-16 rounded-[1.25rem] text-2xl" };
    return (
        <div
            className={`${sizes[size]} grid shrink-0 place-items-center bg-gradient-to-br from-primary to-[#c99a06] font-bold text-on-primary shadow-[0_4px_14px_rgba(244,206,20,0.25)]`}
            aria-hidden
        >
            {name.charAt(0).toUpperCase()}
        </div>
    );
}

export function SectionHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
    return (
        <div className="mb-10 max-w-2xl">
            <p className="mb-2 font-mono text-sm text-primary">{eyebrow}</p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
            {children && <p className="mt-3 text-on-surface-variant">{children}</p>}
        </div>
    );
}

/** KvRae "K" mark (same artwork as the original portfolio's boot logo). */
export function Logo({ className = "h-8 w-8" }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 127 131" fill="none" aria-hidden>
            <rect x="3.5" y="3.5" width="119.896" height="123.48" rx="10.5" fill="#090905" stroke="#F4CE14" strokeWidth="7" />
            <path
                d="M36.92 23C39.1291 23 40.92 24.7909 40.92 27V41.3111C40.92 42.372 40.4986 43.3894 39.7484 44.1396L29.8284 54.0596C27.3086 56.5794 23 54.7948 23 51.2311V27C23 24.7909 24.7909 23 27 23H36.92ZM98.136 101.848C100.241 103.906 98.7836 107.48 95.8401 107.48H79.9127C79.0355 107.48 78.1881 107.162 77.528 106.584L51.8124 80.7531C50.2514 79.185 47.7138 79.1822 46.1492 80.7468L42.0916 84.8044C41.3414 85.5546 40.92 86.572 40.92 87.6329V103.48C40.92 105.689 39.1291 107.48 36.92 107.48H27C24.7909 107.48 23 105.689 23 103.48V80.2089C23 79.148 23.4214 78.1306 24.1716 77.3804L51.7548 49.7972C51.7838 49.7683 51.8 49.729 51.8 49.6881C51.8 49.6471 51.8164 49.6077 51.8454 49.5788L77.3816 24.1648C78.1312 23.4188 79.1457 23 80.2032 23H94.2391C97.8028 23 99.5874 27.3086 97.0676 29.8284L64.4795 62.4165C62.9193 63.9767 62.9171 66.5055 64.4745 68.0684L98.136 101.848Z"
                fill="#F4CE14"
            />
        </svg>
    );
}
