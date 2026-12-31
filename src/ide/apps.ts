import { projects } from "../utils/projects.ts";
import { pascal } from "./tokens.ts";

/** Run configurations: the apps the emulator can run, picked next to Run in the toolbar. */
export type AppId = "kvrae" | "hisn" | "easykitchen" | "ainaa" | "slikoo" | "mine" | "beadsleads";

export interface RunApp {
    id: AppId;
    /** Name shown in the run-configuration menu */
    name: string;
    /** Gradle module, for the build output */
    module: string;
    /** Application id and launcher activity, for the install/launch lines */
    pkg: string;
    activity: string;
    description: string;
    /** File opened in the editor when the app is launched */
    launchFile: string;
    /** Launcher icon under public/ (the portfolio app uses the KvRae logo) */
    icon?: string;
    /** Label above the emulator while the app runs */
    previewName: string;
}

const projectFile = (name: string) => {
    const project = projects.find((p) => p.name === name);
    return project ? `project-${pascal(project.name)}` : "about";
};

export const APPS: RunApp[] = [
    {
        id: "kvrae",
        name: "app",
        module: "app",
        pkg: "dev.kvrae.portfolio",
        activity: ".MainActivity",
        description: "My portfolio, as an Android app",
        launchFile: "about",
        previewName: "MainActivity · dev.kvrae.portfolio",
    },
    {
        id: "hisn",
        name: "hisn-al-basar",
        module: "hisn-al-basar",
        pkg: "com.kvrae.hisn",
        activity: ".MainActivity",
        description: "Hisn Al-Basar: a calmer phone, checked on the phone",
        launchFile: projectFile("Hisn Al-Basar"),
        icon: "img/hisn/icon.webp",
        previewName: "MainActivity · com.kvrae.hisn",
    },
    {
        id: "beadsleads",
        name: "beads-leads",
        module: "beads-leads",
        pkg: "com.kvrae.beadsleads",
        activity: ".MainActivity",
        description: "BeadsLeads: my board game, vs. the bot or a friend",
        launchFile: projectFile("BeadsLeads"),
        icon: "img/beadsleads/icon.webp",
        previewName: "MainActivity · com.kvrae.beadsleads",
    },
    {
        id: "easykitchen",
        name: "easy-kitchen",
        module: "easy-kitchen",
        pkg: "com.kvrae.easykitchen",
        activity: ".MainActivity",
        description: "Recipes, ingredients and an AI chef",
        launchFile: projectFile("Easy Kitchen"),
        icon: "img/easy-kitchen/icon-tile.webp",
        previewName: "EasyKitchenApp · com.kvrae.easykitchen",
    },
    {
        id: "slikoo",
        name: "slikoo",
        module: "slikoo",
        pkg: "slikoo.kvrae.slikoo",
        activity: ".ui.base.MainActivity",
        description: "Slikoo: home-cooked meals hosted by locals",
        launchFile: projectFile("Slikoo"),
        icon: "img/slikoo/icon.webp",
        previewName: "MainActivity · slikoo.kvrae.slikoo",
    },
    {
        id: "mine",
        name: "mine",
        module: "mine-demo",
        pkg: "com.machinestalk.indoornavigationenginedemo",
        activity: ".MainActivity",
        description: "MINE: the indoor navigation engine's demo app",
        launchFile: projectFile("MINE"),
        icon: "img/mine/icon.webp",
        previewName: "MachInNav Engine Demo · com.machinestalk.indoornavigationenginedemo",
    },
    {
        id: "ainaa",
        name: "ainaa",
        module: "ainaa",
        pkg: "com.mafazaa.ainaa",
        activity: ".AppActivity",
        description: "Ainan Salsabila: content protection, built at Mafaza",
        launchFile: projectFile("Ainan Salsabila"),
        icon: "img/ainan-salsabila/icon.webp",
        previewName: "AppActivity · com.mafazaa.ainaa",
    },
];

export const APP_BY_ID = Object.fromEntries(APPS.map((a) => [a.id, a])) as Record<AppId, RunApp>;
export const DEFAULT_APP = APPS[0];
export const APP_KEY = "kvrae-run-app";
