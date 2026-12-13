import { FiBriefcase, FiCode } from "react-icons/fi";
import { Logo } from "../components/ui.tsx";
import { about } from "../utils/content.ts";

export type ViewChoice = "overview" | "ide";

/** First-visit choice between the plain-language overview and the IDE experience. */
export default function WelcomeDialog({ onChoose }: { onChoose: (view: ViewChoice) => void }) {
    return (
        <div className="pizza-cursor fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
            <div role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="w-full max-w-2xl rounded-3xl border border-ide-border bg-ide-panel p-6 text-ide-text shadow-2xl sm:p-8">
                <div className="flex items-center gap-3">
                    <Logo className="h-10 w-10" />
                    <div>
                        <h2 id="welcome-title" className="text-xl font-bold text-white">Hi, I'm {about.fullName.trim().split(" ")[0]} 👋</h2>
                        <p className="text-sm text-ide-muted">How would you like to explore my portfolio?</p>
                    </div>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <button
                        autoFocus
                        onClick={() => onChoose("overview")}
                        className="group relative flex flex-col rounded-2xl border-2 border-primary bg-primary/10 p-5 text-left transition hover:bg-primary/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                        <span className="absolute right-3 top-3 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-on-primary">Recommended</span>
                        <FiBriefcase size={24} className="text-primary" />
                        <span className="mt-3 font-semibold text-white">Simple mode</span>
                        <span className="mt-1 text-sm text-ide-muted">A plain one-page summary of my experience, apps, skills and how to reach me. No tech background needed.</span>
                    </button>
                    <button
                        onClick={() => onChoose("ide")}
                        className="flex flex-col rounded-2xl border-2 border-ide-border p-5 text-left transition hover:border-ide-muted hover:bg-ide-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                        <FiCode size={24} className="text-syn-fn" />
                        <span className="mt-3 font-semibold text-white">Developer mode</span>
                        <span className="mt-1 text-sm text-ide-muted">My profile as an Android project: code, live phone previews, a career log and a terminal. For developers.</span>
                    </button>
                </div>

                <p className="mt-5 text-center text-xs text-ide-gutter">You can switch anytime with the Profile / IDE toggle at the top.</p>
            </div>
        </div>
    );
}
