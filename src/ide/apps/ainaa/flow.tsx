import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { MdApps, MdArrowBack, MdArrowForward, MdCheck, MdDns, MdEmail, MdLock, MdMarkEmailRead, MdPowerSettingsNew, MdSend, MdShield, MdVisibility } from "react-icons/md";
import { FilledBtn, Sheet } from "./components.tsx";
import { AutoProtectIcon } from "./icons.tsx";
import { LangButton } from "./screens.tsx";
import { DNS, useAin } from "./state.ts";
import type { StringKey } from "./strings.ts";

/*
 * Screens the real app doesn't have, added so a visitor understands it: an onboarding that says what the app
 * does, a walkthrough of what happens when protection starts, and turning it off with a code from customer service.
 */

/** Floating label around an onboarding illustration */
function Chip({ children, className, delay = 0 }: { children: ReactNode; className: string; delay?: number }) {
    return (
        <span className={`ek-float absolute flex items-center gap-1 rounded-full bg-surface px-2 py-1 text-[9px] font-semibold text-on-surface shadow-md ${className}`} style={{ animationDelay: `${delay}s` }}>
            {children}
        </span>
    );
}

function Illustration({ step }: { step: number }) {
    const { t } = useAin();
    const Icon = [MdDns, MdApps, MdShield][step] ?? MdShield;
    return (
        <div className="ek-bob relative mx-auto mt-5 grid h-[150px] w-[150px] shrink-0 place-items-center expanded:mx-0 expanded:mt-0">
            <span className="absolute inset-2 rounded-full bg-primary-container/40" />
            <span className="absolute inset-8 rounded-full bg-primary/15" />
            <Icon size={56} className="relative text-primary" />
            {step === 0 && (
                <>
                    <Chip className="-start-2 top-6">
                        <MdCheck className="text-primary" /> {t("levelLow")}
                    </Chip>
                    <Chip className="-end-3 top-14" delay={0.5}>
                        <MdCheck className="text-primary" /> {t("levelHigh")}
                    </Chip>
                    <Chip className="start-6 -bottom-1 font-mono" delay={1}>
                        DNS
                    </Chip>
                </>
            )}
            {step === 1 && (
                <>
                    <span className="absolute end-7 top-9 grid h-6 w-6 place-items-center rounded-full bg-primary text-on-primary shadow-md">
                        <MdLock size={14} />
                    </span>
                    <Chip className="-start-3 top-16" delay={0.4}>
                        <MdLock className="text-primary" /> {t("blocked")}
                    </Chip>
                </>
            )}
            {step === 2 && (
                <>
                    <Chip className="-end-4 top-5">
                        <MdVisibility className="text-primary" /> {t("runWatcher")}
                    </Chip>
                    <Chip className="-start-4 bottom-4" delay={0.6}>
                        <MdLock className="text-primary" /> {t("runAntiDeletion")}
                    </Chip>
                </>
            )}
        </div>
    );
}

const PAGES: { title: StringKey; sub: StringKey; text?: StringKey }[] = [
    { title: "ob1Title", sub: "ob1Sub", text: "ob1Text" },
    { title: "ob2Title", sub: "ob2Sub", text: "ob2Text" },
    { title: "ob3Title", sub: "ob3Sub", text: "ob3Text" },
    { title: "ob4Title", sub: "ob4Sub" },
];

