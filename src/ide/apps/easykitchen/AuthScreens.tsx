import { useEffect, useState } from "react";
import { MdAccountCircle, MdArrowBack, MdArrowForward, MdCheckCircle, MdEmail, MdLock, MdLogin } from "react-icons/md";
import { asset } from "../../../utils/content.ts";
import { FormButton, TextField, ThemeToggle } from "./components.tsx";
import { ChefHatFilled, Ingredients, RestaurantFilled } from "./icons.tsx";
import { useEk } from "./state.ts";

/** logo_dark (dark lettering) on the light theme, logo_light (white lettering) on the dark theme */
function Logo({ className = "" }: { className?: string }) {
    const { dark } = useEk();
    return <img src={asset(dark ? "img/easy-kitchen/logo-light-text.png" : "img/easy-kitchen/logo-dark-text.png")} alt="Easy Kitchen" draggable={false} className={`object-contain ${className}`} />;
}

/** SplashScreen: primary → tertiary gradient, white logo scaling in; moves on after 3 s */
export function SplashScreen() {
    const { state, replace } = useEk();
    useEffect(() => {
        const id = setTimeout(() => replace({ name: state.loggedIn ? "main" : state.onboarded ? "login" : "onboarding" }), 3000);
        return () => clearTimeout(id);
    }, [replace, state.loggedIn, state.onboarded]);
    return (
        <div className="grid h-full place-items-center bg-gradient-to-b from-primary to-tertiary">
            <img src={asset("img/easy-kitchen/logo-light-text.png")} alt="Easy Kitchen" draggable={false} className="ek-splash-logo w-[130px]" />
        </div>
    );
}

const STEPS = [
    { title: "Welcome to Easy Kitchen", subtitle: "Your Personal Culinary Companion", text: "Discover delicious recipes and unleash your culinary creativity with our comprehensive meal collection", icon: RestaurantFilled, emoji: ["🍝", "🥗", "🍰"] },
    { title: "Smart Cooking Guide", subtitle: "AI Chef at Your Service", text: "Let our AI chef assistant guide you step-by-step through every recipe with detailed instructions and helpful tips", icon: ChefHatFilled, emoji: ["🍳", "⏱️", "💬"] },
    { title: "Create with What You Have", subtitle: "Smart Ingredient Discovery", text: "Select ingredients from your pantry and discover amazing recipes you can cook right now", icon: Ingredients, emoji: ["🧅", "🥕", "🧀"] },
];

/** OnboardingScreen: three steps that slide horizontally, step bars, back/skip/next, then Get Started */
export function OnboardingScreen() {
    const { replace, update } = useEk();
    const [step, setStep] = useState(0);
    const [dir, setDir] = useState<1 | -1>(1);
    const go = (next: number) => {
        setDir(next > step ? 1 : -1);
        setStep(next);
    };
    const finish = () => {
        update((s) => ({ ...s, onboarded: true }));
        replace({ name: "login" });
    };
    const s = STEPS[step];
    const Icon = s.icon;
    const circle = "m3-state grid h-[34px] w-[34px] place-items-center rounded-full bg-primary/10 text-primary";

    return (
        <div className="relative flex h-full flex-col overflow-hidden bg-surface">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-primary/10 to-transparent" />
            <div key={step} className={`phone-scroll relative flex-1 overflow-y-auto px-4 pb-4 text-center medium:px-[calc(50%-170px)] expanded:flex expanded:items-center expanded:gap-6 expanded:px-10 expanded:text-left ${dir === 1 ? "ek-slide-left" : "ek-slide-right"}`}>
                {/* The app plays a Lottie animation here */}
                <div className="ek-bob relative mx-auto mt-6 grid h-[170px] w-[170px] shrink-0 place-items-center expanded:mx-0 expanded:mt-0">
                    <span className="absolute inset-3 rounded-full bg-primary-container/70" />
                    <span className="absolute inset-9 rounded-full bg-primary/15" />
                    <Icon size={64} className="relative text-primary" />
                    {s.emoji.map((e, i) => (
                        <span key={e} className="ek-float absolute text-[24px]" style={{ left: ["4%", "72%", "62%"][i], top: ["58%", "8%", "70%"][i], animationDelay: `${i * 0.5}s` }}>
                            {e}
                        </span>
                    ))}
                </div>
                <div className="min-w-0">
                    <h2 className="mt-4 px-2 text-[21px] font-bold leading-[27px] text-on-surface expanded:mt-0 expanded:px-0">{s.title}</h2>
                    <p className="mt-2 text-[12.5px] font-semibold text-primary">{s.subtitle}</p>
                    <p className="mt-2 px-2 text-[12px] leading-[18px] text-on-surface-variant expanded:px-0">{s.text}</p>
                </div>
            </div>
            <div className="relative px-4 pb-4 medium:px-[calc(50%-170px)]">
                <div className="mb-4 flex gap-1">
                    {STEPS.map((_, i) => (
                        <span key={i} className={`h-[3px] flex-1 rounded-sm transition-colors duration-300 ${i <= step ? "bg-primary" : "bg-outline-variant"}`} />
                    ))}
                </div>
                {step < STEPS.length - 1 ? (
                    <div className="flex items-center justify-between">
                        {step > 0 ? (
                            <button type="button" onClick={() => go(step - 1)} className={circle} aria-label="Back">
                                <MdArrowBack size={17} />
                            </button>
                        ) : (
                            <span className="h-[34px] w-[34px]" />
                        )}
                        <button type="button" onClick={finish} className="m3-state rounded-full px-3 py-1.5 text-[12px] font-medium text-on-surface-variant">
                            Skip
                        </button>
                        <button type="button" onClick={() => go(step + 1)} className={circle} aria-label="Next">
                            <MdArrowForward size={17} />
                        </button>
                    </div>
                ) : (
                    <FormButton onClick={finish}>Get Started</FormButton>
                )}
            </div>
        </div>
    );
}

