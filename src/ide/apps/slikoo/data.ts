import { asset } from "../../../utils/content.ts";

/*
 * Entities from data/datasources/entities, with sample data. The real app loads everything from slikoo.com;
 * here the people, meals and requests are made up. Covers are the app's bundled food photos and TheMealDB
 * pictures (as in the Easy Kitchen mock). The revamp adds what a dining meetup needs to show: who already
 * sits at each table (`guests`), the three-course menu the app asks hosts to describe, and a tint per person
 * for initials avatars (empty `avatar`).
 */

export interface User {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    numtel: string;
    adressepostal: string;
    codepostal: string;
    ville: string;
    description: string;
    avatar: string;
    avatarbanner: string;
    verified: boolean;
    Hasdetails: boolean;
    RIB: string | null;
    /** Initials avatar colour (revamp) */
    tint: string;
}

export interface Meal {
    id: number;
    iduser: number;
    /** Shown as the meal title on the details screen */
    type: string;
    description: string;
    localisation: string;
    nbr: string;
    prix: string;
    theme: string;
    genre: string;
    genrenourriture: string;
    lettre: string;
    /** ISO date; heure is an ISO datetime whose time is at chars 11–15 */
    date: string;
    heure: string;
    avatar: string;
    /** Accepted guests (revamp) */
    guests: number[];
    /** Starter, main, dessert (revamp; the app asks hosts to put them in the description) */
    menu: [string, string, string];
}

export interface UserDetails {
    fumeur: string;
    alcohol: string;
    cherche: string[];
    algalimentaire: string[];
    centreinteret: string[];
    langues: string[];
    chercherplus: string[];
    facebooklink: string;
    InstagramLink: string;
    TwitterLink: string;
    LinkedinLink: string;
}

export interface Notification {
    id: number;
    from: number;
    motif: string;
    kind: "request" | "accepted" | "message" | "review";
    /** Relative time label */
    when: string;
    unread?: boolean;
}

export type Status = "Pending" | "Accepted" | "Rejected" | "Canceled";

/** Requests other users sent to my meals */
export interface Invitation {
    id: number;
    userDemander: number;
    meal: number;
    status: Status;
    motif: string;
}

/** My requests to other people's meals */
export interface Reservation {
    id: number;
    meal: number;
    status: Status;
    motif: string;
}

export interface Feedback {
    provider: number;
    rate: number;
    comment: string;
}

const BANNER = asset("img/slikoo/banner.webp");
const MEALDB = "https://www.themealdb.com/images/media/meals/";

export const ME = 1;

export const USERS: User[] = [
    { id: 1, nom: "Martin", prenom: "Léa", email: "lea.martin@example.com", numtel: "0612345678", adressepostal: "12 rue de la Roquette, Paris", codepostal: "75011", ville: "Paris", description: "J'adore cuisiner pour mes amis et découvrir de nouvelles personnes autour d'un bon repas.", avatar: "", avatarbanner: BANNER, verified: true, Hasdetails: true, RIB: null, tint: "#DB003C" },
    { id: 2, nom: "Bernard", prenom: "Hugo", email: "hugo.bernard@example.com", numtel: "0623456789", adressepostal: "8 rue Oberkampf, Paris", codepostal: "75011", ville: "Paris", description: "Passionné de cuisine italienne.", avatar: "", avatarbanner: BANNER, verified: true, Hasdetails: true, RIB: null, tint: "#E8962A" },
    { id: 3, nom: "Petit", prenom: "Camille", email: "camille.petit@example.com", numtel: "0634567890", adressepostal: "3 place Colbert, Lyon", codepostal: "69001", ville: "Lyon", description: "Brunchs du dimanche et pâtisserie.", avatar: "", avatarbanner: BANNER, verified: true, Hasdetails: true, RIB: null, tint: "#2F7A57" },
    { id: 4, nom: "Moreau", prenom: "Yanis", email: "yanis.moreau@example.com", numtel: "0645678901", adressepostal: "21 rue de l'Aiguillerie, Montpellier", codepostal: "34000", ville: "Montpellier", description: "Lecteur, cuisinier du week-end.", avatar: "", avatarbanner: BANNER, verified: true, Hasdetails: true, RIB: null, tint: "#6B4EAA" },
    { id: 5, nom: "Laurent", prenom: "Inès", email: "ines.laurent@example.com", numtel: "0656789012", adressepostal: "5 rue Lepic, Paris", codepostal: "75018", ville: "Paris", description: "Cuisine du monde et rencontres.", avatar: "", avatarbanner: BANNER, verified: true, Hasdetails: false, RIB: null, tint: "#C2522D" },
];

