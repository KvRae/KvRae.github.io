/**
 * How much the emulator is zoomed to fit the preview (CSS zoom on the device). Pointer coordinates and
 * getBoundingClientRect are on-screen pixels, while layout sizes (offsetWidth, styles) are the phone's own, so
 * code that mixes them divides on-screen distances by this. Measured on the phone screen, which is never transformed.
 */
export function screenScale(from: Element | null): number {
    const screen = from?.closest<HTMLElement>(".phone-screen");
    if (!screen || !screen.offsetWidth) return 1;
    return screen.getBoundingClientRect().width / screen.offsetWidth || 1;
}
