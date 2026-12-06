/**
 * Tiny syntax-highlighting model: code is generated from data as lines of typed tokens,
 * so there's no regex tokenizer to get wrong.
 */
export type TokenKind =
    | "kw" // keywords
    | "str" // string literals
    | "num" // numbers / booleans
    | "ann" // annotations
    | "fn" // function / call names
    | "prop" // named arguments / properties
    | "cmt" // comments
    | "type" // class / type names
    | "tag" // XML tags, markdown headings
    | "attr" // XML attribute names
    | "plain";

export type Token = [TokenKind, string];
export type Line = Token[];

export const TOKEN_CLASS: Record<TokenKind, string> = {
    kw: "text-syn-kw",
    str: "text-syn-str",
    num: "text-syn-num",
    ann: "text-syn-ann",
    fn: "text-syn-fn",
    prop: "text-syn-prop",
    cmt: "text-syn-cmt italic",
    type: "text-syn-type",
    tag: "text-syn-tag",
    attr: "text-syn-attr",
    plain: "text-ide-text",
};

export const t = {
    kw: (v: string): Token => ["kw", v],
    str: (v: string): Token => ["str", `"${v}"`],
    num: (v: string | number | boolean): Token => ["num", String(v)],
    ann: (v: string): Token => ["ann", v],
    fn: (v: string): Token => ["fn", v],
    prop: (v: string): Token => ["prop", v],
    cmt: (v: string): Token => ["cmt", v],
    type: (v: string): Token => ["type", v],
    tag: (v: string): Token => ["tag", v],
    attr: (v: string): Token => ["attr", v],
    p: (v: string): Token => ["plain", v],
};

export const indent = (level: number): Token => ["plain", "    ".repeat(level)];

/** Greedy word-wrap for long comment text. */
export function wrap(text: string, width = 72): string[] {
    const lines: string[] = [];
    let current = "";
    for (const word of text.split(/\s+/)) {
        if ((current + " " + word).trim().length > width) {
            lines.push(current.trim());
            current = word;
        } else {
            current += " " + word;
        }
    }
    if (current.trim()) lines.push(current.trim());
    return lines;
}

/** "Easy Kitchen" -> "EasyKitchen", "MINE" -> "Mine", "AiFashionWeek MVP" -> "AiFashionWeekMvp" */
export const pascal = (name: string) =>
    name
        .split(/[^a-zA-Z0-9]+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + (w === w.toUpperCase() ? w.slice(1).toLowerCase() : w.slice(1)))
        .join("");