const at = (time: string) => `1970-01-01T${time}:00`;

export const MEALS: Meal[] = [
    { id: 1, iduser: 2, type: "Dîner italien", description: "Lasagnes maison, salade de roquette et tiramisu", localisation: "Paris 11e, Oberkampf", nbr: "6", prix: "25", theme: "Dîner", genre: "Amis", genrenourriture: "Autre", lettre: "Soirée", date: "2026-12-19T00:00:00", heure: at("20:00"), avatar: `${MEALDB}wtsvxx1511296896.jpg`, guests: [3, 5], menu: ["Salade de roquette", "Lasagnes maison", "Tiramisu"] },
    { id: 2, iduser: 3, type: "Brunch du dimanche", description: "Pancakes, oeufs brouillés, fruits frais et jus pressé", localisation: "Lyon, Croix-Rousse", nbr: "4", prix: "18", theme: "Brunch", genre: "Famille", genrenourriture: "Végétarien", lettre: "Réunion", date: "2026-12-20T00:00:00", heure: at("11:00"), avatar: asset("img/slikoo/petit-dejeuner-sain-frais-fond-bois.webp"), guests: [1, 2], menu: ["Fruits frais", "Pancakes et oeufs brouillés", "Jus pressé"] },
    { id: 3, iduser: 4, type: "Tapas et lecture", description: "Tapas végétariennes autour d'un club de lecture", localisation: "Montpellier, Écusson", nbr: "8", prix: "15", theme: "Cocktail", genre: "Amis", genrenourriture: "Végétarien", lettre: "Soirée", date: "2026-12-22T00:00:00", heure: at("19:00"), avatar: asset("img/slikoo/login.webp"), guests: [2, 3, 5], menu: ["Pan con tomate", "Tapas végétariennes", "Crema catalana"] },
    { id: 4, iduser: 5, type: "Shakshuka et mezze", description: "Shakshuka, houmous, taboulé et pain maison", localisation: "Paris 18e, Montmartre", nbr: "5", prix: "20", theme: "Déjeuner", genre: "Collègues", genrenourriture: "Halal", lettre: "Réunion", date: "2026-12-27T00:00:00", heure: at("12:30"), avatar: `${MEALDB}g373701551450225.jpg`, guests: [], menu: ["Houmous et taboulé", "Shakshuka", "Pain maison et miel"] },
    { id: 5, iduser: 2, type: "Goûter gourmand", description: "Tarte frangipane aux pommes, brownies et thé", localisation: "Lyon, Presqu'île", nbr: "6", prix: "12", theme: "Goûter", genre: "Entre fille", genrenourriture: "Végétarien", lettre: "Anniversaire", date: "2027-01-03T00:00:00", heure: at("16:00"), avatar: `${MEALDB}wxywrq1468235067.jpg`, guests: [3, 4, 5], menu: ["Thé et biscuits", "Tarte frangipane aux pommes", "Brownies"] },
    { id: 6, iduser: 1, type: "Pâtes arrabbiata", description: "Penne arrabbiata, burrata et panna cotta", localisation: "Paris 11e, Roquette", nbr: "4", prix: "16", theme: "Dîner", genre: "Amis", genrenourriture: "Végétarien", lettre: "Soirée", date: "2027-01-08T00:00:00", heure: at("20:30"), avatar: asset("img/slikoo/tomato-plat.webp"), guests: [3], menu: ["Burrata", "Penne arrabbiata", "Panna cotta"] },
    { id: 7, iduser: 3, type: "Desserts et jeux", description: "Brownies chocolat framboise et jeux de société", localisation: "Montpellier, Antigone", nbr: "6", prix: "10", theme: "Goûter", genre: "Amis", genrenourriture: "Végétarien", lettre: "Fête", date: "2027-01-10T00:00:00", heure: at("15:00"), avatar: `${MEALDB}yypvst1511386427.jpg`, guests: [4], menu: ["Jeux de société", "Brownies chocolat framboise", "Chocolat chaud"] },
    { id: 8, iduser: 4, type: "Pasta party", description: "Penne arrabbiata et antipasti à partager", localisation: "Paris 5e, Mouffetard", nbr: "10", prix: "14", theme: "Dîner", genre: "Amis", genrenourriture: "Végétalien", lettre: "Fête", date: "2027-01-15T00:00:00", heure: at("19:30"), avatar: `${MEALDB}ustsqw1468250014.jpg`, guests: [2, 5, 3], menu: ["Antipasti", "Penne arrabbiata", "Affogato"] },
];

