import { type ComponentType, useEffect, useRef, useState } from "react";
import DockBar from "../components/DockBar";
import HRNoticeWindow from "../components/windows/desktop/HRNoticeWindow.tsx";
import TerminalWindow from "../components/windows/desktop/TerminalWindow.tsx";
import AboutWindow from "../components/windows/desktop/AboutWindow.tsx";
import ProjectsWindow from "../components/windows/desktop/ProjectWindow.tsx";
import ExperienceWindow from "../components/windows/desktop/ExperienceWindow.tsx";
import TestimonialsWindow from "../components/windows/desktop/TestimonialsWindow.tsx";
import EmailWindow from "../components/windows/desktop/EmailWindow.tsx";
import PacmanWindow from "../components/windows/games/PacmanWindow.tsx";
import usePreventOverscroll from "../hooks/usePreventOverscroll.ts";

import terminalIcon from "../assets/terminal-icon.png";
import DesktopImage from "../assets/desktop-background.gif";
import EmailIcon from "../assets/email.png";
import FolderIcon from "../assets/folder-icon.png";
import AvatarIcon from "../assets/avatar-pixels.png";
import PacmanIcon from "../assets/pacman-icon.png";
import TestimonialsIcon from "../assets/rating.png";
import backgroundAudio from "../assets/audio.mp3";

interface WindowProps {
    onClose: () => void;
    onMinimize: () => void;
    isMinimized: boolean;
}

interface DesktopApp {
    id: string;
    label: string; // desktop icon label
    taskbarLabel: string; // minimized taskbar label
    icon: string;
    alt: string;
    Component: ComponentType<WindowProps>;
}

// Order here is the order of the desktop icon grid
const APPS: DesktopApp[] = [
    { id: "terminal", label: "Terminal", taskbarLabel: "Terminal", icon: terminalIcon, alt: "Terminal Icon", Component: TerminalWindow },
    { id: "about", label: "About Me", taskbarLabel: "About", icon: AvatarIcon, alt: "About Icon", Component: AboutWindow },
    { id: "projects", label: "Projects", taskbarLabel: "Projects", icon: FolderIcon, alt: "Projects Folder", Component: ProjectsWindow },
    { id: "experience", label: "Experience", taskbarLabel: "Experience", icon: FolderIcon, alt: "Experience Folder", Component: ExperienceWindow },
    { id: "testimonials", label: "Testimonials", taskbarLabel: "Testimonials", icon: TestimonialsIcon, alt: "Testimonials Folder", Component: TestimonialsWindow },
    { id: "email", label: "Mailing", taskbarLabel: "Email", icon: EmailIcon, alt: "Email Icon", Component: EmailWindow },
    { id: "pacman", label: "Kav-Man", taskbarLabel: "Kav-Man", icon: PacmanIcon, alt: "Kav-Man Icon", Component: PacmanWindow },
];

const PROFILE_URLS: Record<string, string> = {
    linkedin: "https://www.linkedin.com/in/karam-mannai",
    github: "https://github.com/KvRae",
    medium: "https://medium.com/@karammannai",
};

type WindowState = "closed" | "open" | "minimized";

export default function DesktopScreen({ hrBypass = false }: { hrBypass?: boolean }) {
    const [windowStates, setWindowStates] = useState<Record<string, WindowState>>({});
    const [hrNoticeOpen, setHrNoticeOpen] = useState(hrBypass);
    const [musicPlaying, setMusicPlaying] = useState(true);
    const audioRef = useRef<HTMLAudioElement>(null);

    usePreventOverscroll();

    useEffect(() => {
        if (!audioRef.current) return;
        // Browsers may block autoplay; reflect the real state instead of an unhandled rejection
        if (musicPlaying) audioRef.current.play().catch(() => setMusicPlaying(false));
        else audioRef.current.pause();
    }, [musicPlaying]);

    const setWindowState = (id: string, state: WindowState) =>
        setWindowStates((prev) => ({ ...prev, [id]: state }));

    const minimizedApps = APPS.filter((app) => windowStates[app.id] === "minimized");

    const handleLogout = () => window.location.reload();

    const handleOpenProfile = (profile: string) => {
        const url = PROFILE_URLS[profile];
        if (url) window.open(url, "_blank", "noopener,noreferrer");
    };

    return (
        <div className="bg-[#0b0b0d] h-screen w-screen fixed inset-0 overflow-hidden flex flex-col text-yellow-100">
            <audio ref={audioRef} src={backgroundAudio} loop />

            {/* Desktop Area */}
            <div
                className="flex-1 relative bg-cover bg-center overflow-y-auto overflow-x-hidden"
                style={{
                    backgroundImage: `url(${DesktopImage})`,
                    filter: "brightness(0.85) contrast(1.1)",
                    WebkitOverflowScrolling: "touch",
                }}
            >
                {/* Icons Grid - Responsive layout */}
                <div className="absolute top-4 sm:top-10 left-4 sm:left-10 grid grid-cols-2 sm:grid-rows-4 sm:grid-flow-col gap-4 sm:gap-x-16 sm:gap-y-8 pb-24 sm:pb-0">
                    {APPS.map((app) => (
                        <button
                            key={app.id}
                            onClick={() => setWindowState(app.id, "open")}
                            className="flex flex-col items-center bg-transparent hover:scale-105 active:scale-95 transition-transform focus:outline-none touch-manipulation"
                        >
                            <img
                                src={app.icon}
                                alt={app.alt}
                                className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 drop-shadow-[0_0_8px_rgba(255,215,0,0.4)] pointer-events-none"
                            />
                            <span className="text-yellow-200 text-xs sm:text-sm md:text-base mt-1">{app.label}</span>
                        </button>
                    ))}
                </div>

                {/* Windows: minimized windows stay mounted so their state survives */}
                {APPS.map(({ id, Component }) => {
                    const state = windowStates[id] ?? "closed";
                    if (state === "closed") return null;
                    return (
                        <Component
                            key={id}
                            onClose={() => setWindowState(id, "closed")}
                            onMinimize={() => setWindowState(id, "minimized")}
                            isMinimized={state === "minimized"}
                        />
                    );
                })}

                {hrNoticeOpen && <HRNoticeWindow onClose={() => setHrNoticeOpen(false)} />}
            </div>

            {/* Minimized Windows Taskbar */}
            {minimizedApps.length > 0 && (
                <div className="fixed bottom-16 left-1/2 transform -translate-x-1/2 z-30 bg-[#1a1a1d]/90 backdrop-blur-sm border border-yellow-800/40 rounded-xl px-3 py-2 flex gap-2 shadow-[0_0_15px_rgba(255,215,0,0.2)]">
                    {minimizedApps.map((app) => (
                        <button
                            key={app.id}
                            onClick={() => setWindowState(app.id, "open")}
                            className="flex flex-col items-center px-3 py-1 hover:bg-yellow-800/20 rounded transition"
                            title={`Restore ${app.taskbarLabel}`}
                        >
                            <img src={app.icon} alt={app.taskbarLabel} className="w-8 h-8" />
                            <span className="text-yellow-200 text-xs mt-1">{app.taskbarLabel}</span>
                        </button>
                    ))}
                </div>
            )}

            {/* DockBar - fixed bottom */}
            <div className="fixed bottom-0 left-0 w-full z-20">
                <DockBar
                    onToggleMusic={() => setMusicPlaying((prev) => !prev)}
                    musicPlaying={musicPlaying}
                    onLogout={handleLogout}
                    onOpenProfile={handleOpenProfile}
                />
            </div>
        </div>
    );
}
