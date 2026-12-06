import { type UIEvent, useEffect, useState } from "react";
import { MdArrowBack, MdClose, MdFavorite, MdFavoriteBorder, MdFormatListBulleted, MdPlace, MdRestaurant, MdSchedule, MdSearch } from "react-icons/md";
import { BackBar, CARD_GRID, CoveredCard, Dialog, Img, NoData } from "./components.tsx";
import { ingredientImage, MEAL_BY_ID, matchIngredients, type Meal, meals, searchMeals } from "./data.ts";
import { Ingredients, OndemandVideo } from "./icons.tsx";
import { useEk } from "./state.ts";

/** SearchScreen: rounded search field; empty, results and no-results states */
export function SearchScreen() {
    const { back } = useEk();
    const [query, setQuery] = useState("");
    const results = searchMeals(query);
    return (
        <div className="flex h-full flex-col bg-surface">
            <div className="flex flex-col gap-2 px-2.5 py-2">
                <button type="button" onClick={back} aria-label="Back" className="m3-state grid h-8 w-8 place-items-center rounded-full text-primary">
                    <MdArrowBack size={18} />
                </button>
                <label className="flex h-[38px] items-center gap-2 rounded-full bg-primary-container/10 px-3.5 focus-within:bg-primary-container/15">
                    <MdSearch size={15} className="text-primary" />
                    <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search meals, categories, areas..." className="min-w-0 flex-1 bg-transparent text-[12.5px] text-on-surface outline-none placeholder:text-on-surface-variant" />
                </label>
            </div>
            <div className="phone-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-4">
                {!query.trim() ? (
                    <div className="flex h-full flex-col items-center justify-center px-5 text-center">
                        <MdSearch size={52} className="text-primary/30" />
                        <p className="mt-2 text-[17px] font-extrabold text-on-surface">Start Searching</p>
                        <p className="mt-1 text-[12px] text-on-surface-variant">Search for meals by name, category, or area of origin</p>
                    </div>
                ) : results.length ? (
                    <div className={`${CARD_GRID} pt-1`}>
                        {results.map((m) => (
                            <CoveredCard key={m.id} meal={m} />
                        ))}
                    </div>
                ) : (
                    <NoData message={`No meals found for "${query.trim()}"`} subtitle="Try searching for different keywords like meal name, category, or area." />
                )}
            </div>
        </div>
    );
}

