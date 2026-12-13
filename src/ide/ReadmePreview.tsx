import { FiDownload, FiFilm, FiPlay } from "react-icons/fi";
import { Logo } from "../components/ui.tsx";
import { about, countryCount, resumeFileName, resumeUrl, currentRole, profile, yearsOfExperience } from "../utils/content.ts";
import { storeAppCount } from "../utils/projects.ts";
import { MERGE_BRANCH, MERGE_CURRENT, MERGE_INCOMING, useMergeConflict } from "./mergeConflict.ts";
import { ConflictActions } from "./ui/CodeJokes.tsx";

interface ReadmePreviewProps {
    onOpen: (fileId: string) => void;
    onRun: () => void;
}

const QUICK_OPEN = [
    { id: "about", label: "About.kt", hint: "Who I am" },
    { id: "experience", label: "Experience.kt", hint: "Where I've built Android" },
    { id: "gradle", label: "build.gradle.kts", hint: "Skills as dependencies" },
    { id: "manifest", label: "AndroidManifest.xml", hint: "Get in touch" },
];

/** Rendered markdown view of README.md: the landing page of the IDE. */
/** After the terminal's secret `git merge`: two versions of one line, with the editor's merge highlight */
function MergeConflict() {
    return (
        <section aria-label="Merge conflict" className="mt-5 overflow-hidden rounded-md border border-ide-border font-mono text-[13px]">
            <div className="flex flex-wrap items-center gap-x-2 border-b border-ide-border bg-ide-panel px-2 py-1 font-sans text-[12px]">
                <span className="px-1 text-ide-text">Merge conflict</span>
                <ConflictActions />
            </div>
            <p className="egg-ed-marker egg-ed-marker-current px-3 py-0.5">{"<<<<<<< HEAD"} <span className="font-sans text-[12px] text-ide-muted">(current change)</span></p>
            <p className="egg-ed-current px-3 py-1.5 font-sans text-lg font-semibold text-white">{MERGE_CURRENT}</p>
            <p className="egg-ed-marker px-3 py-0.5">=======</p>
            <p className="egg-ed-incoming px-3 py-1.5 font-sans text-lg font-semibold text-white">{MERGE_INCOMING}</p>
            <p className="egg-ed-marker egg-ed-marker-incoming px-3 py-0.5">{`>>>>>>> ${MERGE_BRANCH}`} <span className="font-sans text-[12px] text-ide-muted">(incoming change)</span></p>
        </section>
    );
}

export default function ReadmePreview({ onOpen, onRun }: ReadmePreviewProps) {
    const conflict = useMergeConflict();
    const stats = [
        [`${yearsOfExperience}+`, "years building"],
        [String(storeAppCount), "my apps on stores"],
        [String(countryCount), "countries"],
    ];

    return (
        <article className="mx-auto max-w-2xl px-6 py-8 font-sans text-ide-text">
            <div className="flex items-center gap-3">
                <Logo className="h-11 w-11" />
                <div>
                    <h1 className="text-2xl font-bold text-white">{about.fullName.trim()}</h1>
                    <p className="text-primary">{profile.tagline}</p>
                </div>
            </div>

            {conflict && <MergeConflict />}

            <p className="mt-5 leading-relaxed text-ide-muted">
                {profile.summary}
                {currentRole && <> Currently <span className="text-ide-text">{currentRole.role}</span> at <span className="text-ide-text">{currentRole.company}</span>.</>}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
                <button onClick={onRun} className="inline-flex items-center gap-2 rounded-md bg-ide-run px-4 py-2 text-sm font-semibold text-white hover:brightness-110">
                    <FiPlay /> Run app
                </button>
                <button onClick={() => onOpen("intro")} className="inline-flex items-center gap-2 rounded-md border border-ide-border px-4 py-2 text-sm hover:bg-ide-hover">
                    <FiFilm /> Watch intro
                </button>
                <a href={resumeUrl} download={resumeFileName} className="inline-flex items-center gap-2 rounded-md border border-ide-border px-4 py-2 text-sm hover:bg-ide-hover">
                    <FiDownload /> Résumé
                </a>
            </div>

            <h2 className="mt-8 border-b border-ide-border pb-1 text-lg font-semibold text-white">Build info</h2>
            <div className="mt-3 grid grid-cols-3 gap-3">
                {stats.map(([v, l]) => (
                    <div key={l} className="rounded-md border border-ide-border bg-ide-panel p-3">
                        <p className="font-mono text-xl font-semibold text-primary">{v}</p>
                        <p className="text-xs text-ide-muted">{l}</p>
                    </div>
                ))}
            </div>

            <h2 className="mt-8 border-b border-ide-border pb-1 text-lg font-semibold text-white">Getting started</h2>
            <p className="mt-3 text-sm text-ide-muted">
                Every part of my profile is a file in this project. Open one, read the Kotlin, and check its live preview.
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {QUICK_OPEN.map((f) => (
                    <li key={f.id}>
                        <button onClick={() => onOpen(f.id)} className="w-full rounded-md border border-ide-border bg-ide-panel px-3 py-2.5 text-left hover:border-primary/60 hover:bg-ide-hover">
                            <span className="font-mono text-sm text-syn-fn">{f.label}</span>
                            <span className="block text-xs text-ide-muted">{f.hint}</span>
                        </button>
                    </li>
                ))}
            </ul>

            <p className="mt-10 border-t border-ide-border pt-3 text-[11px] leading-relaxed text-ide-gutter">
                The Android robot is reproduced or modified from work created and shared by Google and used according to terms
                described in the{" "}
                <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer" className="underline hover:text-ide-muted">
                    Creative Commons 3.0 Attribution License
                </a>
                . Kotlin is a trademark of the Kotlin Foundation. Java is a trademark of Oracle and/or its affiliates.
            </p>
        </article>
    );
}