/** LoginScreen. Any details work in the mock: nothing is sent anywhere. */
/** Mock only: a demo account, prefilled (the mock accepts any input; nothing is sent) */
const DEMO = { user: "demo@easykitchen.app", password: "demo1234" };

function DemoCard({ className = "", onUse }: { className?: string; onUse: () => void }) {
    return (
        <div className={`w-full items-center gap-2.5 rounded-[10px] border border-dashed border-primary/50 bg-primary/10 px-3 py-2 ${className}`}>
            <div className="min-w-0 flex-1 text-[10.5px] leading-[15px] text-on-surface">
                <p className="font-semibold">Demo account</p>
                <p className="truncate text-on-surface-variant">{DEMO.user}</p>
                <p className="truncate text-on-surface-variant">Password: {DEMO.password}</p>
            </div>
            <button type="button" onClick={onUse} className="m3-state shrink-0 rounded-full bg-primary px-2.5 py-1 text-[10.5px] font-semibold text-on-primary">
                Use
            </button>
        </div>
    );
}

export function LoginScreen() {
    const { push, replace, update } = useEk();
    const [user, setUser] = useState(DEMO.user);
    const [password, setPassword] = useState(DEMO.password);
    const [remember, setRemember] = useState(true);
    const login = () => {
        update((s) => ({ ...s, loggedIn: true, onboarded: true }));
        replace({ name: "main" });
    };
    const fillDemo = () => {
        setUser(DEMO.user);
        setPassword(DEMO.password);
    };
    // Tablets (landscape, short): logo, greeting and the demo account on the left, the form on the right, so Login needs no scrolling
    return (
        <div className="phone-scroll relative flex h-full flex-col items-center overflow-y-auto bg-surface px-4 pb-3 medium:px-[calc(50%-160px)] expanded:flex-row expanded:gap-7 expanded:px-[calc(50%-245px)] expanded:pb-0">
            <ThemeToggle className="absolute right-2 top-2" />
            <div className="flex shrink-0 flex-col items-center expanded:my-auto expanded:w-[210px] expanded:py-3">
                <Logo className="mt-6 h-[104px] w-[104px] expanded:mt-0 expanded:h-[88px] expanded:w-[88px]" />
                <div className="ek-fade-in mt-2 flex flex-col items-center text-center">
                    <h2 className="text-[21px] font-bold text-on-surface">Welcome Back</h2>
                    <p className="mb-5 text-[12px] text-on-surface-variant expanded:mb-4">Login to your account to continue</p>
                </div>
                <DemoCard className="hidden expanded:flex" onUse={fillDemo} />
            </div>
            <div className="ek-fade-in flex w-full flex-1 flex-col items-center expanded:min-w-0 expanded:py-3">
                <div className="w-full">
                    <TextField label="Username or Email" placeholder="Username or Email" icon={MdEmail} value={user} onChange={setUser} />
                    <div className="h-1.5" />
                    <TextField label="Password" placeholder="Enter your password" icon={MdLock} value={password} onChange={setPassword} password />
                </div>
                <div className="mt-1 flex w-full items-center justify-between">
                    <label className="flex items-center gap-1.5 text-[11.5px] font-medium text-on-surface">
                        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-3.5 w-3.5 accent-primary" />
                        Remember Me
                    </label>
                    <button type="button" onClick={() => push({ name: "forgot" })} className="m3-state rounded-full px-2 py-1.5 text-[11.5px] font-semibold text-primary">
                        Forget Password?
                    </button>
                </div>
                <DemoCard className="mt-2 flex expanded:hidden" onUse={fillDemo} />
                <FormButton onClick={login} className="mt-4">
                    Login
                </FormButton>
                <div className="my-4 flex w-full items-center">
                    <span className="h-px flex-1 bg-outline-variant" />
                    <span className="px-3 text-[11px] font-medium text-outline">OR</span>
                    <span className="h-px flex-1 bg-outline-variant" />
                </div>
                <button type="button" onClick={login} className="m3-state flex h-[38px] w-full items-center justify-center gap-2 rounded-[8px] border-[1.5px] border-outline-variant bg-surface text-[12.5px] font-semibold text-on-surface">
                    <MdLogin size={15} /> Continue with Google
                </button>
                <div className="flex-1" />
                <p className="mt-4 flex items-center text-[12px] text-on-surface-variant">
                    Don't have an account?
                    <button type="button" onClick={() => push({ name: "register" })} className="m3-state rounded-full px-2 py-1.5 font-medium text-primary">
                        Sign Up
                    </button>
                </p>
            </div>
        </div>
    );
}

