import { useState } from "react";
import { FiChevronLeft, FiChevronRight, FiExternalLink } from "react-icons/fi";
import { FaGithub } from "react-icons/fa6";
import PhoneMockup from "../components/PhoneMockup.tsx";
import { AppIcon, Chip, PlatformBadge, SectionHeading, StoreButton } from "../components/ui.tsx";
import { asset } from "../utils/content.ts";
import { isAndroidProject, type Project, projects } from "../utils/projects.ts";

const androidApps = projects.filter(isAndroidProject);

/** Phone screen for the selected app: its screenshots if it has any, otherwise an app "detail" screen. */
function AppScreen({ app }: { app: Project }) {
    const [index, setIndex] = useState(0);
    const shots = app.screenshots ?? [];

    if (shots.length > 0) {
        const go = (delta: number) => setIndex((i) => (i + delta + shots.length) % shots.length);
        return (
            <div className="relative h-full">
                <img src={asset(shots[index])} alt={`${app.name} screenshot ${index + 1}`} className="h-full w-full object-cover" />
                {shots.length > 1 && (
                    <>
                        <button onClick={() => go(-1)} aria-label="Previous screenshot" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white">
                            <FiChevronLeft />
                        </button>
                        <button onClick={() => go(1)} aria-label="Next screenshot" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white">
                            <FiChevronRight />
                        </button>
                        <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
                            {shots.map((_, i) => (
                                <span key={i} className={`h-1.5 rounded-full transition-all ${i === index ? "w-4 bg-primary" : "w-1.5 bg-white/50"}`} />
                            ))}
                        </div>
                    </>
                )}
            </div>
        );
    }

    return (
        <div className="flex h-full flex-col items-center px-5 pt-10 text-center">
            <AppIcon name={app.name} size="lg" />
            <p className="mt-4 text-xl font-semibold">{app.name}</p>
            <div className="mt-2"><PlatformBadge platform={app.platform} /></div>
            <div className="mt-6 w-full rounded-3xl bg-surface-container-high p-4 text-left">
                <p className="text-sm leading-relaxed text-on-surface-variant">{app.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                    {app.stack.map((s) => <Chip key={s}>{s}</Chip>)}
                </div>
            </div>
            {app.playstore && <div className="mt-5"><StoreButton url={app.playstore} compact /></div>}
        </div>
    );
}

export default function FeaturedApps() {
    const [selected, setSelected] = useState(0);
    const app = androidApps[selected];

    return (
        <section id="apps" className="mx-auto max-w-6xl px-5 py-20">
            <SectionHeading eyebrow="// featured apps" title="Android apps I've shipped">
                Native Android and cross-platform apps, from published store apps to navigation modules.
            </SectionHeading>

            <div className="grid items-start gap-10 lg:grid-cols-[1fr_auto]">
                {/* App list */}
                <ul className="grid gap-4 sm:grid-cols-2">
                    {androidApps.map((p, i) => (
                        <li key={p.name} className="flex flex-col">
                            <button
                                onClick={() => setSelected(i)}
                                aria-pressed={i === selected}
                                className={`flex w-full flex-1 flex-col rounded-3xl border p-5 text-left transition ${
                                    i === selected
                                        ? "border-primary/60 bg-surface-container-high shadow-[0_0_0_1px_rgba(244,206,20,0.25)]"
                                        : "border-outline-variant bg-surface-container hover:bg-surface-container-high"
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <AppIcon name={p.name} />
                                    <div className="min-w-0">
                                        <p className="truncate text-lg font-semibold">{p.name}</p>
                                        <PlatformBadge platform={p.platform} />
                                    </div>
                                </div>
                                <p className="mt-4 text-sm leading-relaxed text-on-surface-variant">{p.description}</p>
                                <div className="mt-4 flex flex-wrap gap-1.5">
                                    {p.stack.map((s) => <Chip key={s}>{s}</Chip>)}
                                </div>
                            </button>
                            {/* Links live outside the button so they stay real links */}
                            <div className="mt-2 flex flex-wrap items-center gap-3 px-2">
                                {p.playstore && <StoreButton url={p.playstore} compact />}
                                {p.github && (
                                    <a href={p.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-on-surface-variant hover:text-primary">
                                        <FaGithub /> Code
                                    </a>
                                )}
                                {p.link && (
                                    <a href={p.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-on-surface-variant hover:text-primary">
                                        <FiExternalLink /> Site
                                    </a>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>

                {/* Live preview */}
                <div className="hidden justify-center lg:sticky lg:top-24 lg:flex">
                    <PhoneMockup>
                        {/* key resets the screenshot index when switching apps */}
                        <AppScreen key={app.name} app={app} />
                    </PhoneMockup>
                </div>
            </div>
        </section>
    );
}
