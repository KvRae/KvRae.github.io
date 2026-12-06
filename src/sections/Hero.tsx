import { FiArrowRight, FiMapPin } from "react-icons/fi";
import { FaGithub, FaLinkedin } from "react-icons/fa6";
import PhoneMockup from "../components/PhoneMockup.tsx";
import { AppIcon } from "../components/ui.tsx";
import { about, asset, companyCount, currentRole, profile, yearsOfExperience } from "../utils/content.ts";
import { PLATFORM_LABELS, isAndroidProject, projects } from "../utils/projects.ts";

const androidApps = projects.filter(isAndroidProject);
const storeAppCount = projects.filter((p) => p.playstore).length;

const STATS = [
    { value: `${yearsOfExperience}+`, label: "years building" },
    { value: String(storeAppCount), label: "apps on stores" },
    { value: String(companyCount), label: "teams & clients" },
];

/** A small Compose-style "home" screen listing the Android apps, shown inside the hero phone. */
function PhoneHomeScreen() {
    return (
        <div className="flex h-full flex-col px-4 pt-3">
            <div className="mb-4 flex items-center justify-between">
                <div>
                    <p className="text-[11px] text-on-surface-variant">Good to see you</p>
                    <p className="text-lg font-semibold">My Android apps</p>
                </div>
                <img src={asset(about.avatar)} alt="" className="h-9 w-9 rounded-full border border-outline bg-surface-container-high" />
            </div>

            <ul className="space-y-2.5">
                {androidApps.map((app) => (
                    <li key={app.name} className="flex items-center gap-3 rounded-2xl bg-surface-container-high p-3">
                        <AppIcon name={app.name} size="sm" />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{app.name}</p>
                            <p className="truncate text-[11px] text-on-surface-variant">{app.stack.slice(0, 3).join(" · ")}</p>
                        </div>
                        <span className="rounded-full bg-primary-container px-2 py-0.5 text-[10px] text-on-primary-container">
                            {PLATFORM_LABELS[app.platform]}
                        </span>
                    </li>
                ))}
            </ul>

            {currentRole && (
                <div className="mt-auto mb-2 rounded-2xl bg-primary p-3.5 text-on-primary">
                    <p className="text-[11px] font-medium opacity-80">Now building at</p>
                    <p className="text-sm font-semibold leading-snug">{currentRole.company}</p>
                </div>
            )}
        </div>
    );
}

export default function Hero() {
    return (
        <section id="top" className="relative overflow-hidden">
            {/* Soft gold glow */}
            <div className="pointer-events-none absolute -top-40 right-0 h-[480px] w-[480px] rounded-full bg-primary/10 blur-3xl" />

            <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 py-16 md:grid-cols-[1fr_auto] md:py-24">
                <div>
                    <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container px-3 py-1 text-sm text-on-surface-variant">
                        <FiMapPin className="text-primary" /> {about.location}
                    </span>
                    <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                        {about.fullName}
                        <span className="mt-2 block text-2xl font-medium text-primary sm:text-3xl lg:text-4xl">{profile.tagline}</span>
                    </h1>
                    <p className="mt-6 max-w-xl text-lg leading-relaxed text-on-surface-variant">
                        {profile.summary}
                        {currentRole && (
                            <>
                                {" "}Currently <span className="text-on-surface">{currentRole.role}</span> at{" "}
                                <span className="text-on-surface">{currentRole.company}</span>.
                            </>
                        )}
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        <a
                            href="#apps"
                            className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-on-primary transition hover:brightness-110"
                        >
                            See my apps <FiArrowRight />
                        </a>
                        <a
                            href="#contact"
                            className="inline-flex items-center gap-2 rounded-full border border-outline px-6 py-3 font-medium text-on-surface transition hover:bg-surface-container-high"
                        >
                            Get in touch
                        </a>
                        <div className="ml-1 flex items-center gap-1">
                            <a href={about.socials.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="rounded-full p-2.5 text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface">
                                <FaGithub size={20} />
                            </a>
                            <a href={about.socials.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="rounded-full p-2.5 text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface">
                                <FaLinkedin size={20} />
                            </a>
                        </div>
                    </div>

                    <dl className="mt-12 grid max-w-md grid-cols-3 gap-4">
                        {STATS.map((s) => (
                            <div key={s.label} className="rounded-2xl border border-outline-variant bg-surface-container p-4">
                                <dt className="sr-only">{s.label}</dt>
                                <dd className="text-2xl font-bold text-primary">{s.value}</dd>
                                <dd className="text-xs text-on-surface-variant">{s.label}</dd>
                            </div>
                        ))}
                    </dl>
                </div>

                <div className="flex justify-center">
                    <PhoneMockup>
                        <PhoneHomeScreen />
                    </PhoneMockup>
                </div>
            </div>
        </section>
    );
}
