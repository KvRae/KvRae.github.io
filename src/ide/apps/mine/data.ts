import type { IconType } from "react-icons";
import {
    MdBabyChangingStation,
    MdBuild,
    MdChair,
    MdCheckroom,
    MdChildCare,
    MdCoPresent,
    MdDeck,
    MdDevices,
    MdElevator,
    MdFastfood,
    MdFitnessCenter,
    MdGroups,
    MdInfoOutline,
    MdLaptop,
    MdLocalActivity,
    MdLocalCafe,
    MdLocalHospital,
    MdLocalLibrary,
    MdLocalMall,
    MdLocalPharmacy,
    MdMeetingRoom,
    MdMosque,
    MdMovie,
    MdPhoneInTalk,
    MdRestaurant,
    MdRoomService,
    MdShoppingCart,
    MdSportsSoccer,
    MdToys,
    MdWc,
    MdWork,
} from "react-icons/md";

/**
 * The sample venue: a made-up shopping and work centre, three floors sharing the same core (corridors and
 * elevator). None of it comes from a real building or client. Map units are 25 cm.
 */
export const BUILDING = "Aurora Center";
export const MAP_W = 200;
export const MAP_H = 280;
export const METERS_PER_UNIT = 0.25;
export const FLOORS = [0, 1, 2];

export type Category = "Shop" | "Food" | "Workplace" | "Meeting" | "Leisure" | "Health" | "Services" | "Restroom" | "Prayer" | "Elevator";

export const CATEGORY_ICON: Record<Category, IconType> = {
    Shop: MdLocalMall,
    Food: MdRestaurant,
    Workplace: MdWork,
    Meeting: MdMeetingRoom,
    Leisure: MdChair,
    Health: MdLocalHospital,
    Services: MdRoomService,
    Restroom: MdWc,
    Prayer: MdMosque,
    Elevator: MdElevator,
};
/** Marker colour per category (CSS variables in index.css), so places can be told apart at a glance */
export const CATEGORY_COLOR: Record<Category, string> = {
    Shop: "var(--mine-cat-shop)",
    Food: "var(--mine-cat-food)",
    Workplace: "var(--mine-cat-work)",
    Meeting: "var(--mine-cat-meeting)",
    Leisure: "var(--mine-cat-leisure)",
    Health: "var(--mine-cat-health)",
    Services: "var(--mine-cat-services)",
    Restroom: "var(--mine-cat-restroom)",
    Prayer: "var(--mine-cat-prayer)",
    Elevator: "var(--mine-lift)",
};
export const poiColor = (p: Poi) => CATEGORY_COLOR[p.category];

/** A few places get a more specific icon than their category's */
const ICON_OVERRIDE: Record<string, IconType> = {
    atrium: MdInfoOutline,
    supermarket: MdShoppingCart,
    pharmacy: MdLocalPharmacy,
    "info-desk": MdInfoOutline,
    "food-court": MdFastfood,
    cafe: MdLocalCafe,
    "ticket-office": MdLocalActivity,
    bookshop: MdLocalLibrary,
    fashion: MdCheckroom,
    electronics: MdDevices,
    "toy-shop": MdToys,
    "sports-store": MdSportsSoccer,
    "nursing-room": MdBabyChangingStation,
    "phone-repair": MdBuild,
    cinema: MdMovie,
    "play-area": MdChildCare,
    coworking: MdLaptop,
    "meeting-a": MdCoPresent,
    "meeting-b": MdGroups,
    "phone-booths": MdPhoneInTalk,
    gym: MdFitnessCenter,
    library: MdLocalLibrary,
    terrace: MdDeck,
};

export interface Poi {
    id: string;
    name: string;
    category: Category;
    floor: number;
    x: number;
    y: number;
    w: number;
    h: number;
    /** Where the room opens onto the corridor */
    door: [number, number];
    description: string;
    /** Opening hours on weekdays, [from, to] in 24 h; none shows "No time" */
    hours?: [number, number];
    phone?: boolean;
}

/** [id, name, category, description, x, y, w, h, doorX, doorY, hours?, phone?] */
type RoomSpec = [string, string, Category, string, number, number, number, number, number, number, ([number, number] | null)?, boolean?];

/** The elevator sits in the same shaft on every floor, east of the corridor node "lift" */
const ELEVATOR = (floor: number): RoomSpec => [`elevator-${floor}`, "Elevator", "Elevator", "Goes to every floor of the building.", 158, 124, 28, 32, 158, 140];

