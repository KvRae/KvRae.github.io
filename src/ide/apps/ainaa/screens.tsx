import { useEffect, useState } from "react";
import type { IconType } from "react-icons";
import {
    MdAccessibilityNew,
    MdAdminPanelSettings,
    MdApps,
    MdDns,
    MdHelpOutline,
    MdLanguage,
    MdReportProblem,
    MdArrowBack,
    MdArrowForward,
    MdCheck,
    MdInfoOutline,
    MdLayers,
    MdLock,
    MdNotificationsActive,
    MdPowerSettingsNew,
    MdShield,
    MdTranslate,
    MdVpnKey,
    MdWarningAmber,
} from "react-icons/md";
import { asset } from "../../../utils/content.ts";
import { CloseBtn, Dialog, FilledBtn, OutlinedBtn, PillBtn, Radio, Sheet, TextField, TwoColorText } from "./components.tsx";
import { AndroidIcon, AutoProtectIcon, ChevronIcon, CustomerServiceIcon, ExternalLinkIcon, FacebookIcon, JoinIcon, MenuIcon, SupportIcon, WhatsappIcon, YoutubeIcon } from "./icons.tsx";
import { DNS, type Level, type Permission, PERMISSION_ORDER, useAin } from "./state.ts";
import { blockConfirmText, type StringKey, translate } from "./strings.ts";

/* ---------- Splash (SplashScreen API: the launcher icon, held 3 s) ---------- */

export function SplashScreen() {
    return (
        <div className="grid h-full place-items-center bg-surface">
            <img src={asset("img/ainan-salsabila/icon.webp")} alt="" draggable={false} className="ek-splash-logo h-[104px] w-[104px] rounded-full object-cover" />
        </div>
    );
}

/** Language switch (the mock's addition: the app follows the system locale) */
export function LangButton({ className = "", compact = false }: { className?: string; compact?: boolean }) {
    const { state, t, toggleLang } = useAin();
    return (
        <button
            type="button"
            onClick={toggleLang}
            title={`${t("languageHint")}: ${t("language")}`}
            aria-label={`${t("languageHint")}: ${t("language")}`}
            className={`m3-state inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold text-primary ${className}`}
        >
            <MdTranslate size={13} /> {compact ? (state.lang === "ar" ? "EN" : "ع") : t("language")}
        </button>
    );
}

/* ---------- Top bar (ui/common/TopBar.kt) ---------- */

export function TopBar() {
    const { t, set } = useAin();
    return (
        <div className="relative z-10 flex shrink-0 items-center px-[5px] py-[10px] shadow-[0_2px_3px_-2px_rgb(0_0_0/0.18)]">
            <button type="button" aria-label={t("menu")} onClick={() => set({ drawer: true })} className="m3-state grid h-8 w-8 shrink-0 place-items-center rounded-full text-on-surface">
                <MenuIcon className="h-[16px] w-[16px]" />
            </button>
            <img src={asset("img/ainan-salsabila/wordmark.webp")} alt="عينا سلسبيلا" draggable={false} className="ain-wordmark mx-2.5 w-[24%] min-w-0 max-w-[110px] object-contain" />
            <span className="flex-1" />
            <LangButton compact className="me-0.5 px-1.5" />
            <OutlinedBtn onClick={() => set({ dialog: { kind: "block" } })}>{t("blockApps")}</OutlinedBtn>
        </div>
    );
}

/* ---------- Drawer (ui/common/Drawer.kt), opening from the start edge ---------- */

/** The app leaves these empty; the mock opens the support sheet, a customer service dialog and the join page */
const NAV_ITEMS = [
    { label: "supportUs", Icon: SupportIcon, action: "support" },
    { label: "customerService", Icon: CustomerServiceIcon, action: "service" },
    { label: "joinUs", Icon: JoinIcon, action: "join" },
] as const;
/** Constants.kt */
const JOIN_URL = "https://www.mafazaa.com/join";
const SUPPORT_CONTACT_URL = "https://ainaa.mafazaa.com/support";

const SOCIAL = [
    { label: "facebook", Icon: FacebookIcon, url: "https://www.facebook.com" },
    { label: "whatsapp", Icon: WhatsappIcon, url: "https://www.whatsapp.com" },
    { label: "youtube", Icon: YoutubeIcon, url: "https://www.youtube.com" },
] as const;

