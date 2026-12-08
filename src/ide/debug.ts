import { about, currentRole, experience, profile, testimonials, yearsOfExperience } from "../utils/content.ts";
import { projects } from "../utils/projects.ts";
import { FILE_BY_ID } from "./files.tsx";
import type { RunApp } from "./apps.ts";
import { pascal } from "./tokens.ts";

/*
 * The mock debugger: a debug session pauses on a breakpoint in a file, and the Debug tab shows its frames, the
 * variables in scope (built from the same data as the file) and a console. Nothing is really executed.
 */

export interface DebugSession {
    app: RunApp;
    fileId: string;
    /** 1-based line it is paused on; null while running (resumed past the last breakpoint) */
    line: number | null;
    console: string[];
}

export interface DebugVar {
    name: string;
    type: string;
    value: string;
    children?: DebugVar[];
}

/** Plain text of a code line */
export const lineText = (fileId: string, line: number) => (FILE_BY_ID[fileId]?.code[line - 1] ?? []).map(([, v]) => v).join("");

/** Lines that hold a statement (not blank, not a comment, not package/import): where breakpoints and steps can stop */
export function codeLines(fileId: string): number[] {
    const code = FILE_BY_ID[fileId]?.code ?? [];
    return code
        .map((_, i) => i + 1)
        .filter((n) => {
            const text = lineText(fileId, n).trim();
            return text && !/^(\/\/|\/\*|\*|package |import |<\?xml|<!--|#|\||-)/.test(text) && text !== ")" && text !== "}";
        });
}

/** Where a session stops by default when the file has no breakpoint: its first declaration */
export function defaultBreakpoint(fileId: string): number | null {
    const lines = codeLines(fileId);
    return lines.find((n) => /\b(val|object|fun|class)\b|<activity|<string/.test(lineText(fileId, n))) ?? lines[0] ?? null;
}

const str = (name: string, value: string | undefined): DebugVar => ({ name, type: "String", value: `"${value ?? ""}"` });
const list = (name: string, type: string, items: DebugVar[]): DebugVar => ({ name, type: `List<${type}>`, value: `size = ${items.length}`, children: items });

/** The variables in scope for a file: the same data the file's code declares */
export function debugVariables(fileId: string, app: RunApp): DebugVar[] {
    const self: DebugVar = { name: "this", type: app.activity.replace(/^\./, ""), value: `${app.activity.replace(/^\./, "")}@1337` };
    const project = projects.find((p) => `project-${pascal(p.name)}` === fileId);
    let vars: DebugVar[];
    if (project) {
        vars = [
            {
                name: "app",
                type: "App",
                value: `App(name=${project.name})`,
                children: [
                    str("name", project.name),
                    str("description", project.description),
                    { name: "platform", type: "Platform", value: project.platform.toUpperCase() },
                    project.client ? str("client", project.client) : { name: "personal", type: "Boolean", value: "true" },
                    list("stack", "String", project.stack.map((s, i) => str(`[${i}]`, s))),
                ],
            },
        ];
    } else if (fileId === "experience") {
        vars = [
            list(
                "experience",
                "Job",
                experience.map((j, i) => ({
                    name: `[${i}]`,
                    type: "Job",
                    value: `Job(role=${j.role})`,
                    children: [str("role", j.role), str("company", j.company), str("period", j.period), str("location", j.location)],
                })),
            ),
        ];
    } else if (fileId === "education") {
        const e = profile.education;
        vars = [{ name: "education", type: "Degree", value: "Degree(...)", children: [str("title", e.degree), str("school", e.school), str("period", e.period)] }];
    } else if (fileId === "strings") {
        vars = [list("testimonials", "Review", testimonials.map((t, i) => ({ name: `[${i}]`, type: "Review", value: `Review(name=${t.name})`, children: [str("name", t.name), str("message", t.message)] })))];
    } else if (fileId === "gradle") {
        vars = [list("skills", "SkillGroup", profile.skills.map((g, i) => ({ name: `[${i}]`, type: "SkillGroup", value: g.group, children: g.items.map((s, k) => str(`[${k}]`, s)) })))];
    } else {
        vars = [
            {
                name: "karam",
                type: "Developer",
                value: "Developer(name=Karam Mannai)",
                children: [
                    str("name", about.fullName.trim()),
                    str("role", currentRole?.role ?? about.role),
                    str("company", currentRole?.company),
                    str("location", about.location),
                    { name: "yearsOfExperience", type: "Int", value: String(yearsOfExperience) },
                ],
            },
        ];
    }
    return [self, { name: "savedInstanceState", type: "Bundle?", value: "null" }, ...vars];
}

/** The call stack while paused: the file's preview on top of the framework's launch frames */
export function debugFrames(session: DebugSession): string[] {
    const file = FILE_BY_ID[session.fileId];
    const cls = file ? file.name.replace(/\.\w+$/, "") : "MainActivity";
    const pkg = session.app.pkg;
    return [
        `${file?.previewName ?? "onCreate"}:${session.line ?? 1}, ${cls}Kt (${pkg})`,
        `onCreate:42, ${session.app.activity.replace(/^\./, "")} (${pkg})`,
        "performCreate:8305, Activity (android.app)",
        "callActivityOnCreate:1384, Instrumentation (android.app)",
        "handleLaunchActivity:3970, ActivityThread (android.app)",
        "main:8177, ActivityThread (android.app)",
    ];
}
