import { asset } from "../utils/content.ts";
import type { ReactNode } from "react";
import { FiPlay } from "react-icons/fi";
import { K_PATH } from "./logoPath.ts";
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
export function AppIcon({ name, icon, size = "md" }: { name: string; icon?: string; size?: "sm" | "md" | "lg" }) {
    const sizes = { sm: "h-9 w-9 rounded-xl text-base", md: "h-12 w-12 rounded-2xl text-xl", lg: "h-16 w-16 rounded-[1.25rem] text-2xl" };
    // The app's own launcher icon when it has one
    if (icon) {
        return <img src={asset(icon)} alt="" draggable={false} className={`${sizes[size]} shrink-0 object-cover shadow-[0_4px_14px_rgba(0,0,0,0.25)]`} aria-hidden />;
    }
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
                d={K_PATH}
                fill="#F4CE14"
            />
        </svg>
    );
}
