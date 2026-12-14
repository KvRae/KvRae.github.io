import { type ReactNode, useState } from "react";
import { MdArrowBack, MdCalendarToday, MdCheckCircle, MdChevronRight, MdClose, MdDeleteOutline, MdEdit, MdHourglassTop, MdLocationOn, MdOutlinedFlag, MdShare, MdStar, MdVerified } from "react-icons/md";
import { Avatar, Btn, Chips, Cover, DateTimeField, EmptyState, Field, IconBtn, ImagePicker, PageBar, RatingBadge, SaveBtn, SHADOW, Stepper, TableCard, TintIcon } from "./components.tsx";
import { ME, type Meal, OPTIONS, seatsTaken, seatsTotal } from "./data.ts";
import { longDate, S, time } from "./strings.ts";
import { useSlk } from "./state.ts";

/** The table seen from above: the host at the head, guests around, free seats dashed */
function SeatMap({ meal, mine }: { meal: Meal; mine: "pending" | "accepted" | null }) {
    const { user, me } = useSlk();
    const [picked, setPicked] = useState<string>(S.theTableHint);
    const total = Math.min(12, seatsTotal(meal));
    const host = user(meal.iduser);
    // Seat 0 is the host, then guests, then me (pending), then free seats
    const seats: ({ kind: "host" | "guest" | "me"; id: number } | { kind: "free" })[] = [
        { kind: "host", id: host.id },
        ...meal.guests.slice(0, total).map((id) => ({ kind: (id === ME ? "me" : "guest") as "guest" | "me", id })),
    ];
    if (mine === "pending" && seats.length <= total) seats.push({ kind: "me", id: ME });
    while (seats.length < total + 1) seats.push({ kind: "free" });
    const W = 236;
    const H = 150;
    return (
        <div>
            <div className="relative mx-auto" style={{ width: W, height: H }}>
                <div className="absolute rounded-[50%] border-[6px] border-[#E9C9A8] bg-[#F6E3CF] shadow-inner" style={{ left: 46, right: 46, top: 34, bottom: 34 }}>
                    <div className="grid h-full place-items-center">
                        <span className="text-center">
                            <span className="block font-fraunces text-[18px] font-semibold leading-none">
                                {seatsTaken(meal)}/{total}
                            </span>
                            <span className="text-[8px] font-semibold uppercase tracking-wider text-on-surface-variant">{S.theTable}</span>
                        </span>
                    </div>
                </div>
                {seats.map((seat, i) => {
                    const a = -Math.PI / 2 + (i / seats.length) * Math.PI * 2;
                    const x = W / 2 + Math.cos(a) * (W / 2 - 16);
                    const y = H / 2 + Math.sin(a) * (H / 2 - 15);
                    const style = { left: x - 14, top: y - 14, animationDelay: `${i * 40}ms` };
                    if (seat.kind === "free")
                        return (
                            <button key={i} type="button" aria-label={S.freeSeat} onClick={() => setPicked(S.freeSeat)} className="slk-seat absolute grid h-[28px] w-[28px] place-items-center rounded-full border-2 border-dashed border-outline bg-white/60 text-[12px] text-outline" style={style}>
                                +
                            </button>
                        );
                    const u = seat.kind === "me" ? me : user(seat.id);
                    const label = seat.kind === "host" ? `${S.hostedBy} ${u.prenom}` : seat.kind === "me" ? S.yourSeat : `${u.prenom} ${u.nom}`;
                    return (
                        <button key={i} type="button" aria-label={label} onClick={() => setPicked(label)} className="slk-seat absolute" style={style}>
                            <Avatar user={u} size={28} className={`ring-2 ${seat.kind === "host" ? "ring-tertiary" : seat.kind === "me" ? (mine === "pending" ? "opacity-60 ring-primary" : "ring-secondary") : "ring-white"}`} />
                            {seat.kind === "host" && <MdStar size={11} className="absolute -top-2 left-1/2 -translate-x-1/2 text-tertiary" />}
                        </button>
                    );
                })}
            </div>
            <p key={picked} className="ek-fade-in mt-1 text-center text-[10px] font-medium text-on-surface-variant">
                {picked}
            </p>
        </div>
    );
}

