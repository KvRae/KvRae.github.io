import { SectionHeading } from "../components/ui.tsx";
import { asset, experience } from "../utils/content.ts";

export default function Experience() {
    return (
        <section id="experience" className="border-y border-outline-variant/60 bg-surface-container-low">
            <div className="mx-auto max-w-6xl px-5 py-20">
                <SectionHeading eyebrow="// experience" title="Where I've built Android">
                    From Jetpack Compose UIs and offline-first sync to CI/CD and large Java-to-Kotlin migrations.
                </SectionHeading>

                <ol className="relative ml-3 border-l border-outline-variant">
                    {experience.map((job) => {
                        const isCurrent = /present/i.test(job.period);
                        return (
                            <li key={`${job.company}-${job.period}`} className="relative mb-10 pl-10 last:mb-0">
                                <span
                                    className={`absolute -left-[7px] top-2 h-3.5 w-3.5 rounded-full border-2 ${
                                        isCurrent ? "border-primary bg-primary" : "border-outline bg-surface-container-low"
                                    }`}
                                />
                                <div className="rounded-3xl border border-outline-variant bg-surface-container p-5 sm:p-6">
                                    <div className="flex flex-wrap items-start gap-4">
                                        <img
                                            src={asset(job.logoUrl)}
                                            alt={`${job.company} logo`}
                                            className="h-12 w-12 shrink-0 rounded-xl bg-surface-container-high object-cover"
                                            loading="lazy"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <h3 className="text-lg font-semibold">{job.role}</h3>
                                            <p className="text-on-surface-variant">{job.company}</p>
                                            {/* On phones the period sits under the company; the pill is for wider screens */}
                                            <p className="mt-1 font-mono text-xs text-on-surface-variant sm:hidden">{job.period}</p>
                                        </div>
                                        <span
                                            className={`hidden shrink-0 rounded-full px-3 py-1 font-mono text-xs sm:inline-block ${
                                                isCurrent ? "bg-primary-container text-on-primary-container" : "bg-surface-container-high text-on-surface-variant"
                                            }`}
                                        >
                                            {job.period}
                                        </span>
                                    </div>
                                    <ul className="mt-4 space-y-2 text-sm leading-relaxed text-on-surface-variant">
                                        {job.description.map((line) => (
                                            <li key={line} className="flex gap-3">
                                                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" />
                                                <span>{line}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </section>
    );
}
