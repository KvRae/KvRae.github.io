import { type ReactNode, useState } from "react";
import { MdArrowBack, MdEmail, MdInfo, MdLocationOn, MdLock, MdPerson, MdPhone, MdPlace, MdVerifiedUser } from "react-icons/md";
import { asset } from "../../../utils/content.ts";
import { Btn, Field, IconBtn, ImagePicker, PasswordField, PlateIcon } from "./components.tsx";
import { S } from "./strings.ts";
import { useSlk } from "./state.ts";

const LOGO_WHITE = asset("img/slikoo/slikoo-white.webp");
const PATTERN = asset("img/slikoo/packgound.webp");
const EMAIL_RE = /^[a-zA-Z0-9._-]+@[a-z]+\.+[a-z]+$/;
const ic = 15;

/** Crimson splash: the app's food pattern drifting behind the white logo, a steaming plate, the tagline */
export function SplashScreen() {
    return (
        <div className="relative grid h-full place-items-center overflow-hidden bg-primary">
            <div className="slk-drift absolute inset-0 opacity-[0.13] mix-blend-luminosity" style={{ backgroundImage: `url(${PATTERN})`, backgroundSize: "180px" }} />
            <div className="absolute -bottom-24 -start-16 h-64 w-64 rounded-full bg-white/10" />
            <div className="absolute -end-20 -top-16 h-56 w-56 rounded-full bg-black/10" />
            <div className="relative flex flex-col items-center">
                <span className="slk-splash grid h-[86px] w-[86px] place-items-center rounded-full bg-white shadow-2xl">
                    <PlateIcon className="h-16 w-16" />
                </span>
                <img src={LOGO_WHITE} alt="Slikoo" className="slk-splash mt-5 w-[120px]" style={{ animationDelay: "250ms" }} />
                <p className="slk-splash mt-2 font-fraunces text-[12px] italic text-white/90" style={{ animationDelay: "500ms" }}>
                    {S.tagline}
                </p>
            </div>
        </div>
    );
}