/** Tonight's menu, printed like a bistro card */
function MenuCard({ menu }: { menu: [string, string, string] }) {
    return (
        <div className="relative rounded-[18px] border border-[#E9C9A8] bg-[#FFF3E6] px-4 py-3.5 text-center">
            <p className="font-fraunces text-[14px] font-semibold italic text-primary">{S.menu}</p>
            <div className="mx-auto my-2 flex w-24 items-center gap-1.5 text-[#D9A979]">
                <span className="h-px flex-1 bg-current" />
                <span className="text-[8px]">◆</span>
                <span className="h-px flex-1 bg-current" />
            </div>
            {menu.map((dish, i) => (
                <div key={i} className="ek-rise py-1" style={{ animationDelay: `${i * 80}ms` }}>
                    <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-on-surface-variant">{S.courses[i]}</p>
                    <p className="font-fraunces text-[13px] font-medium leading-tight">{dish || "—"}</p>
                </div>
            ))}
        </div>
    );
}

function InfoTile({ icon, label, value, className = "" }: { icon: ReactNode; label: string; value: string; className?: string }) {
    return (
        <div className={`flex items-center gap-2.5 rounded-[16px] bg-white p-2.5 ${className}`}>
            <TintIcon tone="tertiary">{icon}</TintIcon>
            <div className="min-w-0">
                <p className="text-[8.5px] font-bold uppercase tracking-[0.06em] text-on-surface-variant">{label}</p>
                <p className="truncate text-[11px] font-semibold">{value}</p>
            </div>
        </div>
    );
}

