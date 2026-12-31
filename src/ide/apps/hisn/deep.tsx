import { type ReactNode, useState } from "react";
import { Arch, MainButton, QuietButton } from "./components.tsx";
import { useHisn } from "./state.ts";
import { COVER_VERSE, PRAYERS } from "./strings.ts";

/** Pages on the deep ground, where the app speaks in its own voice */
function Deep({ children, actions, tag }: { children: ReactNode; actions: ReactNode; tag?: string }) {
    return (
        <div className="hsn-tiles flex h-full flex-col overflow-y-auto bg-[#0f2e33] px-4 pb-2 text-center text-white">
            {tag && <p className="mx-auto mt-2 rounded-full border border-[#ffb48f]/60 px-2.5 py-0.5 text-[10px] font-semibold text-[#ffb48f]">{tag}</p>}
            <div className="mx-auto my-auto w-full max-w-[340px] py-3">{children}</div>
            <div className="mx-auto w-full max-w-[340px]">{actions}</div>
        </div>
    );
}

/** Quran and prayers are always Arabic, in their own typeface */
const Sacred = ({ children }: { children: string }) => (
    <p dir="rtl" lang="ar" className="font-amiri-quran text-[19px] leading-[2.3]">{children}</p>
);

/** What the user sees after a detection. It is simulated here, and says so. */
export function CoverScreen() {
    const { state, t, set } = useHisn();
    return (
        <Deep tag={t("simulated")} actions={<MainButton deep onClick={() => set({ screen: "main", tab: "home" })}>{t("cover_forgive")}</MainButton>}>
            <Arch className="mx-auto h-[92px]" />
            <p className="mt-2 text-[10.5px] text-[#d6e5e6]">{t("cover_message")}</p>
            <Sacred>{COVER_VERSE}</Sacred>
            <p className="mt-1 text-[10.5px] font-semibold text-[#ffb48f]">{t("reminder_sees_source")}</p>
            <p lang={state.lang} className="mt-3 text-[12px] leading-relaxed">{t("reminder_sees_words")}</p>
        </Deep>
    );
}

const Keep = () => {
    const { t, set } = useHisn();
    return <MainButton deep onClick={() => set({ screen: "main", tab: "home" })}>{t("waiting_keep")}</MainButton>;
};

export function StopScreen() {
    const { state, t, go } = useHisn();
    return (
        <Deep
            actions={
                <>
                    <Keep />
                    <QuietButton deep onClick={() => go("prayers")}>{t(state.wait ? "wait_end_now" : "turn_off")}</QuietButton>
                </>
            }
        >
            <Arch className="hsn-breathe mx-auto h-[130px]" />
            <h2 className="mt-3 text-[18px] font-semibold">{t("waiting_title")}</h2>
            <p className="mt-2 text-[11.5px] leading-relaxed text-[#d6e5e6]">{state.wait ? t("turn_off_wait", t(state.wait)) : t("stop_text")}</p>
        </Deep>
    );
}

export function PrayersScreen() {
    const { state, t, go } = useHisn();
    const [at, setAt] = useState(0);
    const prayer = PRAYERS[at];
    return (
        <Deep
            tag={t("prayer_count", at + 1, PRAYERS.length)}
            actions={
                <>
                    <Keep />
                    <QuietButton deep onClick={() => (at + 1 < PRAYERS.length ? setAt(at + 1) : go("choice"))}>{t("next")}</QuietButton>
                </>
            }
        >
            <div key={at} className="hsn-rise">
                <Sacred>{prayer.text}</Sacred>
                <p className="mt-2 text-[10.5px] font-semibold text-[#ffb48f]">{prayer.source[state.lang === "ar" ? 0 : 1]}</p>
            </div>
        </Deep>
    );
}

export function ChoiceScreen() {
    const { t, set } = useHisn();
    return (
        <Deep
            actions={
                <>
                    <Keep />
                    <QuietButton deep onClick={() => set({ on: false, screen: "main", tab: "home" })}>{t("turn_off")}</QuietButton>
                </>
            }
        >
            <h2 className="text-[18px] font-semibold">{t("prayers_done_title")}</h2>
            <p className="mt-2 text-[11.5px] leading-relaxed text-[#d6e5e6]">{t("prayers_done_text")}</p>
        </Deep>
    );
}
