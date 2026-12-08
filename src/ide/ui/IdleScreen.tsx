import type { CSSProperties } from "react";
import { MdPlayArrow } from "react-icons/md";
import PhoneMockup from "../../components/PhoneMockup.tsx";
import { APPS, type AppId } from "../apps.ts";
import type { Device } from "../devices.ts";
import { AppIconSmall } from "./RunConfigMenu.tsx";
import { Shape } from "../phone/shapes.tsx";
import { SHAPE_NAMES } from "../../utils/shapes.ts";

/**
 * The emulator with nothing running (after Stop): a quiet home screen with the apps to launch. Tapping one builds
 * and runs it, like picking it in the run configuration menu.
 */
export default function IdleScreen({ device, onRunApp }: { device: Device; onRunApp: (id: AppId) => void }) {
    const theme = localStorage.getItem("kvrae-phone-theme") === "light" ? "m3-light" : "m3-dark";
    return (
        <PhoneMockup device={device} themeClass={theme}>
            <div className="flex flex-1 flex-col items-center justify-center gap-5 px-5 text-center">
                <div>
                    <p className="m3x-headline text-[20px]">Nothing running</p>
                    <p className="m3-body-sm mt-1 text-on-surface-variant">The app was stopped. Tap one to run it.</p>
                </div>
                <div className="grid w-full max-w-[260px] grid-cols-3 gap-x-2 gap-y-4">
                    {APPS.map((app, i) => (
                        <button
                            key={app.id}
                            type="button"
                            onClick={() => onRunApp(app.id)}
                            className="m3x-press m3x-item group flex flex-col items-center gap-1.5"
                            style={{ "--i": i } as CSSProperties}
                            title={`Run '${app.name}'`}
                        >
                            <span className="relative grid h-14 w-14 place-items-center">
                                <Shape name={SHAPE_NAMES[i % SHAPE_NAMES.length]} className="absolute inset-0 h-full w-full fill-surface-container-highest transition-transform duration-500 group-hover:rotate-45" />
                                <AppIconSmall id={app.id} className="relative h-8 w-8" />
                            </span>
                            <span className="m3-label-sm w-full truncate text-on-surface-variant">{app.name}</span>
                        </button>
                    ))}
                </div>
                <button
                    type="button"
                    onClick={() => onRunApp("kvrae")}
                    className="m3-state m3x-press inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 text-[14px] font-semibold text-on-primary"
                >
                    <MdPlayArrow size={20} /> Run my portfolio
                </button>
            </div>
        </PhoneMockup>
    );
}