/** Table details: photo, title and tags, host, when & where, the seat map, the menu, then booking */
export function MealDetailsScreen({ id }: { id: number }) {
    const { state, me, meal: find, user, back, push, replace, toast, dialog, update, celebrate } = useSlk();
    const meal = find(id);
    const [note, setNote] = useState("");
    if (!meal) return <EmptyState icon="noFood" title={S.noMeals} />;
    const host = user(meal.iduser);
    const owner = meal.iduser === ME;
    const reservation = state.reservations.find((r) => r.meal === meal.id && r.status !== "Canceled" && r.status !== "Rejected");
    const mine = reservation ? (reservation.status === "Accepted" ? "accepted" : "pending") : null;
    const left = seatsTotal(meal) - seatsTaken(meal);

    const book = () => {
        if (!me.Hasdetails) return toast(S.advancedProfMsg);
        if (note.trim().length < 5) return toast(S.motifUser);
        dialog({
            title: S.participate,
            message: S.bookMealDescription,
            confirm: S.yes,
            dismiss: S.no,
            onConfirm: () => {
                update((s) => ({ ...s, reservations: [...s.reservations, { id: Date.now(), meal: meal.id, status: "Pending", motif: note }] }));
                celebrate(S.requestSent, S.requestSentText(host.prenom));
            },
        });
    };
    const remove = () =>
        dialog({
            title: S.delete,
            message: S.deleteMealDescription,
            confirm: S.delete,
            dismiss: S.no,
            danger: true,
            onConfirm: () => {
                update((s) => ({ ...s, meals: s.meals.filter((m) => m.id !== meal.id) }));
                toast(S.mealDeleted);
                replace({ name: "main" });
            },
        });

    return (
        <div className="relative flex h-full flex-col bg-surface">
            {/* On tablets (landscape) the photo stays on the left and the details scroll beside it */}
            <div className="min-h-0 flex-1 overflow-y-auto expanded:flex expanded:overflow-hidden">
                <div className="relative h-[230px] medium:h-[260px] expanded:h-full expanded:w-[42%] expanded:shrink-0">
                    <Cover meal={meal} className="absolute inset-0 h-full w-full" />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/10" />
                    <div className="absolute inset-x-3 top-2 flex items-center gap-2 expanded:end-9">
                        <IconBtn label={S.back} tone="glass" onClick={back}>
                            <MdArrowBack size={16} />
                        </IconBtn>
                        <span className="flex-1" />
                        <IconBtn label={S.share} tone="glass" onClick={() => toast(S.shared)}>
                            <MdShare size={14} />
                        </IconBtn>
                        <SaveBtn id={meal.id} />
                        <IconBtn label={S.report} tone="glass" onClick={() => toast(S.report)}>
                            <MdOutlinedFlag size={15} />
                        </IconBtn>
                    </div>
                </div>
                <div className="ek-sheet relative -mt-6 rounded-t-[26px] bg-surface px-4 pb-4 pt-4 expanded:-ms-6 expanded:mt-0 expanded:min-w-0 expanded:flex-1 expanded:overflow-y-auto expanded:rounded-e-none expanded:rounded-s-[26px]">
                    <div className="mx-auto max-w-[520px]">
                        <div className="flex flex-wrap gap-1.5">
                            {[meal.theme, meal.genrenourriture, meal.genre].filter(Boolean).map((t, i) => (
                                <span key={t} className={`rounded-full px-2.5 py-[3px] text-[9.5px] font-semibold ${["bg-primary-container text-on-primary-container", "bg-secondary-container text-on-secondary-container", "bg-tertiary-container text-on-tertiary-container"][i]}`}>
                                    {t}
                                </span>
                            ))}
                        </div>
                        <h1 className="mt-2 font-fraunces text-[23px] font-semibold leading-[1.05]">{meal.type}</h1>
                        <p className="mt-1 flex items-center gap-1 text-[10.5px] text-on-surface-variant">
                            <MdLocationOn size={13} />
                            {meal.localisation}
                        </p>

                        <button type="button" onClick={() => push(owner ? { name: "profile" } : { name: "userProfile", id: host.id })} className={`m3-state mt-3.5 flex w-full items-center gap-3 rounded-[18px] bg-white p-2.5 text-start ${SHADOW}`}>
                            <Avatar user={host} size={40} />
                            <span className="min-w-0 flex-1">
                                <span className="block text-[9px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant">{S.hostedBy}</span>
                                <span className="flex items-center gap-1 truncate text-[12.5px] font-semibold">
                                    {host.prenom} {host.nom}
                                    {host.verified && <MdVerified size={12} className="shrink-0 text-secondary" />}
                                </span>
                                <RatingBadge id={host.id} className="text-on-surface-variant" />
                            </span>
                            <MdChevronRight size={18} className="text-on-surface-variant" />
                        </button>

                        <h2 className="mb-2 mt-5 font-fraunces text-[15px] font-semibold">{S.whenWhere}</h2>
                        <div className="grid grid-cols-2 gap-2">
                            <InfoTile icon={<MdCalendarToday size={13} />} label={S.when} value={`${longDate(meal.date)} · ${time(meal.heure)}`} className="col-span-2" />
                            <InfoTile icon={<MdLocationOn size={14} />} label={S.location} value={meal.localisation} className="col-span-2" />
                        </div>

                        <h2 className="mb-1 mt-5 font-fraunces text-[15px] font-semibold">{S.theTable}</h2>
                        <p className="mb-2 text-[10px] text-on-surface-variant">{S.seatsOf(seatsTaken(meal), seatsTotal(meal))}</p>
                        <div className={`rounded-[20px] bg-white py-3 ${SHADOW}`}>
                            <SeatMap meal={meal} mine={mine} />
                        </div>

                        <div className="mt-5">
                            <MenuCard menu={meal.menu} />
                        </div>

                        <h2 className="mb-1.5 mt-5 font-fraunces text-[15px] font-semibold">{S.about}</h2>
                        <p className="text-[11px] leading-relaxed text-on-surface/85">{meal.description}</p>

                        {!owner && !mine && (
                            <div className="mt-5">
                                <h2 className="mb-2 font-fraunces text-[15px] font-semibold">{S.messageOrganisateur}</h2>
                                <Field label={S.motifUser} placeholder={S.motifPlaceholder} value={note} onChange={setNote} multiline />
                            </div>
                        )}
                        {mine && (
                            <div className={`mt-5 flex items-center gap-2.5 rounded-[18px] p-3 ${mine === "accepted" ? "bg-secondary-container text-on-secondary-container" : "bg-tertiary-container text-on-tertiary-container"}`}>
                                {mine === "accepted" ? <MdCheckCircle size={22} /> : <MdHourglassTop size={22} />}
                                <div>
                                    <p className="font-fraunces text-[13px] font-semibold">{mine === "accepted" ? S.acceptedTitle : S.pendingTitle}</p>
                                    <p className="text-[10px] opacity-85">{mine === "accepted" ? `${longDate(meal.date)} · ${time(meal.heure)}` : S.participateMsg}</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="shrink-0 border-t border-outline-variant/60 bg-white/95 px-4 py-2.5 backdrop-blur">
                <div className="mx-auto flex max-w-[520px] items-center gap-3">
                    <div className="min-w-0 flex-1">
                        <p className="font-fraunces text-[19px] font-semibold leading-none">
                            {meal.prix} € <span className="font-sans text-[10px] font-medium text-on-surface-variant">{S.perGuest}</span>
                        </p>
                        <p className={`mt-0.5 text-[9.5px] font-semibold ${left <= 1 ? "text-tertiary" : "text-on-surface-variant"}`}>{owner ? S.youHost : S.seatsLeft(left)}</p>
                    </div>
                    {owner ? (
                        <>
                            <IconBtn label={S.delete} onClick={remove} className="border border-outline-variant text-error!">
                                <MdDeleteOutline size={16} />
                            </IconBtn>
                            <Btn icon={<MdEdit size={14} />} onClick={() => push({ name: "editMeal", id: meal.id })}>
                                {S.updateRecipe}
                            </Btn>
                        </>
                    ) : mine ? (
                        <Btn variant={mine === "accepted" ? "success" : "tonal"} icon={mine === "accepted" ? <MdCheckCircle size={14} /> : <MdHourglassTop size={14} />}>
                            {mine === "accepted" ? S.accepted : S.pending}
                        </Btn>
                    ) : (
                        <Btn onClick={book} disabled={left <= 0}>
                            {S.book}
                        </Btn>
                    )}
                </div>
            </div>
        </div>
    );
}

interface Draft {
    type: string;
    nbr: number;
    theme: string;
    genrenourriture: string;
    genre: string;
    lettre: string;
    menu: [string, string, string];
    description: string;
    localisation: string;
    prix: number;
    heure: string;
    date: string;
    avatar: string | null;
}

const toMeal = (d: Draft, id: number): Meal => ({
    id,
    iduser: ME,
    type: d.type || S.organize,
    description: d.description,
    localisation: d.localisation || "—",
    nbr: String(d.nbr),
    prix: String(d.prix),
    theme: d.theme || "Autre",
    genre: d.genre,
    genrenourriture: d.genrenourriture || "Autre",
    lettre: d.lettre,
    date: `${d.date || new Date().toISOString().slice(0, 10)}T00:00:00`,
    heure: `1970-01-01T${d.heure || "20:00"}:00`,
    avatar: d.avatar ?? "",
    guests: [],
    menu: d.menu,
});

/** Host a table: three steps (no validation, as in the app), chips and steppers, a live preview, then confetti */
export function OrganizeScreen() {
    const { back, replace, request, dialog, update, celebrate } = useSlk();
    const [step, setStep] = useState(0);
    const [d, setD] = useState<Draft>({ type: "", nbr: 6, theme: "", genrenourriture: "", genre: "", lettre: "", menu: ["", "", ""], description: "", localisation: "", prix: 15, heure: "", date: "", avatar: null });
    const cancel = () => dialog({ title: S.cancel, message: S.cancelMessage, confirm: S.yes, dismiss: S.no, onConfirm: back });
    const one = (k: "theme" | "genrenourriture" | "genre" | "lettre") => ({ value: d[k], onChange: (v: string | string[]) => setD({ ...d, [k]: v as string }) });
    const publish = () =>
        request(() => {
            update((s) => ({ ...s, meals: [toMeal(d, Date.now()), ...s.meals] }));
            celebrate(S.tablePublished, S.tablePublishedText);
            replace({ name: "main" });
        });
    return (
        <div className="flex h-full flex-col bg-surface">
            <div className="shrink-0 px-4 pb-3 pt-1.5">
                <div className="flex items-center gap-2.5">
                    <div className="min-w-0 flex-1">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-primary">{S.stepOf(step + 1, 3)}</p>
                        <h1 className="truncate font-fraunces text-[17px] font-semibold leading-tight">{S.organize}</h1>
                    </div>
                    <IconBtn label={S.cancel} onClick={cancel}>
                        <MdClose size={16} />
                    </IconBtn>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                    {S.organizeSteps.map((label, i) => (
                        <div key={label}>
                            <span className="block h-1 overflow-hidden rounded-full bg-surface-container-high">
                                <span className="block h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: i <= step ? "100%" : "0%" }} />
                            </span>
                            <span className={`mt-1 block truncate text-[8.5px] font-semibold ${i <= step ? "text-on-surface" : "text-on-surface-variant"}`}>{label}</span>
                        </div>
                    ))}
                </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4">
                <div key={step} className="ek-slide-left mx-auto flex max-w-[420px] flex-col gap-3.5 pb-4">
                    {step === 0 && (
                        <>
                            <h2 className="font-fraunces text-[19px] font-semibold leading-tight">{S.stepOne}</h2>
                            <Field label={S.type} placeholder={S.typePlaceholder} value={d.type} onChange={(type) => setD({ ...d, type })} />
                            <Stepper label={S.guestsCount} value={d.nbr} min={2} max={12} onChange={(nbr) => setD({ ...d, nbr })} />
                            <Chips label={S.themeHolder} items={OPTIONS.themes} {...one("theme")} />
                            <Chips label={S.foodPrefHolder} items={OPTIONS.foodPrefs} {...one("genrenourriture")} />
                            <Chips label={S.genreHolder} items={OPTIONS.genres} {...one("genre")} />
                            <Chips label={S.invitationTypeHolder} items={OPTIONS.invitationTypes} {...one("lettre")} />
                            <div className="rounded-[18px] border border-[#E9C9A8] bg-[#FFF3E6] p-3">
                                <p className="mb-2 font-fraunces text-[13px] font-semibold italic text-primary">{S.menu}</p>
                                <div className="flex flex-col gap-2">
                                    {S.courses.map((c, i) => (
                                        <Field key={c} label={c} value={d.menu[i]} onChange={(v) => setD({ ...d, menu: d.menu.map((x, j) => (j === i ? v : x)) as Draft["menu"] })} />
                                    ))}
                                </div>
                            </div>
                            <Field label={S.descriptionEvent} placeholder={S.createEventDescription} multiline value={d.description} onChange={(description) => setD({ ...d, description })} />
                        </>
                    )}
                    {step === 1 && (
                        <>
                            <h2 className="font-fraunces text-[19px] font-semibold leading-tight">{S.stepTwo}</h2>
                            <Field label={S.location} icon={<MdLocationOn size={15} />} placeholder="Paris 11e, Oberkampf" value={d.localisation} onChange={(localisation) => setD({ ...d, localisation })} />
                            <div className="flex gap-2">
                                <DateTimeField kind="date" value={d.date} onChange={(date) => setD({ ...d, date })} />
                                <DateTimeField kind="time" value={d.heure} onChange={(heure) => setD({ ...d, heure })} />
                            </div>
                            <Stepper label={S.price} value={d.prix} min={0} max={90} onChange={(prix) => setD({ ...d, prix })} suffix=" €" />
                        </>
                    )}
                    {step === 2 && (
                        <>
                            <div>
                                <h2 className="font-fraunces text-[19px] font-semibold leading-tight">{S.stepThree}</h2>
                                <p className="mt-0.5 text-[10px] text-on-surface-variant">{S.stepThreeHint}</p>
                            </div>
                            {/* Side by side on tablets, so the live preview shows without scrolling in landscape */}
                            <div className="flex flex-col gap-3.5 expanded:grid expanded:grid-cols-2 expanded:items-start expanded:gap-3">
                                <ImagePicker label={S.pickImage} value={d.avatar} onChange={(avatar) => setD({ ...d, avatar })} className="expanded:mt-[22px]" />
                                <div className="flex flex-col gap-3.5 expanded:gap-2">
                                    <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-on-surface-variant">{S.preview}</p>
                                    <div className="pointer-events-none" aria-hidden="true">
                                        <TableCard meal={toMeal(d, -1)} className="w-full max-w-[280px]" />
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
            <div className="mx-auto flex w-full max-w-[452px] shrink-0 gap-2 px-4 pb-3 pt-2">
                {step > 0 && (
                    <Btn variant="outline" onClick={() => setStep(step - 1)}>
                        {S.previous}
                    </Btn>
                )}
                <Btn full className="flex-1" onClick={() => (step < 2 ? setStep(step + 1) : publish())}>
                    {step < 2 ? S.next : S.publish}
                </Btn>
            </div>
        </div>
    );
}

/** Edit table */
export function EditMealScreen({ id }: { id: number }) {
    const { meal: find, update, request, back, toast } = useSlk();
    const meal = find(id);
    const [d, setD] = useState({ type: meal?.type ?? "", genre: meal?.genre ?? "", theme: meal?.theme ?? "", description: meal?.description ?? "", avatar: meal?.avatar || null });
    if (!meal) return <EmptyState icon="noFood" title={S.noMeals} />;
    const save = () =>
        request(() => {
            update((s) => ({ ...s, meals: s.meals.map((m) => (m.id === id ? { ...m, ...d, avatar: d.avatar ?? m.avatar } : m)) }));
            back();
            toast(S.saved);
        });
    return (
        <div className="flex h-full flex-col bg-surface">
            <PageBar title={S.editTable} subtitle={meal.type} />
            <div className="mx-auto flex min-h-0 w-full max-w-[420px] flex-1 flex-col gap-3.5 overflow-y-auto px-4 pb-4 [&>*]:shrink-0">
                <ImagePicker label={S.pickImage} value={d.avatar} onChange={(avatar) => setD({ ...d, avatar })} />
                <Field label={S.type} value={d.type} onChange={(type) => setD({ ...d, type })} />
                <Chips label={S.themeHolder} items={OPTIONS.themes} value={d.theme} onChange={(v) => setD({ ...d, theme: v as string })} />
                <Chips label={S.genreHolder} items={OPTIONS.genres} value={d.genre} onChange={(v) => setD({ ...d, genre: v as string })} />
                <Field label={S.descriptionEvent} multiline value={d.description} onChange={(description) => setD({ ...d, description })} />
            </div>
            <div className="mx-auto w-full max-w-[452px] shrink-0 px-4 pb-3 pt-2">
                <Btn full onClick={save}>
                    {S.mealUpdate}
                </Btn>
            </div>
        </div>
    );
}