/**
 * Each floor has its own plan: the ground floor is a hall with a spine corridor, the shopping floor a ring of
 * shops around a central block, the top floor offices around an L-shaped corridor with a rooftop terrace outside.
 */
const FLOOR_ROOMS: RoomSpec[][] = [
    [
        ["atrium", "Atrium", "Leisure", "The bright entrance hall, with seating and the centre's directory.", 14, 14, 78, 118, 92, 73, [7, 23]],
        ["supermarket", "Supermarket", "Shop", "Groceries, fresh produce and household goods.", 108, 14, 78, 60, 108, 44, [7, 23], true],
        ["pharmacy", "Pharmacy", "Health", "Medicines, care products and advice from the pharmacist.", 108, 78, 34, 54, 125, 132, [8, 21], true],
        ["info-desk", "Information Desk", "Services", "Ask here for directions, lost items and wheelchairs.", 158, 78, 28, 42, 158, 99, [8, 22], true],
        ELEVATOR(0),
        ["food-court", "Food Court", "Food", "Twelve counters around a shared dining area.", 14, 148, 78, 66, 56, 148, [11, 23]],
        ["cafe", "Café", "Food", "Coffee, tea and pastries, with a quiet corner.", 14, 218, 78, 48, 92, 242, [7, 20]],
        ["ticket-office", "Ticket Office", "Services", "Tickets for the cinema and the centre's events.", 108, 148, 34, 58, 108, 177, [10, 22]],
        ["restrooms-0", "Restrooms", "Restroom", "Restrooms with a baby changing room.", 158, 160, 28, 46, 158, 183],
        ["bookshop", "Bookshop", "Shop", "Books, magazines and stationery.", 108, 210, 78, 56, 108, 238, [9, 21]],
    ],
    [
        ["fashion", "Fashion Store", "Shop", "Clothes and accessories for everyone.", 14, 14, 86, 38, 70, 52, [10, 22]],
        ["electronics", "Electronics", "Shop", "Phones, laptops and repairs.", 104, 14, 82, 38, 130, 52, [10, 22], true],
        ["toy-shop", "Toy Shop", "Shop", "Toys, games and puzzles.", 14, 56, 28, 80, 42, 96, [10, 21]],
        ["shoe-store", "Shoe Store", "Shop", "Shoes for sport, work and evenings out.", 14, 140, 28, 68, 42, 174, [10, 21]],
        ["sports-store", "Sports Store", "Shop", "Gear for running, football and the gym.", 58, 68, 84, 62, 100, 68, [10, 22]],
        ["prayer-room", "Prayer Room", "Prayer", "A quiet room for prayer, open all day.", 58, 134, 40, 78, 58, 173],
        ["nursing-room", "Nursing Room", "Services", "A calm room to feed and change babies.", 102, 134, 40, 78, 142, 173],
        ["phone-repair", "Phone Repair", "Services", "Screen and battery repairs while you wait.", 158, 56, 28, 64, 158, 90, [10, 19], true],
        ELEVATOR(1),
        ["restrooms-1", "Restrooms", "Restroom", "Restrooms of the shopping floor.", 158, 160, 28, 48, 158, 184],
        ["cinema", "Cinema", "Leisure", "Six screens, from morning shows to late nights.", 14, 228, 106, 38, 80, 228, [11, 24]],
        ["play-area", "Kids Play Area", "Leisure", "A supervised play area for children up to 10.", 124, 228, 62, 38, 150, 228, [10, 20]],
    ],
    [
        ["coworking", "Coworking Space", "Workplace", "Shared desks with fast Wi-Fi, by the hour or the day.", 14, 14, 86, 118, 57, 132, [8, 20], true],
        ["meeting-b", "Meeting Room B", "Meeting", "Seats four, for calls and small meetings.", 104, 14, 38, 118, 123, 132, [8, 20]],
        ["meeting-a", "Meeting Room A", "Meeting", "Seats ten, with a screen and a whiteboard.", 158, 14, 28, 56, 158, 42, [8, 20]],
        ["restrooms-2", "Restrooms", "Restroom", "Restrooms with showers for the gym.", 158, 74, 28, 46, 158, 97],
        ELEVATOR(2),
        ["phone-booths", "Phone Booths", "Meeting", "Soundproof booths for one person.", 158, 160, 28, 44, 158, 182],
        ["gym", "Gym", "Leisure", "Machines, free weights and classes.", 14, 148, 38, 56, 33, 148, [6, 23], true],
        ["clinic", "Clinic", "Health", "A general practice. Appointments and walk-ins.", 56, 148, 44, 40, 78, 148, [9, 17], true],
        ["library", "Library", "Leisure", "A small public library with reading tables.", 104, 148, 38, 40, 123, 148, [9, 19]],
        ["terrace", "Rooftop Terrace", "Leisure", "An outdoor terrace with plants and a view.", 20, 212, 160, 50, 100, 212, [10, 22]],
    ],
];