/** Oldest first; the tab shows them newest first, like the app */
export const NOTIFICATIONS: Notification[] = [
    { id: 1, from: 4, kind: "review", when: "3 d", motif: "a laissé un avis sur votre dîner : « Très bon repas, à refaire ! »" },
    { id: 2, from: 3, kind: "accepted", when: "1 d", motif: "a accepté votre demande pour « Brunch du dimanche »." },
    { id: 3, from: 3, kind: "message", when: "5 h", motif: "Merci pour l'invitation, j'apporte le dessert." },
    { id: 4, from: 2, kind: "request", when: "20 min", motif: "veut rejoindre « Pâtes arrabbiata » : Bonjour, je serais ravi de participer à votre dîner !", unread: true },
];

export const INVITATIONS: Invitation[] = [
    { id: 1, userDemander: 3, meal: 6, status: "Accepted", motif: "Merci pour l'invitation, j'apporte le dessert." },
    { id: 2, userDemander: 2, meal: 6, status: "Pending", motif: "Bonjour, je serais ravi de participer à votre dîner !" },
];

export const RESERVATIONS: Reservation[] = [
    { id: 1, meal: 2, status: "Accepted", motif: "Avec plaisir, j'adore les brunchs." },
    { id: 2, meal: 4, status: "Pending", motif: "Je découvre la cuisine du Moyen-Orient." },
    { id: 3, meal: 5, status: "Rejected", motif: "Pour un anniversaire entre amies." },
];

export const FEEDBACKS: Record<number, Feedback[]> = {
    1: [
        { provider: 3, rate: 5, comment: "Super soirée, des pâtes délicieuses et une hôte très accueillante." },
        { provider: 4, rate: 4, comment: "Très bon repas, à refaire !" },
    ],
    2: [{ provider: 1, rate: 5, comment: "Les meilleures lasagnes de Paris." }],
    3: [
        { provider: 1, rate: 4, comment: "Brunch copieux et ambiance familiale." },
        { provider: 5, rate: 5, comment: "Camille est une hôte adorable." },
    ],
    4: [{ provider: 2, rate: 5, comment: "Le club de lecture le plus gourmand de Montpellier." }],
    5: [{ provider: 3, rate: 4, comment: "Une shakshuka parfaite." }],
};

/** Average rating and count of reviews received */
export function rating(feedbacks: Record<number, Feedback[]>, id: number) {
    const list = feedbacks[id] ?? [];
    if (!list.length) return null;
    return { avg: list.reduce((a, f) => a + f.rate, 0) / list.length, count: list.length };
}

const DETAILS: UserDetails = {
    fumeur: "Non",
    alcohol: "Oui",
    cherche: ["Femme", "Homme"],
    algalimentaire: ["Arachides"],
    centreinteret: ["Cuisine: française, italienne, etc.", "Lecture: romans, poésie, etc.", "Voyage: Europe, Asie, Afrique, etc."],
    langues: ["Francais", "Anglais", "Italien"],
    chercherplus: ["Amis", "Rencontre"],
    facebooklink: "",
    InstagramLink: "",
    TwitterLink: "",
    LinkedinLink: "",
};
export const USER_DETAILS: Record<number, UserDetails> = {
    1: DETAILS,
    2: { ...DETAILS, alcohol: "Oui", algalimentaire: [], langues: ["Francais", "Italien"], centreinteret: ["Cuisine: française, italienne, etc.", "Sport: football, basketball, tennis, etc."] },
    3: { ...DETAILS, alcohol: "Non", algalimentaire: ["Lait"], langues: ["Francais", "Espagonl"], centreinteret: ["Cuisine: française, italienne, etc.", "Art: peinture, sculpture, etc."] },
    4: { ...DETAILS, fumeur: "Oui", langues: ["Francais", "Arabe"], centreinteret: ["Lecture: romans, poésie, etc."] },
};

