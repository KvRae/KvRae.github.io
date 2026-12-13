// A short note above the status bar (EggToast in App.tsx) from anywhere: App listens for this event.
export const TOAST_EVENT = "kvrae-toast";

export function toast(text: string) {
    window.dispatchEvent(new CustomEvent<string>(TOAST_EVENT, { detail: text }));
}
