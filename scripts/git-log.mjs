import { execFileSync } from "node:child_process";

/** Recent commits of this site, for the IDE's Git tool window (empty if git isn't available) */
export function gitLog(count = 40) {
    try {
        const out = execFileSync("git", ["log", "-n", String(count), "--pretty=format:%h%x1f%s%x1f%aI%x1f%D"], { encoding: "utf8" });
        return out
            .split("\n")
            .filter(Boolean)
            .map((line) => {
                const [hash, subject, date, refs] = line.split("\x1f");
                return { hash, subject, date, refs: refs ? refs.split(", ").filter((r) => !r.endsWith("/HEAD")) : [] };
            });
    } catch {
        return [];
    }
}
