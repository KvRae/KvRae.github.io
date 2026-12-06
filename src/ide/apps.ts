import { projects } from "../utils/projects.ts";
import { pascal } from "./tokens.ts";

/** Run configurations: the apps the emulator can run, picked next to Run in the toolbar. */
export type AppId = "kvrae" | "easykitchen";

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
}

const easyKitchen = projects.find((p) => p.name === "Easy Kitchen");

export const APPS: RunApp[] = [
    {
        id: "kvrae",
        name: "app",
        module: "app",
        pkg: "dev.kvrae.portfolio",
        activity: ".MainActivity",
        description: "My portfolio, as an Android app",
        launchFile: "about",
    },
    {
        id: "easykitchen",
        name: "easy-kitchen",
        module: "easy-kitchen",
        pkg: "com.kvrae.easykitchen",
        activity: ".MainActivity",
        description: "Recipes, ingredients and an AI chef",
        launchFile: easyKitchen ? `project-${pascal(easyKitchen.name)}` : "about",
    },
];

export const APP_BY_ID = Object.fromEntries(APPS.map((a) => [a.id, a])) as Record<AppId, RunApp>;
export const DEFAULT_APP = APPS[0];
export const APP_KEY = "kvrae-run-app";