export function OnboardingScreen() {
    const { t, set } = useAin();
    const [step, setStep] = useState(0);
    const [dir, setDir] = useState<1 | -1>(1);
    const go = (next: number) => {
        setDir(next > step ? 1 : -1);
        setStep(next);
    };
    const finish = () => set({ screen: "enable", dialog: { kind: "first" } });
    const page = PAGES[step];
    const last = step === PAGES.length - 1;
    const circle = "m3-state grid h-[34px] w-[34px] place-items-center rounded-full bg-primary/10 text-primary";

    return (
        <div className="relative flex h-full flex-col overflow-hidden bg-surface">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-primary/10 to-transparent" />
            <div className="relative flex items-center justify-between px-2.5 pt-2">
                <LangButton />
                {!last && (
                    <button type="button" onClick={finish} className="m3-state rounded-full px-3 py-1 text-[11px] font-medium text-on-surface-variant">
                        {t("skip")}
                    </button>
                )}
            </div>
            <div
                key={step}
                className={`relative flex-1 overflow-y-auto px-4 pb-4 text-center medium:px-[calc(50%-170px)] expanded:flex expanded:items-center expanded:gap-6 expanded:px-10 expanded:text-start ${dir === 1 ? "ain-page-next" : "ain-page-prev"}`}
            >
                {last ? (
                    <div className="mx-auto mt-5 grid h-[150px] w-[150px] shrink-0 place-items-center expanded:mx-0 expanded:mt-0">
                        <AutoProtectIcon className="ek-pop h-[72px] w-[72px] text-primary" />
                    </div>
                ) : (
                    <Illustration step={step} />
                )}
                <div className="min-w-0">
                    <h2 className="mt-4 px-2 text-[18px] font-bold leading-snug text-on-surface expanded:mt-0 expanded:px-0">{t(page.title)}</h2>
                    <p className="mt-1.5 text-[12px] font-semibold text-primary">{t(page.sub)}</p>
                    {page.text && <p className="mt-2 px-2 text-[11.5px] leading-relaxed text-on-surface-variant expanded:px-0">{t(page.text)}</p>}
                    {last && (
                        <ol className="mx-auto mt-3 grid max-w-[260px] gap-2 text-start expanded:mx-0">
                            {(["ob4Step1", "ob4Step2", "ob4Step3"] as const).map((k, i) => (
                                <li key={k} className="ek-rise flex items-center gap-2 rounded-[8px] bg-secondary px-2.5 py-2 text-[11px] text-on-secondary-container" style={{ animationDelay: `${i * 120}ms` }}>
                                    <span className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-primary text-[10px] font-bold text-on-primary">{i + 1}</span>
                                    {t(k)}
                                </li>
                            ))}
                        </ol>
                    )}
                </div>
            </div>
            <div className="relative px-4 pb-4 medium:px-[calc(50%-170px)]">
                <div className="mb-4 flex gap-1">
                    {PAGES.map((_, i) => (
                        <span key={i} className={`h-[3px] flex-1 rounded-sm transition-colors duration-300 ${i <= step ? "bg-primary" : "bg-outline-variant"}`} />
                    ))}
                </div>
                {last ? (
                    <FilledBtn onClick={finish}>{t("getStarted")}</FilledBtn>
                ) : (
                    <div className="flex items-center justify-between">
                        {step > 0 ? (
                            <button type="button" onClick={() => go(step - 1)} className={circle} aria-label={t("back")}>
                                <MdArrowBack size={17} className="rtl:-scale-x-100" />
                            </button>
                        ) : (
                            <span className="h-[34px] w-[34px]" />
                        )}
                        <button type="button" onClick={() => go(step + 1)} className={circle} aria-label={t("next")}>
                            <MdArrowForward size={17} className="rtl:-scale-x-100" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

/**
 * What AppViewModel.activateProtection() does, step by step, with the app's own waits
 * (1.5 s after each service, 1 s before checking), shortened a little.
 */
export function ActivatingScreen() {
    const { state, t, finishActivation } = useAin();
    const level = state.level === "none" ? "high" : state.level;
    const steps: { title: StringKey; detail: string; ms: number }[] = [
        { title: "actSave", detail: t(level === "high" ? "actSaveHigh" : "actSaveLow"), ms: 700 },
        { title: "actAccessibility", detail: t("actAccessibilityDetail"), ms: 1300 },
        { title: "actVpn", detail: `${t("actVpnDetail")} ${DNS[level].join(", ")}`, ms: 1300 },
        { title: "actCheck", detail: t("actCheckDetail"), ms: 900 },
        { title: "actWatchdog", detail: t("actWatchdogDetail"), ms: 700 },
    ];
    const [done, setDone] = useState(0);

    useEffect(() => {
        if (done > steps.length) return;
        const timer = setTimeout(() => (done === steps.length ? finishActivation() : setDone(done + 1)), done === steps.length ? 700 : steps[done].ms);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- the steps are fixed for this run
    }, [done, finishActivation]);

    const allDone = done >= steps.length;
    return (
        <div className="flex h-full flex-col overflow-y-auto px-4 py-5 medium:px-[calc(50%-180px)]">
            <div className="relative mx-auto grid h-[80px] w-[80px] place-items-center">
                {!allDone && <span className="absolute inset-0 animate-ping rounded-full bg-primary/15" />}
                <span className="absolute inset-2 rounded-full bg-primary-container/50" />
                <AutoProtectIcon className={`relative h-10 w-10 text-primary ${allDone ? "ek-pop" : ""}`} />
            </div>
            <h1 className="mt-3 text-center text-[15px] font-bold">{allDone ? t("activatedToast") : t("activating")}</h1>
            <p className="mt-1 text-center text-[10.5px] text-on-surface-variant">{t("activatingSub")}</p>
            <ol className="mt-4 grid gap-1.5" aria-live="polite">
                {steps.map((s, i) => {
                    const status = i < done ? "done" : i === done ? "running" : "waiting";
                    return (
                        <li key={s.title} className={`flex gap-2 rounded-[8px] p-2 transition-colors duration-300 ${status === "running" ? "bg-secondary" : ""} ${status === "waiting" ? "opacity-45" : ""}`}>
                            <span className="mt-[1px] grid h-[16px] w-[16px] shrink-0 place-items-center">
                                {status === "done" ? (
                                    <span className="ek-pop grid h-[16px] w-[16px] place-items-center rounded-full bg-primary text-on-primary">
                                        <MdCheck size={11} />
                                    </span>
                                ) : status === "running" ? (
                                    <span className="h-[14px] w-[14px] animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
                                ) : (
                                    <span className="h-[12px] w-[12px] rounded-full border border-outline-variant" />
                                )}
                            </span>
                            <span className="min-w-0">
                                <span className="block text-[11px] font-semibold">{t(s.title)}</span>
                                <span dir="auto" className="block text-[9.5px] leading-relaxed text-on-surface-variant">
                                    {s.detail}
                                </span>
                            </span>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}

/** A made-up device ID and code for this run: the mock only pretends to reach customer service */
const randomDigits = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");
const randomId = () => `AIN-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

/**
 * Turning protection off (mock addition). There is no switch: you email customer service, they verify the
 * request and reply with a one-time code, and only that code turns protection off. Nothing is sent from the
 * mock; the reply arrives a few seconds later as a notification that can fill the code in.
 */
export function TurnOffSheet() {
    const { t, set, turnOffProtection } = useAin();
    const [step, setStep] = useState<"intro" | "email" | "code">("intro");
    const [code, setCode] = useState("");
    const [reply, setReply] = useState(false);
    const [wrong, setWrong] = useState(0);
    const deviceId = useMemo(randomId, []);
    const [secret, setSecret] = useState(() => randomDigits(6));
    const input = useRef<HTMLInputElement>(null);
    const close = () => set({ sheet: null });

    // Customer service "answers" a few seconds after the email is sent
    useEffect(() => {
        if (step !== "code") return;
        setReply(false);
        const timer = setTimeout(() => setReply(true), 2800);
        return () => clearTimeout(timer);
    }, [step, secret]);

    const send = () => {
        setCode("");
        setStep("code");
        setTimeout(() => input.current?.focus(), 400);
    };
    const resend = () => {
        setSecret(randomDigits(6));
        send();
    };
    const verify = () => {
        if (code === secret) turnOffProtection();
        else setWrong((w) => w + 1);
    };
    const steps: StringKey[] = ["turnOffStep1", "turnOffStep2", "turnOffStep3"];
    const current = step === "intro" ? -1 : step === "email" ? 0 : reply ? 2 : 1;

    return (
        <>
            <Sheet label={t("turnOff")} onDismiss={close}>
                <div className="px-3 pb-4">
                    <div className="flex items-center gap-2">
                        <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[12px] bg-primary text-on-primary">
                            <MdPowerSettingsNew size={18} />
                        </span>
                        <p className="flex-1 text-[13px] font-bold">{step === "code" ? t("emailSent") : t("turnOffTitle")}</p>
                    </div>

                    <div key={step} className="ain-page-next mt-3">
                        {step === "intro" && (
                            <>
                                <p className="text-[10.5px] leading-relaxed text-on-surface-variant">{t("turnOffText")}</p>
                                <ol className="mt-2.5 grid gap-1.5 expanded:grid-cols-3">
                                    {steps.map((k, i) => (
                                        <li
                                            key={k}
                                            className="ek-rise flex items-center gap-2 rounded-[12px] bg-surface-container-high px-2.5 py-2 text-[10.5px]"
                                            style={{ animationDelay: `${i * 90}ms` }}
                                        >
                                            <span className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-primary text-[9.5px] font-bold text-on-primary">{i + 1}</span>
                                            {t(k)}
                                        </li>
                                    ))}
                                </ol>
                                <button
                                    type="button"
                                    onClick={() => setStep("email")}
                                    className="m3-state mt-4 flex h-[34px] w-full items-center justify-center gap-1.5 rounded-full bg-primary text-[11.5px] font-semibold text-on-primary shadow-sm"
                                >
                                    <MdEmail size={15} /> {t("emailSupport")}
                                </button>
                                <button type="button" onClick={close} className="m3-state mt-1 h-[30px] w-full rounded-full text-[11px] font-medium text-primary">
                                    {t("keepProtection")}
                                </button>
                            </>
                        )}

                        {step === "email" && (
                            <>
                                <div className="overflow-hidden rounded-[14px] border border-outline-variant bg-surface">
                                    <p className="bg-surface-container-high px-2.5 py-1.5 text-[10px] font-semibold">{t("newEmail")}</p>
                                    <dl className="divide-y divide-outline-variant/60 text-[10px]">
                                        <div className="flex gap-2 px-2.5 py-1.5">
                                            <dt className="w-[52px] shrink-0 text-on-surface-variant">{t("to")}</dt>
                                            <dd className="font-semibold">{t("customerService")}</dd>
                                        </div>
                                        <div className="flex gap-2 px-2.5 py-1.5">
                                            <dt className="w-[52px] shrink-0 text-on-surface-variant">{t("subject")}</dt>
                                            <dd className="font-semibold">{t("mailSubject")}</dd>
                                        </div>
                                    </dl>
                                    <div className="border-t border-outline-variant/60 px-2.5 py-2 text-[10px] leading-relaxed">
                                        <p>{t("mailBody")}</p>
                                        <p className="mt-1.5 text-on-surface-variant">
                                            {t("deviceId")}:{" "}
                                            <span dir="ltr" className="font-mono font-semibold text-on-surface">
                                                {deviceId}
                                            </span>
                                        </p>
                                    </div>
                                </div>
                                <p className="mt-2 text-center text-[9px] text-on-surface-variant">{t("demoNoSend")}</p>
                                <div className="mt-3 flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setStep("intro")}
                                        className="m3-state flex h-[34px] shrink-0 items-center gap-1 rounded-full border border-outline px-3.5 text-[11px] font-medium text-primary"
                                    >
                                        <MdArrowBack size={14} className="rtl:-scale-x-100" /> {t("previous")}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={send}
                                        className="m3-state flex h-[34px] flex-1 items-center justify-center gap-1.5 rounded-full bg-primary text-[11.5px] font-semibold text-on-primary shadow-sm"
                                    >
                                        <MdSend size={14} className="rtl:-scale-x-100" /> {t("sendEmail")}
                                    </button>
                                </div>
                            </>
                        )}

                        {step === "code" && (
                            <>
                                <ol className="flex items-center gap-1" aria-hidden>
                                    {steps.map((k, i) => (
                                        <li key={k} className={`h-[4px] flex-1 rounded-full transition-colors duration-500 ${i <= current ? "bg-primary" : "bg-outline-variant"}`} />
                                    ))}
                                </ol>
                                <p className="mt-2 text-[10.5px] leading-relaxed text-on-surface-variant">{t("enterCode")}</p>
                                <label key={wrong} className={`relative mt-2.5 block ${wrong ? "ain-shake" : ""}`}>
                                    <span className="sr-only">{t("codeLabel")}</span>
                                    <input
                                        ref={input}
                                        value={code}
                                        onChange={(e) => {
                                            setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                                            setWrong(0);
                                        }}
                                        onKeyDown={(e) => e.key === "Enter" && code.length === 6 && verify()}
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        maxLength={6}
                                        dir="ltr"
                                        className="peer absolute inset-0 z-10 w-full cursor-text opacity-0"
                                    />
                                    <span dir="ltr" className="flex justify-center gap-1.5">
                                        {Array.from({ length: 6 }, (_, i) => {
                                            const filled = i < code.length;
                                            const focus = i === Math.min(code.length, 5);
                                            return (
                                                <span
                                                    key={i}
                                                    className={`grid h-[36px] w-[30px] place-items-center rounded-[10px] border-[1.5px] font-mono text-[15px] font-bold transition-colors ${
                                                        wrong
                                                            ? "border-error text-error"
                                                            : filled
                                                              ? "border-primary bg-primary-container/20"
                                                              : focus
                                                                ? "border-outline-variant peer-focus:border-primary"
                                                                : "border-outline-variant"
                                                    } ${i === 3 ? "ms-1.5" : ""}`}
                                                >
                                                    {filled && <span className="ek-pop">{code[i]}</span>}
                                                </span>
                                            );
                                        })}
                                    </span>
                                </label>
                                <p className={`mt-2 min-h-[14px] text-center text-[9.5px] ${wrong ? "text-error" : "text-on-surface-variant"}`} aria-live="polite">
                                    {wrong ? (
                                        t("wrongCode")
                                    ) : reply ? (
                                        ""
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5">
                                            <span className="h-[10px] w-[10px] animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
                                            {t("waitingReply")}
                                        </span>
                                    )}
                                </p>
                                <button
                                    type="button"
                                    disabled={code.length < 6}
                                    onClick={verify}
                                    className="m3-state mt-2 flex h-[34px] w-full items-center justify-center gap-1.5 rounded-full bg-primary text-[11.5px] font-semibold text-on-primary shadow-sm transition-colors disabled:bg-on-surface/10 disabled:text-on-surface/45 disabled:shadow-none"
                                >
                                    <MdPowerSettingsNew size={14} /> {t("confirmTurnOff")}
                                </button>
                                <div className="mt-1 flex gap-1">
                                    <button type="button" onClick={close} className="m3-state h-[30px] flex-1 rounded-full text-[11px] font-medium text-primary">
                                        {t("keepProtection")}
                                    </button>
                                    <button type="button" onClick={resend} className="m3-state h-[30px] flex-1 rounded-full text-[11px] font-medium text-on-surface-variant">
                                        {t("resend")}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </Sheet>
            {step === "code" && reply && (
                <button
                    type="button"
                    onClick={() => {
                        setCode(secret);
                        setWrong(0);
                    }}
                    className="ain-banner m3-state absolute inset-x-2 top-2 z-40 mx-auto max-w-[400px] flex items-center gap-2 rounded-[14px] bg-inverse-surface p-2 text-start text-inverse-on-surface shadow-xl"
                >
                    <span className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-primary text-on-primary">
                        <MdMarkEmailRead size={14} />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block text-[9px] opacity-80">{t("replyFrom")}</span>
                        <span className="block text-[10.5px] font-semibold">
                            {t("yourCode")}{" "}
                            <span dir="ltr" className="font-mono tracking-[0.18em]">
                                {secret.slice(0, 3)} {secret.slice(3)}
                            </span>
                        </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-primary/20 px-2 py-0.5 text-[9px] font-semibold">{t("tapToFill")}</span>
                </button>
            )}
        </>
    );
}
