import { type ComponentType, useEffect, useMemo, useRef, useState } from "react";
import { MdClose, MdDarkMode, MdErrorOutline, MdFavorite, MdFilterList, MdInfo, MdLightMode, MdLogout, MdRestaurant, MdRestaurantMenu, MdSchedule, MdSearch, MdSend } from "react-icons/md";
import { AreaCard, CARD_GRID, CategoryCard, Dialog, EkIcon, ThemeToggle, FormButton, IngredientCard, MealCard, NoData, SearchField, SectionHeader, CoveredCard } from "./components.tsx";
import { categories, ingredientImage, MEAL_BY_ID, matchIngredients, type Meal, meals, pantry, timeOfDay } from "./data.ts";
import { BackupRestore, BookFilled, BookOutlined, BowlFilled, BowlOutline, ChefHatFilled, ChefHatOutlined, Refresh, RestaurantFilled, RestaurantOutline, RiceBowlFilled, SideNavigation } from "./icons.tsx";
import { type ChatMessage, type EkTab, useEk } from "./state.ts";

type Icon = ComponentType<{ size?: number; className?: string }>;

/** NavItemUtils.kt: label, icons and the top bar each tab shows */
const TABS: { tab: EkTab; label: string; icon: Icon; activeIcon: Icon; title: string; description: string }[] = [
    { tab: "home", label: "Home", icon: RestaurantOutline, activeIcon: RestaurantFilled, title: "Hello there!", description: "Welcome to EasyKitchen" },
    { tab: "meals", label: "Meals", icon: BookOutlined, activeIcon: BookFilled, title: "Meals", description: "Discover new recipes!" },
    { tab: "planner", label: "Planner", icon: BowlOutline, activeIcon: BowlFilled, title: "Pantry Match", description: "Pick ingredients and see what you can cook" },
    { tab: "chef", label: "Chief", icon: ChefHatOutlined, activeIcon: ChefHatFilled, title: "AI Chef Assistant", description: "Ask me anything about cooking!" },
];

const DAILY_LIMIT = 5;

