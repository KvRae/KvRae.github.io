import type { BACKGROUNDS, BOARDS } from "./state.ts";

// The colours of the backgrounds and boards, from the app's Scenery.kt

export type SceneName = "sunset" | (typeof BACKGROUNDS)[number];

/** A sky over rolling hills (from the back to the front), with small things scattered about */
export const SCENES: Record<SceneName, { sky: string[]; hills: string[]; scatter: string }> = {
    sunset: { sky: ["#fff0c4", "#ffd08a", "#ffad7a"], hills: ["#ffb56b", "#ff9763", "#f57c5e"], scatter: "#ffffff" },
    sand: { sky: ["#fff6e0", "#fbe3b5"], hills: ["#f8d79c", "#f3c985", "#ecb96f"], scatter: "#d9a35c" },
    garden: { sky: ["#63c384", "#3b9c70"], hills: ["#33906a", "#287d5e", "#1e6a52"], scatter: "#b9f0b0" },
    ocean: { sky: ["#e2f8ff", "#a5e1f5"], hills: ["#6ccbea", "#41aedb", "#2a8dc4"], scatter: "#ffffff" },
    night: { sky: ["#3a3f86", "#1b2154"], hills: ["#2c3278", "#232866", "#1a1d50"], scatter: "#ffe9a0" },
};

/** One colour to tell a background by */
export const sceneSwatch = (name: SceneName) => SCENES[name].hills[0];

export type BoardName = (typeof BOARDS)[number];
export const BOARD_COLORS: Record<BoardName, { shine: string; shade: string; face: string; faceEnd: string; carvedLight: string; carved: string }> = {
    honey: { shine: "#ffe9b5", shade: "#d98532", face: "#ffcf7d", faceEnd: "#f9ae52", carvedLight: "#ffe3ae", carved: "#8a5229" },
    wood: { shine: "#d9a77c", shade: "#7a4a2b", face: "#b9825a", faceEnd: "#9c6641", carvedLight: "#d3a27a", carved: "#5e3720" },
    ice: { shine: "#ffffff", shade: "#8dbfdd", face: "#e6f6ff", faceEnd: "#bfe3f7", carvedLight: "#ffffff", carved: "#5e8fb3" },
};
export const boardSwatch = (name: BoardName) => BOARD_COLORS[name].face;
