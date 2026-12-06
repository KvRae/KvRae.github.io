import data from "./data.json";

/** Sample data in the shape the Easy Kitchen backend serves (TheMealDB fields), taken from TheMealDB. */
export interface Meal {
    id: string;
    name: string;
    category: string;
    area: string;
    image: string;
    /** YouTube link, or "" when there is none */
    youtube: string;
    /** [ingredient, measure] */
    ingredients: [string, string][];
    instructions: string;
}

export const meals = data.meals as Meal[];
export const categories: string[] = data.categories;
export const pantry: string[] = data.pantry;
export const MEAL_BY_ID = Object.fromEntries(meals.map((m) => [m.id, m])) as Record<string, Meal>;

/** Images load from TheMealDB, as in the app */
export const ingredientImage = (name: string) => `https://www.themealdb.com/images/ingredients/${encodeURIComponent(name)}-small.png`;
export const categoryImage = (name: string) => `https://www.themealdb.com/images/category/${name.toLowerCase()}.png`;
/** TheMealDB serves smaller copies: /small (250px) for thumbnails, /medium (500px) for cards */
export const thumb = (url: string, size: "small" | "medium" = "medium") => `${url}/${size}`;

/** HomeViewModel: the meal ideas shown depend on the time of day */
export function timeOfDay(hour = new Date().getHours()) {
    if (hour >= 5 && hour <= 10) return { label: "Breakfast", categories: ["Breakfast", "Dessert", "Starter"] };
    if (hour >= 11 && hour <= 15) return { label: "Lunch", categories: ["Pasta", "Chicken", "Beef", "Lamb", "Pork"] };
    if (hour >= 16 && hour <= 20) return { label: "Dinner", categories: ["Miscellaneous", "Seafood", "Vegetarian", "Vegan", "Side"] };
    return { label: "Late Night", categories: ["Dessert", "Starter", "Side"] };
}

const has = (meal: Meal, ingredient: string) => {
    const want = ingredient.toLowerCase();
    return meal.ingredients.some(([name]) => name.toLowerCase().includes(want) || want.includes(name.toLowerCase()));
};

/** Pantry Match: meals with all the selected ingredients, then meals with some of them */
export function matchIngredients(selected: string[]) {
    const scored = meals.map((meal) => ({ meal, hits: selected.filter((i) => has(meal, i)).length })).filter((s) => s.hits > 0);
    scored.sort((a, b) => b.hits - a.hits);
    return {
        perfect: scored.filter((s) => s.hits === selected.length).map((s) => s.meal),
        partial: scored.filter((s) => s.hits < selected.length).map((s) => s.meal),
    };
}

export function searchMeals(query: string) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return meals.filter((m) => [m.name, m.category, m.area].some((v) => v.toLowerCase().includes(q)));
}