/** MainScreen: top bar, the selected tab, bottom navigation and the navigation drawer */
export function MainShell() {
    const { state, wide, update, push, replace } = useEk();
    const [drawer, setDrawer] = useState(false);
    const [confirm, setConfirm] = useState<"logout" | "clear" | null>(null);
    const current = TABS.find((t) => t.tab === state.tab)!;
    const setTab = (tab: EkTab) => update((s) => ({ ...s, tab }));

    const action =
        state.tab === "home" ? (
            <span className="flex items-center gap-0.5">
                <ThemeToggle className="mt-0.5" />
                {!wide && (
                    <TopAction label="Open menu" onClick={() => setDrawer(true)}>
                        <SideNavigation size={19} />
                    </TopAction>
                )}
            </span>
        ) : state.tab === "meals" ? (
            <TopAction label="Saved meals" onClick={() => push({ name: "saved" })}>
                <MdFavorite size={19} />
            </TopAction>
        ) : state.tab === "planner" ? (
            <TopAction label="My basket" onClick={() => push({ name: "basket" })}>
                <span className="relative">
                    <RiceBowlFilled size={19} />
                    {state.basket.length > 0 && (
                        <span key={state.basket.length} className="ek-pop absolute -right-2 -top-1.5 grid h-[14px] min-w-[14px] place-items-center rounded-full bg-primary px-1 text-[9px] font-bold text-on-primary ring-2 ring-surface">
                            {state.basket.length}
                        </span>
                    )}
                </span>
            </TopAction>
        ) : state.sent < DAILY_LIMIT ? (
            <TopAction label="Clear chat" onClick={() => setConfirm("clear")}>
                <Refresh size={19} />
            </TopAction>
        ) : null;

    return (
        <div className="relative flex h-full bg-surface">
            {/* Foldables and tablets: M3 navigation rail, with the drawer's menu button on top */}
            {wide && (
                <nav className="flex w-[64px] shrink-0 flex-col items-center gap-3 border-r border-outline-variant/40 bg-surface pt-2.5" aria-label="App navigation">
                    <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu" title="Open menu" className="m3-state mb-2 grid h-9 w-9 place-items-center rounded-full text-primary">
                        <SideNavigation size={19} />
                    </button>
                    {TABS.map(({ tab, label, icon: Outline, activeIcon: Filled }) => {
                        const selected = tab === state.tab;
                        const ItemIcon = selected ? Filled : Outline;
                        return (
                            <button key={tab} type="button" onClick={() => setTab(tab)} aria-label={label} aria-current={selected ? "page" : undefined} className="group flex w-full flex-col items-center gap-1">
                                <span className={`m3-state grid h-[30px] w-[46px] place-items-center rounded-[13px] transition-colors duration-200 ${selected ? "bg-primary-container/30 text-primary" : "text-on-surface-variant"}`}>
                                    <ItemIcon size={18} className={`transition-transform duration-500 [transition-timing-function:cubic-bezier(0.34,1.8,0.64,1)] ${selected ? "scale-110" : ""}`} />
                                </span>
                                <span className={`text-[9.5px] leading-none ${selected ? "font-semibold text-primary" : "text-on-surface-variant"}`}>{label}</span>
                            </button>
                        );
                    })}
                </nav>
            )}
            <div className="flex min-w-0 flex-1 flex-col">
            <header className="flex shrink-0 items-start gap-2 px-3 pb-1 pt-2.5">
                <div className="min-w-0 flex-1">
                    <h1 className="truncate text-[18px] font-bold leading-tight text-primary">{current.title}</h1>
                    <p className="truncate text-[11px] font-medium text-on-surface-variant">{current.description}</p>
                </div>
                {action}
            </header>

            <div key={state.tab} className="relative min-h-0 flex-1">
                {state.tab === "home" && <HomeTab />}
                {state.tab === "meals" && <MealsTab />}
                {state.tab === "planner" && <PlannerTab />}
                {state.tab === "chef" && <ChefTab />}
            </div>

            {/* BottomNavBar.kt: a plain row; only the selected item shows its label */}
            {!wide && (
            <nav className="flex h-[62px] shrink-0 items-center justify-evenly bg-surface px-1.5" aria-label="App navigation">
                {TABS.map(({ tab, label, icon: Outline, activeIcon: Filled }) => {
                    const selected = tab === state.tab;
                    const ItemIcon = selected ? Filled : Outline;
                    return (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => setTab(tab)}
                            aria-label={label}
                            aria-current={selected ? "page" : undefined}
                            className={`m3-state flex min-w-[52px] flex-col items-center rounded-[13px] px-2.5 py-1.5 transition-colors duration-200 ${selected ? "bg-primary-container/20 text-primary" : "text-on-surface-variant"}`}
                        >
                            <ItemIcon size={19} className={`transition-transform duration-500 [transition-timing-function:cubic-bezier(0.34,1.8,0.64,1)] ${selected ? "scale-115" : ""}`} />
                            {selected && <span className="ek-fade-in mt-1 text-[9.5px] font-semibold leading-none">{label}</span>}
                        </button>
                    );
                })}
            </nav>
            )}
            </div>

            {drawer && (
                <Drawer
                    onClose={() => setDrawer(false)}
                    onSelect={(tab) => {
                        setTab(tab);
                        setDrawer(false);
                    }}
                    onLogout={() => setConfirm("logout")}
                />
            )}
            {confirm === "logout" && (
                <Dialog
                    icon={<MdLogout size={24} className="text-error" />}
                    title="Disconnect Account"
                    text="Are you sure you want to disconnect? You'll need to log in again to access your account."
                    confirm="Disconnect"
                    danger
                    onDismiss={() => setConfirm(null)}
                    onConfirm={() => {
                        update((s) => ({ ...s, loggedIn: false, tab: "home" }));
                        replace({ name: "login" });
                    }}
                />
            )}
            {confirm === "clear" && (
                <Dialog
                    title="Clear Chat"
                    text="Are you sure you want to clear all chat messages? This action cannot be undone."
                    confirm="Clear All"
                    onDismiss={() => setConfirm(null)}
                    onConfirm={() => {
                        update((s) => ({ ...s, chat: [] }));
                        setConfirm(null);
                    }}
                />
            )}
        </div>
    );
}

