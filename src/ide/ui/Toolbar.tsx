import { FiBriefcase, FiCode, FiDownload, FiHelpCircle, FiMail, FiMenu, FiMessageSquare, FiPlay, FiRotateCcw, FiSearch, FiTool } from "react-icons/fi";
import type { ViewChoice } from "../../overview/WelcomeDialog.tsx";
import { FaGithub, FaLinkedin } from "react-icons/fa6";
import { VscSourceControl } from "react-icons/vsc";
import { useState } from "react";
import { Logo } from "../../components/ui.tsx";
import AndroidHead from "../../components/AndroidHead.tsx";
import { about, resumeFileName, resumeUrl } from "../../utils/content.ts";
import DeviceMenu from "./DeviceMenu.tsx";
import type { Device } from "../devices.ts";

interface ToolbarProps {
    building: boolean;
    onRun: () => void;
    onBuild: () => void;
    onToggleTree: () => void;
    onSearch: () => void;
    onTips: () => void;
    view: ViewChoice;
    onViewChange: (view: ViewChoice) => void;
    onContact: () => void;
    onFeedback: () => void;
    onReplayIntro: (origin?: { x: number; y: number }) => void;
    device: Device;
    onDeviceChange: (device: Device) => void;
}

export default function Toolbar({ building, onRun, onBuild, onToggleTree, onSearch, onTips, view, onViewChange, onContact, onFeedback, onReplayIntro, device, onDeviceChange }: ToolbarProps) {
    const ide = view === "ide";
    // Tap toggles the logo flip on touch screens; hover/focus flips it on desktop
    const [logoFlipped, setLogoFlipped] = useState(false);

    return (
        <header className="flex h-11 shrink-0 items-center gap-2 border-b border-ide-border bg-ide-toolbar px-2 text-[14px] text-ide-text">
            {ide && (
                <button onClick={onToggleTree} data-tour="tree-toggle" className="rounded p-1.5 hover:bg-ide-hover" aria-label="Toggle project panel">
                    <FiMenu size={16} />
                </button>
            )}
            <button
                onClick={() => setLogoFlipped((f) => !f)}
                className="group flex items-center gap-2 rounded px-1 py-0.5 [perspective:400px]"
                aria-label="KvRae logo (flips to the Android robot)"
                title="KvRae × Android"
            >
                <span className={`logo-flip relative block h-5 w-5 ${logoFlipped ? "is-flipped" : ""}`}>
                    <span className="logo-face absolute inset-0"><Logo className="h-5 w-5" /></span>
                    <span className="logo-face logo-face-back absolute inset-0 grid place-items-center rounded-[4px] bg-[#0e0e10]">
                        <AndroidHead className="h-4 w-4" />
                    </span>
                </span>
                <span className="hidden font-semibold text-white sm:inline">KvRae</span>
            </button>

            {/* Overview / IDE switch: always visible so non-developers can find the simple view */}
            <div data-tour="view-toggle" className="ml-1 flex rounded-md border border-ide-border p-0.5" role="group" aria-label="Choose view">
                {([
                    { id: "overview", label: "Overview", icon: FiBriefcase },
                    { id: "ide", label: "IDE", icon: FiCode },
                ] as const).map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        onClick={() => onViewChange(id)}
                        aria-pressed={view === id}
                        className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[13px] font-medium transition ${
                            view === id ? "bg-primary text-on-primary" : "text-ide-muted hover:bg-ide-hover hover:text-ide-text"
                        }`}
                    >
                        <Icon size={12} /> {label}
                    </button>
                ))}
            </div>
            {ide && (
                <span className="hidden items-center gap-1 rounded px-2 py-1 text-ide-muted hover:bg-ide-hover lg:inline-flex">
                    <VscSourceControl /> main
                </span>
            )}

            <div className="flex-1" />

            {ide && (
            <>
            <button
                onClick={onSearch}
                data-tour="search"
                className="hidden items-center gap-2 rounded border border-ide-border px-2.5 py-1 text-ide-muted hover:bg-ide-hover hover:text-ide-text md:inline-flex"
                title="Search Everywhere (Shift Shift)"
            >
                <FiSearch size={13} /> Search <kbd className="rounded border border-ide-border px-1 text-[11.5px] text-ide-muted">Shift Shift</kbd>
            </button>
            <button onClick={onSearch} data-tour="search" className="rounded p-1.5 text-ide-muted hover:bg-ide-hover md:hidden" aria-label="Search Everywhere">
                <FiSearch />
            </button>
            <button onClick={onTips} className="rounded p-1.5 text-ide-muted hover:bg-ide-hover hover:text-ide-text" aria-label="Tips" title="Tip of the Day">
                <FiHelpCircle />
            </button>
            </>
            )}

            {ide && (
            <>
            <div className="hidden lg:block">
                <DeviceMenu device={device} onChange={onDeviceChange} />
            </div>
            <button
                onClick={onRun}
                data-tour="run"
                disabled={building}
                className="inline-flex items-center gap-1.5 rounded px-2 py-1 font-medium text-ide-run hover:bg-ide-hover disabled:opacity-50"
                title="Run 'app' (Shift+F10)"
            >
                <FiPlay /> <span className="hidden sm:inline">Run</span>
            </button>
            <button
                onClick={onBuild}
                disabled={building}
                className="rounded p-1.5 text-ide-muted hover:bg-ide-hover hover:text-ide-text disabled:opacity-50"
                aria-label="Make project"
                title="Make Project (Ctrl+F9)"
            >
                <FiTool />
            </button>
            </>
            )}

            <button
                onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    onReplayIntro({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
                }}
                className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-ide-muted hover:bg-ide-hover hover:text-ide-text"
                title="Replay the loading screen"
                aria-label="Replay intro"
            >
                <FiRotateCcw size={13} /> <span className="hidden xl:inline">Replay intro</span>
            </button>
            <button
                onClick={onFeedback}
                data-tour="feedback"
                className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-ide-muted hover:bg-ide-hover hover:text-ide-text"
                title="Share your feedback"
                aria-label="Feedback"
            >
                <FiMessageSquare size={13} /> <span className="hidden lg:inline">Feedback</span>
            </button>
            <button
                onClick={onContact}
                className="inline-flex items-center gap-1.5 rounded border border-ide-border px-2 py-1 text-ide-text hover:bg-ide-hover"
                title="Contact me"
            >
                <FiMail size={13} /> <span className="hidden sm:inline">Contact</span>
            </button>


            <div className="mx-1 hidden h-5 w-px bg-ide-border sm:block" />
            <a
                href={resumeUrl}
                download={resumeFileName}
                title="Download my résumé (PDF)"
                className="hidden items-center gap-1.5 rounded bg-primary px-2.5 py-1 font-semibold text-on-primary hover:brightness-110 sm:inline-flex"
            >
                <FiDownload size={13} /> Résumé
            </a>
            <a href={about.socials.github} target="_blank" rel="noopener noreferrer" className="rounded p-1.5 text-ide-muted hover:bg-ide-hover hover:text-ide-text" aria-label="GitHub">
                <FaGithub />
            </a>
            <a href={about.socials.linkedin} target="_blank" rel="noopener noreferrer" className="hidden rounded p-1.5 text-ide-muted hover:bg-ide-hover hover:text-ide-text sm:block" aria-label="LinkedIn">
                <FaLinkedin />
            </a>
        </header>
    );
}
