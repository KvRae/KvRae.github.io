import { useEffect, useState } from "react";
import { FiDownload, FiMenu, FiX } from "react-icons/fi";
import { Logo } from "./ui.tsx";
import { about } from "../utils/content.ts";

const LINKS = [
    { id: "apps", label: "Apps" },
    { id: "experience", label: "Experience" },
    { id: "skills", label: "Skills" },
    { id: "testimonials", label: "Testimonials" },
    { id: "contact", label: "Contact" },
];

/** Highlights the nav link for the section currently in view. */
function useActiveSection(ids: string[]) {
    const [active, setActive] = useState<string | null>(null);
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries.filter((e) => e.isIntersecting);
                if (visible.length) setActive(visible[0].target.id);
            },
            { rootMargin: "-40% 0px -55% 0px" }
        );
        ids.forEach((id) => {
            const el = document.getElementById(id);
            if (el) observer.observe(el);
        });
        return () => observer.disconnect();
    }, [ids]);
    return active;
}

const SECTION_IDS = LINKS.map((l) => l.id);

export default function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false);
    const active = useActiveSection(SECTION_IDS);

    return (
        <header className="sticky top-0 z-40 border-b border-outline-variant/60 bg-surface/80 backdrop-blur-md">
            <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
                <a href="#top" className="flex items-center gap-2.5 font-semibold" onClick={() => setMenuOpen(false)}>
                    <Logo />
                    <span>Karam Mannai</span>
                </a>

                <ul className="hidden items-center gap-1 md:flex">
                    {LINKS.map((link) => (
                        <li key={link.id}>
                            <a
                                href={`#${link.id}`}
                                className={`rounded-full px-4 py-2 text-sm transition ${
                                    active === link.id
                                        ? "bg-primary-container text-on-primary-container"
                                        : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                                }`}
                            >
                                {link.label}
                            </a>
                        </li>
                    ))}
                </ul>

                <div className="flex items-center gap-2">
                    <a
                        href={about.resume}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden items-center gap-2 rounded-full border border-outline px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary/10 sm:inline-flex"
                    >
                        <FiDownload /> Résumé
                    </a>
                    <button
                        className="rounded-full p-2 text-on-surface hover:bg-surface-container-high md:hidden"
                        onClick={() => setMenuOpen((o) => !o)}
                        aria-label={menuOpen ? "Close menu" : "Open menu"}
                        aria-expanded={menuOpen}
                    >
                        {menuOpen ? <FiX size={22} /> : <FiMenu size={22} />}
                    </button>
                </div>
            </nav>

            {menuOpen && (
                <ul className="border-t border-outline-variant bg-surface px-5 py-3 md:hidden">
                    {LINKS.map((link) => (
                        <li key={link.id}>
                            <a
                                href={`#${link.id}`}
                                onClick={() => setMenuOpen(false)}
                                className="block rounded-xl px-3 py-3 text-on-surface hover:bg-surface-container-high"
                            >
                                {link.label}
                            </a>
                        </li>
                    ))}
                    <li>
                        <a
                            href={about.resume}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 flex items-center gap-2 rounded-xl px-3 py-3 font-medium text-primary hover:bg-surface-container-high"
                        >
                            <FiDownload /> Résumé
                        </a>
                    </li>
                </ul>
            )}
        </header>
    );
}