function TopAction({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
    return (
        <button type="button" onClick={onClick} aria-label={label} title={label} className="m3-state mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full text-primary">
            {children}
        </button>
    );
}

/** Drawer.kt: gradient icon header, the four destinations, About and Disconnect at the bottom */
function Drawer({ onClose, onSelect, onLogout }: { onClose: () => void; onSelect: (tab: EkTab) => void; onLogout: () => void }) {
    const { state, dark, toggleTheme } = useEk();
    return (
        <div className="absolute inset-0 z-30" onClick={onClose}>
            <div className="ek-scrim absolute inset-0 bg-black/40" />
            <aside className="ek-drawer phone-scroll absolute inset-y-0 left-0 flex w-[80%] max-w-[250px] flex-col overflow-y-auto rounded-r-[16px] bg-surface px-2.5 pb-3 *:shrink-0" onClick={(e) => e.stopPropagation()} aria-label="Navigation drawer">
                <div className="px-2 py-5">
                    <EkIcon className="h-[42px] w-[42px]" />
                    <p className="mt-2.5 text-[18px] font-extrabold text-on-surface">EasyKitchen</p>
                    <p className="text-[11px] text-on-surface-variant">Your Personal Sous Chef</p>
                </div>
                <p className="px-2 pb-1.5 pt-2 text-[11px] font-bold text-primary">Navigation</p>
                {TABS.map(({ tab, title, icon: Outline, activeIcon: Filled }) => {
                    const selected = tab === state.tab;
                    const ItemIcon = selected ? Filled : Outline;
                    return (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => onSelect(tab)}
                            className={`m3-state flex h-[38px] items-center gap-3 rounded-[11px] px-3 text-left text-[12.5px] ${selected ? "bg-primary-container/60 font-bold text-primary" : "text-on-surface-variant"}`}
                        >
                            <ItemIcon size={17} /> {title}
                        </button>
                    );
                })}
                <div className="flex-1" />
                <hr className="my-2.5 border-outline-variant" />
                <button type="button" role="switch" aria-checked={dark} onClick={toggleTheme} className="m3-state flex items-center gap-3 rounded-[8px] p-2 text-left text-[12.5px] font-medium text-on-surface">
                    {dark ? <MdDarkMode size={16} /> : <MdLightMode size={16} />}
                    <span className="flex-1">Dark theme</span>
                    <span className={`relative h-[18px] w-[32px] shrink-0 rounded-full border-2 transition-colors duration-200 ${dark ? "border-primary bg-primary" : "border-outline bg-surface-container-highest"}`}>
                        <span className={`absolute top-1/2 -translate-y-1/2 rounded-full transition-all duration-300 [transition-timing-function:cubic-bezier(0.34,1.8,0.64,1)] ${dark ? "left-[15px] h-[11px] w-[11px] bg-on-primary" : "left-[3px] h-[8px] w-[8px] bg-outline"}`} />
                    </span>
                </button>
                <a href="https://kvrae.github.io/EasyKitchenWebsite/" target="_blank" rel="noopener noreferrer" className="m3-state flex items-center gap-3 rounded-[8px] p-2 text-[12.5px] font-medium text-on-surface">
                    <MdInfo size={16} /> About EasyKitchen
                </a>
                <button type="button" onClick={onLogout} className="m3-state flex items-center gap-3 rounded-[8px] p-2 text-left text-[12.5px] font-medium text-error">
                    <MdLogout size={16} /> Disconnect
                </button>
            </aside>
        </div>
    );
}

/* ---------- Home ---------- */

function Row({ children }: { children: React.ReactNode }) {
    return <div className="phone-scroll flex gap-2 overflow-x-auto px-2.5 pb-3 pt-2">{children}</div>;
}

/** Up to 3 meals from each of the most common categories, 10 in all (the "Popular picks" fallback) */
function popularPicks(): Meal[] {
    const counts = new Map<string, number>();
    for (const m of meals) counts.set(m.category, (counts.get(m.category) ?? 0) + 1);
    const ordered = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
    return ordered.flatMap((c) => meals.filter((m) => m.category === c).slice(0, 3)).slice(0, 10);
}

