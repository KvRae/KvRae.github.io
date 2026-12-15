import type { CSSProperties } from "react";
import { asset } from "../../../utils/content.ts";

/** The game's logo, icon and the KVR Lab mark, from its store/ folder; everything else is drawn in scenery.tsx */
export const img = (name: string) => asset(`img/beadsleads/${name}`);

/** Place in a panel's entrance stagger (.bl-in) */
export const stagger = (i: number) => ({ "--i": i }) as CSSProperties;
