import projectsData from "../data/projects.json";

export type ProjectPlatform = "android" | "web" | "cross-platform" | "game";

export interface Project {
    name: string;
    description: string;
    platform: ProjectPlatform;
    stack: string[];
    architecture?: string;
    /** App launcher icon under public/, e.g. "img/easy-kitchen/icon-tile.webp" (otherwise a letter tile) */
    icon?: string;
    screenshots?: string[]; // paths under public/img/, e.g. "/img/mine-1.png"
    link?: string;
    github?: string;
    playstore?: string;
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
    project.platform !== "web" && project.stack.includes("Android");

// The `playstore` field holds either a Google Play or a Huawei AppGallery URL
export const storeLabel = (url: string) =>
    url.includes("play.google.com") ? "Get it on Google Play" : "Get it on AppGallery";