/** Outer walls per floor; the top floor is shorter, with the terrace outside */
export const OUTLINES = [
    { x: 14, y: 14, w: 172, h: 252 },
    { x: 14, y: 14, w: 172, h: 252 },
    { x: 14, y: 14, w: 172, h: 190 },
];
export const OUTLINE = OUTLINES[0];
/** Places outside the walls (drawn as open air) */
export const OUTDOOR = new Set(["terrace"]);

export const POIS: Poi[] = FLOOR_ROOMS.flatMap((rooms, floor) =>
    rooms.map(([id, name, category, description, x, y, w, h, dx, dy, hours, phone]) => ({
        id,
        name,
        category,
        floor,
        x,
        y,
        w,
        h,
        door: [dx, dy] as [number, number],
        description,
        hours: hours ?? undefined,
        phone,
    })),
);

export const POI_BY_ID = Object.fromEntries(POIS.map((p) => [p.id, p])) as Record<string, Poi>;
/** The places search, the planner and the building sheet list (elevators are not destinations) */
export const PLACES = POIS.filter((p) => p.category !== "Elevator");

export const poiIcon = (p: Poi): IconType => ICON_OVERRIDE[p.id] ?? CATEGORY_ICON[p.category];
export const center = (p: Poi): [number, number] => [p.x + p.w / 2, p.y + p.h / 2];

/** Where the simulated position puts you: in the Atrium, by the entrance */
export const ME = { floor: 0, at: [48, 56] as [number, number], door: [92, 56] as [number, number] };

/** Corridor centre lines per floor; the "lift" node, at the same place on every floor, links them */
export const GRAPHS: { nodes: Record<string, [number, number]>; edges: [string, string][] }[] = [
    {
        nodes: { n: [100, 30], c: [100, 140], s: [100, 250], w: [20, 140], lift: [150, 140], ne: [150, 84], se: [150, 206] },
        edges: [["n", "c"], ["c", "s"], ["w", "c"], ["c", "lift"], ["lift", "ne"], ["lift", "se"]],
    },
    {
        nodes: { tl: [50, 60], tr: [150, 60], lift: [150, 140], br: [150, 220], bl: [50, 220], lm: [50, 140] },
        edges: [["tl", "tr"], ["tr", "lift"], ["lift", "br"], ["br", "bl"], ["bl", "lm"], ["lm", "tl"]],
    },
    {
        nodes: { a: [30, 140], lift: [150, 140], n: [150, 30], s: [150, 196], w: [60, 196] },
        edges: [["a", "lift"], ["lift", "n"], ["lift", "s"], ["s", "w"]],
    },
];
/** Cost of riding the elevator one floor, in map units */
export const FLOOR_COST = 24;

/** Open now? Uses the venue's time zone; weekends are closed */
export function openNow(p: Poi, now = new Date()): boolean | null {
    if (!p.hours) return null;
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Tunis", weekday: "short", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(now);
    const get = (t: string) => parts.find((x) => x.type === t)?.value ?? "";
    if (get("weekday") === "Sat" || get("weekday") === "Sun") return false;
    const h = (Number(get("hour")) % 24) + Number(get("minute")) / 60;
    return h >= p.hours[0] && h < p.hours[1];
}

export const hoursText = (p: Poi) => (p.hours ? `${String(p.hours[0]).padStart(2, "0")}:00 – ${String(p.hours[1]).padStart(2, "0")}:00` : null);

/** Indoor area of all floors, in m² */
export const totalArea = () => Math.round(OUTLINES.reduce((sum, o) => sum + o.w * o.h, 0) * METERS_PER_UNIT * METERS_PER_UNIT);
