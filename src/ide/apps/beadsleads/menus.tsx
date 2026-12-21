import { createContext, type CSSProperties, type ReactNode, useContext, useState } from "react";
import { MdArrowBack, MdBalance, MdBarChart, MdHistory, MdSchool, MdPalette, MdPeople, MdPlayArrow, MdQuestionMark, MdRefresh, MdSettings, MdSmartToy, MdSportsEsports, MdTune } from "react-icons/md";
import { img, stagger } from "./assets.ts";
import { boardSwatch, sceneSwatch } from "./colors.ts";
import { Backdrop, BeadDot, Btn, LevelDots, Note, Panel, RoundBtn } from "./components.tsx";
import { GRID, type Level, LEVELS, pointXY } from "./game.ts";
import { useSize } from "./hooks.ts";
import { BoardArt } from "./scenery.tsx";
import { BACKGROUNDS, BEADS, BOARDS, DEFAULTS, firstPlayer, newMatch, NO_SERIES, NO_STATS, saveSettings, saveStats, type Settings, unfinished, useBl } from "./state.ts";
import { S } from "./strings.ts";

/** The splash's three beads land on the rising diagonal of the little board (points 6, 4, 2) */
const SPLASH_BEADS = [
    { point: 6, bead: "var(--bl-p1)" },
    { point: 4, bead: "var(--bl-yellow)" },
    { point: 2, bead: "var(--bl-p2)" },
];
/** Sparks thrown out when the board turns into the mark */
const SPARKS = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2 + 0.2;
    const dist = 95 + (i % 3) * 22;
    return { dx: `${Math.cos(angle) * dist}px`, dy: `${Math.sin(angle) * dist}px`, size: 8 + (i % 4) * 3, bead: ["var(--bl-p1)", "var(--bl-yellow)", "var(--bl-p2)"][i % 3] };
});

/**
 * Splash: three beads drop onto a little board and line up, the winning line draws through them, and the board
 * bursts into the KVR Lab mark over a sunburst; the wordmark wipes in under it. A tap skips to the menu.
 */
export function Splash() {
    const { go } = useBl();
    // On a short screen (a tablet in landscape) the dots follow the text instead of sitting at the bottom edge
    const [ref, { h }] = useSize<HTMLButtonElement>();
    const short = h > 0 && h < 420;
    // The little board's points, as percentages of its box
    const at = (p: number) => pointXY(p).map((v) => `${((v - GRID[0]) / (GRID[2] - GRID[0])) * 100}%`) as [string, string];
    return (
        <button ref={ref} type="button" aria-label={S.skipIntro} onClick={() => go("menu", { menuPanel: "main" })} className="relative flex h-full w-full cursor-pointer flex-col items-center justify-center">
            <div aria-hidden className="bl-bleed bl-splash-bg absolute inset-x-0 bg-surface" />

            <div className="relative aspect-square w-[min(52cqw,190px)]">
                {/* Act one: the board, three beads, the winning line */}
                <div aria-hidden className="bl-splash-board absolute inset-[14%]">
                    <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible fill-none stroke-white/25" strokeWidth={2.5} strokeLinecap="round">
                        <path d="M0 0H100V100H0Z M50 0V100 M0 50H100 M0 0L100 100 M100 0L0 100" />
                    </svg>
                    {Array.from({ length: 9 }, (_, p) => (
                        <span key={p} className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/40" style={{ left: at(p)[0], top: at(p)[1] }} />
                    ))}
                    <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
                        <line x1="0" y1="100" x2="100" y2="0" pathLength={1} className="bl-splash-line stroke-[var(--bl-yellow)]" strokeWidth={7} strokeLinecap="round" />
                    </svg>
                    {SPLASH_BEADS.map(({ point, bead }, i) => (
                        <span
                            key={point}
                            className="bl-bead bl-splash-drop absolute h-[26%] w-[26%]"
                            style={{ left: at(point)[0], top: at(point)[1], "--bead": bead, "--d": `${250 + i * 220}ms` } as CSSProperties}
                        />
                    ))}
                </div>

                {/* Act two: the burst, the sunburst and the mark */}
                <div aria-hidden className="bl-rays bl-splash-rays absolute -inset-[45%]" />
                {SPARKS.map((s, i) => (
                    <span
                        key={i}
                        aria-hidden
                        className="bl-bead bl-splash-spark absolute left-1/2 top-1/2"
                        style={{ width: s.size, height: s.size, margin: -s.size / 2, "--bead": s.bead, "--dx": s.dx, "--dy": s.dy } as CSSProperties}
                    />
                ))}
                <span aria-hidden className="bl-splash-ring absolute inset-0 rounded-[6%] border-4 border-[var(--bl-yellow)]" />
                <div className="bl-splash-mark absolute inset-0">
                    <div className="relative h-full w-full overflow-hidden">
                        <img src={img("kvr-mark.webp")} alt={S.studio} className="h-full w-full" draggable={false} />
                        <span aria-hidden className="bl-splash-shine absolute inset-y-0 -left-1/2 w-1/2" />
                    </div>
                </div>
            </div>

            <img src={img("kvr-word.webp")} alt="" aria-hidden className="bl-splash-word mt-5 w-[min(52cqw,190px)]" draggable={false} />
            <p className="bl-splash-sub mt-3 font-fredoka text-[11px] font-semibold tracking-[0.45em] text-white/60">{S.presents}</p>
            <span aria-hidden className={`bl-splash-sub flex gap-2 ${short ? "relative mt-6" : "absolute bottom-10"}`} style={{ animationDelay: "2300ms" }}>
                {["var(--bl-p1)", "var(--bl-yellow)", "var(--bl-p2)"].map((bead, i) => (
                    <span key={i} className="bl-bead bl-dot h-2.5 w-2.5" style={{ "--bead": bead, "--i": i } as CSSProperties} />
                ))}
            </span>
        </button>
    );
}