function HomeTab() {
    const { state, push } = useEk();
    const time = timeOfDay();
    const ideas = useMemo(() => meals.filter((m) => time.categories.includes(m.category)).slice(0, 10), [time]);
    const picks = useMemo(popularPicks, []);
    const last = state.lastViewed ? MEAL_BY_ID[state.lastViewed] : null;

    return (
        <div className="phone-scroll h-full overflow-y-auto pb-6">
            <div className="px-2.5 py-2">
                <button type="button" onClick={() => push({ name: "search" })} className="flex h-[38px] w-full items-center gap-2 rounded-[11px] border border-outline px-2.5 text-left text-[12.5px] text-on-surface-variant">
                    <MdSearch size={17} /> Search For meals
                </button>
            </div>
            {last && (
                <section className="mt-1.5">
                    <SectionHeader icon={BackupRestore}>Continue where you left off</SectionHeader>
                    <div className="px-2.5 pb-4 pt-2 medium:max-w-[340px]">
                        <MealCard meal={last} full />
                    </div>
                </section>
            )}
            <section className="mt-1.5">
                <SectionHeader icon={MdRestaurant}>Categories</SectionHeader>
                <Row>
                    {categories.map((c) => (
                        <CategoryCard key={c} name={c} />
                    ))}
                </Row>
            </section>
            <section className="mt-2">
                <SectionHeader icon={MdSchedule}>Ideas for {time.label}</SectionHeader>
                <Row>
                    {ideas.map((m) => (
                        <MealCard key={m.id} meal={m} />
                    ))}
                </Row>
            </section>
            <section className="mt-2">
                <SectionHeader icon={MdRestaurant}>Popular picks for you</SectionHeader>
                <Row>
                    {picks.map((m) => (
                        <AreaCard key={m.id} meal={m} />
                    ))}
                </Row>
            </section>
        </div>
    );
}

/* ---------- Meals ---------- */

type Sort = "A-Z" | "Z-A" | "Category" | "Area";
interface Filters {
    sort: Sort | null;
    categories: string[];
    areas: string[];
}
const NO_FILTERS: Filters = { sort: null, categories: [], areas: [] };

function MealsTab() {
    const [query, setQuery] = useState("");
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);
    const [sheet, setSheet] = useState(false);
    const active = filters.sort !== null || filters.categories.length > 0 || filters.areas.length > 0;

    const list = useMemo(() => {
        const q = query.trim().toLowerCase();
        const result = meals.filter(
            (m) =>
                (!q || m.name.toLowerCase().includes(q)) &&
                (filters.categories.length === 0 || filters.categories.includes(m.category)) &&
                (filters.areas.length === 0 || filters.areas.includes(m.area))
        );
        const by = { "A-Z": (a: Meal, b: Meal) => a.name.localeCompare(b.name), "Z-A": (a: Meal, b: Meal) => b.name.localeCompare(a.name), Category: (a: Meal, b: Meal) => a.category.localeCompare(b.category), Area: (a: Meal, b: Meal) => a.area.localeCompare(b.area) };
        return filters.sort ? [...result].sort(by[filters.sort]) : result;
    }, [query, filters]);

    return (
        <div className="relative flex h-full flex-col">
            <div className="px-2.5 py-1.5">
                <SearchField
                    value={query}
                    onChange={setQuery}
                    placeholder="Search meals..."
                    trailing={
                        <button type="button" onClick={() => setSheet(true)} aria-label="Filter meals" className={`m3-state grid h-9 w-9 place-items-center rounded-full ${active ? "text-primary" : "text-on-surface-variant"}`}>
                            <MdFilterList size={20} />
                        </button>
                    }
                />
            </div>
            <div className="phone-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-4 pt-1">
                {list.length ? (
                    <div className={CARD_GRID}>
                        {list.map((m) => (
                            <CoveredCard key={m.id} meal={m} />
                        ))}
                    </div>
                ) : (
                    <NoData message="No meals found matching your filters" />
                )}
            </div>
            {sheet && <FilterSheet value={filters} onApply={(f) => { setFilters(f); setSheet(false); }} onClose={() => setSheet(false)} />}
        </div>
    );
}

