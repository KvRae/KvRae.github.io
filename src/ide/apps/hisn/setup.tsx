import { useState } from "react";
import { MdLockOutline } from "react-icons/md";
import { asset } from "../../../utils/content.ts";
import { Arch, MainButton, Note, Page, Points, QuietButton } from "./components.tsx";
import { useHisn } from "./state.ts";

export function SplashScreen() {
    return (
        <div className="hsn-tiles grid h-full place-items-center bg-[#0f2e33]">
            <img src={asset("img/hisn/icon.webp")} alt="حصن البصر" className="hsn-rise h-28 w-28 rounded-[28px]" />
        </div>
    );
}

export function LanguageButton() {
    const { t, toggleLang } = useHisn();
    return (
        <button type="button" onClick={toggleLang} className="m3-state rounded-full px-3 py-2 text-[11px] font-semibold text-white">
            {t("language")}
        </button>
    );
}

export function WelcomeScreen() {
    const { t, go } = useHisn();
    return (
        <div className="hsn-tiles flex h-full flex-col overflow-y-auto bg-[#0f2e33] px-4 pb-2 text-white">
            <div className="flex justify-end">
                <LanguageButton />
            </div>
            <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center gap-4 expanded:max-w-[540px] expanded:flex-row expanded:items-center">
                <Arch className="mx-auto h-[190px] expanded:h-[230px]" />
                <div>
                    <h2 className="text-[21px] font-semibold leading-snug">{t("welcome_title")}</h2>
                    <p className="mt-2 text-[12px] leading-relaxed text-[#d6e5e6]">{t("welcome_text")}</p>
                    <p className="mt-3 flex gap-2 text-[11px] leading-relaxed text-[#d6e5e6]">
                        <MdLockOutline size={15} className="mt-0.5 shrink-0 text-[#ffb48f]" /> {t("welcome_private")}
                    </p>
                </div>
            </div>
            <div className="mx-auto mt-4 w-full max-w-[400px]">
                <MainButton deep onClick={() => go("explain")}>{t("welcome_next")}</MainButton>
            </div>
        </div>
    );
}

export function ExplainScreen() {
    const { t, go } = useHisn();
    return (
        <Page
            title={t("disclosure_title")}
            text={t("disclosure_service")}
            onBack={() => go("welcome")}
            footer={
                <>
                    <p className="mb-2 text-[11px] font-semibold leading-snug">{t("disclosure_question")}</p>
                    <div className="grid grid-cols-2 gap-2">
                        <QuietButton onClick={() => go("welcome")}>{t("no_thanks")}</QuietButton>
                        <MainButton onClick={() => go("setup")}>{t("agree")}</MainButton>
                    </div>
                </>
            }
        >
            <Points items={["disclosure_app", "disclosure_pictures", "disclosure_text", "disclosure_not_read", "disclosure_cover", "disclosure_blur"]} />
            <div className="mt-3 rounded-[12px] bg-surface-container p-3">
                <p className="text-[11.5px] font-semibold">{t("disclosure_kept")}</p>
                <p className="mt-1 text-[11px] leading-relaxed">{t("disclosure_private")}</p>
                <Points items={["disclosure_never_saved", "disclosure_never_sent"]} />
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-on-surface-variant">{t("disclosure_off")}</p>
        </Page>
    );
}

export function SetupScreen() {
    const { t, go } = useHisn();
    return (
        <Page
            title={t("setup_accessibility_title")}
            text={t("setup_accessibility_why")}
            onBack={() => go("explain")}
            footer={<MainButton onClick={() => go("system")}>{t("open_settings")}</MainButton>}
        >
            <p className="mt-4 rounded-[12px] bg-[var(--color-error-container)] p-3 text-[11px] leading-relaxed text-[var(--color-on-error-container)]">{t("setup_accessibility_warning")}</p>
            <Note>{t("web_note")}</Note>
        </Page>
    );
}

/** Android's own page for the switch, drawn plainly and marked as simulated */
export function SystemScreen() {
    const { t, go, set } = useHisn();
    const [on, setOn] = useState(false);
    const turnOn = () => {
        if (on) return;
        setOn(true);
        setTimeout(() => set({ on: true, screen: "main", tab: "home" }), 800);
    };
    return (
        <Page title={t("app_name")} text={t("system_page")} onBack={() => go("setup")}>
            <button type="button" role="switch" aria-checked={on} onClick={turnOn} className="m3-state mt-5 flex w-full items-center gap-3 rounded-[18px] bg-primary-container p-4 text-start text-[12px] font-semibold">
                <span className="flex-1">{t("system_use")}</span>
                <span className={`flex h-5 w-9 shrink-0 items-center rounded-full border-2 px-0.5 transition-colors ${on ? "justify-end border-primary bg-primary" : "border-on-surface-variant"}`}>
                    <span className={`rounded-full transition-all ${on ? "h-3.5 w-3.5 bg-on-primary" : "h-2.5 w-2.5 bg-on-surface-variant"}`} />
                </span>
            </button>
            <p className="mt-3 text-[11px] text-on-surface-variant">{t("system_hint")}</p>
        </Page>
    );
}
