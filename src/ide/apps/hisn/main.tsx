import type { IconType } from "react-icons";
import { MdHistory, MdHome, MdImageSearch, MdLanguage, MdLockClock, MdOutlineShield, MdPlayCircleOutline, MdSpeed } from "react-icons/md";
import Castle from "./Castle.tsx";
import { Arch, Lantern, MainButton, Note, QuietButton } from "./components.tsx";
import { LanguageButton } from "./setup.tsx";
import { LAYER_TITLE, LAYER_WHY, LAYERS, levelOf, nextLayer, stageOf, type Tab, useHisn } from "./state.ts";
import type { StringKey } from "./strings.ts";

const TABS: { id: Tab; label: StringKey; icon: IconType }[] = [
    { id: "home", label: "tab_home", icon: MdHome },
    { id: "activity", label: "tab_activity", icon: MdHistory },
    { id: "permissions", label: "tab_permissions", icon: MdOutlineShield },
];

function TabButtons() {
    const { state, t, set } = useHisn();
    return TABS.map(({ id, label, icon: Icon }) => (
        <button key={id} type="button" onClick={() => set({ tab: id })} aria-current={state.tab === id ? "page" : undefined} className={`flex flex-1 flex-col items-center gap-1 py-1.5 text-[10px] font-semibold ${state.tab === id ? "text-[#ffb48f]" : "text-[#d6e5e6]"}`}>
            <span className={`grid h-[22px] w-10 place-items-center rounded-full transition-colors ${state.tab === id ? "bg-[#ffb48f] text-[#10262a]" : ""}`}>
                <Icon size={15} />
            </span>
            {t(label)}
        </button>
    ));
}

export function TabBar() {
    const { state } = useHisn();
    return (
        <nav dir={state.lang === "ar" ? "rtl" : "ltr"} className="hsn-battlements relative z-10 flex bg-[#0f2e33] px-2 pt-1">
            <TabButtons />
        </nav>
    );
}

/** Wide devices */
export function TabRail() {
    return (
        <nav className="z-10 flex w-[72px] shrink-0 flex-col justify-center gap-2 bg-[#0f2e33] [&>button]:flex-none">
            <TabButtons />
        </nav>
    );
}

export function MainScreen() {
    const { state } = useHisn();
    return <div className="h-full overflow-y-auto bg-surface pb-6">{state.tab === "home" ? <Home /> : state.tab === "activity" ? <Activity /> : <Permissions />}</div>;
}

function StrengthCard() {
    const { state, t, go } = useHisn();
    const level = levelOf(state);
    const next = nextLayer(state);
    return (
        <section className="hsn-tiles rounded-[18px] bg-[#0f2e33] p-3 text-white">
            <div className="flex items-center gap-3">
                <Castle strength={level / LAYERS.length} className="w-[92px] shrink-0" />
                <div className="min-w-0 flex-1">
                    <h3 className="text-[13px] font-semibold">{t(stageOf(level))}</h3>
                    <p className="mt-0.5 text-[10.5px] text-[#d6e5e6]">{t("strength_level", level, LAYERS.length)}</p>
                    <span className="mt-1.5 flex gap-1" aria-hidden>
                        {LAYERS.map((l, i) => (
                            <span key={l} className={`h-2 flex-1 rounded-[2px] transition-colors duration-700 ${i < level ? "bg-[#ffb48f]" : "bg-white/15"}`} />
                        ))}
                    </span>
                </div>
            </div>
            <p className="mb-2 mt-2 text-[10.5px] leading-relaxed text-[#d6e5e6]">{next ? t("layer_next", t(LAYER_WHY[next])) : t("strength_full")}</p>
            {next && (
                <MainButton deep onClick={() => go(next === "wait" ? "wait" : "layer")}>
                    {t("layer_add_this", t(LAYER_TITLE[next]))}
                </MainButton>
            )}
        </section>
    );
}

