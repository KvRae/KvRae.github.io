import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { about, currentRole, downloadResume, experience, profile, resumeFileName, toolLanes, tools } from "../../utils/content.ts";
import { APP_GROUPS } from "../../utils/projects.ts";
import { FILES } from "../files.tsx";
import { type AppId, APPS } from "../apps.ts";
import { startMergeConflict } from "../mergeConflict.ts";
import { ACHIEVEMENT_TOTAL, achievementLines, unlock, unlockedCount } from "../../utils/achievements.ts";
import { openShareCard } from "../../utils/shareCard.ts";

interface TerminalProps {
    onOpen: (fileId: string) => void;
    /** Builds and launches an app (the selected run configuration when none is given) */
    onRun: (app?: AppId) => void;
    onBuild: () => void;
    onSearch: () => void;
    onFeedback: () => void;
    /** Replays the loading screen, closing the IDE into a circle at the given point */
    onReplayIntro: (origin?: { x: number; y: number }) => void;
}

type Entry = { kind: "in" | "out" | "err" | "ok" | "dim"; text: string; prompt?: string };

/** Lines streamed one by one: each waits `wait` ms after the previous; `replace` overwrites the last line (progress bars) */
type Step = { wait: number; entry: Entry; replace?: boolean };

/** Shell, waiting for a sudo password, or trapped in vim */
type Mode = { kind: "shell" } | { kind: "sudo"; command: string } | { kind: "vim"; file: string; since: number; tries: number };

const PROMPT = "kvrae:~$";
const SUDO_PROMPT = "[sudo] password for recruiter:";

const HELP = `Available commands:
  help              Show this list
  whoami            Who I am
  ls                List project files
  open <file>       Open a file, e.g. open About.kt
  experience        Roles, newest first
  projects          Apps and projects
  skills            My toolbox
  tools             The tools I develop with (see the Profiler tab)
  contact           How to reach me
  resume            Download my résumé (PDF)
  search            Open Search Everywhere
  feedback          Tell me what you think of this site
  intro             Replay the loading screen
  achievements      Easter eggs found so far
  achievements share  A card of your easter eggs to post
  ./gradlew build   Build the app
  run [app]         Build and launch an app: run app, run easy-kitchen
  clear             Clear the terminal

…and a few secret ones. Try being root.`;

const ENTRY_CLASS: Record<Exclude<Entry["kind"], "in">, string> = {
    out: "text-ide-text",
    err: "text-[#ff8a80]",
    ok: "text-ide-run",
    dim: "text-ide-muted",
};

const findFile = (name: string) => {
    const n = name.toLowerCase().replace(/\.kt$|\.xml$|\.kts$|\.md$/, "");
    return FILES.find((f) => f.name.toLowerCase() === name.toLowerCase())
        ?? FILES.find((f) => f.name.toLowerCase().replace(/\..*$/, "") === n)
        ?? FILES.find((f) => f.name.toLowerCase().startsWith(n));
};

const out = (text: string, kind: Entry["kind"] = "out"): Entry => ({ kind, text });

/** sudo hire karam: a short celebration that ends on real ways to get in touch */
const hireSteps = (): Step[] => [
    { wait: 300, entry: out("Password accepted. (Every password works for recruiters.)", "dim") },
    { wait: 450, entry: out(`hire: resolving candidate 'karam'… found ${about.fullName.trim()}${currentRole ? `, ${currentRole.role}` : ""}`) },
    { wait: 450, entry: out("hire: checking for null pointers in the résumé… none") },
    { wait: 450, entry: out("hire: compiling offer letter… BUILD SUCCESSFUL", "ok") },
    { wait: 500, entry: out("\n   *  .  *   Achievement unlocked: Root Recruiter   *  .  *\n", "ok") },
    { wait: 400, entry: out(`For real now: email ${about.contactEmail}, type resume for the PDF,\nor use the contact form I'm opening for you.`) },
];

const RM_PATHS = [
    "/usr/bin/coffee",
    "/usr/lib/libmotivation.so",
    "/etc/deadlines.conf",
    "/home/karam/side-projects/unfinished/ (all of them)",
    "/var/log/excuses.log",
    "/opt/stackoverflow-tabs/",
    "/usr/share/semicolons/",
    "/bin/bash",
    "~/node_modules (this one takes a while)",
];

