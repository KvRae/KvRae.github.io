import { type FormEvent, useEffect, useRef, useState } from "react";
import { MdPrivacyTip } from "react-icons/md";
import Castle from "./Castle.tsx";
import { Choice, MainButton, Note, Page, Points, QuietButton } from "./components.tsx";
import { LAYER_TITLE, LAYERS, levelOf, nextLayer, type Strictness, useHisn, type Wait, WAITS } from "./state.ts";
import type { StringKey } from "./strings.ts";

const LAYER_TEXT: Partial<Record<string, StringKey>> = {
    warning: "setup_notifications_body",
    battery: "setup_battery_body",
    people: "people_explanation",
};

/** Adding a layer: allow it, a moment of checking as in the app, and the castle on Home grows */
export function LayerScreen() {
    const { state, t, go, addLayer } = useHisn();
    // Stays the same while the page fades out
    const [layer] = useState(() => nextLayer(state) ?? "warning");
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        if (!busy) return;
        const timer = setTimeout(() => addLayer(layer), 900);
        return () => clearTimeout(timer);
    }, [busy, layer, addLayer]);
    return (
        <Page
            title={t(LAYER_TITLE[layer])}
            text={t(LAYER_TEXT[layer] ?? "setup_battery_why")}
            onBack={() => go("main")}
            footer={
                <>
                    <MainButton busy={busy} onClick={() => setBusy(true)}>{t(busy ? "setup_checking" : "allow")}</MainButton>
                    <QuietButton onClick={() => go("main")}>{t("setup_later")}</QuietButton>
                </>
            }
        >
            <div className="hsn-tiles mt-4 grid place-items-center rounded-[18px] bg-[#0f2e33] py-5">
                <Castle strength={(levelOf(state) + (busy ? 1 : 0)) / LAYERS.length} className="w-[170px]" />
            </div>
        </Page>
    );
}

const LEVELS: Strictness[] = ["strict", "balanced", "relaxed"];

/** The one setting that stays free while protection is on */
export function StrictScreen() {
    const { state, t, go, set } = useHisn();
    return (
        <Page title={t("strictness")} text={t("strictness_explanation")} onBack={() => go("main")}>
            <div role="radiogroup" aria-label={t("strictness")} className="mt-3 space-y-2">
                {LEVELS.map((level) => (
                    <Choice key={level} selected={state.strictness === level} onClick={() => set({ strictness: level })} title={t(level)}>
                        {t(`${level}_blocks`)} <span className="text-on-surface-variant">{t(`${level}_cost`)}</span>
                    </Choice>
                ))}
            </div>
        </Page>
    );
}