/** Sign in: a full-bleed table photo fading into cream, the headline, then the form */
export function SignInScreen() {
    const { push, replace, request, toast, dialog } = useSlk();
    // The real app prefills its developer's account; the mock prefills a demo one
    const [email, setEmail] = useState("demo@slikoo.com");
    const [password, setPassword] = useState("12345678");
    const [error, setError] = useState(false);
    const login = () => {
        const valid = EMAIL_RE.test(email.trim()) && password !== "";
        setError(!valid);
        request(() => {
            if (!valid) return dialog({ title: S.formError, message: S.wrongCredentials, confirm: S.ok });
            toast(S.welcome);
            replace({ name: "main" });
        });
    };
    return (
        // On tablets (landscape) the photo and the form sit side by side, so the form isn't pushed below the fold
        <div className="h-full overflow-y-auto bg-surface expanded:flex expanded:overflow-hidden">
            <div className="relative h-[250px] overflow-hidden medium:h-[270px] expanded:h-full expanded:w-[46%] expanded:shrink-0">
                <img src={asset("img/slikoo/login.webp")} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover" />
                {/* Dark wash under the white text, so it stays readable over any part of the photo */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-primary/75 to-[#8a0026]" />
                <img src={LOGO_WHITE} alt="Slikoo" className="ek-fade-in absolute start-4 top-3 w-[70px]" />
                <div className="absolute inset-x-4 bottom-8 text-white expanded:end-9">
                    <h1 className="ek-rise font-fraunces text-[27px] font-semibold leading-none [text-shadow:0_2px_10px_rgba(0,0,0,0.35)]">{S.heroTitle}</h1>
                    <p className="ek-rise mt-2 max-w-[300px] text-[11px] font-medium leading-snug text-white/95 [text-shadow:0_1px_6px_rgba(0,0,0,0.4)]" style={{ animationDelay: "80ms" }}>
                        {S.heroText}
                    </p>
                </div>
            </div>
            <div className="ek-sheet relative -mt-5 rounded-t-[26px] bg-surface expanded:-ms-5 expanded:mt-0 expanded:flex expanded:min-w-0 expanded:flex-1 expanded:flex-col expanded:overflow-y-auto expanded:rounded-e-none expanded:rounded-s-[26px]">
            <div className="mx-auto flex w-full max-w-[360px] flex-col gap-3 px-4 pb-6 pt-5 expanded:my-auto">
                <Field label={S.email} value={email} onChange={setEmail} type="email" icon={<MdEmail size={ic} />} error={error} errorText={S.emailError} />
                <PasswordField label={S.password} placeholder={S.passwordPlaceholder} value={password} onChange={setPassword} error={error} errorText={S.passwordError} />
                <button type="button" onClick={() => push({ name: "forgot" })} className="-mt-1 self-end text-[10.5px] font-semibold text-primary">
                    {S.forgotPassword}
                </button>
                <Btn full onClick={login}>
                    {S.connect}
                </Btn>
                <p className="text-center text-[10.5px] text-on-surface-variant">
                    {S.noAccount}{" "}
                    <button type="button" onClick={() => push({ name: "signup" })} className="font-semibold text-primary">
                        {S.signUp}
                    </button>
                </p>
                <p className="rounded-[12px] bg-tertiary-container px-3 py-2 text-center text-[9.5px] text-on-tertiary-container">{S.demoHint}</p>
            </div>
            </div>
        </div>
    );
}

/** Segmented progress: one bar per step */
function Progress({ steps, current }: { steps: number; current: number }) {
    return (
        <div className="flex gap-1" role="progressbar" aria-valuemin={1} aria-valuemax={steps} aria-valuenow={current + 1}>
            {Array.from({ length: steps }, (_, i) => (
                <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-surface-container-high">
                    <span className="block h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: i <= current ? "100%" : "0%" }} />
                </span>
            ))}
        </div>
    );
}

/** Header for multi-step flows: back, title, "Step n of m", the progress */
function FlowHeader({ title, steps, current, onBack }: { title: string; steps: number; current: number; onBack: () => void }) {
    return (
        <div className="shrink-0 px-4 pb-3 pt-1.5">
            <div className="flex items-center gap-2.5">
                <IconBtn label={S.back} onClick={onBack}>
                    <MdArrowBack size={16} />
                </IconBtn>
                <div className="min-w-0 flex-1">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-primary">{S.stepOf(current + 1, steps)}</p>
                    <h1 className="truncate font-fraunces text-[17px] font-semibold leading-tight">{title}</h1>
                </div>
            </div>
            <div className="mt-3">
                <Progress steps={steps} current={current} />
            </div>
        </div>
    );
}

function StepIntro({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
    return (
        <div className="mb-4 flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-primary-container text-primary">{icon}</span>
            <div>
                <h2 className="font-fraunces text-[15px] font-semibold leading-tight">{title}</h2>
                <p className="mt-0.5 text-[10px] leading-snug text-on-surface-variant">{text}</p>
            </div>
        </div>
    );
}

interface SignUpData {
    nom: string;
    prenom: string;
    email: string;
    password: string;
    confirm: string;
    phone: string;
    postal: string;
    address: string;
    description: string;
    cid: string | null;
    avatar: string | null;
}

/** SignUpViewModel's checks, with its hardcoded messages */
function validateFirst(d: SignUpData) {
    return {
        prenom: !d.prenom ? S.errPrenomEmpty : d.prenom.length < 2 ? S.errPrenomShort : "",
        nom: !d.nom ? S.errNomEmpty : d.nom.length < 2 ? S.errNomShort : "",
        email: !EMAIL_RE.test(d.email) ? S.errEmailInvalid : d.email.length < 3 ? S.errEmailEmpty : "",
        password: !d.password ? S.errPasswordEmpty : d.password.length < 4 ? S.errPasswordShort : "",
        confirm: !d.confirm || d.confirm !== d.password ? S.errConfirm : "",
    };
}
function validateSecond(d: SignUpData) {
    const postal = !d.postal ? S.errPostalEmpty : d.postal.length < 4 ? S.errPostalShort : d.postal.length > 10 ? S.errPostalLong : "";
    return {
        phone: !d.phone ? S.errPhoneEmpty : d.phone.length < 8 ? S.errPhoneShort : d.phone.length > 20 ? S.errPhoneLong : /\D/.test(d.phone) ? S.errPhoneBad : "",
        postal,
    };
}

/** Sign up in four steps (the app's: you, address, identity card, photo), with a progress bar */
export function SignUpScreen() {
    const { back, replace, request, toast } = useSlk();
    const [step, setStep] = useState(0);
    const [dir, setDir] = useState<"next" | "prev">("next");
    const [d, setD] = useState<SignUpData>({ nom: "", prenom: "", email: "", password: "", confirm: "", phone: "", postal: "", address: "", description: "", cid: null, avatar: null });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [tried, setTried] = useState(false);
    const field = (k: keyof SignUpData) => ({ value: (d[k] as string) ?? "", onChange: (v: string) => setD({ ...d, [k]: v }), error: tried && !!errors[k], errorText: errors[k] });
    const go = (to: number) => {
        setDir(to > step ? "next" : "prev");
        setTried(false);
        setStep(to);
    };
    const next = () => {
        const e = step === 0 ? validateFirst(d) : step === 1 ? validateSecond(d) : {};
        setErrors(e);
        setTried(true);
        if (Object.values(e).some(Boolean)) return;
        if (step === 2 && !d.cid) return;
        if (step < 3) return go(step + 1);
        request(() => {
            // The app always goes back to sign in with this toast
            toast(S.registerSuccess);
            replace({ name: "signin" });
        });
    };
    const icons = [<MdPerson size={20} />, <MdLocationOn size={20} />, <MdVerifiedUser size={19} />, <MdPerson size={20} />];
    return (
        <div className="flex h-full flex-col bg-surface">
            <FlowHeader title={S.signUpTitle} steps={4} current={step} onBack={step ? () => go(step - 1) : back} />
            <div className="min-h-0 flex-1 overflow-y-auto px-4">
                <div key={step} className={`mx-auto flex max-w-[360px] flex-col gap-3 pb-4 ${dir === "next" ? "ek-slide-left" : "ek-slide-right"}`}>
                    <StepIntro icon={icons[step]} title={S.signUpSteps[step]} text={S.signUpHints[step]} />
                    {step === 0 && (
                        <>
                            <div className="grid grid-cols-2 gap-2">
                                <Field label={S.name} {...field("prenom")} />
                                <Field label={S.familyName} {...field("nom")} />
                            </div>
                            <Field label={S.email} type="email" icon={<MdEmail size={ic} />} {...field("email")} />
                            <PasswordField label={S.password} {...field("password")} />
                            <PasswordField label={S.confirmPassword} {...field("confirm")} />
                        </>
                    )}
                    {step === 1 && (
                        <>
                            <Field label={S.phoneNumber} type="tel" icon={<MdPhone size={ic} />} {...field("phone")} />
                            <div className="grid grid-cols-[2fr_3fr] gap-2">
                                <Field label={S.postalCode} type="number" {...field("postal")} />
                                <Field label={S.postalAddress} icon={<MdPlace size={ic} />} value={d.address} onChange={(address) => setD({ ...d, address })} />
                            </div>
                            <Field label={S.profileDescription} multiline icon={<MdInfo size={ic} />} value={d.description} onChange={(description) => setD({ ...d, description })} />
                        </>
                    )}
                    {step === 2 && (
                        <>
                            <ImagePicker label={S.cidPick} value={d.cid} onChange={(cid) => setD({ ...d, cid })} />
                            {tried && !d.cid && <p className="text-center text-[9.5px] font-medium text-error">{S.cidHint}</p>}
                        </>
                    )}
                    {step === 3 && (
                        <div className="flex justify-center py-2">
                            <ImagePicker round label={S.photoPick} value={d.avatar} onChange={(avatar) => setD({ ...d, avatar })} />
                        </div>
                    )}
                </div>
            </div>
            <div className="mx-auto w-full max-w-[392px] shrink-0 px-4 pb-3 pt-2">
                <Btn full onClick={next}>
                    {step === 3 ? S.finish : S.next}
                </Btn>
            </div>
        </div>
    );
}

/** Forgot password: email → code → new password */
export function ForgotPasswordScreen() {
    const { back, replace, request, toast } = useSlk();
    const [step, setStep] = useState(0);
    const [email, setEmail] = useState("");
    const [code, setCode] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");

    const submit = () => {
        if (step === 0) {
            if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(email ? S.emailInvalid : S.emailIsEmpty);
            setError("");
            return request(() => (setStep(1), toast(S.emailSent)));
        }
        if (step === 1) {
            if (code.length !== 6) return setError(code ? S.codeInvalid : S.codeEmpty);
            setError("");
            return request(() => (setStep(2), toast(S.codeVerified)));
        }
        if (!password || password !== confirm) return setError(S.passwordIsEmpty);
        setError("");
        request(() => {
            toast(S.passwordChanged);
            replace({ name: "signin" });
        });
    };
    const icons = [<MdEmail size={20} />, <MdInfo size={20} />, <MdLock size={20} />];
    const texts = [S.enterEmail, S.enterCode, S.resetPassword];
    return (
        <div className="flex h-full flex-col bg-surface">
            <FlowHeader title={S.forgotTitle} steps={3} current={step} onBack={step ? () => setStep(step - 1) : back} />
            <div key={step} className="ek-slide-left mx-auto flex w-full max-w-[392px] min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4">
                <StepIntro icon={icons[step]} title={S.forgotSteps[step]} text={texts[step]} />
                {step === 0 && <Field label={S.email} value={email} onChange={setEmail} type="email" icon={<MdEmail size={ic} />} error={!!error} errorText={error} />}
                {step === 1 && (
                    <>
                        <Field label={S.code} value={code} onChange={(v) => setCode(v.slice(0, 6))} placeholder="••••••" error={!!error} errorText={error} />
                        <p className="text-[9px] text-on-surface-variant">{S.codeHint}</p>
                    </>
                )}
                {step === 2 && (
                    <>
                        <PasswordField label={S.password} value={password} onChange={setPassword} error={!!error} />
                        <PasswordField label={S.confirmPassword2} value={confirm} onChange={setConfirm} error={!!error} errorText={error} />
                    </>
                )}
                <Btn full className="mt-1" onClick={submit}>
                    {step === 0 ? S.sendEmail : step === 1 ? S.verify : S.savePassword}
                </Btn>
            </div>
        </div>
    );
}
