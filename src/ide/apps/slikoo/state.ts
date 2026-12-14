import { createContext, useContext } from "react";
import { FEEDBACKS, type Feedback, INVITATIONS, type Invitation, ME, type Meal, MEALS, NOTIFICATIONS, type Notification, RESERVATIONS, type Reservation, type User, USER_DETAILS, type UserDetails, USERS } from "./data.ts";

/** The app's routes (utils/Navigation.kt) */
export type Route =
    | { name: "splash" }
    | { name: "signin" }
    | { name: "signup" }
    | { name: "forgot" }
    | { name: "main" }
    | { name: "details"; id: number }
    | { name: "organize" }
    | { name: "editMeal"; id: number }
    | { name: "category"; filter: string }
    | { name: "profile"; tab?: ProfileTab }
    | { name: "saved" }
    | { name: "userProfile"; id: number }
    | { name: "editProfile" }
    | { name: "updatePassword" }
    | { name: "advanced" };

/** Profile tabs: Biography, My offers, Invitations, Reservations, Avis */
export type ProfileTab = "bio" | "offers" | "invitations" | "reservations" | "feedback";

/** MainScreen's `title` state */
export type Tab = "Home" | "Repas" | "Notifications" | "Parametres";

/** CustomAlertDialog: confirm is a filled button, dismiss a blue text button shown when set */
export interface SlkDialog {
    title: string;
    message: string;
    confirm: string;
    dismiss?: string;
    onConfirm?: () => void;
    /** Red confirm button for destructive actions */
    danger?: boolean;
}

export interface SlkState {
    stack: Route[];
    tab: Tab;
    users: User[];
    meals: Meal[];
    notifications: Notification[];
    invitations: Invitation[];
    reservations: Reservation[];
    feedbacks: Record<number, Feedback[]>;
    details: Record<number, UserDetails>;
    /** Feedbacks I gave, keyed "meal-<id>" or "invit-<id>" */
    given: Record<string, { rate: number; comment: string }>;
    dialog: SlkDialog | null;
    /** LoadingDialog while a request "runs" */
    loading: boolean;
    toast: { text: string; key: number } | null;
    /** The unverified snackbar was dismissed */
    snackDismissed: boolean;
    /** Tables saved with the heart (revamp) */
    saved: number[];
    /** Full-screen "it worked" moment with confetti (revamp) */
    celebrate: { title: string; text: string; key: number } | null;
}

export const INITIAL_STATE: SlkState = {
    stack: [{ name: "splash" }],
    tab: "Home",
    users: USERS,
    meals: MEALS,
    notifications: NOTIFICATIONS,
    invitations: INVITATIONS,
    reservations: RESERVATIONS,
    feedbacks: FEEDBACKS,
    details: USER_DETAILS,
    given: {},
    dialog: null,
    loading: false,
    toast: null,
    snackDismissed: false,
    saved: [2],
    celebrate: null,
};

export interface Slk {
    state: SlkState;
    me: User;
    /** Foldable/tablet */
    wide: boolean;
    /** The app's root, where sheets are portalled so they cover the whole screen, not the scroller they're opened from */
    overlays: HTMLElement | null;
    push: (route: Route) => void;
    /** Clears the back stack (popUpTo inclusive) */
    replace: (route: Route) => void;
    back: () => void;
    update: (fn: (s: SlkState) => SlkState) => void;
    set: (patch: Partial<SlkState>) => void;
    toast: (text: string) => void;
    celebrate: (title: string, text: string) => void;
    toggleSaved: (id: number) => void;
    dialog: (d: SlkDialog) => void;
    /** Shows the LoadingDialog for a moment, then runs `then` (the mock's "request") */
    request: (then: () => void) => void;
    user: (id: number) => User;
    meal: (id: number) => Meal | undefined;
}

export const SlkContext = createContext<Slk | null>(null);

export function useSlk() {
    const slk = useContext(SlkContext);
    if (!slk) throw new Error("useSlk must be used inside SlikooApp");
    return slk;
}

export { ME };
