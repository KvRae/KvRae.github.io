import type { Line, TokenKind } from "./tokens.ts";

/**
 * Joke inspections: a few harmless lines in the generated code (ide/code.ts) get a yellow wavy underline and a
 * tooltip, as an IDE would warn about them. Each rule underlines the first token of its kind containing `text`.
 */
interface LintRule {
    file: string;
    kind: TokenKind;
    text: string;
    message: string;
}

const RULES: LintRule[] = [
    { file: "about", kind: "prop", text: "sleep", message: "Property 'sleep' is never used" },
    { file: "about", kind: "num", text: "42", message: "Magic number: 42" },
    { file: "about", kind: "plain", text: "coffee > 0", message: "Condition 'coffee > 0' is always true" },
    { file: "experience", kind: "fn", text: "weekend", message: "Function 'weekend()' is unreachable" },
    { file: "gradle", kind: "cmt", text: "teh", message: "Typo: 'teh'" },
];

export interface LintWarning {
    /** 0-based line and token index */
    line: number;
    token: number;
    /** Underlined slice of the token's text */
    start: number;
    end: number;
    message: string;
}

const cache = new Map<string, LintWarning[]>();

export function lintWarnings(fileId: string, code: Line[]): LintWarning[] {
    const hit = cache.get(fileId);
    if (hit) return hit;
    const found: LintWarning[] = [];
    for (const rule of RULES.filter((r) => r.file === fileId)) {
        search: for (let l = 0; l < code.length; l++) {
            for (let k = 0; k < code[l].length; k++) {
                const [kind, value] = code[l][k];
                const start = kind === rule.kind ? value.indexOf(rule.text) : -1;
                if (start >= 0) {
                    found.push({ line: l, token: k, start, end: start + rule.text.length, message: rule.message });
                    break search;
                }
            }
        }
    }
    found.sort((a, b) => a.line - b.line || a.token - b.token);
    cache.set(fileId, found);
    return found;
}