/** RegisterScreen */
export function RegisterScreen() {
    const { back } = useEk();
    const [form, setForm] = useState({ user: "", email: "", password: "", confirm: "" });
    const [toast, setToast] = useState(false);
    const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
    const mismatch = form.confirm.length > 0 && form.confirm !== form.password;
    const create = () => {
        setToast(true);
        setTimeout(back, 1300);
    };
    return (
        <div className="phone-scroll relative flex h-full flex-col items-center overflow-y-auto bg-surface pb-5 medium:px-[calc(50%-176px)]">
            <ThemeToggle className="absolute right-2 top-2" />
            <span className="mt-5 grid h-[78px] w-[78px] shrink-0 place-items-center overflow-hidden">
                <Logo className="h-[104px] w-[104px] max-w-none" />
            </span>
            <div className="ek-rise flex w-full flex-1 flex-col items-center">
                <h2 className="mt-3 text-[20px] font-bold text-on-surface">Join Us</h2>
                <p className="px-4 py-2 text-center text-[11.5px] leading-[16px] text-on-surface-variant">Create your account to discover delicious recipes</p>
                <div className="flex w-full flex-col gap-1.5 px-4">
                    <TextField label="Userame" placeholder="JohnDoe" icon={MdAccountCircle} value={form.user} onChange={set("user")} />
                    <TextField label="Email Address" placeholder="email@example.com" icon={MdEmail} value={form.email} onChange={set("email")} />
                    <TextField label="Password" placeholder="Min. 8 characters" icon={MdLock} value={form.password} onChange={set("password")} password />
                    <TextField label="Confirm Password" placeholder="Repeat your password" icon={MdLock} value={form.confirm} onChange={set("confirm")} password error={mismatch ? "Passwords do not match" : undefined} />
                </div>
                <div className="mt-4 w-full px-4">
                    <FormButton onClick={create}>Create Account</FormButton>
                </div>
                <p className="mt-3 px-6 text-center text-[10px] leading-[14px] text-on-surface-variant/70">
                    By signing up, you agree to our{" "}
                    <a href="https://kvrae.github.io/EasyKitchenWebsite/terms.html" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary">
                        Terms &amp; Conditions
                    </a>{" "}
                    and{" "}
                    <a href="https://kvrae.github.io/EasyKitchenWebsite/privacy.html" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary">
                        Privacy Policy
                    </a>
                </p>
                <div className="flex-1" />
                <p className="mt-4 flex items-center text-[12px] text-on-surface">
                    Already have an account?
                    <button type="button" onClick={back} className="m3-state rounded-full px-2 py-1.5 font-medium text-primary">
                        Sign In
                    </button>
                </p>
            </div>
            {toast && <p className="m3-snackbar absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-inverse-surface px-3 py-1.5 text-[11px] text-inverse-on-surface">Registration successful</p>}
        </div>
    );
}