function Card({ icon: Icon, title, text, onClick, wide = false }: { icon: IconType; title: string; text: string; onClick: () => void; wide?: boolean }) {
    return (
        <button type="button" onClick={onClick} className={`m3-state rounded-[16px] bg-surface-container p-3 text-start ${wide ? "col-span-2 flex items-center gap-3" : ""}`}>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-t-full rounded-b-[4px] bg-[#1c4a50] text-[#ffb48f]">
                <Icon size={16} />
            </span>
            <span className={wide ? "min-w-0" : "mt-2 block"}>
                <span className="block text-[11.5px] font-semibold leading-snug">{title}</span>
                <span className="mt-0.5 block text-[10.5px] leading-snug text-on-surface-variant">{text}</span>
            </span>
        </button>
    );
}

function Home() {
    const { state, t, go, set } = useHisn();
    return (
        <>
            <header className="hsn-tiles relative bg-[#0f2e33] px-4 pb-5 text-center text-white">
                <div className="absolute end-2 top-0 z-10">
                    <LanguageButton />
                </div>
                <div className="relative mx-auto flex h-[112px] w-[190px] items-end justify-center">
                    <Lantern className="absolute left-1 top-7 h-14" />
                    <Lantern className="absolute right-1 top-7 h-14" />
                    <Arch className={`h-[108px] transition-[filter] duration-700 ${state.on ? "" : "brightness-50 saturate-50"}`} />
                </div>
                <h2 className="mt-2 text-[18px] font-semibold">{t(state.on ? "status_protected" : "status_off")}</h2>
                <p className="mx-auto mt-1 max-w-[260px] text-[11px] leading-relaxed text-[#d6e5e6]">{t(state.on ? "status_protected_text" : "status_off_text")}</p>
            </header>
            <div className="mx-auto max-w-[420px] space-y-2.5 px-3 pt-3">
                {state.on ? <StrengthCard /> : <MainButton onClick={() => go("system")}>{t("turn_on")}</MainButton>}
                <div className="grid grid-cols-2 gap-2.5">
                    {state.on && <Card wide icon={MdPlayCircleOutline} title={t("try_title")} text={t("try_text")} onClick={() => go("sample")} />}
                    <Card icon={MdSpeed} title={t("images")} text={t(state.strictness)} onClick={() => go("strict")} />
                    <Card icon={MdLanguage} title={t("sites")} text={t("sites_on")} onClick={() => go("sites")} />
                    <Card wide icon={MdLockClock} title={t("wait")} text={state.wait ? t("wait_is_on", t(state.wait)) : t("wait_off")} onClick={() => go("wait")} />
                </div>
                <p className="px-1 pt-1 text-center text-[10px] leading-relaxed text-on-surface-variant">{t("web_note")}</p>
                {state.on && <QuietButton onClick={() => set({ screen: "stop" })}>{t("turn_off")}</QuietButton>}
            </div>
        </>
    );
}

function Activity() {
    const { state, t } = useHisn();
    return (
        <div className="mx-auto max-w-[420px] px-4 pt-4">
            <h2 className="text-[17px] font-semibold leading-snug">{t("activity_title")}</h2>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-on-surface-variant">{t("activity_explanation")}</p>
            {state.log.length === 0 ? (
                <Note icon={MdImageSearch}>{t("activity_empty")}</Note>
            ) : (
                <ul className="mt-3 space-y-2">
                    {state.log.map((entry, i) => (
                        <li key={state.log.length - i} className={`rounded-[12px] p-3 text-[11px] leading-relaxed ${entry.covered ? "bg-[var(--color-error-container)] text-[var(--color-on-error-container)]" : "bg-surface-container"}`}>
                            <span className="block font-semibold">{t(entry.app)}</span>
                            {t(entry.result)}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function Permissions() {
    const { state, t } = useHisn();
    const rows: { title: StringKey; text: StringKey; on: boolean }[] = [
        { title: "permission_screen", text: "permission_screen_text", on: state.on },
        { title: "permission_notify", text: "permission_notify_text", on: state.layers.includes("warning") },
        { title: "permission_battery", text: "permission_battery_text", on: state.layers.includes("battery") },
    ];
    return (
        <div className="mx-auto max-w-[420px] px-4 pt-4">
            <h2 className="text-[17px] font-semibold leading-snug">{t("permissions_title")}</h2>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-on-surface-variant">{/* The rows can't be tapped here, so without the sentence that says so */}
                {t("permissions_explanation").split(". ")[0]}.</p>
            <ul className="mt-3 space-y-2">
                {rows.map((row) => (
                    <li key={row.title} className="flex items-center gap-3 rounded-[12px] bg-surface-container p-3 text-[10.5px] leading-relaxed">
                        <span className="min-w-0 flex-1">
                            <span className="block text-[11.5px] font-semibold">{t(row.title)}</span>
                            <span className="text-on-surface-variant">{t(row.text)}</span>
                        </span>
                        <span className={`shrink-0 font-semibold ${row.on ? "text-primary" : "text-error"}`}>{t(row.on ? "allowed" : "not_allowed")}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
