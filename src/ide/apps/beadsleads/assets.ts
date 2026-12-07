import type { CSSProperties } from "react";
import { asset } from "../../../utils/content.ts";

/** The game's sprites, converted from its Assets/Asset folder to public/img/beadsleads/ */
export const img = (name: string) => asset(`img/beadsleads/${name}`);

/** Place in a panel's entrance stagger (.bl-in) */
export const stagger = (i: number) => ({ "--i": i }) as CSSProperties;