/** The menu scene is wider than tall (a tablet in landscape): tall cards lay out in two columns */
const Landscape = createContext(false);
const useLandscape = () => useContext(Landscape);

/**
 * A menu scene: the sunset with drifting beads, its content centred, scaled to the screen (a little larger on
 * foldables, a little smaller on small phones) and scrolling if still too tall. On a screen wider than tall, the
 * logo sits beside the menu.
 */
function Scene({ children, row = false }: { children: ReactNode; row?: boolean }) {
    const [ref, { w, h }] = useSize<HTMLDivElement>();
    const landscape = w > h * 1.1;
    const zoom = w ? Math.min(1.2, Math.max(0.85, landscape ? h / 400 : Math.min(w / 260, h / 500))) : 1;
    return (
        <Landscape.Provider value={landscape}>
            <div ref={ref} className="relative h-full">
                <Backdrop name="sunset" beads />
                <div className="relative flex h-full flex-col overflow-y-auto" style={{ zoom }}>
                    <div className={`flex flex-1 items-center justify-center gap-x-8 gap-y-5 px-3 pb-6 pt-3 ${row && landscape ? "flex-row" : "flex-col"}`}>{children}</div>
                </div>
            </div>
        </Landscape.Provider>
    );
}

/** A panel that grows to wideWidth in a landscape scene, for cards whose content goes into two columns there */
function WidePanel({ wideWidth, width, ...props }: Parameters<typeof Panel>[0] & { wideWidth: number }) {
    return <Panel {...props} width={useLandscape() ? wideWidth : width} />;
}

/** Card content stacked, or side by side (two columns) in a landscape scene */
function Cols({ children, className = "", wideClassName = "grid-cols-2" }: { children: ReactNode; className?: string; wideClassName?: string }) {
    const wide = useLandscape();
    return <div className={`w-full ${wide ? `grid gap-x-4 ${wideClassName}` : className}`}>{children}</div>;
}

const Logo = ({ className = "" }: { className?: string }) => (
    <img src={img("logo.webp")} alt={S.logoAlt} draggable={false} className={`bl-float shrink-0 drop-shadow-[0_6px_0_rgb(59_35_20/0.35)] ${className}`} />
);

const Back = ({ onClick, i }: { onClick: () => void; i: number }) => (
    <Btn tone="cream" size="sm" icon={MdArrowBack} onClick={onClick} i={i} className="mt-4">
        {S.back}
    </Btn>
);

/** A setting's name */
const Label = ({ children, className = "" }: { children: ReactNode; className?: string }) => <span className={`font-fredoka font-bold text-[13.5px] leading-none text-on-surface ${className}`}>{children}</span>;

/** A row inside a card: slightly darker cream, rounded */
const Row = ({ children, i, className = "" }: { children: ReactNode; i: number; className?: string }) => (
    <div className={`bl-in rounded-2xl bg-[rgb(59_35_20/0.06)] px-3 py-2.5 ${className}`} style={stagger(i)}>
        {children}
    </div>
);