export function Drawer() {
    const { state, t, set, toggleLang } = useAin();
    const item = "m3-state flex h-[36px] w-full items-center gap-2.5 rounded-full px-3 text-start text-[11px] font-medium text-on-surface-variant";
    return (
        <div className="ek-scrim absolute inset-0 z-30 bg-black/35" onClick={() => set({ drawer: false })}>
            <nav aria-label={t("menu")} className={`${state.lang === "ar" ? "ain-drawer" : "ek-drawer"} flex h-full w-[80%] max-w-[260px] flex-col rounded-e-[18px] bg-surface p-2 shadow-2xl`} onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center px-1.5">
                    <img src={asset("img/ainan-salsabila/logo.webp")} alt="عينا سلسبيلا" draggable={false} className="ain-wordmark h-[34px] w-auto min-w-0 max-w-[55%] object-contain" />
                    <span className="flex-1" />
                    <OutlinedBtn onClick={() => set({ drawer: false, dialog: { kind: "about" } })}>{t("whoWeAre")}</OutlinedBtn>
                </div>
                <div className="mt-2">
                    {NAV_ITEMS.map(({ label, Icon, action }) => (
                        action === "join" ? (
                            <a key={label} href={JOIN_URL} target="_blank" rel="noreferrer" className={item}>
                                <Icon className="h-[15px] w-[15px] text-on-surface" />
                                <span className="flex-1">{t(label)}</span>
                                <ExternalLinkIcon className="h-[11px] w-[11px]" />
                            </a>
                        ) : (
                            <button key={label} type="button" className={item} onClick={() => set(action === "support" ? { drawer: false, sheet: "support" } : { drawer: false, dialog: { kind: "service" } })}>
                                <Icon className="h-[15px] w-[15px] text-on-surface" />
                                {t(label)}
                            </button>
                        )
                    ))}
                    <button type="button" className={item} onClick={toggleLang}>
                        <MdTranslate size={15} className="text-on-surface" />
                        <span className="flex-1">{t("languageHint")}</span>
                        <span className="text-primary">{t("language")}</span>
                    </button>
                </div>
                <span className="flex-1" />
                {SOCIAL.map(({ label, Icon, url }) => (
                    <a key={label} href={url} target="_blank" rel="noreferrer" className={item}>
                        <Icon className="h-[15px] w-[15px] text-on-surface" />
                        <span className="flex-1">{t(label)}</span>
                        <ExternalLinkIcon className="h-[11px] w-[11px]" />
                    </a>
                ))}
            </nav>
        </div>
    );
}

/* ---------- Enable protection (ui/protection/EnableProtectionScreen.kt + ProtectionLevelSelector.kt) ---------- */

const LEVELS: { level: Exclude<Level, "none">; title: StringKey; description: StringKey; examples: StringKey[] }[] = [
    { level: "low", title: "lowTitle", description: "lowText", examples: ["porn", "gambling", "ads", "jokes", "behavior", "arabicSites"] },
    { level: "high", title: "highTitle", description: "highText", examples: ["allLow", "music", "movies", "tiktok"] },
];

function ProtectionCard({ title, description, examples, selected, onClick }: { title: string; description: string; examples: string[]; selected: boolean; onClick: () => void }) {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={onClick}
            className={`block w-full rounded-[6px] border bg-surface p-[6px] text-start transition-colors duration-200 ${selected ? "border-primary" : "border-outline"}`}
        >
            <span className="flex items-center gap-[5px] py-1.5 ps-1.5">
                <Radio checked={selected} />
                <span className="text-[11px] font-semibold text-on-surface">{title}</span>
            </span>
            <span className="block text-[10px] leading-relaxed text-on-surface">{description}</span>
            <span className="flex flex-wrap gap-[5px] p-[3px] pt-1.5">
                {examples.map((e) => (
                    <span key={e} className="rounded-[5px] bg-secondary px-2 py-1 text-[9px] text-on-secondary">
                        {e}
                    </span>
                ))}
            </span>
        </button>
    );
}

/** The three steps of the setup, so it's clear where you are (mock addition) */
function SetupSteps() {
    const { state, t } = useAin();
    const granted = PERMISSION_ORDER.filter((p) => p !== "admin" && state.granted.includes(p)).length;
    const steps = [
        { label: t("stepLevel"), done: state.level !== "none" },
        { label: `${t("stepPermissions")} ${granted}/4`, done: granted === 4 },
        { label: t("stepConfirm"), done: false },
    ];
    const current = steps.findIndex((s) => !s.done);
    return (
        <ol className="mt-2.5 grid grid-cols-3" aria-label={t("step")}>
            {steps.map((s, i) => (
                <li key={i} className="relative flex flex-col items-center gap-1 text-center">
                    {/* Connector to the next step */}
                    {i < 2 && <span className={`absolute start-1/2 top-[7px] h-px w-full ${s.done ? "bg-primary" : "bg-outline-variant"}`} />}
                    <span className={`relative grid h-[15px] w-[15px] place-items-center rounded-full bg-surface text-[8.5px] font-bold transition-colors ${s.done ? "bg-primary! text-on-primary" : i === current ? "border border-primary text-primary" : "border border-outline-variant text-on-surface-variant"}`}>
                        {s.done ? "✓" : i + 1}
                    </span>
                    <span className={`text-[9px] leading-tight ${i === current ? "font-semibold text-on-surface" : "text-on-surface-variant"}`}>{s.label}</span>
                </li>
            ))}
        </ol>
    );
}