const FP_STEPS = [
    { bar: "Forgot Password", icon: MdEmail, title: "Recover Your Account", text: "Enter your email address and we'll send you a verification code to reset your password", button: "Send Recovery Code", note: "We'll never share your email with anyone else" },
    { bar: "Verify Code", icon: MdLock, title: "Verify Your Email", text: "We've sent a verification code to your email address. Please enter it below to continue.", button: "Verify Code", note: "Didn't receive the code? Check your spam folder or request a new one." },
    { bar: "Reset Password", icon: MdLock, title: "Create New Password", text: "Enter a strong password to secure your account. Make sure it's at least 8 characters long.", button: "Reset Password", note: "Your password must be strong and unique" },
];

/** ForgetPassScreen: email → code → new password; the button stays disabled until the input is valid */
export function ForgotPasswordScreen() {
    const { back } = useEk();
    const [step, setStep] = useState(0);
    const [email, setEmail] = useState("");
    const [code, setCode] = useState("");
    const [pw, setPw] = useState({ a: "", b: "" });
    const s = FP_STEPS[step];
    const Icon = s.icon;
    const pwError = pw.a.length > 0 && pw.a.length < 8 ? "Password must be at least 8 characters" : pw.b.length > 0 && pw.a !== pw.b ? "Passwords do not match" : undefined;
    const valid = step === 0 ? /^\S+@\S+\.\S+$/.test(email) : step === 1 ? code.trim().length >= 4 : pw.a.length >= 8 && pw.a === pw.b;

    return (
        <div className="flex h-full flex-col bg-surface">
            <header className="flex h-12 shrink-0 items-center gap-1 px-1">
                <button type="button" onClick={() => (step === 0 ? back() : setStep(step - 1))} aria-label="Back" className="m3-state grid h-9 w-9 place-items-center rounded-full text-on-surface">
                    <MdArrowBack size={20} />
                </button>
                <p className="text-[16px] text-on-surface">{s.bar}</p>
            </header>
            <div key={step} className="ek-rise phone-scroll flex min-h-0 flex-1 flex-col items-center justify-center-safe overflow-y-auto px-4 pb-6 *:shrink-0 text-center medium:px-[calc(50%-160px)]">
                <span className="mb-5 grid h-[66px] w-[66px] place-items-center rounded-[16px] bg-primary-container/50 text-on-surface">
                    <Icon size={38} />
                </span>
                <h2 className="text-[20px] font-bold text-on-surface">{s.title}</h2>
                <p className="mb-5 mt-2 text-[11.5px] leading-[16px] text-on-surface-variant">{s.text}</p>
                <div className="w-full text-left">
                    {step === 0 && <TextField label="Email Address" placeholder="name@example.com" icon={MdEmail} value={email} onChange={setEmail} />}
                    {step === 1 && <TextField label="Verification Code" placeholder="000000" icon={MdCheckCircle} value={code} onChange={setCode} />}
                    {step === 2 && (
                        <div className="flex flex-col gap-2.5">
                            <TextField label="New Password" placeholder="Enter your password" icon={MdLock} value={pw.a} onChange={(a) => setPw((p) => ({ ...p, a }))} password />
                            <TextField label="Confirm Password" placeholder="Confirm your password" icon={MdLock} value={pw.b} onChange={(b) => setPw((p) => ({ ...p, b }))} password error={pwError} />
                        </div>
                    )}
                </div>
                <FormButton className="mt-4" disabled={!valid} onClick={() => (step < 2 ? setStep(step + 1) : back())}>
                    {s.button}
                </FormButton>
                <p className="mt-3 text-[10px] text-on-surface-variant/70">{s.note}</p>
            </div>
        </div>
    );
}