function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
    const { click } = useBl();
    return (
        <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label={label}
            onClick={() => {
                click();
                onChange(!on);
            }}
            className={`relative h-8 w-14 shrink-0 rounded-full border-[3px] border-[var(--bl-ink)] shadow-[inset_0_3px_0_rgb(59_35_20/0.2)] transition-colors ${on ? "bg-[var(--bl-green)]" : "bg-[#e4d3b8]"}`}
        >
            <span className={`bl-bead absolute top-1/2 h-6 w-6 -translate-y-1/2 transition-[left] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${on ? "left-[23px]" : "left-[1px]"}`} style={{ "--bead": "#ffffff" } as CSSProperties} />
        </button>
    );
}

/** A choice between a few options, one pill each; perRow puts them on several rows */
function Choice({ value, options, onChange, label, swatch, perRow }: { value: number; options: readonly string[]; onChange: (v: number) => void; label: string; swatch?: (i: number) => ReactNode; perRow?: number }) {
    const { click } = useBl();
    return (
        <div
            role="radiogroup"
            aria-label={label}
            className="grid gap-y-0.5 rounded-[18px] border-[3px] border-[var(--bl-ink)] bg-[#e9d9bf] p-[2px]"
            style={{ gridTemplateColumns: perRow ? `repeat(${perRow}, 1fr)` : `repeat(${options.length}, auto)` }}
        >
            {options.map((o, i) => (
                <button
                    key={o}
                    type="button"
                    role="radio"
                    aria-checked={value === i}
                    onClick={() => {
                        click();
                        onChange(i);
                    }}
                    className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-full border-2 px-1 py-1 font-fredoka text-[11px] font-bold leading-none transition-colors duration-200 ${value === i ? "border-[var(--bl-ink)] bg-[var(--bl-yellow)] text-on-surface" : "border-transparent text-on-surface-variant hover:text-on-surface"}`}
                >
                    {swatch?.(i)}
                    {o}
                </button>
            ))}
        </div>
    );
}

const Swatch = ({ color }: { color: string }) => <span aria-hidden className="h-3 w-3 shrink-0 rounded-full border-2 border-[var(--bl-ink)]" style={{ background: color }} />;

/** Two presses to reset, so one by mistake does nothing */
function ResetBtn({ label, onReset, i }: { label: string; onReset: () => void; i: number }) {
    const [sure, setSure] = useState(false);
    return (
        <Btn
            i={i}
            tone="red"
            size="sm"
            icon={MdRefresh}
            className="w-full"
            onClick={() => {
                if (sure) onReset();
                setSure(!sure);
            }}
        >
            {sure ? S.resetConfirm : label}
        </Btn>
    );
}

const TABS = [
    { id: "general", icon: MdTune },
    { id: "game", icon: MdSportsEsports },
    { id: "look", icon: MdPalette },
] as const;

/** The app's settings in their three tabs; every change is kept at once */
/** Changes settings and keeps them */
function useChange() {
    const { update } = useBl();
    return (patch: Partial<Settings>) =>
        update((s) => {
            const next = { ...s.settings, ...patch };
            saveSettings(next);
            return { ...s, settings: next };
        });
}

/** The fair start switch with what it means: in Settings, and before a game in the modes and the bot level */
function FairStart({ i }: { i: number }) {
    const { state } = useBl();
    const change = useChange();
    return (
        <Row i={i} className="flex w-full flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
                <Label className="flex items-center gap-1.5">
                    <MdBalance aria-hidden size={16} />
                    {S.fairStart}
                </Label>
                <Toggle on={state.settings.fairStart} onChange={(fairStart) => change({ fairStart })} label={S.fairStart} />
            </div>
            <p className="font-fredoka text-[11.5px] font-medium leading-snug text-on-surface-variant">{S.fairStartNote}</p>
        </Row>
    );
}

function SettingsPanel({ onBack }: { onBack: () => void }) {
    const { state, click } = useBl();
    const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("general");
    const settings = state.settings;
    const change = useChange();
    const pick = (i: number, key: "timer" | "starter" | "hints" | "beads" | "board" | "background", label: string, options: readonly string[], swatch?: (i: number) => ReactNode, perRow?: number) => (
        <Row i={i} className="flex flex-col gap-1.5">
            <Label>{label}</Label>
            <Choice value={settings[key]} options={options} onChange={(v) => change({ [key]: v })} label={label} swatch={swatch} perRow={perRow} />
        </Row>
    );
    const flip = (i: number, key: "sound" | "undo" | "tutorialOffer", label: string) => (
        <Row i={i} className="flex items-center justify-between">
            <Label>{label}</Label>
            <Toggle on={settings[key]} onChange={(on) => change({ [key]: on })} label={label} />
        </Row>
    );
    return (
        <WidePanel title={S.settings} tone="blue" width={252} wideWidth={480}>
            <Tabs>
                {TABS.map(({ id, icon: Icon }) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={tab === id}
                        onClick={() => {
                            click();
                            setTab(id);
                        }}
                        className={`flex flex-1 items-center justify-center gap-x-1.5 gap-y-0.5 rounded-[14px] border-[3px] border-[var(--bl-ink)] py-1.5 font-fredoka text-[11px] font-bold leading-none transition-colors ${tab === id ? "bg-[var(--bl-yellow)] text-on-surface" : "bg-[#e9d9bf] text-on-surface-variant hover:text-on-surface"}`}
                    >
                        <Icon aria-hidden size={18} />
                        {S.tabs[id]}
                    </button>
                ))}
            </Tabs>
            {/* Near the height of the tallest tab, so the card hardly moves when they change */}
            <TabBody key={tab}>
                {tab === "general" && (
                    <>
                        {flip(0, "sound", S.sound)}
                        <Row i={1} className="flex flex-col gap-1">
                            <Label>{S.language}</Label>
                            <p className="font-fredoka text-[12px] font-medium leading-snug text-on-surface-variant">{S.languageNote}</p>
                        </Row>
                        {flip(2, "tutorialOffer", S.suggestTutorial)}
                        <ResetBtn i={3} label={S.resetSettings} onReset={() => change(DEFAULTS)} />
                    </>
                )}
                {tab === "game" && (
                    <>
                        {pick(0, "timer", S.moveTimer, S.timerOptions)}
                        {pick(1, "starter", S.starter, S.starterOptions)}
                        {pick(2, "hints", S.hints, S.hintOptions)}
                        {flip(3, "undo", S.allowUndo)}
                        <FairStart i={4} />
                    </>
                )}
                {tab === "look" && (
                    <>
                        {pick(
                            0,
                            "beads",
                            S.beadColors,
                            S.beadOptions,
                            (i) => (
                                <span aria-hidden className={`flex -space-x-1 bl-${BEADS[i]}`}>
                                    <BeadDot player={1} size={13} className="border-[1.5px]" />
                                    <BeadDot player={2} size={13} className="border-[1.5px]" />
                                </span>
                            ),
                            2,
                        )}
                        {pick(1, "board", S.board, S.boardOptions, (i) => <Swatch color={boardSwatch(BOARDS[i])} />)}
                        {pick(2, "background", S.background, S.backgroundOptions, (i) => <Swatch color={sceneSwatch(BACKGROUNDS[i])} />, 2)}
                    </>
                )}
            </TabBody>
            <Back i={4} onClick={onBack} />
        </WidePanel>
    );
}

/** Icons over their names, or beside them where height is short */
function Tabs({ children }: { children: ReactNode }) {
    return (
        <div role="tablist" aria-label={S.settings} className={`mb-2.5 flex w-full gap-2 ${useLandscape() ? "" : "[&>*]:flex-col"}`}>
            {children}
        </div>
    );
}

function TabBody({ children }: { children: ReactNode }) {
    const wide = useLandscape();
    return <div className={wide ? "grid min-h-[130px] w-full grid-cols-2 content-start gap-2.5" : "flex min-h-[268px] w-full flex-col gap-2.5"}>{children}</div>;
}

function StatsPanel({ onBack }: { onBack: () => void }) {
    const { state, set } = useBl();
    const { played, wins, streak, best } = state.stats;
    const won = wins[0] + wins[1] + wins[2];
    const number = (i: number, value: number, label: string) => (
        <Row i={i} className="flex flex-col items-center gap-0.5 px-1">
            <span className="font-fredoka text-[26px] font-bold leading-none tabular-nums text-on-surface">{value}</span>
            <span className="font-fredoka text-[11.5px] font-bold leading-tight text-on-surface-variant">{label}</span>
        </Row>
    );
    return (
        <WidePanel title={S.stats} width={244} wideWidth={460}>
            <Note i={0} className="mb-2">
                {S.againstCpu}
            </Note>
            <Cols className="flex flex-col gap-2" wideClassName="grid-cols-2 items-start">
                <div className="grid w-full grid-cols-2 gap-2">
                    {number(1, played, S.played)}
                    {number(2, won, S.won)}
                    <div aria-hidden className="bl-in col-span-2 h-3.5 overflow-hidden rounded-full border-[3px] border-[var(--bl-ink)] bg-[#e9d9bf]" style={stagger(3)}>
                        <div className="h-full rounded-full bg-[var(--bl-green)] transition-[width] duration-700" style={{ width: `${played ? (won / played) * 100 : 0}%` }} />
                    </div>
                    {number(4, streak, S.streak)}
                    {number(5, best, S.best)}
                </div>
                <div className="flex flex-col gap-2">
                    <Row i={6} className="flex flex-col gap-1.5">
                        <span className="font-fredoka text-[11.5px] font-bold text-on-surface-variant">{S.winsByLevel}</span>
                        {LEVELS.map((level, i) => (
                            <span key={level} className="flex items-center gap-2 font-fredoka text-[14px] font-bold leading-none text-on-surface">
                                <LevelDots level={level} />
                                <span className="flex-1">{S.levels[level].name}</span>
                                <span className="tabular-nums">{wins[i]}</span>
                            </span>
                        ))}
                    </Row>
                    {played > 0 && (
                        <ResetBtn
                            i={7}
                            label={S.resetStats}
                            onReset={() => {
                                saveStats(NO_STATS);
                                set({ stats: NO_STATS });
                            }}
                        />
                    )}
                </div>
            </Cols>
            <Back i={8} onClick={onBack} />
        </WidePanel>
    );
}

const LEVEL_TONE = { easy: "green", normal: "yellow", hard: "red" } as const;

/** The how-to picture: the board with three beads landing on a diagonal */
function HowToBoard() {
    const { state } = useBl();
    return (
        <div aria-hidden className="bl-in relative mb-3 h-[100px] w-[100px] shrink-0" style={stagger(1)}>
            <BoardArt name={BOARDS[state.settings.board]} className="h-full w-full drop-shadow-[0_3px_0_rgb(59_35_20/0.35)]" />
            {[0, 4, 8].map((p, k) => {
                const [x, y] = pointXY(p);
                return (
                    <span key={p} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
                        <BeadDot player={1} size={20} className="bl-land border-2" style={{ animationDelay: `${300 + k * 180}ms` }} />
                    </span>
                );
            })}
        </div>
    );
}

/** The menu: the logo over a big PLAY, with the less used pages as round buttons, and their cards */
export function MenuScene() {
    const { state, set, go, click } = useBl();
    const change = useChange();
    const panel = state.menuPanel;
    const open = (menuPanel: typeof panel) => set({ menuPanel });
    const main = () => open("main");
    const play = (mode: "cpu" | "pvp", level: Level = state.level) =>
        go("game", { match: newMatch(mode, level, firstPlayer(mode, state.settings), state.settings.fairStart), series: NO_SERIES, level });
    // PLAY first suggests how to play, until it's taken or skipped (Settings can turn it back on)
    const [offer, setOffer] = useState(false);
    const answer = (panel: "howto" | "modes") => {
        setOffer(false);
        change({ tutorialOffer: false });
        open(panel);
    };

    return (
        <>
        <Scene key={panel} row={panel === "main"}>
            {panel === "main" && (
                <>
                    <Logo className="w-[min(190px,66cqw)]" />
                    <div className="flex w-[min(222px,84cqw)] shrink-0 flex-col items-stretch gap-3 pt-3">
                        {unfinished(state.match) && (
                            <Btn i={0} tone="red" icon={MdHistory} onClick={() => go("game", { match: { ...state.match, paused: false } })}>
                                {S.continueGame}
                            </Btn>
                        )}
                        <Btn i={1} size="lg" tone="green" icon={MdPlayArrow} onClick={() => (state.settings.tutorialOffer ? setOffer(true) : open("modes"))}>
                            {S.play}
                        </Btn>
                        <div className="mt-2 flex items-center justify-center gap-4">
                            <RoundBtn icon={MdSettings} label={S.settings} onClick={() => open("settings")} tone="blue" size={48} className="bl-in" style={stagger(2)} />
                            <RoundBtn icon={MdBarChart} label={S.stats} onClick={() => open("stats")} tone="yellow" size={48} className="bl-in" style={stagger(3)} />
                            <RoundBtn icon={MdQuestionMark} label={S.howToPlay} onClick={() => open("howto")} tone="cream" size={48} className="bl-in" style={stagger(4)} />
                        </div>
                    </div>
                </>
            )}

            {panel === "modes" && (
                <Panel title={S.gameModes} width={246}>
                    <div className="flex w-full flex-col gap-3">
                        <Btn i={1} size="lg" tone="blue" icon={MdSmartToy} onClick={() => open("level")}>
                            {S.vsCpu}
                        </Btn>
                        <Btn i={2} size="lg" tone="green" icon={MdPeople} onClick={() => play("pvp")}>
                            {S.vsPlayer}
                        </Btn>
                    </div>
                    <div className="mt-3 w-full">
                        <FairStart i={3} />
                    </div>
                    <Back i={4} onClick={main} />
                </Panel>
            )}

            {panel === "level" && (
                <Panel title={S.cpuLevel} tone="blue" width={240}>
                    <div className="flex w-full flex-col gap-2.5">
                        {LEVELS.map((level, i) => (
                            <div key={level} className="bl-in flex flex-col gap-1" style={stagger(i + 1)}>
                                <Btn tone={LEVEL_TONE[level]} onClick={() => play("cpu", level)} className={state.level === level ? "ring-[3px] ring-white ring-offset-2 ring-offset-[var(--bl-ink)]" : ""}>
                                    <span className="flex items-center gap-2">
                                        <LevelDots level={level} />
                                        {S.levels[level].name}
                                    </span>
                                </Btn>
                                <Note>{S.levels[level].text}</Note>
                            </div>
                        ))}
                    </div>
                    <div className="mt-3 w-full">
                        <FairStart i={4} />
                    </div>
                    <Back i={5} onClick={() => open("modes")} />
                </Panel>
            )}

            {panel === "settings" && <SettingsPanel onBack={main} />}
            {panel === "stats" && <StatsPanel onBack={main} />}

            {panel === "howto" && (
                <WidePanel title={S.howToPlay} tone="green" width={250} wideWidth={500}>
                    <Cols className="flex flex-col items-center" wideClassName="grid-cols-[auto_1fr] items-center">
                        <HowToBoard />
                        <div className="flex w-full flex-col items-center">
                            <ol className="flex w-full flex-col gap-2">
                                {S.rules.map((rule, i) => (
                                    <li key={rule} className="bl-in flex items-start gap-2" style={stagger(i + 2)}>
                                        <span className="bl-ribbon bl-yellow grid h-6 w-6 shrink-0 place-items-center rounded-full! p-0">
                                            <span className="bl-ink text-[13px] leading-none">{i + 1}</span>
                                        </span>
                                        <span className="font-fredoka text-[12.5px] font-medium leading-snug text-on-surface">{rule}</span>
                                    </li>
                                ))}
                            </ol>
                            <Note i={6} className="mt-2">
                                {S.tapHint}
                            </Note>
                        </div>
                    </Cols>
                    <Back i={7} onClick={main} />
                </WidePanel>
            )}
        </Scene>

        {offer && (
            <div
                className="bl-bleed absolute inset-x-0 z-30 flex flex-col items-center justify-center-safe overflow-y-auto bg-[rgb(59_35_20/0.45)] px-4 pt-[calc(2rem+var(--phone-inset-top,0px))] pb-[calc(1rem+var(--phone-inset-bottom,0px))] backdrop-blur-[2px]"
                onClick={(e) => {
                    if (e.target !== e.currentTarget) return;
                    click();
                    setOffer(false);
                }}
            >
                <Panel title={S.offerTitle} tone="yellow" width={236}>
                    <Note i={0} className="mb-3 text-[12.5px]! text-on-surface!">
                        {S.offerText}
                    </Note>
                    <div className="flex w-full flex-col gap-3">
                        <Btn i={1} tone="green" icon={MdSchool} onClick={() => answer("howto")}>
                            {S.offerLearn}
                        </Btn>
                        <Btn i={2} tone="cream" size="sm" icon={MdPlayArrow} onClick={() => answer("modes")}>
                            {S.offerSkip}
                        </Btn>
                    </div>
                    <Note i={3} className="mt-2.5">
                        {S.offerNote}
                    </Note>
                </Panel>
            </div>
        )}
        </>
    );
}