export function EnableProtectionScreen() {
    const { state, t, set, enableProtection } = useAin();
    return (
        <div className="flex h-full flex-col overflow-y-auto">
            <div className="mx-auto w-full max-w-[560px] p-2.5">
                <p className="text-[11px] font-semibold text-on-surface">{t("stayOnSafeSide")}</p>
                <h1 className="text-[16px] font-bold text-on-surface">{t("chooseLevel")}</h1>
                <SetupSteps />
                <div className="mt-2.5 grid gap-2.5 medium:grid-cols-2" role="radiogroup">
                    {LEVELS.map((l) => (
                        <ProtectionCard key={l.level} title={t(l.title)} description={t(l.description)} examples={l.examples.map(t)} selected={state.level === l.level} onClick={() => set({ level: l.level })} />
                    ))}
                </div>
            </div>
            <div className="mx-auto mt-2.5 w-full max-w-[340px] px-2.5">
                <FilledBtn enabled={state.level !== "none"} onClick={enableProtection}>
                    {t("enableProtection")}
                </FilledBtn>
            </div>
            <span className="min-h-4 flex-1" />
            <div className="p-[5px]">
                <button type="button" onClick={() => set({ sheet: "support" })} className="m3-state mx-[5px] flex h-[30px] items-center gap-[5px] rounded-[5px] bg-secondary-container px-3.5 text-[11px] font-semibold text-on-secondary-container">
                    <SupportIcon className="h-[15px] w-[15px]" />
                    {t("supportUs")}
                </button>
            </div>
        </div>
    );
}

/* ---------- Protection activated (ui/protection/ProtectionActivatedScreen.kt) ---------- */

