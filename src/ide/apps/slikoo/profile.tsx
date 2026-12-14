import { type ReactNode, useState } from "react";
import { MdAccountBalance, MdArrowBack, MdCheck, MdClose, MdDeleteOutline, MdEdit, MdHourglassTop, MdInfo, MdLocationOn, MdMoreVert, MdOutlinedFlag, MdPerson, MdPhone, MdStar, MdVerified } from "react-icons/md";
import { Avatar, Btn, Chips, Cover, EmptyState, Field, IconBtn, ImagePicker, PageBar, PasswordField, SHADOW, Sheet, SIcon, Stars, TableRow, TintIcon } from "./components.tsx";
import { ME, OPTIONS, rating, type Status, type User, type UserDetails } from "./data.ts";
import type { IconName } from "./iconData.ts";
import { longDate, S, time } from "./strings.ts";
import { type ProfileTab, useSlk } from "./state.ts";

const TABS: [ProfileTab, string][] = [
    ["bio", S.biographie],
    ["offers", S.mesOffres],
    ["invitations", S.invitations],
    ["reservations", S.reservations],
    ["feedback", S.feedback],
];

/** Cover, centred avatar, name, city, stats and the bio line; the menu reports someone or deletes my account */
function ProfileHeader({ u }: { u: User }) {
    const { state, back, replace, toast, dialog } = useSlk();
    const [menu, setMenu] = useState(false);
    const own = u.id === ME;
    const r = rating(state.feedbacks, u.id);
    const hosted = state.meals.filter((m) => m.iduser === u.id).length;
    const action = () => {
        setMenu(false);
        dialog({
            title: own ? S.deleteAccount : S.report,
            message: own ? S.deleteAccountMessage : S.reportMessage,
            confirm: S.yes,
            dismiss: S.no,
            danger: true,
            onConfirm: () => {
                if (!own) return toast(S.reportSent);
                toast(S.accountDeleted);
                replace({ name: "signin" });
            },
        });
    };
    const stat = (value: ReactNode, label: string) => (
        <div className="flex-1 text-center">
            <p className="font-fraunces text-[16px] font-semibold leading-tight">{value}</p>
            <p className="text-[9px] text-on-surface-variant">{label}</p>
        </div>
    );
    return (
        <div className="relative">
            <div className="relative h-[112px] overflow-hidden">
                <img src={u.avatarbanner} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-transparent" />
            </div>
            <div className="absolute inset-x-3 top-2 flex justify-between">
                <IconBtn label={S.back} tone="glass" onClick={back}>
                    <MdArrowBack size={16} />
                </IconBtn>
                <IconBtn label={S.moreOptions} tone="glass" onClick={() => setMenu(!menu)}>
                    <MdMoreVert size={16} />
                </IconBtn>
            </div>
            {menu && (
                <>
                    <div className="fixed inset-0 z-20" onClick={() => setMenu(false)} />
                    <div className="ek-dialog absolute end-3 top-11 z-30 origin-top-right overflow-hidden rounded-[14px] bg-white py-1 shadow-xl">
                        <button type="button" onClick={action} className="m3-state flex items-center gap-2 px-3.5 py-2 text-[10.5px] font-semibold text-error">
                            {own ? <MdDeleteOutline size={14} /> : <MdOutlinedFlag size={14} />}
                            {own ? S.deleteAccount : S.report}
                        </button>
                    </div>
                </>
            )}
            <div className="relative -mt-9 flex flex-col items-center px-4 text-center">
                <Avatar user={u} size={74} className="ring-4 ring-surface" />
                <h1 className="mt-1.5 flex items-center gap-1 font-fraunces text-[19px] font-semibold leading-tight">
                    {u.prenom} {u.nom}
                    {u.verified && <MdVerified size={15} className="text-secondary" />}
                </h1>
                <p className="flex items-center gap-0.5 text-[10px] text-on-surface-variant">
                    <MdLocationOn size={12} />
                    {S.member} {u.ville}
                </p>
                {u.description && <p className="mt-2 max-w-[320px] font-fraunces text-[11.5px] italic leading-snug text-on-surface/80">“{u.description}”</p>}
                <div className={`mt-3 flex w-full max-w-[360px] rounded-[18px] bg-white py-2.5 ${SHADOW}`}>
                    {stat(hosted, S.hosted)}
                    {stat(
                        <span className="inline-flex items-center gap-0.5">
                            {r ? r.avg.toFixed(1) : "–"}
                            <MdStar size={13} className="text-tertiary" />
                        </span>,
                        S.reviews,
                    )}
                    {stat(state.details[u.id]?.langues.length ?? 0, S.languages)}
                </div>
            </div>
        </div>
    );
}

