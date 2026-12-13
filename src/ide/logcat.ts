import { DEFAULT_APP, type RunApp } from "./apps.ts";
import { experience, profile, testimonials } from "../utils/content.ts";
import { FILES } from "./files.tsx";
import { clockTime, isLateNight } from "../utils/lateNight.ts";

export type LogLevel = "V" | "D" | "I" | "W" | "E";

export interface LogEntry {
    date: string; // YYYY-MM-DD
    level: LogLevel;
    tag: string;
    message: string;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "May 2021" / "September 14, 2022" -> Date, or null */
function parseDate(text: string): Date | null {
    const m = text.match(/([A-Za-z]{3})[a-z]*\.?\s+(?:(\d{1,2}),\s*)?(\d{4})/);
    if (!m) return null;
    const month = MONTHS.indexOf(m[1].toLowerCase());
    if (month < 0) return null;
    return new Date(Number(m[3]), month, m[2] ? Number(m[2]) : 1);
}

const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** "6 months", "1 year", "1.5 years" */
const span = (months: number) => (months < 12 ? `${months} months` : months === 12 ? "1 year" : `${months / 12} years`);

/**
 * Career events from the content files, oldest first. On the same day a job's wrap-up comes before the next one's
 * start, and the current job adds a milestone every 6 months, so the log ends on where things stand now. Late at night
 * (00:00 to 04:59, or ?latenight) a last warning notes the time of the "commit".
 */
export function careerLog(now = new Date()): LogEntry[] {
    const entries: { at: Date; order: number; entry: Omit<LogEntry, "date"> }[] = [];

    for (const job of experience) {
        const [start, end] = job.period.split(/\s+[–-]\s+/);
        const startDate = parseDate(start ?? "");
        if (startDate) {
            entries.push({ at: startDate, order: 1, entry: { level: "I", tag: "Career", message: `Started ${job.role} @ ${job.company}` } });
            if (job.description[0]) {
                entries.push({ at: startDate, order: 2, entry: { level: "D", tag: job.company.split(" ")[0], message: job.description[0] } });
            }
        }
        const current = !end || /present/i.test(end);
        const endDate = current ? null : parseDate(end);
        if (endDate) entries.push({ at: endDate, order: 0, entry: { level: "V", tag: "Career", message: `Wrapped up at ${job.company}` } });
        if (current && startDate) {
            for (let months = 6; ; months += 6) {
                const at = new Date(startDate.getFullYear(), startDate.getMonth() + months, startDate.getDate());
                if (at > now) break;
                entries.push({ at, order: 3, entry: { level: "I", tag: "Milestone", message: `${span(months)} as ${job.role} @ ${job.company}` } });
            }
        }
    }

    const edu = profile.education;
    const [eduStart, eduEnd] = edu.period.split(/\s+[–-]\s+/);
    const eduStartDate = parseDate(eduStart ?? "");
    const eduEndDate = parseDate(eduEnd ?? "");
    if (eduStartDate) entries.push({ at: eduStartDate, order: 1, entry: { level: "I", tag: "Education", message: `Enrolled: ${edu.degree} @ ${edu.school}` } });
    if (eduEndDate) entries.push({ at: eduEndDate, order: 1, entry: { level: "I", tag: "Education", message: `${edu.note}: ${edu.degree}` } });

    for (const tm of testimonials) {
        const at = parseDate(tm.date);
        if (at) entries.push({ at, order: 2, entry: { level: "D", tag: "Feedback", message: `“${tm.message}” · ${tm.name}` } });
    }

    const log: LogEntry[] = entries
        .sort((a, b) => a.at.getTime() - b.at.getTime() || a.order - b.order)
        .map(({ at, entry }) => ({ ...entry, date: fmt(at) }));
    if (isLateNight(now)) {
        log.push({ date: fmt(now), level: "W", tag: "Commit", message: `Committed at ${clockTime(now)}. Please review carefully in the morning.` });
    }
    return log;
}

const kotlinFiles = FILES.filter((f) => f.lang === "kotlin").length;

export function buildOutput(run: boolean, device = "Medium Phone API 35", app: RunApp = DEFAULT_APP, debug = false): string[] {
    const m = app.module;
    const lines = [
        `> Configure project :${m}`,
        `> Task :${m}:preBuild UP-TO-DATE`,
        `> Task :${m}:generateDebugResources`,
        `> Task :${m}:mergeDebugResources`,
        `> Task :${m}:processDebugManifest`,
        app.id === "kvrae" ? `> Task :${m}:compileDebugKotlin (${kotlinFiles} files)` : `> Task :${m}:compileDebugKotlin`,
        `> Task :${m}:dexBuilderDebug`,
        `> Task :${m}:packageDebug`,
        `> Task :${m}:assembleDebug`,
        "",
        "BUILD SUCCESSFUL in 1s",
        "34 actionable tasks: 9 executed, 25 up-to-date",
    ];
    if (run) {
        lines.push("", `Installing APK '${m}-debug.apk' on '${device}'`, `Launching '${app.name}' on ${device}.`, `$ adb shell am start ${debug ? "-D " : ""}-n ${app.pkg}/${app.activity}`);
        if (debug) lines.push("Connected to the target VM, address: 'localhost:5005', transport: 'socket'");
    }
    return lines;
}