/** FilterBottomSheet.kt: sort chips, category and area chips, Clear All / Apply */
function FilterSheet({ value, onApply, onClose }: { value: Filters; onApply: (f: Filters) => void; onClose: () => void }) {
    const [draft, setDraft] = useState(value);
    const cats = [...new Set(meals.map((m) => m.category))].sort();
    const areas = [...new Set(meals.map((m) => m.area))].sort();
    const toggle = (key: "categories" | "areas", v: string) => setDraft((d) => ({ ...d, [key]: d[key].includes(v) ? d[key].filter((x) => x !== v) : [...d[key], v] }));
    const chip = (selected: boolean, on: string) => `m3-state rounded-[6px] border px-2.5 py-1 text-[11px] font-medium ${selected ? `${on} border-transparent` : "border-outline text-on-surface-variant"}`;

    return (
        <div className="absolute inset-0 z-30 flex flex-col justify-end" onClick={onClose}>
            <div className="ek-scrim absolute inset-0 bg-black/40" />
            <div className="ek-sheet phone-scroll relative mx-auto max-h-[92%] w-full max-w-[440px] overflow-y-auto rounded-t-[16px] bg-surface px-3 pb-3" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Filter Meals">
                <span className="mx-auto mb-1 mt-2 block h-1 w-8 rounded-full bg-on-surface-variant/40" />
                <div className="flex items-center justify-between py-1">
                    <p className="text-[17px] font-bold text-on-surface">Filter Meals</p>
                    <button type="button" onClick={onClose} aria-label="Close" className="m3-state grid h-8 w-8 place-items-center rounded-full text-on-surface-variant">
                        <MdClose size={18} />
                    </button>
                </div>
                <p className="mt-2 text-[13px] font-semibold text-primary">Sort By</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(["A-Z", "Z-A", "Category", "Area"] as Sort[]).map((s) => (
                        <button key={s} type="button" onClick={() => setDraft((d) => ({ ...d, sort: d.sort === s ? null : s }))} className={chip(draft.sort === s, "bg-primary-container text-on-primary-container")}>
                            {s}
                        </button>
                    ))}
                </div>
                <hr className="my-3 border-outline-variant" />
                <p className="text-[13px] font-semibold text-primary">Categories</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {cats.map((c) => (
                        <button key={c} type="button" onClick={() => toggle("categories", c)} className={chip(draft.categories.includes(c), "bg-secondary-container text-on-secondary-container")}>
                            {c}
                        </button>
                    ))}
                </div>
                <hr className="my-3 border-outline-variant" />
                <p className="text-[13px] font-semibold text-primary">Areas</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {areas.map((a) => (
                        <button key={a} type="button" onClick={() => toggle("areas", a)} className={chip(draft.areas.includes(a), "bg-tertiary-container text-on-tertiary-container")}>
                            {a}
                        </button>
                    ))}
                </div>
                {/* Tablets (short, landscape): kept in view while the chips scroll, so Apply is always reachable */}
                <div className="mt-4 flex gap-2 expanded:sticky expanded:-bottom-3 expanded:-mx-3 expanded:bg-surface expanded:px-3 expanded:pb-3 expanded:pt-2">
                    <button type="button" onClick={() => setDraft(NO_FILTERS)} className="m3-state flex-1 rounded-full text-[12px] font-medium text-primary">
                        Clear All
                    </button>
                    <FormButton className="flex-1" onClick={() => onApply(draft)}>
                        Apply
                    </FormButton>
                </div>
            </div>
        </div>
    );
}

/* ---------- Pantry Match ---------- */

function PlannerTab() {
    const { state, push, toggleBasket } = useEk();
    const [query, setQuery] = useState("");
    const list = pantry.filter((i) => i.toLowerCase().includes(query.trim().toLowerCase()));
    const count = state.basket.length;
    const find = () => push({ name: "filtered", ingredients: state.basket });
    return (
        <div className="flex h-full">
            <div className="relative flex min-w-0 flex-1 flex-col px-1.5 pt-1">
                <div className="px-1 pb-2">
                    <SearchField value={query} onChange={setQuery} placeholder="Search ingredients..." />
                </div>
                <div className="phone-scroll min-h-0 flex-1 overflow-y-auto px-1 pb-16 expanded:pb-4">
                    {list.length ? (
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
                            {list.map((i) => (
                                <IngredientCard key={i} name={i} />
                            ))}
                        </div>
                    ) : (
                        <NoData message={`No ingredients found matching "${query}"`} />
                    )}
                </div>
                {count >= 2 && (
                    <button
                        type="button"
                        onClick={find}
                        className="ek-fab m3-state absolute bottom-3 right-3 flex h-[40px] items-center gap-1.5 rounded-[12px] bg-primary px-3.5 text-[12px] font-bold text-on-primary shadow-lg shadow-primary/30 expanded:hidden"
                    >
                        <MdSearch size={17} /> Find Recipes ({count})
                    </button>
                )}
            </div>

            {/* Tablets: the basket stays open beside the grid (list-detail), instead of a separate screen */}
            <aside className="hidden w-[190px] shrink-0 flex-col border-l border-outline-variant/40 bg-surface-container-low expanded:flex" aria-label="My Basket">
                <div className="px-3 pb-2 pt-2.5">
                    <p className="text-[14px] font-bold text-on-surface">My Basket</p>
                    <p className="text-[10.5px] text-on-surface-variant">{count ? `${count} ingredient${count === 1 ? "" : "s"} selected` : "Start selecting ingredients to find amazing recipes!"}</p>
                </div>
                <ul className="phone-scroll flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-2">
                    {state.basket.map((name) => (
                        <li key={name} className="ek-rise flex h-[38px] shrink-0 items-center gap-2 rounded-[8px] bg-primary-container/40 px-2">
                            <span className="grid h-[26px] w-[26px] place-items-center rounded-[6px] bg-primary/15 p-0.5">
                                <img src={ingredientImage(name)} alt="" className="h-full w-full object-contain" />
                            </span>
                            <span className="min-w-0 flex-1 truncate text-[11.5px] font-semibold text-on-surface">{name}</span>
                            <button type="button" onClick={() => toggleBasket(name)} aria-label={`Remove ${name}`} className="m3-state grid h-[20px] w-[20px] place-items-center rounded-[6px] bg-primary/20 text-on-surface">
                                <MdClose size={11} />
                            </button>
                        </li>
                    ))}
                </ul>
                <div className="p-2.5">
                    <button type="button" onClick={find} disabled={count < 2} className="m3-state flex h-[34px] w-full items-center justify-center gap-1.5 rounded-[8px] bg-primary text-[12px] font-bold text-on-primary disabled:opacity-50">
                        <MdSearch size={14} /> Find Recipes
                    </button>
                </div>
            </aside>
        </div>
    );
}