/** MealDetailsScreen: fading hero image, rounded sheet, info pills, Ingredients / Instructions tabs, YouTube FAB */
export function MealDetailsScreen({ id }: { id: string }) {
    const { state, back, update, toggleFavorite } = useEk();
    const meal = MEAL_BY_ID[id];
    const [scroll, setScroll] = useState(0);
    const [tab, setTab] = useState<"ingredients" | "instructions">("ingredients");
    const [videoOpen, setVideoOpen] = useState(false);
    const [videoLabel, setVideoLabel] = useState(false);

    useEffect(() => {
        update((s) => ({ ...s, lastViewed: id }));
    }, [id, update]);

    if (!meal) return <NoData />;
    const favorite = state.favorites.includes(meal.id);
    const HERO = 190; // px of scroll over which the image fades (300dp in the app)
    const heroAlpha = Math.max(0, 1 - scroll / HERO);
    const collapsed = heroAlpha === 0;
    const Heart = favorite ? MdFavorite : MdFavoriteBorder;
    const circle = "m3-state grid h-[30px] w-[30px] place-items-center rounded-full bg-surface text-tertiary shadow-sm";

    return (
        <div className="relative h-full bg-surface">
            {/* Foldable/tablet: two panes, photo on the left and the recipe scrolling on the right (split at the hinge) */}
            <div className="phone-scroll h-full overflow-y-auto medium:grid medium:grid-cols-2 medium:overflow-hidden" onScroll={(e: UIEvent<HTMLDivElement>) => setScroll(e.currentTarget.scrollTop)}>
                <div style={{ opacity: heroAlpha }} className="medium:h-full medium:!opacity-100">
                    <Img src={meal.image} alt={meal.name} className="aspect-[412/300] w-full medium:aspect-auto medium:h-full" />
                </div>
                <div className="phone-scroll relative -mt-[32px] min-h-[calc(100%-160px)] rounded-t-[21px] bg-surface px-4 pb-14 pt-5 medium:mt-0 medium:h-full medium:min-h-0 medium:overflow-y-auto medium:rounded-none">
                    <h1 className="text-[22px] font-extrabold leading-tight text-primary">{meal.name}</h1>
                    <div className="phone-scroll mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
                        {[
                            { icon: MdPlace, text: meal.area || "N/A" },
                            { icon: MdRestaurant, text: meal.category || "N/A" },
                            { icon: MdSchedule, text: "N/A" },
                        ].map(({ icon: Icon, text }, i) => (
                            <span key={i} className="flex shrink-0 items-center gap-1.5 rounded-[9px] bg-primary/12 px-2.5 py-1.5 text-[11px] font-medium text-on-surface">
                                <Icon size={13} className="text-primary" /> {text}
                            </span>
                        ))}
                    </div>
                    <div className="mt-4 rounded-[13px] bg-secondary-container/25 p-3">
                        <div className="flex gap-1 rounded-[11px] bg-surface p-1" role="tablist">
                            {([
                                { id: "ingredients", label: "Ingredients", icon: Ingredients },
                                { id: "instructions", label: "Instructions", icon: MdFormatListBulleted },
                            ] as const).map(({ id: t, label, icon: Icon }) => (
                                <button
                                    key={t}
                                    type="button"
                                    role="tab"
                                    aria-selected={tab === t}
                                    onClick={() => setTab(t)}
                                    className={`m3-state flex flex-1 items-center justify-center gap-1.5 rounded-[9px] px-2 py-2 text-[11px] transition-colors ${tab === t ? "bg-primary/15 font-semibold text-primary" : "text-on-surface-variant"}`}
                                >
                                    <Icon size={13} /> {label}
                                </button>
                            ))}
                        </div>
                        <div key={tab} className="ek-fade-in mt-4">
                            {tab === "ingredients" ? (
                                <ul className="flex flex-col gap-2">
                                    {meal.ingredients.map(([name, measure]) => (
                                        <li key={name} className="grid grid-cols-[1fr_0.65fr] gap-2.5">
                                            <span className="flex items-center gap-1.5 rounded-[6px] bg-surface/50 px-2 py-1.5 text-[12px] text-on-surface">
                                                <b className="text-primary">•</b> {name}
                                            </span>
                                            <span className="grid place-items-center rounded-[6px] bg-primary/10 px-1.5 py-1.5 text-center text-[11.5px] font-medium text-primary">{measure || "—"}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="whitespace-pre-line text-[13px] leading-[1.55] text-on-surface">{meal.instructions}</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Over the image: round back and favorite buttons; once it has faded, a regular top bar (phones only) */}
            <div className={`ek-fade-in absolute inset-x-0 top-0 z-10 shadow-sm medium:hidden ${collapsed ? "" : "hidden"}`}>
                <BackBar
                    title={meal.name}
                    onBack={back}
                    action={
                        <button type="button" onClick={() => toggleFavorite(meal.id)} aria-label="Favorite" className="m3-state grid h-9 w-9 place-items-center rounded-full text-tertiary">
                            <Heart size={19} />
                        </button>
                    }
                />
            </div>
            <div className={`absolute inset-x-0 top-0 z-10 justify-between p-2.5 medium:right-1/2 medium:flex medium:!opacity-100 ${collapsed ? "hidden" : "flex"}`} style={{ opacity: Math.max(heroAlpha, 0.4) }}>
                <button type="button" onClick={back} aria-label="Back" className={circle}>
                    <MdArrowBack size={17} />
                </button>
                <button type="button" onClick={() => toggleFavorite(meal.id)} aria-label={favorite ? "Remove from favorites" : "Add to favorites"} className={circle}>
                    <Heart size={17} className={favorite ? "ek-pop" : ""} />
                </button>
            </div>

            {meal.youtube && (
                <button
                    type="button"
                    onClick={() => {
                        setVideoLabel(true);
                        setVideoOpen(true);
                    }}
                    className="m3-state absolute bottom-3 right-3 z-10 flex h-[38px] items-center gap-1.5 rounded-full bg-primary-container px-3 text-[11px] font-medium text-on-primary-container shadow-lg"
                >
                    <OndemandVideo size={17} className="text-primary" />
                    {videoLabel && <span className="ek-fade-in">Available on Youtube</span>}
                </button>
            )}
            {videoOpen && (
                <Dialog
                    title="Youtube Video"
                    text="Do you want to watch this video?"
                    confirm="Watch"
                    onDismiss={() => setVideoOpen(false)}
                    onConfirm={() => {
                        window.open(meal.youtube, "_blank", "noopener,noreferrer");
                        setVideoOpen(false);
                    }}
                />
            )}
        </div>
    );
}

/** FilteredMealsScreen: a category's meals, or Pantry Match results (perfect matches, then other suggestions) */
export function FilteredMealsScreen({ category, ingredients }: { category?: string; ingredients?: string[] }) {
    const { back } = useEk();
    const byIngredients = !!ingredients;
    const { perfect, partial } = byIngredients ? matchIngredients(ingredients) : { perfect: meals.filter((m) => m.category === category), partial: [] as Meal[] };
    const empty = perfect.length === 0 && partial.length === 0;

    return (
        <div className="flex h-full flex-col bg-surface">
            <BackBar title={byIngredients ? "Recipes Found" : `Meals in ${category}`} onBack={back} />
            <div className="phone-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-4">
                {empty ? (
                    <NoData message={byIngredients ? "No meals found with the selected ingredients" : `No meals found in ${category}`} />
                ) : (
                    <>
                        {perfect.length > 0 && (
                            <>
                                <div className="px-1 py-2">
                                    <p className="text-[14px] font-bold text-primary">{byIngredients ? "Perfect Matches" : `Meals in ${category}`}</p>
                                    <p className="text-[11px] text-on-surface-variant">{byIngredients ? `Recipes with all your ingredients (${perfect.length})` : `Fresh picks from ${category} (${perfect.length})`}</p>
                                </div>
                                <div className={CARD_GRID}>
                                    {perfect.map((m) => (
                                        <CoveredCard key={m.id} meal={m} />
                                    ))}
                                </div>
                            </>
                        )}
                        {partial.length > 0 && (
                            <>
                                <div className="px-1 pb-2 pt-4">
                                    <p className="text-[14px] font-bold text-secondary">Other Suggestions</p>
                                    <p className="text-[11px] text-on-surface-variant">Recipes with some of your ingredients ({partial.length})</p>
                                </div>
                                <div className={`${CARD_GRID} rounded-[11px] bg-surface-container-highest/30 p-1.5`}>
                                    {partial.map((m) => (
                                        <CoveredCard key={m.id} meal={m} />
                                    ))}
                                </div>
                            </>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

/** BasketScreen: selected ingredients, remove buttons, and a pinned "Find Recipes" card from two items */
export function BasketScreen() {
    const { state, back, push, toggleBasket } = useEk();
    const n = state.basket.length;
    return (
        <div className="flex h-full flex-col bg-surface">
            <BackBar title="My Basket" subtitle={n ? `${n} ingredient${n === 1 ? "" : "s"} selected` : undefined} onBack={back} />
            {n === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center px-5 text-center">
                    <MdSearch size={78} className="text-primary/30" />
                    <p className="mt-4 text-[17px] font-bold text-on-surface">Your basket is empty</p>
                    <p className="mt-1.5 text-[12px] text-on-surface-variant">Start selecting ingredients to find amazing recipes!</p>
                    <button type="button" onClick={back} className="m3-state mt-5 rounded-[8px] bg-primary px-4 py-2.5 text-[12px] font-medium text-on-primary">
                        Browse Ingredients
                    </button>
                </div>
            ) : (
                <>
                    <ul className="phone-scroll grid min-h-0 flex-1 content-start gap-2 overflow-y-auto p-2.5 medium:grid-cols-2 expanded:grid-cols-3">
                        {state.basket.map((name) => (
                            <li key={name} className="ek-rise flex h-[52px] shrink-0 items-center gap-2.5 rounded-[8px] bg-primary-container/40 px-2.5">
                                <span className="grid h-[36px] w-[36px] place-items-center rounded-[8px] bg-primary/15 p-1">
                                    <Img src={ingredientImage(name)} fit="contain" className="h-full w-full bg-transparent" />
                                </span>
                                <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-on-surface">{name}</span>
                                <button type="button" onClick={() => toggleBasket(name)} aria-label={`Remove ${name}`} className="m3-state grid h-[26px] w-[26px] place-items-center rounded-[10px] bg-primary/20 text-on-surface">
                                    <MdClose size={13} />
                                </button>
                            </li>
                        ))}
                    </ul>
                    {n >= 2 && (
                        <div className="ek-sheet mx-auto w-full max-w-[440px] shrink-0 rounded-t-[16px] bg-primary-container p-3.5 text-center text-on-primary-container shadow-lg">
                            <p className="text-[13.5px] font-bold">Ready to find recipes?</p>
                            <p className="text-[11px] opacity-70">You have {n} ingredients selected</p>
                            <button type="button" onClick={() => push({ name: "filtered", ingredients: state.basket })} className="m3-state mt-2.5 flex h-[34px] w-full items-center justify-center gap-1.5 rounded-[8px] bg-primary text-[12px] font-bold text-on-primary">
                                <MdSearch size={14} /> Find Recipes
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

/** SavedMealsScreen: favorites; removing one asks first */
export function SavedMealsScreen() {
    const { state, back, toggleFavorite } = useEk();
    const [removing, setRemoving] = useState<Meal | null>(null);
    const saved = state.favorites.map((id) => MEAL_BY_ID[id]).filter(Boolean);
    return (
        <div className="relative flex h-full flex-col bg-surface">
            <BackBar title="Saved meals" subtitle="Meals you marked as favorites" onBack={back} />
            <div className="phone-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-4">
                {saved.length ? (
                    <div className={`${CARD_GRID} gap-3 pt-1`}>
                        {saved.map((m) => (
                            <CoveredCard key={m.id} meal={m} onHeart={() => setRemoving(m)} />
                        ))}
                    </div>
                ) : (
                    <NoData message="No saved meals yet" subtitle="Tap the heart on any meal to add it here" icon={MdFavoriteBorder} />
                )}
            </div>
            {removing && (
                <Dialog
                    title="Remove from Favorites"
                    text={`Are you sure you want to remove "${removing.name}" from your favorites?`}
                    confirm="Remove"
                    onDismiss={() => setRemoving(null)}
                    onConfirm={() => {
                        toggleFavorite(removing.id);
                        setRemoving(null);
                    }}
                />
            )}
        </div>
    );
}