const rmSteps = (): Step[] => [
    ...RM_PATHS.map((p, i) => ({ wait: i ? 170 : 250, entry: out(`removing ${p}…`, "dim") })),
    { wait: 300, entry: out("Kernel panic - not syncing: attempted to delete the portfolio", "err") },
    { wait: 900, entry: out(".", "dim") },
    { wait: 600, entry: out("..", "dim"), replace: true },
    { wait: 600, entry: out("...", "dim"), replace: true },
    { wait: 1100, entry: out("just kidding. Nothing was deleted. Please don't do this on a real machine.", "ok") },
];

const NPM_STAGES = ["resolving the dependency tree", "resolving the dependency forest", "downloading the internet", "downloading the internet (part 2)", "deduplicating the duplicates", "linking everything to everything"];
const bar = (pct: number) => `[${"#".repeat(Math.round(pct / 5)).padEnd(20, ".")}] ${String(pct).padStart(3)}%  ${NPM_STAGES[Math.min(NPM_STAGES.length - 1, Math.floor((pct / 100) * NPM_STAGES.length))]}…`;

const npmSteps = (): Step[] => [
    { wait: 150, entry: out(bar(0), "dim") },
    ...Array.from({ length: 20 }, (_, i) => ({ wait: 90 + (i % 7 === 3 ? 400 : 0), entry: out(bar((i + 1) * 5), "dim"), replace: true })),
    { wait: 250, entry: out("added 1,337 packages and 42 opinions in 3.14s", "ok") },
    { wait: 250, entry: out("node_modules is now heavier than a black hole: light enters, nothing ever leaves.") },
    { wait: 250, entry: out("found 0 vulnerabilities (we didn't look very hard)", "dim") },
];

const TEAPOT = `HTTP/1.1 418 I'm a teapot

         _
       _(_)_
    .-'     '-.  ___
   /  T E A    \\/ _/
  |    ~~~~     |/
   \\           /
    '-._____.-'

This server is a teapot and refuses to brew coffee. Tea, perhaps?`;

const blameLines = (file: string) => `${file ? `Blaming ${file}…\n` : ""}^c0ffee1 (the intern 2026-04-01 09:12) val works = true // no idea why, don't touch
^c0ffee2 (the intern 2026-04-01 09:13) Thread.sleep(500) // fixes the race condition (probably)
The intern did their best. Everyone was the intern once.`;

/** git merge (any branch): always the same conflict, in README.md */
const mergeSteps = (): Step[] => [
    { wait: 350, entry: out("Auto-merging README.md") },
    { wait: 450, entry: out("CONFLICT (content): Merge conflict in README.md", "err") },
    { wait: 300, entry: out("Automatic merge failed; fix conflicts and then commit the result.") },
    { wait: 400, entry: out("Opening README.md: pick a side (or both).", "dim") },
];

const VIM_HINTS = [
    "E492: Not an editor command",
    "E37: No write since last change (add ! to override)",
    "Hint: Esc doesn't help here either.",
    "Hint: try :q!",
    "E20: Mark not set. Neither is your exit strategy.",
];

const stuckFor = (since: number) => {
    const s = Math.round((Date.now() - since) / 1000);
    return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
};