const SITE = /^(?:https?:\/\/)?(?:www\.)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?:[/?#].*)?$/i;

export function SitesScreen() {
    const { state, t, go, set } = useHisn();
    const [text, setText] = useState("");
    const [wrong, setWrong] = useState(false);
    const add = (e: FormEvent) => {
        e.preventDefault();
        const site = SITE.exec(text.trim())?.[1].toLowerCase();
        setWrong(!site);
        if (!site) return;
        if (!state.sites.includes(site)) set({ sites: [site, ...state.sites] });
        setText("");
    };
    return (
        <Page title={t("sites_title")} text={t("sites_explanation")} onBack={() => go("main")}>
            <Points items={["sites_private"]} limits={["sites_limits"]} />
            <h3 className="mt-4 text-[12px] font-semibold">{t("own_sites")}</h3>
            <form onSubmit={add} className="mt-2 space-y-2">
                <input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    aria-label={t("own_sites")}
                    placeholder={t("own_sites_field")}
                    dir="auto"
                    className={`h-10 w-full rounded-[12px] border bg-transparent px-3 text-[12px] outline-none focus:border-primary ${wrong ? "border-error" : "border-outline"}`}
                />
                {wrong && <p role="alert" className="text-[10.5px] text-error">{t("own_sites_wrong")}</p>}
                <button type="submit" disabled={!text.trim()} className="m3-state min-h-[36px] w-full rounded-[12px] bg-primary text-[11.5px] font-semibold text-on-primary disabled:opacity-40">
                    {t("own_sites_add")}
                </button>
            </form>
            <ul className="mt-3 space-y-1.5">
                {state.sites.map((site) => (
                    <li key={site} dir="ltr" className="hsn-rise rounded-[10px] bg-surface-container px-3 py-2 text-[11.5px]">{site}</li>
                ))}
            </ul>
            {state.on && <Note>{t("own_sites_locked")}</Note>}
        </Page>
    );
}

export function WaitScreen() {
    const { state, t, go, set, addLayer } = useHisn();
    const [wait, setWait] = useState<Wait>(state.wait ?? "day_1");
    const locked = state.on && state.wait !== null;
    return (
        <Page
            title={t("wait_title")}
            text={t("wait_explanation")}
            onBack={() => go("main")}
            footer={
                !locked && (
                    <MainButton
                        onClick={() => {
                            set({ wait });
                            addLayer("wait");
                        }}
                    >
                        {t("wait_save")}
                    </MainButton>
                )
            }
        >
            <h3 className="mb-2 mt-4 text-[12px] font-semibold">{t("wait_how_long")}</h3>
            <div role="radiogroup" aria-label={t("wait_how_long")} className="grid grid-cols-2 gap-2">
                {WAITS.map((w) => (
                    <button
                        key={w}
                        type="button"
                        role="radio"
                        aria-checked={wait === w}
                        disabled={locked}
                        onClick={() => setWait(w)}
                        className={`rounded-[12px] border py-2 text-[11.5px] font-semibold ${wait === w ? "border-primary bg-primary-container" : "border-outline"} ${locked && wait !== w ? "opacity-40" : ""}`}
                    >
                        {t(w)}
                    </button>
                ))}
            </div>
            {locked && <Note>{t("wait_is_on", t(wait))}</Note>}
            <Note icon={MdPrivacyTip}>{t("wait_limit")}</Note>
        </Page>
    );
}

/** Landscapes made of gradients: sky, sun, and hills */
const LANDSCAPES = [
    "radial-gradient(circle at 70% 30%, #fff3dc 9%, transparent 10%), radial-gradient(120% 60% at 20% 110%, #b8655f 60%, transparent 61%), linear-gradient(#f7a58a, #ffd7a6)",
    "radial-gradient(90% 70% at 80% 115%, #2f6b4f 60%, transparent 61%), radial-gradient(90% 60% at 15% 110%, #4c8c63 60%, transparent 61%), linear-gradient(#8fc9e8, #e4f3f7)",
    "radial-gradient(circle at 30% 25%, #f4f1de 6%, transparent 7%), linear-gradient(transparent 62%, #17384f 62%), linear-gradient(#14213d, #4a5a8a)",
    "linear-gradient(transparent 70%, #e6c890 70%), linear-gradient(transparent 45%, #2a9db5 45%), linear-gradient(#bfe6f5, #fff)",
    "radial-gradient(60% 80% at 50% 110%, #6b7a8f 60%, transparent 61%), radial-gradient(60% 60% at 90% 110%, #4d5b6e 60%, transparent 61%), linear-gradient(#cfe0f1, #f8e7d8)",
    "radial-gradient(110% 50% at 60% 110%, #c98a3c 60%, transparent 61%), radial-gradient(90% 60% at 0% 110%, #a9682a 60%, transparent 61%), linear-gradient(#f3d9a4, #fbeed3)",
];

export function SampleScreen() {
    const { state, t, set } = useHisn();
    const seen = useRef(false);
    // An ordinary app was open: the log says that nothing was found
    useEffect(() => {
        if (seen.current) return;
        seen.current = true;
        set({ log: [{ app: "sample_name", result: "log_fine", covered: false }, ...state.log] });
    }, [set, state.log]);
    return (
        <Page
            title={t("sample_name")}
            text={t("sample_text")}
            onBack={() => set({ screen: "main" })}
            footer={<MainButton onClick={() => set({ screen: "cover", log: [{ app: "sample_name", result: "log_covered", covered: true }, ...state.log] })}>{t("sample_simulate")}</MainButton>}
        >
            <div className="mt-3 grid grid-cols-2 gap-2" aria-hidden>
                {LANDSCAPES.map((background) => (
                    <span key={background} className="h-[92px] rounded-[12px]" style={{ background }} />
                ))}
            </div>
        </Page>
    );
}