/** Option lists, verbatim from the app (duplicates and typos included) */
export const OPTIONS = {
    themes: ["Cocktail", "Dîner", "Déjeuner", "Brunch", "Goûter", "Autre"],
    foodPrefs: ["Halal", "Casher", "Végétarien", "Végétalien", "Autre"],
    genres: ["Famille", "Amis", "Collègues", "Entre fille", "Entre mecs", "Autre"],
    invitationTypes: ["Anniversaire", "Mariage", "Soirée", "Fête", "Réunion", "Autre"],
    yesNo: ["Oui", "Non"],
    allergies: ["Arachides", "Fruits à coque", "Crustacés", "Oeufs", "Poissons", "Lupin", "Lait", "Mollusques", "Moutarde"],
    cherche: ["Homme", "Femme", "Autre"],
    langues: ["Le mandarin", "Espagonl", "Francais", "Anglais", "Italien", "Allemand", "Russe", "Portugais", "Japonais", "Arabe", "Hindi", "Bengali", "Punjabi", "Javanais", "Wu", "Telugu", "Marathi", "Turc", "Tamil", "Vietnamien", "Coréen", "Cantonais", "Urdu", "Min Nan", "Jinyu", "Gujarati", "Polonais", "Oriya", "Malayalam", "Bhojpuri", "Hakka", "Kannada", "Hausa", "Indonésien", "Arabe égyptien", "Népalais", "Sindhi", "Amharique", "Xiang", "Malais", "Saraiki", "Néerlandais", "Serbe", "Népalais", "Sindhi"],
    interets: [
        "Sport: football, basketball, tennis, etc.",
        "Musique: piano, guitare, chant, etc.",
        "Voyage: Europe, Asie, Afrique, etc.",
        "Art: peinture, sculpture, etc.",
        "Lecture: romans, poésie, etc.",
        "Cuisine: française, italienne, etc.",
        "Technologie: informatique, robotique, etc.",
        "Nature: animaux, plantes, etc.",
        "Activités manuelles: bricolage, couture, etc.",
        "Sciences: physique, chimie, etc.",
        "Autre",
    ],
    chercherplus: ["Rencontre", "Amis", "Relation sérieuse", "Relation libre", "Relation éphémère", "Relation virtuelle", "Autre"],
};

/** Home: hardcoded theme tiles and cities (CategoryViewModel) */
export const THEMES = [
    { name: "Lecture", image: asset("img/slikoo/lecture.webp") },
    { name: "L'ecriture", image: asset("img/slikoo/lecriture.webp") },
    { name: "Philosophies", image: asset("img/slikoo/philosophie.webp") },
    { name: "La dance", image: asset("img/slikoo/danse.webp") },
    { name: "La musique", image: asset("img/slikoo/musique.webp") },
];
export const CITIES = [
    { name: "Paris", image: asset("img/slikoo/paris.webp") },
    { name: "Lyon", image: asset("img/slikoo/lyon.webp") },
    { name: "Montpellier", image: asset("img/slikoo/montpellier.webp") },
];

/** Repas search: case-insensitive match on these fields */
export function matchesSearch(m: Meal, q: string) {
    const s = q.toLowerCase();
    return [m.localisation, m.theme, m.genrenourriture, m.type, m.prix, m.nbr, m.description, m.date, m.heure].some((v) => v.toLowerCase().includes(s));
}

/** MealsByCategory: localisation or theme contains the filter */
export function matchesFilter(m: Meal, f: string) {
    const s = f.toLowerCase();
    return m.localisation.toLowerCase().includes(s) || m.theme.toLowerCase().includes(s);
}

export const seatsTaken = (m: Meal) => m.guests.length;
export const seatsTotal = (m: Meal) => Math.max(1, Number(m.nbr) || 1);