/* ---------- AI Chef ---------- */

const TIPS = [
    { emoji: "🍳", text: "Ask about recipe ideas", ask: "Any recipe ideas for tonight?" },
    { emoji: "⏱️", text: "Get cooking time estimates", ask: "How long should I cook chicken breast?" },
    { emoji: "🥘", text: "Learn cooking techniques", ask: "How do I make a tomato sauce taste richer?" },
];

/** The app asks Gemini; this demo answers from a few written replies and the sample recipes */
function chefReply(question: string, basket: string[]): string {
    const q = question.toLowerCase();
    if (/idea|tonight|dinner|lunch|recipe|cook (something|what)|suggest/.test(q)) {
        const picks = basket.length ? matchIngredients(basket).perfect.concat(matchIngredients(basket).partial) : meals;
        const [a, b] = [picks[0] ?? meals[0], picks[1] ?? meals[1]];
        return `How about ${a.name} (${a.area}, ${a.category.toLowerCase()})? If you'd like something different, ${b.name} is a great choice too. Open either one from the Meals tab for the full ingredient list and steps.`;
    }
    if (/how long|time|minutes|chicken/.test(q)) {
        return "A boneless chicken breast takes about 20–25 minutes in a 200°C oven, or 6–7 minutes per side in a pan. It's done when the thickest part reaches 74°C. Let it rest for 5 minutes before slicing so it stays juicy.";
    }
    if (/sauce|richer|technique|tomato/.test(q)) {
        return "Cook a spoon of tomato purée in the oil until it darkens before adding the tomatoes, add a pinch of sugar to balance the acidity, and let it simmer gently for at least 20 minutes. A knob of butter or a splash of pasta water at the end makes it silky.";
    }
    return "Good question! Tell me which ingredients you have, or pick some in Pantry Match, and I'll suggest a dish with clear steps.";
}

function ChefAvatar() {
    return (
        <span className="grid h-[24px] w-[24px] shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
            <MdRestaurantMenu size={13} />
        </span>
    );
}