export default function Terminal({ onOpen, onRun, onBuild, onSearch, onFeedback, onReplayIntro }: TerminalProps) {
    const [entries, setEntries] = useState<Entry[]>([{ kind: "out", text: "Welcome! Type help to see what you can do." }]);
    const [input, setInput] = useState("");
    const [history, setHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState<number | null>(null);
    const [mode, setMode] = useState<Mode>({ kind: "shell" });
    const [busy, setBusy] = useState(false);
    const [shake, setShake] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const timers = useRef<number[]>([]);

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    }, [entries]);

    useEffect(() => () => timers.current.forEach(clearTimeout), []);

    /** Streams lines in one by one; the prompt waits until they're done (Ctrl+C cancels) */
    const stream = (steps: Step[], done?: () => void) => {
        setBusy(true);
        let at = 0;
        steps.forEach(({ wait, entry, replace }) => {
            at += wait;
            timers.current.push(window.setTimeout(() => setEntries((prev) => (replace ? [...prev.slice(0, -1), entry] : [...prev, entry])), at));
        });
        timers.current.push(window.setTimeout(() => {
            timers.current = [];
            setBusy(false);
            done?.();
        }, at + 50));
    };

    const cancelStream = () => {
        timers.current.forEach(clearTimeout);
        timers.current = [];
        setBusy(false);
        setShake(false);
        setEntries((prev) => [...prev, out("^C", "dim")]);
    };

    /** Input while trapped in vim: only a forced quit (or a write) lets you out */
    const vimInput = (raw: string, m: Extract<Mode, { kind: "vim" }>): Entry[] => {
        const v = raw.trim();
        if ([":q!", ":qa!", ":wq", ":x", ":wq!", "ZZ", "ZQ"].includes(v)) {
            setMode({ kind: "shell" });
            unlock("vim");
            const tries = m.tries + 1;
            return [out(`You escaped vim in ${stuckFor(m.since)}, on try ${tries}. Some people never do.`, "ok")];
        }
        const tries = m.tries + 1;
        setMode({ ...m, tries });
        const hint = v === ":q" ? VIM_HINTS[1] : v.startsWith(":") ? `${VIM_HINTS[0]}: ${v.slice(1)}` : VIM_HINTS[(tries + 1) % VIM_HINTS.length];
        return [out(hint, "err"), out(`Stuck in vim for ${stuckFor(m.since)} (attempt ${tries}).`, "dim")];
    };

    const execute = (raw: string): Entry[] | "clear" => {
        const [cmd, ...args] = raw.trim().split(/\s+/);
        const arg = args.join(" ");
        switch (cmd.toLowerCase()) {
            case "help":
                return [{ kind: "out", text: HELP }];
            case "whoami":
                return [{ kind: "out", text: `${about.fullName.trim()}: ${profile.tagline}${currentRole ? `\nCurrently ${currentRole.role} @ ${currentRole.company}` : ""}\n${about.location}` }];
            case "ls":
                return [{ kind: "out", text: FILES.map((f) => f.name).join("   ") }];
            case "open":
            case "cat": {
                if (!arg) return [{ kind: "err", text: "Usage: open <file>   (try: open Experience.kt)" }];
                const file = findFile(arg);
                if (!file) return [{ kind: "err", text: `No such file: ${arg}. Type ls to list files.` }];
                onOpen(file.id);
                return [{ kind: "out", text: `Opened ${file.name}` }];
            }
            case "experience":
                return [{ kind: "out", text: experience.map((j) => `${j.period.padEnd(22)} ${j.role} @ ${j.company}`).join("\n") }];
            case "projects":
                // Grouped like everywhere else: my own apps, then the ones built for companies (with the company)
                return [{ kind: "out", text: APP_GROUPS.map((g) => `# ${g.title}\n` + g.apps.map((p) => `${p.name.padEnd(18)} ${(p.client ?? "").padEnd(13)} ${p.stack.slice(0, 4).join(", ")}`).join("\n")).join("\n\n") }];
            case "skills":
                return [{ kind: "out", text: profile.skills.map((g) => `${g.group}: ${g.items.join(", ")}`).join("\n") }];
            case "tools":
            case "profiler":
                return [{ kind: "out", text: toolLanes.map((l) => `${l.label}: ${tools.filter((t) => t.lane === l.id).map((t) => t.name).join(", ")}`).join("\n") + "\nOpen the Profiler tab for details." }];
            case "contact":
                return [{ kind: "out", text: `Email:    ${about.contactEmail}\nLinkedIn: ${about.socials.linkedin}\nGitHub:   ${about.socials.github}\nMedium:   ${profile.medium}\nOr open AndroidManifest.xml for the contact form.` }];
            case "resume":
                downloadResume();
                return [{ kind: "out", text: `Downloading ${resumeFileName}…` }];
            case "search":
                onSearch();
                return [];
            case "feedback":
                onFeedback();
                return [{ kind: "out", text: "Opening the feedback form… thanks for taking a minute!" }];
            case "intro":
            case "replay":
            case "reboot": {
                const rect = inputRef.current?.getBoundingClientRect();
                // Let the echo render first, then close into the prompt
                setTimeout(() => onReplayIntro(rect ? { x: rect.left + 8, y: rect.top + rect.height / 2 } : undefined), 350);
                return [{ kind: "out", text: "Rebooting… see you in a second." }];
            }
            case "run": {
                if (!arg) {
                    onRun();
                    return [{ kind: "out", text: "Running the selected app… see the Build tab." }];
                }
                const target = APPS.find((a) => a.name === arg.toLowerCase() || a.id === arg.toLowerCase().replace(/[\s-]/g, ""));
                if (!target) return [{ kind: "err", text: `No app called '${arg}'. Try: ${APPS.map((a) => `run ${a.name}`).join(", ")}` }];
                onRun(target.id);
                return [{ kind: "out", text: `Running '${target.name}'… see the Build tab.` }];
            }
            case "./gradlew":
            case "gradle":
            case "gradlew":
                if (/build|assemble/.test(arg)) {
                    onBuild();
                    return [{ kind: "out", text: "Starting Gradle build… see the Build tab." }];
                }
                return [{ kind: "err", text: "Try: ./gradlew build" }];
            case "clear":
                return "clear";
            case "achievements":
            case "trophies": {
                const found = unlockedCount();
                if (arg === "share" || arg === "card") {
                    if (!found) return [out("Nothing to share yet: find an easter egg first.", "err")];
                    openShareCard();
                    return [out(found === ACHIEVEMENT_TOTAL ? "Opening your trophy card (master edition)…" : "Opening your progress card…", "ok")];
                }
                const lines = achievementLines().map((l) => `${l.done ? "✓" : "🔒"} ${l.title.padEnd(26)} ${l.text}`);
                return [out(`${unlockedCount()}/${ACHIEVEMENT_TOTAL} easter eggs found\n`, "ok"), out(lines.join("\n")), out(`\nThe Achievements tool window (right stripe) has them too.${found ? " Run `achievements share` to get a card to post." : ""}`, "dim")];
            }
            // ---- Easter eggs (left out of HELP on purpose) ----
            case "sudo":
                if (!arg) return [out("usage: sudo <command>   (hint: sudo hire karam)", "err")];
                setMode({ kind: "sudo", command: arg });
                return [];
            case "rm":
                if (/(^|\s)-(rf|fr|r\s+-f|f\s+-r)\b/.test(arg) && /(^|\s)(\/|\/\*|\*|~)$/.test(arg)) {
                    setShake(true);
                    unlock("kernel-panic");
                    stream(rmSteps(), () => setShake(false));
                    return [];
                }
                return [out("rm: this is a portfolio, there's nothing here to throw away.", "err")];
            case "git":
                if (args[0]?.toLowerCase() === "blame") {
                    unlock("blame");
                    return [out(blameLines(args.slice(1).join(" ")))];
                }
                if (args[0]?.toLowerCase() === "merge") {
                    // README.md falls into a conflict until a side is accepted (ide/mergeConflict.ts)
                    stream(mergeSteps(), () => {
                        startMergeConflict();
                        unlock("merge");
                        onOpen("readme");
                    });
                    return [];
                }
                return [out("git: only blame and merge are installed here. Try git blame (the Git tool window has the real log).", "err")];
            case "coffee":
                unlock("teapot");
                return [out(TEAPOT)];
            case "brew":
                if (/coffee/i.test(arg)) {
                    unlock("teapot");
                    return [out(TEAPOT)];
                }
                return [out("brew: only coffee is on tap. Try brew coffee.", "err")];
            case "vim":
            case "vi":
            case "nvim": {
                const file = arg || "[No Name]";
                setMode({ kind: "vim", file, since: Date.now(), tries: 0 });
                return [out(`"${file}" 42L, 1337B`, "dim"), out("You are now in vim. Good luck getting out.", "dim")];
            }
            case "nano":
            case "emacs":
                return [out(`${cmd.toLowerCase()}: real devs use… whatever works for them. (vim is installed too, if you're feeling brave.)`)];
            case "npm":
                if (/^(i|install|ci|add)\b/i.test(arg)) {
                    stream(npmSteps(), () => unlock("npm"));
                    return [];
                }
                return [out("npm: try npm install, and bring snacks.", "err")];
            case "exit":
            case "logout":
            case "quit":
                unlock("no-escape");
                return [out("There's no escape. Try the Profile button in the toolbar instead.")];
            default:
                return [{ kind: "err", text: `Command not found: ${cmd}. Type help for the list.` }];
        }
    };

    const submit = () => {
        if (busy) return;
        const value = input.trim();
        setInput("");
        setHistoryIndex(null);
        if (mode.kind === "sudo") {
            // The password is never echoed nor kept in history; any password goes
            setMode({ kind: "shell" });
            setEntries((prev) => [...prev, { kind: "in", prompt: SUDO_PROMPT, text: "" }]);
            if (/^hire\s+(karam|kvrae|me|him)\b/i.test(mode.command)) {
                unlock("root-recruiter");
                stream(hireSteps(), () => onOpen("manifest"));
            }
            else setEntries((prev) => [...prev, out(`recruiter is not in the sudoers file. This incident will be reported… to nobody.\nTry: sudo hire karam`, "err")]);
            return;
        }
        if (mode.kind === "vim") {
            setEntries((prev) => [...prev, { kind: "in", prompt: "~", text: value }, ...vimInput(value, mode)]);
            return;
        }
        if (!value) return;
        setHistory((h) => [...h, value]);
        const result = execute(value);
        if (result === "clear") setEntries([]);
        else setEntries((prev) => [...prev, { kind: "in", text: value }, ...result]);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        const selected = e.currentTarget.selectionStart !== e.currentTarget.selectionEnd;
        if (e.ctrlKey && e.key.toLowerCase() === "c" && !selected && (busy || mode.kind !== "shell")) {
            e.preventDefault();
            if (busy) cancelStream();
            else if (mode.kind === "vim") setEntries((prev) => [...prev, out("Type  :qa!  and press <Enter> to abandon all changes and exit Vim", "err")]);
            else { setMode({ kind: "shell" }); setEntries((prev) => [...prev, out("^C", "dim")]); }
            return;
        }
        if (e.key === "Enter") submit();
        else if (mode.kind !== "shell") return;
        else if (e.key === "ArrowUp" && history.length) {
            e.preventDefault();
            const i = historyIndex === null ? history.length - 1 : Math.max(historyIndex - 1, 0);
            setHistoryIndex(i);
            setInput(history[i]);
        } else if (e.key === "ArrowDown" && historyIndex !== null) {
            e.preventDefault();
            const i = historyIndex + 1;
            if (i >= history.length) { setHistoryIndex(null); setInput(""); }
            else { setHistoryIndex(i); setInput(history[i]); }
        }
    };

    return (
        <div ref={scrollRef} className={`h-full overflow-auto p-2 font-mono text-[13.5px] leading-[1.7] ${shake ? "egg-term-shake" : ""}`} onClick={() => inputRef.current?.focus()}>
            {entries.map((e, i) => (
                <div key={i} className="whitespace-pre-wrap break-words">
                    {e.kind === "in" ? (
                        <><span className={e.prompt === "~" ? "text-syn-fn" : "text-ide-run"}>{e.prompt ?? PROMPT}</span> <span className="text-white">{e.text}</span></>
                    ) : (
                        <span className={ENTRY_CLASS[e.kind]}>{e.text}</span>
                    )}
                </div>
            ))}
            <div className={`flex items-center gap-2 ${busy ? "opacity-0" : ""}`}>
                <span className={`shrink-0 ${mode.kind === "vim" ? "text-syn-fn" : mode.kind === "sudo" ? "text-ide-text" : "text-ide-run"}`}>
                    {mode.kind === "vim" ? "~" : mode.kind === "sudo" ? SUDO_PROMPT : PROMPT}
                </span>
                <input
                    ref={inputRef}
                    type={mode.kind === "sudo" ? "password" : "text"}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={onKeyDown}
                    className="min-w-0 flex-1 bg-transparent text-white caret-primary outline-none"
                    spellCheck={false}
                    autoCapitalize="off"
                    autoComplete="off"
                    aria-label={mode.kind === "sudo" ? "Password (anything works)" : mode.kind === "vim" ? "Vim command" : "Terminal input"}
                />
            </div>
        </div>
    );
}
