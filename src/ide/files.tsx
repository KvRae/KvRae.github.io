import { lazy, type ReactNode, Suspense } from "react";
import { isAndroidProject, projects } from "../utils/projects.ts";
import {
    aboutCode,
    educationCode,
    experienceCode,
    gradleCode,
    manifestCode,
    projectCode,
    readmeCode,
    stringsCode,
} from "./code.ts";
import { AppDetailScreen, ContactScreen, EducationScreen, HomeScreen, ReviewsScreen, SkillsScreen, WorkScreen } from "./phone/screens.tsx";
import type { PhoneTab } from "./phone/nav.ts";
import ReadmePreview from "./ReadmePreview.tsx";
import { type Line, pascal } from "./tokens.ts";

export type Lang = "kotlin" | "xml" | "gradle" | "markdown" | "video";

export interface PreviewContext {
    onOpen: (fileId: string) => void;
    onRun: () => void;
    onFeedback: () => void;
}

export interface IdeFile {
    id: string;
    name: string;
    /** Plain-language name for non-developers ("About me", "Skills") */
    label: string;
    /** Folder path in the project tree (Android project view style) */
    dir: string[];
    lang: Lang;
    code: Line[];
    /** Label shown above the preview pane (the @Preview function name) */
    previewName: string;
    /** README renders as a document instead of inside a phone */
    previewIsDocument?: boolean;
    /** Phone screens: the bottom-navigation tab they belong to */
    phoneTab?: PhoneTab;
    /** App launcher icon (project files): shown as a badge on the file icon */
    appIcon?: string;
    /** Detail screen (back arrow, no navigation bar) rather than a tab's top-level screen */
    phoneDetail?: boolean;
    renderPreview: (ctx: PreviewContext) => ReactNode;
}

const PKG = "dev.kvrae.portfolio";

// The intro reel (res/raw/intro.mp4) loads only when the file is opened
const ReelPlayer = lazy(() => import("../reel/ReelPlayer.tsx"));

const projectFiles: IdeFile[] = projects.map((project) => {
    const objectName = pascal(project.name);
    const android = isAndroidProject(project);
    // Android apps sit in two packages, my own apps and the ones built for companies, so the tree shows the split
    const pkg = android ? `${PKG}.apps.${project.client ? "client" : "personal"}` : `${PKG}.other`;
    return {
        id: `project-${objectName}`,
        name: `${objectName}.kt`,
        label: android ? `${project.name} app` : `${project.name} project`,
        dir: ["app", "kotlin+java", pkg],
        lang: "kotlin",
        code: projectCode(project, objectName, pkg),
        previewName: `${objectName}Preview`,
        phoneTab: "home",
        phoneDetail: true,
        appIcon: project.icon,
        renderPreview: () => <AppDetailScreen project={project} />,
    };
});

export const FILES: IdeFile[] = [
    {
        id: "readme",
        name: "README.md",
        label: "Start here",
        dir: [],
        lang: "markdown",
        code: readmeCode(),
        previewName: "Markdown preview",
        previewIsDocument: true,
        renderPreview: (ctx) => <ReadmePreview {...ctx} />,
    },
    {
        id: "manifest",
        name: "AndroidManifest.xml",
        label: "Contact",
        dir: ["app", "manifests"],
        lang: "xml",
        code: manifestCode(),
        previewName: "ContactActivity",
        phoneTab: "contact",
        renderPreview: () => <ContactScreen />,
    },
    {
        id: "about",
        name: "About.kt",
        label: "About me",
        dir: ["app", "kotlin+java", PKG],
        lang: "kotlin",
        code: aboutCode(),
        previewName: "AboutPreview",
        phoneTab: "home",
        renderPreview: () => <HomeScreen />,
    },
    {
        id: "experience",
        name: "Experience.kt",
        label: "Work experience",
        dir: ["app", "kotlin+java", PKG],
        lang: "kotlin",
        code: experienceCode(),
        previewName: "ExperiencePreview",
        phoneTab: "work",
        renderPreview: () => <WorkScreen />,
    },
    {
        id: "education",
        name: "Education.kt",
        label: "Education",
        dir: ["app", "kotlin+java", PKG],
        lang: "kotlin",
        code: educationCode(),
        previewName: "EducationPreview",
        phoneTab: "home",
        phoneDetail: true,
        renderPreview: () => <EducationScreen />,
    },
    ...projectFiles,
    {
        id: "strings",
        name: "strings.xml",
        label: "Testimonials",
        dir: ["app", "res", "values"],
        lang: "xml",
        code: stringsCode(),
        previewName: "Testimonials",
        phoneTab: "reviews",
        renderPreview: () => <ReviewsScreen />,
    },
    {
        id: "gradle",
        name: "build.gradle.kts",
        label: "Skills",
        dir: ["Gradle Scripts"],
        lang: "gradle",
        code: gradleCode(),
        previewName: "Dependencies",
        phoneTab: "skills",
        renderPreview: () => <SkillsScreen />,
    },
    {
        // A video, not code: the editor shows it full width in a player (lang "video"); a document, not a phone screen
        id: "intro",
        name: "intro.mp4",
        label: "Intro video",
        dir: ["app", "res", "raw"],
        lang: "video",
        code: [],
        previewName: "intro.mp4",
        previewIsDocument: true,
        renderPreview: () => (
            <Suspense fallback={null}>
                <ReelPlayer autoPlay />
            </Suspense>
        ),
    },
];

export const FILE_BY_ID = Object.fromEntries(FILES.map((f) => [f.id, f])) as Record<string, IdeFile>;

export interface TreeFolder {
    name: string;
    path: string;
    folders: TreeFolder[];
    files: IdeFile[];
}

/** Build the folder tree from each file's `dir`, keeping first-seen order. */
export function buildTree(files: IdeFile[]): TreeFolder {
    const root: TreeFolder = { name: "KvRae", path: "", folders: [], files: [] };
    for (const file of files) {
        let node = root;
        for (const segment of file.dir) {
            const path = `${node.path}/${segment}`;
            let child = node.folders.find((f) => f.name === segment);
            if (!child) {
                child = { name: segment, path, folders: [], files: [] };
                node.folders.push(child);
            }
            node = child;
        }
        node.files.push(file);
    }
    return root;
}