/** My profile, with its five tabs */
export function ProfileScreen({ initialTab = "bio" }: { initialTab?: ProfileTab }) {
    const { me } = useSlk();
    const [tab, setTab] = useState<ProfileTab>(initialTab);
    return (
        <div className="h-full overflow-y-auto bg-surface pb-5 expanded:flex expanded:overflow-hidden expanded:pb-0">
            {/* On tablets (landscape) the header stays on the left and the tabs scroll beside it */}
            <div className="expanded:h-full expanded:w-[42%] expanded:shrink-0 expanded:overflow-y-auto expanded:pb-4">
                <ProfileHeader u={me} />
            </div>
            <div className="expanded:h-full expanded:min-w-0 expanded:flex-1 expanded:overflow-y-auto expanded:pb-5">
                <div className="sticky top-0 z-10 mt-3 bg-surface/95 py-2 backdrop-blur">
                    <div className="flex gap-1 overflow-x-auto px-4">
                        {TABS.map(([id, label]) => (
                            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`m3-state shrink-0 rounded-full px-3 py-1.5 text-[10.5px] font-semibold transition-colors ${tab === id ? "bg-on-surface text-surface" : "bg-white text-on-surface ring-1 ring-outline-variant/70"}`}>
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
                <div key={tab} className="m3-fade-through mx-auto max-w-[560px] px-4 pt-1">
                    {tab === "bio" ? <Bio u={me} /> : tab === "offers" ? <Offers /> : tab === "invitations" ? <Invitations /> : tab === "reservations" ? <Reservations /> : <ReviewsTab />}
                </div>
            </div>
        </div>
    );
}

/** Someone else's profile: header, the tables they host, and their bio */
export function UserProfileScreen({ id }: { id: number }) {
    const { state } = useSlk();
    const u = state.users.find((x) => x.id === id);
    if (!u) return <EmptyState icon="personSearch" title="Utilisateur non trouvée" />;
    const tables = state.meals.filter((m) => m.iduser === id);
    return (
        <div className="h-full overflow-y-auto bg-surface pb-5 expanded:flex expanded:overflow-hidden expanded:pb-0">
            <div className="expanded:h-full expanded:w-[42%] expanded:shrink-0 expanded:overflow-y-auto expanded:pb-4">
                <ProfileHeader u={u} />
            </div>
            <div className="mx-auto max-w-[560px] px-4 pt-4 expanded:h-full expanded:min-w-0 expanded:flex-1 expanded:overflow-y-auto expanded:pb-5">
                {tables.length > 0 && (
                    <>
                        <h2 className="mb-2 font-fraunces text-[15px] font-semibold">{S.mesOffres}</h2>
                        <div className="mb-4 grid gap-2.5 medium:grid-cols-2 expanded:grid-cols-1">
                            {tables.map((m) => (
                                <TableRow key={m.id} meal={m} />
                            ))}
                        </div>
                    </>
                )}
                <Bio u={u} />
            </div>
        </div>
    );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className={`mb-3 rounded-[20px] bg-white p-3.5 ${SHADOW}`}>
            <h3 className="mb-2 font-fraunces text-[13.5px] font-semibold">{title}</h3>
            {children}
        </div>
    );
}

function Tags({ items, tone }: { items: string[]; tone: string }) {
    if (!items.length) return <p className="text-[10px] text-on-surface-variant">—</p>;
    return (
        <div className="flex flex-wrap gap-1.5">
            {items.map((t) => (
                <span key={t} className={`rounded-full px-2.5 py-[3px] text-[10px] font-medium ${tone}`}>
                    {t.split(":")[0]}
                </span>
            ))}
        </div>
    );
}

/** Bio: socials, loves, languages, allergies, the four facts and what guests say */
function Bio({ u }: { u: User }) {
    const { state, user } = useSlk();
    const d: UserDetails | undefined = state.details[u.id];
    if (!u.Hasdetails || !d) return <EmptyState icon="personSearch" title={S.noDescription} />;
    const social: [IconName, string, string][] = [
        ["facebookIcon", "Facebook", d.facebooklink || "https://www.facebook.com/"],
        ["instagramIcon", "Instagram", d.InstagramLink || "https://www.instagram.com/"],
        ["linkedinIcon", "LinkedIn", d.LinkedinLink || "https://www.linkedin.com/"],
        ["twitterIcon", "Twitter", d.TwitterLink || "https://twitter.com/"],
    ];
    const facts: [IconName, string, string][] = [
        ["cigaretteIcon", S.smoker, d.fumeur],
        ["cupIcon", S.alcohol, d.alcohol],
        ["personSearch", S.searchMore, d.chercherplus.join(", ")],
        ["twoPplIcon", S.genreSearch, d.cherche.join(", ")],
    ];
    const received = state.feedbacks[u.id] ?? [];
    return (
        <div className="ek-rise">
            <div className="mb-3 flex justify-center gap-2">
                {social.map(([icon, label, href]) => (
                    <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="m3-state grid h-[34px] w-[34px] place-items-center rounded-full bg-white text-primary shadow-sm">
                        <SIcon name={icon} className="h-[16px] w-[16px]" />
                    </a>
                ))}
            </div>
            <Block title={S.interests}>
                <Tags items={d.centreinteret} tone="bg-primary-container text-on-primary-container" />
            </Block>
            <div className="grid gap-x-3 medium:grid-cols-2">
                <Block title={S.languages}>
                    <Tags items={d.langues} tone="bg-secondary-container text-on-secondary-container" />
                </Block>
                <Block title={S.allergies}>
                    <Tags items={d.algalimentaire} tone="bg-tertiary-container text-on-tertiary-container" />
                </Block>
            </div>
            <div className="mb-3 grid grid-cols-2 gap-2">
                {facts.map(([icon, title, value]) => (
                    <div key={title} className="flex items-center gap-2 rounded-[16px] bg-white p-2.5 shadow-sm">
                        <TintIcon>
                            <SIcon name={icon} className="h-[14px] w-[14px]" />
                        </TintIcon>
                        <div className="min-w-0">
                            <p className="text-[8.5px] font-bold uppercase tracking-[0.05em] text-on-surface-variant">{title}</p>
                            <p className="truncate text-[10.5px] font-semibold">{value || "—"}</p>
                        </div>
                    </div>
                ))}
            </div>
            <Block title={S.comments}>
                {received.length === 0 ? (
                    <p className="text-[10.5px] text-on-surface-variant">{S.noFeedback}</p>
                ) : (
                    <div className="flex flex-col gap-3">
                        {received.map((f, i) => {
                            const p = user(f.provider);
                            return (
                                <div key={i} className="rounded-[14px] bg-surface-container-low p-2.5">
                                    <div className="flex items-center gap-2">
                                        <Avatar user={p} size={26} />
                                        <span className="flex-1 truncate text-[10.5px] font-semibold">{p.prenom}</span>
                                        <Stars rate={f.rate} size={10} />
                                    </div>
                                    <p className="mt-1.5 font-fraunces text-[11px] italic leading-snug">“{f.comment}”</p>
                                </div>
                            );
                        })}
                    </div>
                )}
            </Block>
        </div>
    );
}

/** My tables, each with Edit / Delete */
function Offers() {
    const { state, push, dialog, update, toast } = useSlk();
    const mine = state.meals.filter((m) => m.iduser === ME);
    if (mine.length === 0)
        return (
            <EmptyState
                icon="noFood"
                title={S.noMeals}
                text={S.hostCtaText}
                action={
                    <Btn small onClick={() => push({ name: "organize" })}>
                        {S.hostCtaButton}
                    </Btn>
                }
            />
        );
    return (
        <div className="grid gap-3 medium:grid-cols-2 expanded:grid-cols-1">
            {mine.map((m, i) => (
                <div key={m.id} className="ek-rise" style={{ animationDelay: `${i * 50}ms` }}>
                    <TableRow meal={m} />
                    <div className="mt-1.5 flex justify-end gap-1.5">
                        <Btn
                            small
                            variant="outline"
                            icon={<MdDeleteOutline size={13} />}
                            onClick={() =>
                                dialog({
                                    title: S.delete,
                                    message: S.deleteMealDescription,
                                    confirm: S.delete,
                                    dismiss: S.no,
                                    danger: true,
                                    onConfirm: () => {
                                        update((s) => ({ ...s, meals: s.meals.filter((x) => x.id !== m.id) }));
                                        toast(S.mealDeleted);
                                    },
                                })
                            }
                        >
                            {S.delete}
                        </Btn>
                        <Btn small variant="tonal" icon={<MdEdit size={13} />} onClick={() => push({ name: "editMeal", id: m.id })}>
                            {S.edit}
                        </Btn>
                    </div>
                </div>
            ))}
        </div>
    );
}

const PILL: Record<Status, [string, string]> = {
    Pending: [S.pending, "bg-tertiary-container text-on-tertiary-container"],
    Accepted: [S.accepted, "bg-secondary-container text-on-secondary-container"],
    Rejected: [S.rejected, "bg-[#FDE2E0] text-error"],
    Canceled: [S.canceled, "bg-[#FDE2E0] text-error"],
};
function StatusPill({ status }: { status: Status }) {
    const [label, tone] = PILL[status];
    return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-[2px] text-[9px] font-bold ${tone}`}>{label}</span>;
}

/** Requests other people sent to my tables */
function Invitations() {
    const { state, user, meal, push, update } = useSlk();
    const set = (id: number, status: Status) => update((s) => ({ ...s, invitations: s.invitations.map((i) => (i.id === id ? { ...i, status } : i)) }));
    if (state.invitations.length === 0) return <EmptyState icon="noMeals" title={S.noInvits} />;
    return (
        <div className="grid gap-3 medium:grid-cols-2 expanded:grid-cols-1">
            {[...state.invitations].reverse().map((inv, i) => {
                const u = user(inv.userDemander);
                const m = meal(inv.meal);
                return (
                    <div key={inv.id} className={`ek-rise rounded-[20px] bg-white p-3 ${SHADOW}`} style={{ animationDelay: `${i * 50}ms` }}>
                        <div className="flex items-center gap-2.5">
                            <button type="button" aria-label={S.seeProfile} onClick={() => push({ name: "userProfile", id: u.id })} className="rounded-full">
                                <Avatar user={u} size={38} />
                            </button>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-[11.5px] font-semibold">
                                    {u.prenom} {u.nom}
                                </p>
                                <p className="truncate text-[9.5px] text-on-surface-variant">{m?.type}</p>
                            </div>
                            {inv.status !== "Pending" && <StatusPill status={inv.status} />}
                        </div>
                        <p className="mt-2.5 rounded-[14px] rounded-tl-[4px] bg-surface-container-low px-3 py-2 text-[10.5px] leading-snug">{inv.motif || S.noMotif}</p>
                        {inv.status === "Pending" && (
                            <div className="mt-2.5 flex gap-2">
                                <Btn small variant="outline" full className="flex-1" icon={<MdClose size={13} />} onClick={() => set(inv.id, "Rejected")}>
                                    {S.decline}
                                </Btn>
                                <Btn small variant="success" full className="flex-1" icon={<MdCheck size={13} />} onClick={() => set(inv.id, "Accepted")}>
                                    {S.accept}
                                </Btn>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

/** My requests to other people's tables */
function Reservations() {
    const { state, meal, user, push, update, toast } = useSlk();
    const cancel = (id: number) => update((s) => ({ ...s, reservations: s.reservations.filter((r) => r.id !== id) }));
    if (state.reservations.length === 0) return <EmptyState icon="noDrinks" title={S.noReservations} />;
    return (
        <div className="grid gap-3 medium:grid-cols-2 expanded:grid-cols-1">
            {[...state.reservations].reverse().map((r, i) => {
                const m = meal(r.meal);
                if (!m) return null;
                const host = user(m.iduser);
                return (
                    <div key={r.id} className={`ek-rise overflow-hidden rounded-[20px] bg-white ${SHADOW}`} style={{ animationDelay: `${i * 50}ms` }}>
                        <button type="button" onClick={() => push({ name: "details", id: m.id })} className="m3-state flex w-full gap-2.5 p-2.5 text-start">
                            <Cover meal={m} className="h-[58px] w-[58px] shrink-0 rounded-[12px]" />
                            <span className="min-w-0 flex-1">
                                <StatusPill status={r.status} />
                                <span className="mt-0.5 block truncate font-fraunces text-[13px] font-semibold">{m.type}</span>
                                <span className="block truncate text-[9.5px] text-on-surface-variant">
                                    {longDate(m.date)} · {time(m.heure)} · {host.prenom}
                                </span>
                            </span>
                        </button>
                        {(r.status === "Accepted" || r.status === "Pending") && (
                            <div className="flex gap-2 border-t border-outline-variant/50 px-2.5 py-2">
                                <Btn small variant="outline" full className="flex-1" icon={<MdClose size={13} />} onClick={() => cancel(r.id)}>
                                    {S.cancelPay}
                                </Btn>
                                {r.status === "Accepted" ? (
                                    <Btn small full className="flex-1" onClick={() => toast(S.pay)}>
                                        {S.pay} · {m.prix} €
                                    </Btn>
                                ) : (
                                    <span className="flex flex-1 items-center justify-center gap-1 text-[9.5px] font-semibold text-on-surface-variant">
                                        <MdHourglassTop size={12} />
                                        {S.pending}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

interface Reviewable {
    key: string;
    image: string;
    user: User;
    title: string;
}

/** Reviews: accepted tables and guests to rate; each opens the rating sheet */
function ReviewsTab() {
    const { state, user, meal } = useSlk();
    const [open, setOpen] = useState<Reviewable | null>(null);
    const tables: Reviewable[] = state.reservations
        .filter((r) => r.status === "Accepted")
        .flatMap((r) => {
            const m = meal(r.meal);
            return m ? [{ key: `meal-${r.id}`, image: m.avatar, user: user(m.iduser), title: m.type }] : [];
        });
    const guests: Reviewable[] = state.invitations
        .filter((i) => i.status === "Accepted")
        .map((i) => ({ key: `invit-${i.id}`, image: "", user: user(i.userDemander), title: meal(i.meal)?.type ?? "" }));
    if (tables.length === 0 && guests.length === 0) return <EmptyState icon="noSpeaker" title={S.noFeedback} />;
    const card = (r: Reviewable) => {
        const done = state.given[r.key];
        return (
            <button key={r.key} type="button" onClick={() => setOpen(r)} className={`m3-state flex w-full items-center gap-2.5 rounded-[18px] bg-white p-2.5 text-start ${SHADOW}`}>
                {r.image ? <Cover meal={{ avatar: r.image }} className="h-11 w-11 shrink-0 rounded-[12px]" /> : <Avatar user={r.user} size={44} />}
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-semibold">{r.image ? r.title : `${r.user.prenom} ${r.user.nom}`}</span>
                    <span className="block truncate text-[9.5px] text-on-surface-variant">{r.image ? `${S.by}${r.user.prenom} ${r.user.nom}` : r.title}</span>
                </span>
                {done ? <Stars rate={done.rate} size={10} /> : <span className="rounded-full bg-primary px-2.5 py-1 text-[9.5px] font-bold text-white">{S.rate}</span>}
            </button>
        );
    };
    return (
        <div className="flex flex-col gap-2.5">
            {tables.length > 0 && <p className="px-1 text-[9.5px] font-bold uppercase tracking-[0.08em] text-on-surface-variant">{S.toReview}</p>}
            {tables.map(card)}
            {guests.length > 0 && <p className="mt-2 px-1 text-[9.5px] font-bold uppercase tracking-[0.08em] text-on-surface-variant">{S.guestsToReview}</p>}
            {guests.map(card)}
            {open && <ReviewSheet item={open} onClose={() => setOpen(null)} />}
        </div>
    );
}

function ReviewSheet({ item, onClose }: { item: Reviewable; onClose: () => void }) {
    const { state, update, toast } = useSlk();
    const given = state.given[item.key];
    const [rate, setRate] = useState(given?.rate ?? 0);
    const [comment, setComment] = useState(given?.comment ?? "");
    const submit = () => {
        update((s) => ({ ...s, given: { ...s.given, [item.key]: { rate, comment } } }));
        toast(S.thanks);
        onClose();
    };
    return (
        <Sheet label={S.yourFeedback} onClose={onClose}>
            {/* On tablets (landscape) the picture sits beside the name and stars, so the whole sheet fits without scrolling */}
            <div className="flex flex-col items-center text-center expanded:flex-row expanded:gap-4 expanded:text-start">
                {item.image ? <Cover meal={{ avatar: item.image }} className="h-[70px] w-[70px] shrink-0 rounded-full" /> : <Avatar user={item.user} size={70} />}
                <div className="flex min-w-0 flex-col items-center expanded:items-start">
                    <p className="mt-2 font-fraunces text-[18px] font-semibold leading-tight expanded:mt-0">{item.image ? item.title : `${item.user.prenom} ${item.user.nom}`}</p>
                    <p className="text-[10px] text-on-surface-variant">{item.image ? `${S.by}${item.user.prenom}` : item.title}</p>
                    <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.08em] text-on-surface-variant expanded:mt-2">{S.yourFeedback}</p>
                    <div className="mt-1">
                        <Stars rate={rate} size={28} onRate={given ? undefined : setRate} />
                    </div>
                </div>
            </div>
            <Field className="mt-4 expanded:mt-3" label={S.comment} value={comment} onChange={setComment} readOnly={!!given} multiline icon={<SIcon name="feedback" className="h-[14px] w-[14px]" />} />
            {!given && (
                <Btn full className="mt-4" onClick={submit} disabled={!rate}>
                    {S.submit}
                </Btn>
            )}
        </Sheet>
    );
}

/** Edit profile: photo, cover, fields prefilled, the RIB dialog and the link to preferences */
export function EditProfileScreen() {
    const { me, update, request, back, push, toast } = useSlk();
    const [v, setV] = useState({ prenom: me.prenom, nom: me.nom, numtel: me.numtel, adressepostal: me.adressepostal, codepostal: me.codepostal, description: me.description });
    const [avatar, setAvatar] = useState<string | null>(me.avatar || null);
    const [banner, setBanner] = useState<string | null>(me.avatarbanner);
    const [rib, setRib] = useState(false);
    const f = (k: keyof typeof v) => ({ value: v[k], onChange: (x: string) => setV({ ...v, [k]: x }) });
    const save = () =>
        request(() => {
            const patch = Object.fromEntries(Object.entries(v).filter(([, x]) => x.trim()));
            update((s) => ({ ...s, users: s.users.map((u) => (u.id === ME ? { ...u, ...patch, avatar: avatar ?? u.avatar, avatarbanner: banner ?? u.avatarbanner } : u)) }));
            back();
            toast(S.profileUpdated);
        });
    return (
        <div className="flex h-full flex-col bg-surface">
            <PageBar title={S.editProfile} />
            <div className="mx-auto flex min-h-0 w-full max-w-[420px] flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4 [&>*]:shrink-0">
                <div className="relative mb-10">
                    <ImagePicker label={S.pickImage} value={banner} onChange={setBanner} className="h-[100px]!" />
                    <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 rounded-full ring-4 ring-surface">
                        {avatar ? <ImagePicker round label={S.photoPick} value={avatar} onChange={setAvatar} className="h-[80px]! w-[80px]!" /> : <AvatarPicker onPick={setAvatar} />}
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <Field label={S.givenName} {...f("prenom")} />
                    <Field label={S.familyName} {...f("nom")} />
                </div>
                <Field label={S.phone} icon={<MdPhone size={15} />} {...f("numtel")} />
                <div className="grid grid-cols-[3fr_2fr] gap-2">
                    <Field label={S.address} icon={<MdLocationOn size={15} />} {...f("adressepostal")} />
                    <Field label={S.postalCode} {...f("codepostal")} />
                </div>
                <Field label={S.descriptionLabel} multiline icon={<MdInfo size={15} />} {...f("description")} />
                <div className={`divide-y divide-outline-variant/50 overflow-hidden rounded-[18px] bg-white ${SHADOW}`}>
                    <button type="button" onClick={() => setRib(true)} className="m3-state flex w-full items-center gap-3 px-3 py-2.5 text-start text-[11px] font-medium">
                        <TintIcon tone="tertiary">
                            <MdAccountBalance size={14} />
                        </TintIcon>
                        {S.addRib}
                    </button>
                    <button type="button" onClick={() => push({ name: "advanced" })} className="m3-state flex w-full items-center gap-3 px-3 py-2.5 text-start text-[11px] font-medium">
                        <TintIcon>
                            <MdPerson size={15} />
                        </TintIcon>
                        {S.advancedProfile}
                    </button>
                </div>
            </div>
            <div className="mx-auto w-full max-w-[452px] shrink-0 px-4 pb-3 pt-2">
                <Btn full onClick={save}>
                    {S.update}
                </Btn>
            </div>
            {rib && <RibDialog onClose={() => setRib(false)} />}
        </div>
    );
}

/** Initials avatar with an edit badge; the whole circle opens the picker */
function AvatarPicker({ onPick }: { onPick: (url: string) => void }) {
    const { me } = useSlk();
    return (
        <span className="relative block h-[80px] w-[80px]">
            <Avatar user={me} size={80} />
            <ImagePicker round label={S.photoPick} value={null} onChange={onPick} className="absolute! inset-0 h-full! w-full! border-0! bg-transparent! text-transparent! opacity-0" />
            <span className="pointer-events-none absolute bottom-0 end-0 grid h-6 w-6 place-items-center rounded-full bg-primary text-white ring-2 ring-surface">
                <MdEdit size={12} />
            </span>
        </span>
    );
}

/**
 * The RIB dialog. In the app the value is forced to a sample IBAN and its (broken) check always fails, so the
 * error always shows; the mock keeps that.
 */
function RibDialog({ onClose }: { onClose: () => void }) {
    return (
        <div className="ek-scrim absolute inset-0 z-40 grid place-items-center bg-[#2b1b1f]/45 p-6" onClick={onClose}>
            <div role="dialog" aria-label={S.addRib} className="ek-dialog w-full max-w-[290px] rounded-[24px] bg-surface p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <p className="mb-3 font-fraunces text-[17px] font-semibold">{S.addRib}</p>
                <Field label="IBAN" value="FR2030004500550060667077899" readOnly icon={<MdAccountBalance size={15} />} error errorText={S.invalidRib} />
                <div className="mt-4 flex gap-2">
                    <Btn variant="outline" full className="flex-1" onClick={onClose}>
                        {S.dismiss}
                    </Btn>
                    <Btn full className="flex-1" onClick={onClose}>
                        {S.saveLabel}
                    </Btn>
                </div>
            </div>
        </div>
    );
}

/** Change password: no validation, as in the app, then a dialog */
export function UpdatePasswordScreen() {
    const { back, request, dialog } = useSlk();
    const [v, setV] = useState({ old: "", next: "", confirm: "" });
    const save = () => request(() => dialog({ title: S.updatePassword, message: S.updatePasswordSuccess, confirm: S.ok, onConfirm: back }));
    return (
        <div className="flex h-full flex-col bg-surface">
            <PageBar title={S.updatePassword} />
            <div className="mx-auto flex w-full max-w-[420px] flex-col gap-3 px-4 pt-2">
                <PasswordField label={S.oldPassword} value={v.old} onChange={(old) => setV({ ...v, old })} />
                <PasswordField label={S.newPassword} value={v.next} onChange={(next) => setV({ ...v, next })} />
                <PasswordField label={S.confirmPassword2} value={v.confirm} onChange={(confirm) => setV({ ...v, confirm })} />
                <Btn full className="mt-2" onClick={save}>
                    {S.saveLabel}
                </Btn>
            </div>
        </div>
    );
}

const LINK = (site: string) => new RegExp(`^(https?://)?(www\\.)?${site}\\.com/.+`);

/** Tastes & preferences: the app's option lists as chips, and the social links */
export function AdvancedProfileScreen() {
    const { state, update, request, back, toast } = useSlk();
    const [d, setD] = useState(state.details[ME]);
    const multi = (label: string, n: IconName, key: keyof UserDetails, items: string[], fold?: number) => (
        <Chips label={label} icon={<SIcon name={n} className="h-[11px] w-[11px] text-primary" />} items={items} multi fold={fold} value={d[key]} onChange={(x) => setD({ ...d, [key]: x })} />
    );
    const one = (label: string, n: IconName, key: "fumeur" | "alcohol") => <Chips label={label} icon={<SIcon name={n} className="h-[11px] w-[11px] text-primary" />} items={OPTIONS.yesNo} value={d[key]} onChange={(x) => setD({ ...d, [key]: x as string })} />;
    const links: [string, "facebooklink" | "TwitterLink" | "InstagramLink" | "LinkedinLink", IconName][] = [
        ["facebook", "facebooklink", "facebookOutIcon"],
        ["twitter", "TwitterLink", "xOutIcon"],
        ["instagram", "InstagramLink", "instagramOutIcon"],
        ["linkedin", "LinkedinLink", "linkedinOutIcon"],
    ];
    const bad = (site: string, v: string) => v !== "" && !LINK(site).test(v);
    const save = () => {
        if (links.some(([site, key]) => bad(site, d[key]))) return toast(S.formErrorMessage);
        request(() => {
            update((s) => ({ ...s, details: { ...s.details, [ME]: d } }));
            back();
            toast(S.profileUpdated);
        });
    };
    return (
        <div className="flex h-full flex-col bg-surface">
            <PageBar title={S.advancedProfile} />
            <div className="mx-auto flex min-h-0 w-full max-w-[420px] flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4 pt-1">
                <p className="rounded-[14px] bg-tertiary-container px-3 py-2 text-[10px] leading-snug text-on-tertiary-container">{S.advancedHint}</p>
                <div className="grid grid-cols-2 gap-3">
                    {one(S.smoker, "cigaretteIcon", "fumeur")}
                    {one(S.alcohol, "cupIcon", "alcohol")}
                </div>
                {multi(S.alimentaire, "forkKnifeIcon", "algalimentaire", OPTIONS.allergies)}
                {multi(S.genreSearch, "twoPplIcon", "cherche", OPTIONS.cherche)}
                {multi(S.langues, "languageIcon", "langues", OPTIONS.langues, 10)}
                {multi(S.centres, "heartIcon", "centreinteret", OPTIONS.interets, 6)}
                {multi(S.cherchePlus, "personAdd", "chercherplus", OPTIONS.chercherplus)}
                <div className="flex flex-col gap-2.5">
                    <p className="ps-1 text-[9.5px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant">{S.socials}</p>
                    {links.map(([site, key, icon]) => (
                        <Field key={key} label="" placeholder={`www.${site}.com/johnDOE`} value={d[key]} onChange={(x) => setD({ ...d, [key]: x })} icon={<SIcon name={icon} className="h-[14px] w-[14px]" />} error={bad(site, d[key])} errorText={S.invalidLink} />
                    ))}
                </div>
            </div>
            <div className="mx-auto w-full max-w-[452px] shrink-0 px-4 pb-3 pt-2">
                <Btn full onClick={save}>
                    {S.saveLabel}
                </Btn>
            </div>
        </div>
    );
}
