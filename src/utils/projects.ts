import projectsData from "../data/projects.json";

export type ProjectPlatform = "android" | "web" | "cross-platform" | "game";

export interface Project {
    name: string;
    /** Short business tagline, for places with room for one line */
    description: string;
    /** What the app does for its users and the business, in plain words */
    summary?: string;
    platform: ProjectPlatform;
    /** Company the app was built for; absent for my own (personal) apps */
    client?: string;
    stack: string[];
    architecture?: string;
    /** App launcher icon under public/, e.g. "img/easy-kitchen/icon-tile.webp" (otherwise a letter tile) */
    icon?: string;
    screenshots?: string[]; // paths under public/img/, e.g. "/img/mine-1.png"
    link?: string;
    github?: string;
    playstore?: string;
    /** Said next to the store's name when the store doesn't have the latest version, e.g. "first version" */
    storeNote?: string;
    /** Where to get the Android app itself, for an app that isn't (or not yet) on a store */
    download?: string;
    /** Released lately: a "New" badge */
    isNew?: boolean;
    /** The store that will have it next, e.g. "Huawei AppGallery". Replace it with `playstore` once it is there. */
    comingSoon?: string;
}

export const projects = projectsData as Project[];

export const PLATFORM_LABELS: Record<ProjectPlatform, string> = {
    android: "Android",
    web: "Web",
    "cross-platform": "Cross-platform",
    game: "Game",
};

// Featured Android apps: mobile apps that ship on Android (everything else goes to "Beyond Android")
export const isAndroidProject = (project: Project) =>
    project.platform !== "web";

/** "Personal project" or "Built for Mafaza": shown on the app cards, the phone and the résumé */
export const ownerLabel = (project: Project) => (project.client ? `Built for ${project.client}` : "Personal project");

/** Apps live on the stores: my own published apps only (client apps on a store are the company's, not counted) */
export const storeAppCount = projects.filter((p) => p.playstore && !p.client).length;

/** The Android apps in two groups, so visitors can tell my own apps from the ones I built for companies */
export const APP_GROUPS = [
    {
        id: "personal",
        title: "My own apps",
        text: "Apps I came up with and built on my own, from the idea to the store.",
        apps: projects.filter((p) => isAndroidProject(p) && !p.client),
    },
    {
        id: "client",
        title: "Built for companies",
        text: "Apps I built in a team, for the companies I worked with.",
        apps: projects.filter((p) => isAndroidProject(p) && p.client),
    },
].filter((g) => g.apps.length > 0);

// The `playstore` field holds either a Google Play or a Huawei AppGallery URL
export const storeLabel = (url: string) =>
    url.includes("play.google.com") ? "Get it on Google Play" : "Get it on AppGallery";

/** " (first version)", or nothing */
export const storeNote = (project: Project) => (project.storeNote ? ` (${project.storeNote})` : "");