/** What is running after activation (mock addition) */
function RunningCard() {
    const { state, t } = useAin();
    const level = state.level === "none" ? "high" : state.level;
    const rows: [string, string, boolean][] = [
        [t("runDns"), `${t(level === "high" ? "levelHigh" : "levelLow")} · ${DNS[level][0]}`, true],
        [t("runWatcher"), t("on"), true],
        [t("runBlocked"), String(state.blocked.length), state.blocked.length > 0],
        [t("runAntiDeletion"), t(state.uninstall ? "on" : "off"), state.uninstall],
    ];
    return (
        <section className="rounded-[6px] border border-outline-variant p-2" aria-label={t("runningNow")}>
            <p className="mb-1 text-[11px] font-semibold">{t("runningNow")}</p>
            <ul className="grid gap-1">
                {rows.map(([label, value, active]) => (
                    <li key={label} className="flex items-center gap-1.5 text-[10px]">
                        <span className={`h-[6px] w-[6px] shrink-0 rounded-full ${active ? "bg-primary" : "bg-outline-variant"}`} />
                        <span className="flex-1 text-on-surface-variant">{label}</span>
                        <span dir="auto" className="font-semibold">
                            {value}
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export function ProtectionActivatedScreen() {
    const { state, t, set } = useAin();

    // "اضغط للتحقق": checks for an update; the mock never finds one
    useEffect(() => {
        if (state.update !== "checking") return;
        const timer = setTimeout(() => set({ update: "none" }), 1600);
        return () => clearTimeout(timer);
    }, [state.update, set]);

    return (
        <div className="h-full overflow-y-auto pt-[15px]">
            <div className="flex items-center gap-2 bg-primary-container px-2.5 py-2 text-on-primary-container">
                <AutoProtectIcon className="ek-pop h-[16px] w-[16px] shrink-0 text-on-primary-container" />
                <h1 className="text-[13px] font-bold">{t("activatedTitle")}</h1>
            </div>
            <div className="mx-auto grid max-w-[620px] gap-2.5 px-2.5 py-[5px] medium:grid-cols-2 medium:items-start medium:gap-x-4 medium:pt-3">
                <p className="text-[11px] leading-relaxed whitespace-pre-line text-on-surface">{t("testProtection")}</p>
                <img
                    src={asset("img/ainan-salsabila/blocked-page.webp")}
                    alt="Safe Search Image"
                    draggable={false}
                    className="my-[5px] w-full rounded-[5px] border border-secondary bg-white object-contain medium:row-span-4"
                />
                <TwoColorText black={t("foundBug")} red={t("tellUs")} onClick={() => set({ dialog: { kind: "report" } })} />
                {state.update === "checking" ? <TwoColorText black={t("checkingUpdate")} /> : <TwoColorText black={t("noUpdate")} red={t("tapToCheck")} onClick={() => set({ update: "checking" })} />}
                <TwoColorText black={t("howToKnow")} red={t("tapHere")} onClick={() => set({ dialog: { kind: "how" } })} />
                <RunningCard />
                <section className="rounded-[14px] bg-surface-container-high p-2.5 medium:col-start-1">
                    <div className="flex items-start gap-2">
                        <span className="grid h-[28px] w-[28px] shrink-0 place-items-center rounded-full bg-surface-container-highest text-on-surface-variant">
                            <MdPowerSettingsNew size={15} />
                        </span>
                        <p className="min-w-0 flex-1 text-[10px] leading-relaxed text-on-surface-variant">{t("turnOffCard")}</p>
                    </div>
                    <button type="button" onClick={() => set({ sheet: "off" })} className="m3-state mt-2 h-[30px] w-full rounded-full border border-outline text-[11px] font-medium text-primary">
                        {t("turnOff")}
                    </button>
                </section>
            </div>
        </div>
    );
}

/* ---------- Dialogs ---------- */

/** OkDialog: the first-run beta notice */
export function FirstTimeDialog() {
    const { t, set } = useAin();
    const close = () => set({ dialog: null });
    return (
        <Dialog label={t("betaTitle")} onDismiss={close} className="p-2.5">
            <p className="text-[12px] font-semibold">{t("betaTitle")}</p>
            <p className="mt-[5px] text-[11px] leading-relaxed text-on-surface-variant">{t("betaText")}</p>
            <div className="mt-4 flex justify-end">
                <PillBtn onClick={close}>{t("ok")}</PillBtn>
            </div>
        </Dialog>
    );
}

const PERMISSIONS: Record<Permission, { title: StringKey; text: StringKey; why: StringKey; icon: IconType }> = {
    notification: { title: "notificationTitle", text: "notificationText", why: "notificationWhy", icon: MdNotificationsActive },
    vpn: { title: "vpnTitle", text: "vpnText", why: "vpnWhy", icon: MdVpnKey },
    overlay: { title: "overlayTitle", text: "overlayText", why: "overlayWhy", icon: MdLayers },
    accessibility: { title: "accessibilityTitle", text: "accessibilityText", why: "accessibilityWhy", icon: MdAccessibilityNew },
    admin: { title: "adminTitle", text: "adminText", why: "adminWhy", icon: MdAdminPanelSettings },
};

/**
 * PermissionDialog: OK stands in for the system screen and grants it, then the flow carries on.
 * The mock shows where you are among the permissions, what each one is for, and what "Not now" means.
 */
export function PermissionDialog({ permission }: { permission: Permission }) {
    const { state, t, update, enableProtection, startProtection } = useAin();
    const { title, text, why, icon: Icon } = PERMISSIONS[permission];
    const asked = PERMISSION_ORDER.filter((p) => p !== "admin" || state.uninstall);
    const index = asked.indexOf(permission);
    const later = () => update((s) => ({ ...s, dialog: null, snack: { text: translate(s.lang)("permNeeded"), toast: false, key: Date.now() } }));
    const grant = () => {
        update((s) => ({ ...s, dialog: null, granted: [...s.granted, permission] }));
        // Device admin is asked for at the end of the sheet; the others before it
        setTimeout(permission === "admin" ? startProtection : enableProtection, 250);
    };
    return (
        <Dialog label={t(title)} onDismiss={later} className="rounded-[20px]!">
            <div className="bg-gradient-to-b from-primary-container/35 to-transparent px-3 pt-3 pb-1">
                <ol className="flex items-center justify-center" aria-label={`${t("permissionOf")} ${index + 1} ${t("of")} ${asked.length}`}>
                    {asked.map((p, i) => {
                        const StepIcon = PERMISSIONS[p].icon;
                        const done = state.granted.includes(p);
                        const current = p === permission;
                        return (
                            <li key={p} className="flex items-center">
                                {i > 0 && <span className={`h-[2px] w-[10px] rounded-full ${i <= index ? "bg-primary" : "bg-outline-variant"}`} />}
                                <span
                                    className={`grid place-items-center rounded-full transition-all duration-300 ${
                                        current ? "h-[22px] w-[22px] bg-primary text-on-primary shadow-md" : done ? "h-[18px] w-[18px] bg-primary/80 text-on-primary" : "h-[18px] w-[18px] border border-outline-variant text-on-surface-variant"
                                    }`}
                                >
                                    {done && !current ? <MdCheck size={11} /> : <StepIcon size={current ? 12 : 10} />}
                                </span>
                            </li>
                        );
                    })}
                </ol>
                {/* Smaller on the short landscape tablet, so the longest permission (device admin) fits without scrolling */}
                <div className="relative mx-auto mt-3 grid h-[58px] w-[58px] place-items-center expanded:mt-2 expanded:h-[46px] expanded:w-[46px]">
                    <span className="ain-ring absolute inset-0 rounded-full bg-primary/25" />
                    <span className="ek-pop relative grid h-[52px] w-[52px] place-items-center rounded-full bg-primary text-on-primary shadow-md expanded:h-[42px] expanded:w-[42px]">
                        <Icon size={26} />
                    </span>
                </div>
            </div>
            <div className="px-3 pb-3 text-center">
                <p className="text-[9px] font-semibold tracking-wide text-primary">
                    {t("permissionOf")} {index + 1} {t("of")} {asked.length}
                </p>
                <p className="mt-0.5 text-[13px] font-bold">{t(title)}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-on-surface-variant">{t(text)}</p>
                <div className="ek-rise mt-2.5 rounded-[12px] bg-surface-container-highest p-2.5 text-start">
                    <p className="flex items-center gap-1 text-[10px] font-semibold text-primary">
                        <MdInfoOutline size={13} /> {t("behindScenes")}
                    </p>
                    <p className="mt-1 text-[10px] leading-relaxed text-on-surface">{t(why)}</p>
                </div>
                <button type="button" onClick={grant} className="m3-state mt-3 flex h-[34px] w-full items-center justify-center gap-1 rounded-full bg-primary text-[11.5px] font-semibold text-on-primary shadow-sm">
                    <MdCheck size={15} /> {t("allow")}
                </button>
                <button type="button" onClick={later} className="m3-state mt-1 h-[30px] w-full rounded-full text-[11px] font-medium text-primary">
                    {t("notNow")}
                </button>
            </div>
        </Dialog>
    );
}

/** The block list shows the installed apps; the mock uses the app's preview sample */
const SAMPLE_APPS: { name: StringKey; pkg: string }[] = [
    { name: "whatsapp", pkg: "com.whatsapp" },
    { name: "facebook", pkg: "com.facebook.katana" },
    { name: "instagram", pkg: "com.instagram.android" },
];

/** BlockAppDialog, with ConfirmBlockedDialog stacked on top */
export function BlockAppDialog({ confirm }: { confirm?: string }) {
    const { state, t, set, update } = useAin();
    const close = () => set({ dialog: null });
    const back = () => set({ dialog: { kind: "block" } });
    const app = SAMPLE_APPS.find((a) => a.pkg === confirm);
    return (
        <>
            <Dialog label={t("blockAppTitle")} onDismiss={close} className="p-[5px]">
                <div className="flex items-center justify-between">
                    <CloseBtn onClick={close} label={t("close")} />
                    <p className="flex-1 px-1.5 text-end text-[12px] font-bold">{t("blockAppTitle")}</p>
                </div>
                <hr className="my-[5px] border-outline-variant" />
                <p className="px-2 pb-2.5 text-center text-[11px] leading-relaxed">{t("blockAppText")}</p>
                <ul className="max-h-[260px] overflow-y-auto p-[5px]">
                    {SAMPLE_APPS.map((a, i) => {
                        const blocked = state.blocked.includes(a.pkg);
                        return (
                            <li key={a.pkg} className={`flex items-center justify-between px-[3px] py-2.5 ${i ? "border-t border-outline-variant" : ""}`}>
                                <button
                                    type="button"
                                    disabled={blocked}
                                    onClick={() => set({ dialog: { kind: "block", confirm: a.pkg } })}
                                    className={`m3-state h-[26px] rounded-[5px] px-3.5 text-[11px] font-medium transition-colors ${blocked ? "bg-secondary text-on-secondary" : "bg-primary text-white"}`}
                                >
                                    {t(blocked ? "blocked" : "block")}
                                </button>
                                <span className="flex items-center gap-[5px]">
                                    <span className="grid h-[21px] w-[21px] place-items-center rounded-[5px] bg-surface-container-high text-on-surface-variant">
                                        <AndroidIcon className="h-[14px] w-[14px]" />
                                    </span>
                                    <span className="text-[11px]">{t(a.name)}</span>
                                </span>
                            </li>
                        );
                    })}
                </ul>
            </Dialog>
            {app && (
                <div className="absolute inset-0 z-50">
                    <Dialog label={t("confirmBlock")} onDismiss={back} className="p-[13px]">
                        <CloseBtn onClick={back} label={t("close")} />
                        <p className="pt-2.5 pb-4 text-[12px] font-bold">{blockConfirmText(state.lang, t(app.name))}</p>
                        <div className="flex justify-end gap-[5px]">
                            <PillBtn tone="outlined" onClick={back}>
                                {t("cancel")}
                            </PillBtn>
                            <PillBtn onClick={() => update((s) => ({ ...s, blocked: [...s.blocked, app.pkg], dialog: { kind: "block" } }))}>{t("confirm")}</PillBtn>
                        </div>
                    </Dialog>
                </div>
            )}
        </>
    );
}

const NAME_RE = /^[\p{L}\-\s]{3,}$/u;
const PHONE_RE = /^\d{10,14}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** ReportProblemDialog: validated like the app; nothing is sent from the mock */
export function ReportProblemDialog() {
    const { t, set, showSnack } = useAin();
    const [v, setV] = useState({ name: "", phone: "", email: "", problem: "" });
    const [err, setErr] = useState({ name: false, phone: false, email: false, problem: false });
    const close = () => set({ dialog: null });
    const field = (k: keyof typeof v) => ({ value: v[k], error: err[k], onChange: (x: string) => (setV({ ...v, [k]: x }), setErr({ ...err, [k]: false })) });
    const submit = () => {
        const e = { name: !NAME_RE.test(v.name.trim()), phone: !PHONE_RE.test(v.phone.trim()), email: !EMAIL_RE.test(v.email.trim()), problem: v.problem.trim().length < 10 };
        setErr(e);
        if (Object.values(e).some(Boolean)) return;
        set({ dialog: null });
        showSnack(t("reportSent"), true);
    };
    return (
        <Dialog label={t("reportTitle")} onDismiss={close} className="p-[13px]">
            <div className="relative mb-2.5 flex items-center justify-center">
                <span className="absolute start-0">
                    <CloseBtn onClick={close} label={t("close")} />
                </span>
                <p className="text-[12px] font-bold">{t("reportTitle")}</p>
            </div>
            <div className="grid gap-2.5">
                <TextField label={t("name")} placeholder={t("namePlaceholder")} {...field("name")} />
                <TextField label={t("phone")} placeholder="01234567890" type="tel" {...field("phone")} />
                <TextField label={t("email")} placeholder="name@example.com" type="email" {...field("email")} />
                <TextField label={t("issue")} placeholder={t("issuePlaceholder")} multiline {...field("problem")} />
            </div>
            <button type="button" onClick={submit} className="m3-state mt-4 h-[30px] w-full rounded-full bg-primary text-[11px] font-medium text-white">
                {t("send")}
            </button>
            <p className="mt-2.5 text-center text-[9.5px] text-on-surface-variant">{t("contactSoon")}</p>
        </Dialog>
    );
}

/** HowItWorksDialog: how to check that Safe Search is enforced */
export function HowItWorksDialog() {
    const { t, set } = useAin();
    const close = () => set({ dialog: null });
    const link = "text-[11px] text-primary underline underline-offset-2";
    return (
        <Dialog label={t("congrats")} onDismiss={close} className="flex flex-col">
            <div className="overflow-y-auto p-2.5 text-[11px] leading-relaxed">
                <p className="mb-[5px] text-center text-[13px] font-bold">{t("congrats")}</p>
                <p>{t("howIntro")}</p>
                <a href="https://google.com/safesearch" target="_blank" rel="noreferrer" className={link}>
                    {t("tapLink")}
                </a>
                <img src={asset("img/ainan-salsabila/how-to-know.webp")} alt="Safe Search Image" draggable={false} className="my-[5px] w-full rounded-[5px] border border-secondary" />
                <p className="whitespace-pre-line">{t("howFailed")}</p>
                <span className={link}>{t("contactSupport")}</span>
                <p>{t("howOutro")}</p>
            </div>
            <div className="flex justify-end p-2.5">
                <PillBtn onClick={close}>{t("okay")}</PillBtn>
            </div>
        </Dialog>
    );
}

/** "من نحن" (mock: the app's button has no action): what the app is, with the onboarding's three points */
export function AboutDialog() {
    const { t, set } = useAin();
    const close = () => set({ dialog: null });
    const points: [IconType, StringKey, StringKey][] = [
        [MdDns, "ob1Title", "ob1Sub"],
        [MdApps, "ob2Title", "ob2Sub"],
        [MdShield, "ob3Title", "ob3Sub"],
    ];
    return (
        <Dialog label={t("whoWeAre")} onDismiss={close} className="rounded-[20px]!">
            <div className="flex flex-col items-center bg-gradient-to-b from-primary-container/30 to-transparent px-3 pt-4 pb-2 text-center">
                <img src={asset("img/ainan-salsabila/icon.webp")} alt="" draggable={false} className="ek-pop h-[54px] w-[54px] rounded-full object-cover shadow-md" />
                <p className="mt-2 text-[13px] font-bold">{t("whoWeAre")}</p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-on-surface-variant">{t("aboutText")}</p>
            </div>
            <ul className="grid gap-1.5 px-3 pb-2">
                {points.map(([Icon, title, sub], i) => (
                    <li key={title} className="ek-rise flex items-center gap-2 rounded-[12px] bg-surface-container-highest p-2" style={{ animationDelay: `${i * 80}ms` }}>
                        <span className="grid h-[28px] w-[28px] shrink-0 place-items-center rounded-full bg-primary text-on-primary">
                            <Icon size={15} />
                        </span>
                        <span className="min-w-0">
                            <span className="block text-[10.5px] font-semibold">{t(title)}</span>
                            <span className="block text-[9.5px] text-on-surface-variant">{t(sub)}</span>
                        </span>
                    </li>
                ))}
            </ul>
            <div className="flex justify-end px-3 pb-3">
                <PillBtn onClick={close}>{t("okay")}</PillBtn>
            </div>
        </Dialog>
    );
}

/** "خدمة العملاء" (mock: the app's item has no action): report a problem, check protection, or the support page */
export function CustomerServiceDialog() {
    const { t, set } = useAin();
    const row = "m3-state flex w-full items-center gap-2.5 rounded-[12px] bg-surface-container-highest p-2.5 text-start text-[11px] font-medium";
    const badge = "grid h-[28px] w-[28px] shrink-0 place-items-center rounded-full bg-primary text-on-primary";
    return (
        <Dialog label={t("customerService")} onDismiss={() => set({ dialog: null })} className="p-3">
            <div className="flex items-center gap-2">
                <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[12px] bg-primary text-on-primary">
                    <CustomerServiceIcon className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold">{t("customerService")}</p>
                    <p className="text-[10px] text-on-surface-variant">{t("serviceText")}</p>
                </div>
                <CloseBtn onClick={() => set({ dialog: null })} label={t("close")} />
            </div>
            <div className="mt-3 grid gap-1.5">
                <button type="button" className={row} onClick={() => set({ dialog: { kind: "report" } })}>
                    <span className={badge}>
                        <MdReportProblem size={15} />
                    </span>
                    <span className="flex-1">{t("reportTitle")}</span>
                    <MdArrowForward size={14} className="text-on-surface-variant rtl:-scale-x-100" />
                </button>
                <button type="button" className={row} onClick={() => set({ dialog: { kind: "how" } })}>
                    <span className={badge}>
                        <MdHelpOutline size={15} />
                    </span>
                    <span className="flex-1">{t("howToKnow")}</span>
                    <MdArrowForward size={14} className="text-on-surface-variant rtl:-scale-x-100" />
                </button>
                <a href={SUPPORT_CONTACT_URL} target="_blank" rel="noreferrer" className={row}>
                    <span className={badge}>
                        <MdLanguage size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block">{t("servicePage")}</span>
                        <span className="block text-[9px] font-normal text-on-surface-variant">{t("opensSite")}</span>
                    </span>
                    <ExternalLinkIcon className="h-[11px] w-[11px] text-on-surface-variant" />
                </a>
            </div>
        </Dialog>
    );
}

/* ---------- Bottom sheets ---------- */

/** SupportUsBottomSheet: amount, payment method and the expandable note */
export function SupportSheet() {
    const { t, set } = useAin();
    const [amount, setAmount] = useState("1");
    const [method, setMethod] = useState<StringKey | null>(null);
    const [menu, setMenu] = useState(false);
    const [open, setOpen] = useState(false);
    const close = () => set({ sheet: null });
    return (
        <Sheet label={t("supportUs")} onDismiss={close}>
            <div className="px-2.5 pb-4">
                <p className="text-[13px] font-bold">{t("supportUs")}</p>
                <p className="text-[10px] text-on-surface-variant">{t("supportText")}</p>
                <div className="mt-2.5 flex items-center gap-[5px]">
                    <TextField label={t("amount")} placeholder={t("amountPlaceholder")} value={amount} onChange={(x) => setAmount(x.replace(/\D/g, ""))} className="w-1/2" />
                    <div className="relative flex-1 p-[5px]">
                        <button type="button" onClick={() => setMenu(!menu)} className="m3-state flex h-[30px] w-full items-center px-2 text-[11px] text-primary">
                            <span className="flex-1 text-start">{method ? t(method) : t("paymentMethod")}</span>
                            <ChevronIcon className="h-4 w-4" />
                        </button>
                        {menu && (
                            <div className="ek-dialog absolute start-1 top-full z-10 w-[130px] rounded-[4px] bg-surface-container py-1 shadow-lg">
                                {(["vodafone", "visa"] as const).map((m) => (
                                    <button key={m} type="button" onClick={() => (setMethod(m), setMenu(false))} className="m3-state block w-full px-3 py-2 text-start text-[11px]">
                                        {t(m)}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                <FilledBtn className="mt-2.5" enabled={amount !== "" || method !== null} onClick={close} icon={<ExternalLinkIcon className="h-3 w-3" />}>
                    {t("supportDev")}
                </FilledBtn>
                <button type="button" onClick={() => setOpen(!open)} className="mt-2.5 block w-full text-start">
                    <span className="flex items-center px-2.5 py-2.5 text-[12px]">
                        <span className="flex-1">{t("supportUs")}</span>
                        <ChevronIcon down={open} className="h-4 w-4 text-on-surface-variant" />
                    </span>
                    {open && <span className="ek-fade-in block px-2.5 text-[11px]">{t("supportText")}</span>}
                </button>
            </div>
        </Sheet>
    );
}

/**
 * EnableProtectionBottomSheet: two steps, the second with a 5-second cooldown before "بدأ الحماية".
 * The mock names the steps, shows anti-deletion as a card and the cooldown as the button filling up.
 */
export function ProtectSheet() {
    const { state, t, set, startProtection } = useAin();
    const [step, setStep] = useState<1 | 2>(1);
    const [ready, setReady] = useState(false);
    const close = () => set({ sheet: null });

    useEffect(() => {
        if (step !== 2) return;
        setReady(false);
        const timer = setTimeout(() => setReady(true), 5000);
        return () => clearTimeout(timer);
    }, [step]);

    const steps: StringKey[] = ["stepOptions", "stepConfirm"];
    return (
        <Sheet label={t("enableProtection")} onDismiss={close}>
            <div className="px-3 pb-4">
                <div className="flex items-center gap-2">
                    <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[12px] bg-primary text-on-primary">
                        <AutoProtectIcon className="h-[18px] w-[18px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-bold leading-tight">{t(state.level === "high" ? "enableHigh" : "enableLow")}</p>
                        <p className="mt-0.5 font-mono text-[9px] text-on-surface-variant" dir="ltr">
                            DNS {DNS[state.level === "low" ? "low" : "high"][0]}
                        </p>
                    </div>
                </div>
                <ol className="mt-3 grid grid-cols-2 gap-1.5" aria-label={`${t("step")} ${step} ${t("of")} 2`}>
                    {steps.map((key, i) => (
                        <li key={key} className="min-w-0">
                            <span className={`block h-[4px] rounded-full transition-colors duration-300 ${i < step ? "bg-primary" : "bg-outline-variant"}`} />
                            <span className={`mt-1 block text-[9.5px] font-semibold ${i + 1 === step ? "text-primary" : "text-on-surface-variant"}`}>
                                {i + 1}. {t(key)}
                            </span>
                        </li>
                    ))}
                </ol>
                <div key={step} className={`mt-3 min-h-[118px] ${step === 2 ? "ain-page-next" : "ain-page-prev"}`}>
                    {step === 1 ? (
                        <>
                            <p className="text-[11px] font-semibold">{t("youCanAlso")}</p>
                            <button
                                type="button"
                                role="checkbox"
                                aria-checked={state.uninstall}
                                onClick={() => set({ uninstall: !state.uninstall })}
                                className={`m3-state mt-1.5 flex w-full items-start gap-2 rounded-[14px] border p-2.5 text-start transition-colors duration-200 ${state.uninstall ? "border-primary bg-primary-container/25" : "border-outline-variant"}`}
                            >
                                <span className={`grid h-[28px] w-[28px] shrink-0 place-items-center rounded-full transition-colors ${state.uninstall ? "bg-primary text-on-primary" : "bg-surface-container-highest text-on-surface-variant"}`}>
                                    <MdLock size={15} />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap items-center gap-1 text-[11.5px] font-bold">
                                        {t("antiDeletion")}
                                        <span className="rounded-full bg-primary/15 px-1.5 py-px text-[8.5px] font-semibold text-primary">{t("recommended")}</span>
                                    </span>
                                    <span className="mt-0.5 block text-[10px] leading-relaxed text-on-surface-variant">{t("antiDeletionText")}</span>
                                </span>
                                <span className={`mt-1 grid h-[15px] w-[15px] shrink-0 place-items-center rounded-[4px] border-[1.5px] border-primary transition-colors ${state.uninstall ? "bg-primary" : ""}`}>
                                    {state.uninstall && <MdCheck size={11} className="ek-pop text-on-primary" />}
                                </span>
                            </button>
                        </>
                    ) : (
                        <div className="rounded-[14px] bg-surface-container-high p-2.5">
                            <p className="flex items-center gap-1 text-[10px] font-semibold text-primary">
                                <MdWarningAmber size={14} /> {t("readFirst")}
                            </p>
                            <p className="mt-1 text-[11.5px] font-bold leading-relaxed">{t(state.uninstall ? "uninstallTitle" : "confirmNoAdminTitle")}</p>
                            <p className="mt-1 text-[10px] leading-relaxed text-on-surface-variant">{t(state.uninstall ? "uninstallText" : "confirmNoAdminText")}</p>
                        </div>
                    )}
                </div>
                <div className="mt-4 flex gap-2">
                    <button
                        type="button"
                        onClick={step === 2 ? () => setStep(1) : close}
                        className="m3-state flex h-[34px] shrink-0 items-center gap-1 rounded-full border border-outline px-3.5 text-[11px] font-medium text-primary"
                    >
                        {step === 2 && <MdArrowBack size={14} className="rtl:-scale-x-100" />}
                        {t(step === 2 ? "previous" : "undo")}
                    </button>
                    <button
                        type="button"
                        disabled={step === 2 && !ready}
                        onClick={step === 1 ? () => setStep(2) : startProtection}
                        className={`m3-state relative flex h-[34px] flex-1 items-center justify-center gap-1 overflow-hidden rounded-full text-[11px] font-semibold transition-colors duration-300 ${step === 2 && !ready ? "bg-on-surface/10 text-on-surface/55" : "bg-primary text-on-primary shadow-sm"}`}
                    >
                        {step === 2 && !ready && <span key="fill" className="ain-fill absolute inset-0 bg-primary/25" aria-hidden />}
                        <span className="relative flex items-center gap-1">
                            {step === 2 ? (
                                ready ? (
                                    <>
                                        <MdShield size={14} /> {t("startProtection")}
                                    </>
                                ) : (
                                    t("waitToRead")
                                )
                            ) : (
                                <>
                                    {t("next")} <MdArrowForward size={14} className="rtl:-scale-x-100" />
                                </>
                            )}
                        </span>
                    </button>
                </div>
            </div>
        </Sheet>
    );
}

/* ---------- Snackbar (no level picked) and Toast (results) ---------- */

export function Snack() {
    const { state, set } = useAin();
    const snack = state.snack;
    useEffect(() => {
        if (!snack) return;
        const timer = setTimeout(() => set({ snack: null }), snack.toast ? 2600 : 3200);
        return () => clearTimeout(timer);
    }, [snack, set]);
    if (!snack) return null;
    return snack.toast ? (
        <div key={snack.key} className="ek-fade-in pointer-events-none absolute inset-x-0 bottom-[12%] z-50 flex justify-center px-6" role="status">
            <span className="rounded-full bg-on-surface/85 px-3.5 py-2 text-center text-[11px] text-surface shadow-lg">{snack.text}</span>
        </div>
    ) : (
        <div key={snack.key} className="ek-rise absolute inset-x-2.5 bottom-2.5 z-20 mx-auto max-w-[340px] rounded-[4px] bg-inverse-surface px-3 py-2.5 text-[11px] text-inverse-on-surface shadow-lg" role="status">
            {snack.text}
        </div>
    );
}
