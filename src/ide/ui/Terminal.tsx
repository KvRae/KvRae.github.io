import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { about, currentRole, downloadResume, experience, profile, resumeFileName, toolLanes, tools } from "../../utils/content.ts";
import { APP_GROUPS } from "../../utils/projects.ts";
import { FILES } from "../files.tsx";
import { type AppId, APPS } from "../apps.ts";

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

type Entry = { kind: "in" | "out" | "err"; text: string };

const PROMPT = "kvrae:~$";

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
  ./gradlew build   Build the app
  run [app]         Build and launch an app: run app, run easy-kitchen
  clear             Clear the terminal`;

const findFile = (name: string) => {
    const n = name.toLowerCase().replace(/\.kt$|\.xml$|\.kts$|\.md$/, "");
    return FILES.find((f) => f.name.toLowerCase() === name.toLowerCase())
        ?? FILES.find((f) => f.name.toLowerCase().replace(/\..*$/, "") === n)
        ?? FILES.find((f) => f.name.toLowerCase().startsWith(n));
};

export default function Terminal({ onOpen, onRun, onBuild, onSearch, onFeedback, onReplayIntro }: TerminalProps) {
    const [entries, setEntries] = useState<Entry[]>([{ kind: "out", text: "Welcome! Type help to see what you can do." }]);
    const [input, setInput] = useState("");
    const [history, setHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState<number | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    }, [entries]);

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
            case "sudo":
                return [{ kind: "err", text: "Nice try. Permission denied 😄" }];
            default:
                return [{ kind: "err", text: `Command not found: ${cmd}. Type help for the list.` }];
        }
    };

    const submit = () => {
        const value = input.trim();
        setInput("");
        setHistoryIndex(null);
        if (!value) return;
        setHistory((h) => [...h, value]);
        const result = execute(value);
        if (result === "clear") setEntries([]);
        else setEntries((prev) => [...prev, { kind: "in", text: value }, ...result]);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") submit();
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
        <div ref={scrollRef} className="h-full overflow-auto p-2 font-mono text-[13.5px] leading-[1.7]" onClick={() => inputRef.current?.focus()}>
            {entries.map((e, i) => (
                <div key={i} className="whitespace-pre-wrap break-words">
                    {e.kind === "in" ? (
                        <><span className="text-ide-run">{PROMPT}</span> <span className="text-white">{e.text}</span></>
                    ) : (
                        <span className={e.kind === "err" ? "text-[#ff8a80]" : "text-ide-text"}>{e.text}</span>
                    )}
                </div>
            ))}
            <div className="flex items-center gap-2">
                <span className="shrink-0 text-ide-run">{PROMPT}</span>
                <input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={onKeyDown}
                    className="min-w-0 flex-1 bg-transparent text-white caret-primary outline-none"
                    spellCheck={false}
                    autoCapitalize="off"
                    autoComplete="off"
                    aria-label="Terminal input"
                />
            </div>
        </div>
    );
}
