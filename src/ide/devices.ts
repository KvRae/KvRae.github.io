import type { IconType } from "react-icons";
import { MdDevicesFold, MdPhoneAndroid, MdSmartphone, MdTabletAndroid } from "react-icons/md";

/** Virtual devices for the preview (generic emulator-style profiles). */
export interface Device {
    id: "medium-phone" | "small-phone" | "foldable" | "tablet";
    name: string;
    api: number;
    description: string;
    icon: IconType;
    /** Outer frame: width, corner radius, bezel */
    frame: string;
    /** Screen: natural height and corner radius (the preview zooms the whole device to fit its space) */
    screen: string;
    /** Wide screens use a navigation rail instead of a bottom bar (M3 adaptive layout) */
    rail: boolean;
    /** Foldables show the hinge crease */
    fold?: boolean;
}

export const DEVICES: Device[] = [
    {
        id: "medium-phone",
        name: "Medium Phone",
        api: 35,
        description: "Default · 6.4″ phone",
        icon: MdSmartphone,
        frame: "w-[280px] rounded-[2.75rem] p-2.5",
        screen: "h-[600px] rounded-[2.25rem]",
        rail: false,
    },
    {
        id: "small-phone",
        name: "Small Phone",
        api: 34,
        description: "Compact 5.4″ phone",
        icon: MdPhoneAndroid,
        frame: "w-[244px] rounded-[2.4rem] p-2",
        screen: "h-[500px] rounded-[2rem]",
        rail: false,
    },
    {
        id: "foldable",
        name: "Foldable",
        api: 35,
        description: "Unfolded 7.6″ inner screen",
        icon: MdDevicesFold,
        frame: "w-[440px] max-w-full rounded-[2.2rem] p-2.5",
        screen: "h-[520px] rounded-[1.75rem]",
        rail: true,
        fold: true,
    },
    {
        id: "tablet",
        name: "Medium Tablet",
        api: 35,
        description: "10″ tablet, landscape",
        icon: MdTabletAndroid,
        frame: "w-[620px] max-w-full rounded-[1.9rem] p-3",
        screen: "h-[410px] rounded-[1.1rem]",
        rail: true,
    },
];

export const DEVICE_BY_ID = Object.fromEntries(DEVICES.map((d) => [d.id, d])) as Record<Device["id"], Device>;
export const DEFAULT_DEVICE = DEVICES[0];
export const deviceLabel = (d: Device) => `${d.name} API ${d.api}`;
