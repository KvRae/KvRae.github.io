import { Logo } from "../components/ui.tsx";
import { about } from "../utils/content.ts";

export default function Footer() {
    return (
        <footer className="border-t border-outline-variant/60">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-on-surface-variant sm:flex-row">
                <div className="flex items-center gap-2.5">
                    <Logo className="h-6 w-6" />
                    <span>
                        © {new Date().getFullYear()} {about.fullName}
                    </span>
                </div>
                <a href="https://kvrae.github.io" target="_blank" rel="noopener noreferrer" className="hover:text-primary">
                    Prefer something playful? Try the retro desktop portfolio →
                </a>
            </div>
        </footer>
    );
}
