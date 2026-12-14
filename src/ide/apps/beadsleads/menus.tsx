import { createContext, type CSSProperties, type ReactNode, useContext, useState } from "react";
import {
    MdArrowBack,
    MdChatBubble,
    MdEmojiEvents,
    MdLogout,
    MdPeople,
    MdPerson,
    MdPlayArrow,
    MdPlayCircle,
    MdPowerSettingsNew,
    MdQuestionMark,
    MdRefresh,
    MdSend,
    MdSettings,
    MdSmartToy,
    MdStar,
    MdTimer,
    MdVolumeOff,
    MdVolumeUp,
} from "react-icons/md";
import { img, stagger } from "./assets.ts";
import { Backdrop, BeadDot, Btn, Field, LevelDots, Note, Panel, RoundBtn } from "./components.tsx";
import { type Level, LEVELS, pointXY } from "./game.ts";
import { useSize } from "./hooks.ts";
import { newMatch, NO_SERIES, STATS_KEY, useBl } from "./state.ts";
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
 * bursts into the KVR Lab mark over a sunburst; the wordmark wipes in under it. A tap skips to the Login scene.
 */
export function Splash() {
    const { go } = useBl();
    // On a short screen (a tablet in landscape) the dots follow the text instead of sitting at the bottom edge
    const [ref, { h }] = useSize<HTMLButtonElement>();
    const short = h > 0 && h < 420;
    // The little board's points, as percentages of its box
    const at = (p: number) => pointXY(p).map((v) => `${((v - 0.11) / 0.772) * 100}%`) as [string, string];
    return (
        <button ref={ref} type="button" aria-label={S.skipIntro} onClick={() => go("login", { loginPanel: "welcome" })} className="relative flex h-full w-full cursor-pointer flex-col items-center justify-center">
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

/** After QUIT GAME: the app is closed; tapping its icon opens it again */
export function Closed() {
    const { go } = useBl();
    return (
        <div className="relative flex h-full flex-col items-center justify-center gap-3">
            <div aria-hidden className="bl-bleed absolute inset-x-0 bg-black" />
            <button type="button" onClick={() => go("splash")} className="bl-pop relative flex flex-col items-center gap-2 font-phone text-[12px] text-white/80">
                <img src={img("icon.webp")} alt="" className="h-14 w-14 rounded-2xl transition-transform hover:scale-105" draggable={false} />
                {S.appName}
                <span className="text-[11.5px] text-white/50">{S.closed}</span>
            </button>
        </div>
    );
}

/** The menu scene is wider than tall (a tablet in landscape): tall cards lay out in two columns */
const Landscape = createContext(false);
const useLandscape = () => useContext(Landscape);

/**
 * A menu scene: the wood with drifting beads, its content centred, scaled to the screen (a little larger on
 * foldables, a little smaller on small phones) and scrolling if still too tall. On a screen wider than tall, the
 * logo sits beside the menu.
 */
function Scene({ children, row = false, top }: { children: ReactNode; row?: boolean; top?: ReactNode }) {
    const [ref, { w, h }] = useSize<HTMLDivElement>();
    const landscape = w > h * 1.1;
    const zoom = w ? Math.min(1.2, Math.max(0.85, landscape ? h / 400 : Math.min(w / 260, h / 500))) : 1;
    return (
        <Landscape.Provider value={landscape}>
            <div ref={ref} className="relative h-full">
                <Backdrop kind="wood" beads />
                <div className="relative flex h-full flex-col overflow-y-auto" style={{ zoom }}>
                    {top}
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

const Chip = ({ children, label }: { children: ReactNode; label?: string }) => (
    <div aria-label={label} className="flex items-center gap-1.5 rounded-full border-[3px] border-[var(--bl-ink)] bg-[var(--bl-cream)] py-0.5 pl-1 pr-2.5 shadow-[0_3px_0_var(--bl-ink)]">
        {children}
    </div>
);

const Back = ({ onClick, i }: { onClick: () => void; i: number }) => (
    <Btn tone="cream" size="sm" icon={MdArrowBack} onClick={onClick} i={i} className="mt-4">
        {S.back}
    </Btn>
);

/** Card text in the display font, cocoa */
const Label = ({ children, className = "" }: { children: ReactNode; className?: string }) => <span className={`font-candy text-[15px] leading-none text-on-surface ${className}`}>{children}</span>;

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** The Login scene: WELCOME, the sign-in screen (PlayFab login, register, password reset) and the verify screen */
export function LoginScene() {
    const { state, set, go } = useBl();
    const [username, setUsername] = useState("");
    const [mail, setMail] = useState("");
    const [password, setPassword] = useState("");
    const verify = (message: string) => set({ loginPanel: "verify", message });

    // PlayFab's checks, answered locally: the same error texts, nothing is sent
    const userError = () => (!username || !password ? S.invalidParams : username.length < 3 || username.length > 20 ? S.invalidUsername : password.length < 6 ? S.invalidPassword : null);
    const login = () => {
        const error = userError();
        if (error) verify(error);
        else go("menu", { user: username, menuPanel: "main" });
    };
    const register = () => {
        const error = !mail ? S.invalidParams : (userError() ?? (emailOk(mail) ? null : S.invalidEmail));
        verify(error ?? S.accountCreated);
    };
    const reset = () => verify(emailOk(mail) ? S.resetSent : S.invalidEmail);
    const ok = state.message === S.accountCreated || state.message === S.resetSent;

    return (
        <Scene row={state.loginPanel === "welcome"}>
            {state.loginPanel === "welcome" && (
                <>
                    <Logo className="w-[min(170px,62cqw)]" />
                    <Panel key="welcome" title={S.welcome} width={264}>
                        <div className="flex w-full flex-col items-stretch gap-3.5">
                            <Btn i={2} tone="blue" icon={MdPerson} onClick={() => set({ loginPanel: "signin" })}>
                                {S.loginRegister}
                            </Btn>
                            <Btn i={3} tone="green" icon={MdPlayArrow} onClick={() => go("menu", { user: S.guestName, menuPanel: "main" })}>
                                {S.guest}
                            </Btn>
                        </div>
                    </Panel>
                </>
            )}
            {state.loginPanel === "signin" && (
                <WidePanel key="signin" title={S.signInScreen} tone="blue" width={236} wideWidth={430}>
                    <form
                        className="w-full"
                        onSubmit={(e) => {
                            e.preventDefault();
                            login();
                        }}
                    >
                        <Cols className="flex flex-col gap-2.5" wideClassName="grid-cols-2 items-center">
                            <div className="bl-in flex flex-col gap-2" style={stagger(1)}>
                                <Field value={username} onChange={setUsername} placeholder={S.username} />
                                <Field value={mail} onChange={setMail} placeholder={S.mail} type="email" />
                                <Field value={password} onChange={setPassword} placeholder={S.password} type="password" small />
                            </div>
                            <div className="flex flex-col gap-2.5">
                                <div className="mt-1 flex gap-2">
                                    <Btn i={2} tone="green" onClick={login} className="flex-1 px-2">
                                        {S.login}
                                    </Btn>
                                    <Btn i={3} tone="yellow" onClick={register} className="flex-[1.25] px-2">
                                        {S.register}
                                    </Btn>
                                </div>
                                <Btn i={4} tone="cream" size="sm" onClick={reset}>
                                    {S.resetPassword}
                                </Btn>
                                <Note i={5}>{S.demoLogin}</Note>
                            </div>
                        </Cols>
                    </form>
                    <Back i={6} onClick={() => set({ loginPanel: "welcome" })} />
                </WidePanel>
            )}
            {state.loginPanel === "verify" && (
                <Panel key="verify" title={S.verifyScreen} tone={ok ? "green" : "red"} width={226}>
                    <p role="status" className="bl-in py-2 text-center font-candy text-[17px] leading-snug text-on-surface" style={stagger(1)}>
                        {state.message}
                    </p>
                    <Back i={2} onClick={() => set({ loginPanel: "signin" })} />
                </Panel>
            )}
        </Scene>
    );
}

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

/** Two-option setting as a segmented choice (the app used dropdowns), same options */
function Choice({ value, options, onChange, label, swatch }: { value: number; options: readonly string[]; onChange: (v: number) => void; label: string; swatch?: (i: number) => ReactNode }) {
    const { click } = useBl();
    return (
        <div role="radiogroup" aria-label={label} className="flex rounded-full border-[3px] border-[var(--bl-ink)] bg-[#e9d9bf] p-[3px] shadow-[inset_0_3px_0_rgb(59_35_20/0.15)]">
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
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 font-candy text-[13px] uppercase transition-all duration-200 ${value === i ? "bg-[var(--bl-yellow)] text-on-surface shadow-[0_2px_0_var(--bl-ink)] ring-2 ring-[var(--bl-ink)]" : "text-on-surface-variant hover:text-on-surface"}`}
                >
                    {swatch?.(i)}
                    {o}
                </button>
            ))}
        </div>
    );
}

/** A row inside a card: slightly darker cream, rounded */
const Row = ({ children, i, className = "" }: { children: ReactNode; i: number; className?: string }) => (
    <div className={`bl-in rounded-2xl bg-[rgb(59_35_20/0.06)] px-3 py-2.5 ${className}`} style={stagger(i)}>
        {children}
    </div>
);

const LEVEL_TONE = { easy: "green", normal: "yellow", hard: "red" } as const;

/** The how-to picture: the board with three beads landing on a diagonal */
function HowToBoard() {
    return (
        <div aria-hidden className="bl-in relative mb-3 h-[96px] w-[96px] shrink-0" style={stagger(1)}>
            <img src={img("board.webp")} alt="" className="h-full w-full drop-shadow-[0_3px_0_rgb(59_35_20/0.35)]" draggable={false} />
            {[0, 4, 8].map((p, k) => {
                const [x, y] = pointXY(p);
                return (
                    <span key={p} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
                        <BeadDot player={1} size={18} className="bl-land border-2" style={{ animationDelay: `${300 + k * 180}ms` }} />
                    </span>
                );
            })}
        </div>
    );
}

/** The Menu scene: logo, the main menu and its cards (game modes, CPU level, settings, account, feedback, how to play) */
export function MenuScene() {
    const { state, set, update, go } = useBl();
    const [feedback, setFeedback] = useState("");
    const [feedbackResult, setFeedbackResult] = useState("");
    const panel = state.menuPanel;
    const open = (menuPanel: typeof panel) => set({ menuPanel });
    const play = (mode: "cpu" | "pvp", level: Level = state.level) => go("game", { match: newMatch(mode, level), series: NO_SERIES, level });
    const guest = state.user === S.guestName;
    const rate = state.stats.played ? Math.round((state.stats.won / state.stats.played) * 100) : 0;

    const top = (
        <div className="flex shrink-0 items-center justify-between px-3 pt-3">
            <Chip label={S.user}>
                <BeadDot player={1} size={20} className="border-2" />
                <span className="max-w-[110px] truncate font-candy text-[13px] text-on-surface">{guest ? S.guestChip : state.user}</span>
            </Chip>
            <Chip label={S.trophies}>
                <MdEmojiEvents aria-hidden size={20} className="text-[var(--bl-yellow-d)]" />
                <span className="font-candy text-[14px] tabular-nums text-on-surface">{state.stats.won}</span>
            </Chip>
        </div>
    );

    return (
        <Scene row={panel === "main"} top={panel === "main" ? top : undefined}>
            {panel === "main" && (
                <>
                    <Logo className="w-[min(170px,62cqw)]" />
                    <div className="flex w-[min(210px,84cqw)] shrink-0 flex-col items-stretch gap-3">
                        <Btn i={1} size="lg" tone="green" icon={MdPlayArrow} onClick={() => open("modes")}>
                            {S.playGame}
                        </Btn>
                        <Btn i={2} tone="blue" icon={MdSettings} onClick={() => open("settings")}>
                            {S.settings}
                        </Btn>
                        <Btn i={3} tone="yellow" icon={MdPerson} onClick={() => open("account")}>
                            {S.account}
                        </Btn>
                        <Btn i={4} tone="red" size="sm" icon={MdPowerSettingsNew} onClick={() => go("closed")} className="mx-auto mt-1 w-[70%]">
                            {S.quitGame}
                        </Btn>
                        <div className="bl-in mt-2 flex items-center justify-center gap-4" style={stagger(5)}>
                            <RoundBtn icon={MdChatBubble} label={S.feedbackIcon} onClick={() => open("feedback")} tone="blue" />
                            <RoundBtn icon={MdQuestionMark} label={S.howToIcon} onClick={() => open("howto")} tone="cream" size={50} />
                            <RoundBtn icon={MdStar} label={S.rateIcon} onClick={() => window.open(S.rateUrl, "_blank", "noopener")} tone="yellow" />
                        </div>
                    </div>
                </>
            )}

            {panel === "modes" && (
                <Panel key="modes" title={S.gameModes} width={226}>
                    <div className="flex w-full flex-col gap-3">
                        <Btn i={1} size="lg" tone="blue" icon={MdSmartToy} onClick={() => open("level")}>
                            {S.vsCpu}
                        </Btn>
                        <Btn i={2} size="lg" tone="green" icon={MdPeople} onClick={() => play("pvp")}>
                            {S.vsPlayer}
                        </Btn>
                    </div>
                    <Back i={3} onClick={() => open("main")} />
                </Panel>
            )}

            {panel === "level" && (
                <Panel key="level" title={S.cpuLevel} tone="blue" width={240}>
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
                    <Back i={4} onClick={() => open("modes")} />
                </Panel>
            )}

            {panel === "settings" && (
                <WidePanel key="settings" title={S.gameSettings} tone="blue" width={246} wideWidth={470}>
                    <Cols className="flex flex-col gap-2.5" wideClassName="grid-cols-2 gap-y-2.5">
                            <Row i={1} className="flex items-center justify-between">
                                <Label className="flex items-center gap-1.5">
                                    {state.sound ? <MdVolumeUp aria-hidden size={18} /> : <MdVolumeOff aria-hidden size={18} />}
                                    {S.sounds}
                                </Label>
                                <Toggle on={state.sound} onChange={(sound) => set({ sound })} label={S.sounds} />
                            </Row>
                            <Row i={2} className="flex flex-col gap-2">
                                <Label>{S.beadColors}</Label>
                                <Choice
                                    value={state.beadColor}
                                    options={S.beadOptions}
                                    onChange={(v) => set({ beadColor: v as 0 | 1 })}
                                    label={S.beadColors}
                                    swatch={(i) => (
                                        <span aria-hidden className={`flex -space-x-1 ${i === 1 ? "bl-lemon" : "bl-default"}`}>
                                            <BeadDot player={1} size={12} className="border-2" />
                                            <BeadDot player={2} size={12} className="border-2" />
                                        </span>
                                    )}
                                />
                            </Row>
                            <Row i={3} className="flex flex-col gap-2">
                                <Label>{S.background}</Label>
                                <Choice
                                    value={state.bg}
                                    options={S.bgOptions}
                                    onChange={(v) => set({ bg: v as 0 | 1 })}
                                    label={S.background}
                                    swatch={(i) => <span aria-hidden className="h-3.5 w-3.5 rounded-full border-2 border-[var(--bl-ink)] bg-cover" style={{ backgroundImage: `url(${img(i === 0 ? "bg-default.webp" : "bg-classic.webp")})` }} />}
                                />
                            </Row>
                            <Row i={4} className="flex flex-col gap-2">
                                <Label className="flex items-center gap-1.5">
                                    <MdTimer aria-hidden size={18} />
                                    {S.moveTimer}
                                </Label>
                                <Choice value={state.timer} options={S.timerOptions} onChange={(timer) => set({ timer })} label={S.moveTimer} />
                                <p className="font-fredoka text-[11.5px] leading-tight font-semibold text-on-surface-variant">{S.timerNote}</p>
                            </Row>
                    </Cols>
                    <Back i={5} onClick={() => open("main")} />
                </WidePanel>
            )}

            {panel === "account" && (
                <WidePanel key="account" title={S.account} width={240} wideWidth={440}>
                    <Cols className="flex flex-col" wideClassName="grid-cols-2 items-center">
                        <div className="flex w-full flex-col items-center">
                            <div className="bl-in flex flex-col items-center gap-1.5" style={stagger(1)}>
                                <BeadDot player={1} size={46} />
                                <p className="max-w-[200px] truncate font-candy text-[18px] text-on-surface">
                                    <span className="text-on-surface-variant">{S.user} </span>
                                    {state.user}
                                </p>
                            </div>
                            <div className="mt-3 grid w-full grid-cols-2 gap-2">
                                {(
                                    [
                                        [S.gamesPlayed, state.stats.played],
                                        [S.gamesWon, state.stats.won],
                                    ] as const
                                ).map(([label, n], i) => (
                                    <Row key={label} i={i + 2} className="flex flex-col items-center gap-1 px-1">
                                        <span className="font-candy text-[26px] leading-none tabular-nums text-on-surface">{n}</span>
                                        <span className="text-center font-fredoka text-[11.5px] font-semibold uppercase leading-tight text-on-surface-variant">{label.replace(":", "")}</span>
                                    </Row>
                                ))}
                            </div>
                            <div aria-hidden className="bl-in mt-2.5 h-3 w-full overflow-hidden rounded-full border-2 border-[var(--bl-ink)] bg-[#e9d9bf]" style={stagger(4)}>
                                <div className="h-full rounded-full bg-[var(--bl-green)] transition-[width] duration-700" style={{ width: `${rate}%` }} />
                            </div>
                        </div>
                        <div className="mt-3 flex w-full flex-col gap-2">
                            <Btn
                                i={5}
                                tone="yellow"
                                size="sm"
                                icon={MdRefresh}
                                onClick={() => {
                                    localStorage.removeItem(STATS_KEY);
                                    update((s) => ({ ...s, stats: { played: 0, won: 0 } }));
                                }}
                                className="w-full"
                            >
                                {S.resetStats.replace("\n", " ")}
                            </Btn>
                            <Btn i={6} tone="red" size="sm" icon={MdLogout} onClick={() => go("login", { loginPanel: "welcome", user: S.guestName })} className="w-full">
                                {S.signOut.replace("\n", " ").toUpperCase()}
                            </Btn>
                        </div>
                    </Cols>
                    <Back i={7} onClick={() => open("main")} />
                </WidePanel>
            )}

            {panel === "feedback" && (
                <Panel key="feedback" title={S.feedbacks} tone="blue" width={236}>
                    <textarea
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        placeholder={S.feedbackHere}
                        aria-label={S.feedbacks}
                        rows={5}
                        style={stagger(1)}
                        className="bl-in w-full resize-none rounded-xl border-[3px] border-[var(--bl-ink)] bg-white p-2.5 font-fredoka text-[13.5px] font-medium text-on-surface shadow-[inset_0_3px_0_rgb(59_35_20/0.12)] outline-none placeholder:text-on-surface-variant/70 focus:border-[var(--bl-blue-d)]"
                    />
                    <Btn
                        i={2}
                        tone="green"
                        icon={MdSend}
                        onClick={() => {
                            const ok = feedback.trim().length > 4;
                            setFeedbackResult(ok ? S.feedbackSent : S.feedbackShort);
                            if (ok) setFeedback("");
                            open("feedbackSent");
                        }}
                        className="mt-3 w-full"
                    >
                        {S.send}
                    </Btn>
                    <Back i={3} onClick={() => open("main")} />
                </Panel>
            )}

            {panel === "feedbackSent" && (
                <Panel key="sent" title={S.userFeedback} tone={feedbackResult === S.feedbackSent ? "green" : "red"} width={226}>
                    <p role="status" className="bl-in py-1 text-center font-candy text-[18px] leading-snug text-on-surface" style={stagger(1)}>
                        {feedbackResult}
                    </p>
                    {feedbackResult === S.feedbackSent && <Note i={2}>{S.feedbackDemo}</Note>}
                    <Back i={3} onClick={() => open(feedbackResult === S.feedbackSent ? "main" : "feedback")} />
                </Panel>
            )}

            {panel === "howto" && (
                <WidePanel key="howto" title={S.howToPlay} tone="green" width={250} wideWidth={500}>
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
                            <Btn i={7} tone="blue" size="sm" icon={MdPlayCircle} onClick={() => window.open(S.videoUrl, "_blank", "noopener")} className="mt-3">
                                {S.watchVideo}
                            </Btn>
                        </div>
                    </Cols>
                    <Back i={8} onClick={() => open("main")} />
                </WidePanel>
            )}
        </Scene>
    );
}