function ChefTab() {
    const { state, update } = useEk();
    const [input, setInput] = useState("");
    const [thinking, setThinking] = useState(false);
    const listRef = useRef<HTMLDivElement>(null);
    const limited = state.sent >= DAILY_LIMIT;

    // Follow the newest message (not on the empty state, which starts at the top)
    useEffect(() => {
        if (state.chat.length) listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }, [state.chat.length, thinking]);

    const send = (text: string) => {
        const question = text.trim();
        if (!question || thinking || limited) return;
        setInput("");
        update((s) => ({ ...s, chat: [...s.chat, { from: "user", text: question }], sent: s.sent + 1 }));
        setThinking(true);
        setTimeout(() => {
            setThinking(false);
            update((s) => ({ ...s, chat: [...s.chat, { from: "chef", text: chefReply(question, s.basket) } as ChatMessage] }));
        }, 1300);
    };

    if (limited && state.chat.length === 0) {
        return (
            <div className="m-4 mt-6 flex flex-col items-center gap-3 rounded-[11px] bg-surface-container-highest/30 p-4 text-center">
                <MdErrorOutline size={44} className="text-primary/60" />
                <p className="text-[13.5px] font-semibold text-on-surface">You've reached your daily message limit of 5. Please try again tomorrow.</p>
                <p className="text-[11px] text-on-surface-variant/70">Try sending your message again or rephrase your question.</p>
            </div>
        );
    }

    return (
        <div className="flex h-full flex-col">
            <div ref={listRef} className="phone-scroll min-h-0 flex-1 overflow-y-auto px-2.5 py-2.5 medium:px-[max(0.625rem,calc(50%-200px))]">
                {state.chat.length === 0 ? (
                    <div className="flex min-h-full flex-col items-center justify-center text-center">
                        <span className="grid h-[42px] w-[42px] place-items-center rounded-[16px] bg-primary/15 text-primary">
                            <MdRestaurantMenu size={21} />
                        </span>
                        <p className="mt-4 text-[17px] font-extrabold text-on-surface">Start Cooking Adventure</p>
                        <p className="mt-1.5 px-4 text-[12px] text-on-surface-variant">Ask your AI Chef Assistant anything about recipes, cooking tips, or meal ideas!</p>
                        <div className="mt-4 flex w-[92%] flex-col gap-2 rounded-[11px] bg-secondary-container/40 p-2.5">
                            {TIPS.map((t) => (
                                <button key={t.text} type="button" onClick={() => send(t.ask)} className="m3-state flex items-center gap-2 rounded-[8px] bg-surface/80 p-2 text-left text-[11px] font-medium text-on-surface">
                                    <span className="w-6 text-[18px]">{t.emoji}</span> {t.text}
                                </button>
                            ))}
                        </div>
                        <p className="mt-3 px-4 text-[10px] text-on-surface-variant/70">Demo: the chef answers with sample replies here. The app asks Gemini.</p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-2.5">
                        {state.chat.map((m, i) =>
                            m.from === "user" ? (
                                <p key={i} className="ek-rise max-w-[85%] self-end rounded-[11px] rounded-br-[3px] bg-primary/90 px-2.5 py-2 text-[12px] leading-[17px] text-on-primary">
                                    {m.text}
                                </p>
                            ) : (
                                <div key={i} className="ek-rise flex max-w-[92%] items-start gap-1.5">
                                    <ChefAvatar />
                                    <p className="rounded-[11px] rounded-tl-[3px] bg-secondary-container/60 px-2.5 py-2 text-[12px] leading-[17px] text-on-secondary-container">{m.text}</p>
                                </div>
                            )
                        )}
                        {thinking && (
                            <div className="flex items-center gap-1.5">
                                <ChefAvatar />
                                <span className="h-3 w-3 animate-spin rounded-full border-2 border-primary/50 border-t-transparent" />
                                <span className="text-[10px] text-on-surface-variant">Chef is thinking...</span>
                            </div>
                        )}
                        {limited && <p className="rounded-[8px] bg-surface-container-highest/40 p-2 text-center text-[11px] text-on-surface-variant">You've reached your daily message limit of 5. Please try again tomorrow.</p>}
                    </div>
                )}
            </div>
            {!limited && (
                <form
                    className="flex shrink-0 items-end gap-2 rounded-t-[16px] bg-surface px-3 py-2.5 medium:px-[max(0.75rem,calc(50%-200px))] border-t border-outline-variant/50 shadow-lg"
                    onSubmit={(e) => {
                        e.preventDefault();
                        send(input);
                    }}
                >
                    <input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Message your Chef..."
                        className="h-[34px] min-w-0 flex-1 rounded-full bg-primary-container/10 px-3.5 text-[12px] text-on-surface outline-none placeholder:text-on-surface-variant/60 focus:bg-primary-container/15"
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || thinking}
                        aria-label="Send"
                        className="m3-state grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-primary text-on-primary disabled:bg-surface-container-highest/50 disabled:text-on-surface-variant"
                    >
                        <MdSend size={15} />
                    </button>
                </form>
            )}
        </div>
    );
}
