import { FiBriefcase, FiChevronDown, FiCode, FiDownload, FiMail, FiMenu, FiPlay, FiRotateCw, FiSearch, FiSquare, FiTool } from "react-icons/fi";
import type { ViewChoice } from "../../overview/WelcomeDialog.tsx";
import { FaGithub, FaLinkedin } from "react-icons/fa6";
import { VscDebugAlt, VscSourceControl } from "react-icons/vsc";
import { useState } from "react";
import { Logo } from "../../components/ui.tsx";
import AndroidHead from "../../components/AndroidHead.tsx";
import { about, resumeFileName, resumeUrl } from "../../utils/content.ts";
import DeviceMenu from "./DeviceMenu.tsx";
import type { Device } from "../devices.ts";
import RunConfigMenu from "./RunConfigMenu.tsx";
import type { RunApp } from "../apps.ts";

interface ToolbarProps {
    building: boolean;
    onRun: () => void;
    onBuild: () => void;
    onToggleTree: () => void;
    onSearch: () => void;
    /** Branch widget: opens the Git tool window */
    onGit: () => void;
    view: ViewChoice;
    onViewChange: (view: ViewChoice) => void;
    onContact: () => void;
    device: Device;
    onDeviceChange: (device: Device) => void;
    app: RunApp;
    onAppChange: (app: RunApp) => void;
    /** Name of the app running on the emulator (null when stopped): shows the Stop button */
    runningName: string | null;
    onStop: () => void;
    onDebug: () => void;
    /** The selected app is already running: Run becomes Rerun */
    rerun: boolean;
}

export default function Toolbar({ building, onRun, onBuild, onToggleTree, onSearch, onGit, view, onViewChange, onContact, device, onDeviceChange, app, onAppChange, runningName, onStop, onDebug, rerun }: ToolbarProps) {
    const ide = view === "ide";
    // Tap toggles the logo flip on touch screens; hover/focus flips it on desktop
    const [logoFlipped, setLogoFlipped] = useState(false);

    return (
        <header className="flex h-11 shrink-0 items-center gap-1 whitespace-nowrap border-b border-ide-border bg-ide-toolbar px-1.5 text-[14px] text-ide-text sm:gap-2 sm:px-2">
            {ide && (
                // Desktop opens tool windows from the left stripe; phones use this menu for the drawer
                <button onClick={onToggleTree} data-tour="tree-toggle" className="rounded p-1.5 hover:bg-ide-hover lg:hidden" aria-label="Toggle project panel">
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
                <span className="hidden font-semibold text-white lg:inline">KvRae Studio</span>
            </button>

            {/* Profile / IDE switch: always visible so non-developers can find the simple view */}
            <div data-tour="view-toggle" className="ml-1 flex rounded-md border border-ide-border p-0.5" role="group" aria-label="Choose view">
                {([
                    { id: "overview", label: "Profile", icon: FiBriefcase },
                    { id: "ide", label: "IDE", icon: FiCode },
                ] as const).map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        onClick={() => onViewChange(id)}
                        aria-pressed={view === id}
                        className={`inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[13px] font-medium transition sm:px-2 ${
                            view === id ? "bg-primary text-on-primary" : "text-ide-muted hover:bg-ide-hover hover:text-ide-text"
                        }`}
                    >
                        <Icon size={12} className="hidden sm:block" /> {label}
                    </button>
                ))}
            </div>
            {ide && (
                <button onClick={onGit} className="hidden items-center gap-1.5 rounded px-2 py-1 text-ide-muted hover:bg-ide-hover hover:text-ide-text lg:inline-flex" title="Git: branches and history">
                    <VscSourceControl /> android-site <FiChevronDown size={11} />
                </button>
            )}

            <div className="flex-1" />

            {ide && (
            <>
            <div className="hidden xl:block">
                <DeviceMenu device={device} onChange={onDeviceChange} />
            </div>
            <RunConfigMenu app={app} onChange={onAppChange} disabled={building} />
            <button
                onClick={onRun}
                data-tour="run"
                disabled={building}
                className="inline-flex items-center gap-1.5 rounded px-2 py-1 font-medium text-ide-run hover:bg-ide-hover disabled:opacity-50"
                title={rerun ? `Rerun '${app.name}' (Shift+F10)` : `Run '${app.name}' (Shift+F10)`}
                aria-label={rerun ? `Rerun '${app.name}'` : `Run '${app.name}'`}
            >
                {/* Once the selected app is running, Run restarts it */}
                {rerun ? <FiRotateCw /> : <FiPlay />} <span className="hidden md:inline">{rerun ? "Rerun" : "Run"}</span>
            </button>
            <button
                onClick={onDebug}
                disabled={building}
                className="rounded p-1.5 text-ide-run hover:bg-ide-hover disabled:opacity-50"
                aria-label={`Debug '${app.name}'`}
                title={`Debug '${app.name}' (Shift+F9): pauses on a breakpoint`}
            >
                <VscDebugAlt size={15} />
            </button>
            {/* Stop: only while an app runs on the emulator */}
            {runningName && (
                <button
                    onClick={onStop}
                    className="rounded p-1.5 text-[#e5534b] hover:bg-ide-hover"
                    aria-label={`Stop '${runningName}'`}
                    title={`Stop '${runningName}' (Ctrl+F2)`}
                >
                    <FiSquare className="fill-current" size={13} />
                </button>
            )}
            <button
                onClick={onBuild}
                disabled={building}
                className="hidden rounded p-1.5 text-ide-muted hover:bg-ide-hover hover:text-ide-text disabled:opacity-50 md:block"
                aria-label="Make project"
                title="Make Project (Ctrl+F9)"
            >
                <FiTool />
            </button>
            </>
            )}

            {ide && (
            <>
            <button
                onClick={onSearch}
                data-tour="search"
                className="hidden items-center gap-2 rounded border border-ide-border px-2.5 py-1 text-ide-muted hover:bg-ide-hover hover:text-ide-text xl:inline-flex"
                title="Search Everywhere (Shift Shift)"
            >
                <FiSearch size={13} /> Search <kbd className="hidden rounded border border-ide-border px-1 text-[11.5px] text-ide-muted 2xl:inline">Shift Shift</kbd>
            </button>
            <button onClick={onSearch} data-tour="search" className="rounded p-1.5 text-ide-muted hover:bg-ide-hover xl:hidden" aria-label="Search Everywhere">
                <FiSearch />
            </button>
            </>
            )}

            <button
                onClick={onContact}
                className="inline-flex items-center gap-1.5 rounded border border-ide-border px-2 py-1 text-ide-text hover:bg-ide-hover"
                title="Contact me"
            >
                <FiMail size={13} /> <span className="hidden lg:inline">Contact</span>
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
            <a href={about.socials.github} target="_blank" rel="noopener noreferrer" className="hidden rounded p-1.5 text-white/90 transition-colors hover:bg-ide-hover hover:text-primary sm:block" aria-label="GitHub">
                <FaGithub size={17} />
            </a>
            <a href={about.socials.linkedin} target="_blank" rel="noopener noreferrer" className="hidden rounded p-1.5 text-white/90 transition-colors hover:bg-ide-hover hover:text-primary sm:block" aria-label="LinkedIn">
                <FaLinkedin size={17} />
            </a>
        </header>
    );
}
