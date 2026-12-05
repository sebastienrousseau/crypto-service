// SPDX-License-Identifier: Apache-2.0 OR MIT
// SPDX-FileCopyrightText: 2026 Sebastien Rousseau

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Linter } from "eslint";
import tseslint from "typescript-eslint";
import plugin from "../cognitive-complexity.mjs";

// Expected scores and positions are what eslint-plugin-sonarjs 4.2.2
// reported for the same code, unless a test says otherwise.

/** Every function over `max` in `code`: "line:column score". */
function scores(code, options = [0]) {
  const messages = new Linter({ configType: "flat" }).verify(
    code,
    [
      {
        files: ["**/*.ts"],
        languageOptions: { parser: tseslint.parser },
        plugins: { local: plugin },
        rules: { "local/cognitive-complexity": ["error", ...options] },
      },
    ],
    "f.ts",
  );
  return messages.map((m) => {
    assert.equal(m.ruleId, "local/cognitive-complexity", m.message);
    return `${m.line}:${m.column} ${/of (\d+)/.exec(m.message)[1]}`;
  });
}

/** The one score of a function declared on line 1 as `function f`. */
const only = (code) => scores(code)[0]?.replace(/^1:10 /, "");

describe("structures, per the specification", () => {
  it("adds nesting to if, loops, ?:, switch and catch", () => {
    // for-of 1, for-of 2, if 3, continue label 1, if 3, break label 1
    assert.equal(
      only(
        "function f(a: number[]) { outer: for (const x of a) { for (const y of a) { if (y) continue outer; if (x) break outer; } } }",
      ),
      "11",
    );
    // catch, do-while, for-in, for: 1 each; finally, try and a plain break add nothing
    assert.equal(
      only(
        "function f(a: number) { try { a++; } catch { a--; } finally { a = 0; } do { a++; } while (a < 3); for (const k in {}) { a += k.length; } for (;;) { break; } return a; }",
      ),
      "4",
    );
    // if 1, try adds no level: if 1, catch 1, if in catch 2
    assert.equal(
      only(
        "function f(a: boolean) { try { if (a) { return 1; } } catch { if (a) { return 2; } } return 0; }",
      ),
      "4",
    );
  });
  it("counts else and else if flat, and nests their bodies", () => {
    // if 1, else if 1, if inside it 2, else if 1, else 1
    assert.equal(
      only(
        "function f(a: boolean) { if (a) { return 1; } else if (a) { if (a) { return 2; } } else if (!a) { return 3; } else { return 4; } return 0; }",
      ),
      "6",
    );
    // if 1, else 1, if inside else 2
    assert.equal(
      only(
        "function f(a: number) { if (a) { a++; } else { if (a > 1) { a--; } } return a; }",
      ),
      "4",
    );
    // for-of 1, if 2, else if 1 and else 1 whatever the nesting
    assert.equal(
      only(
        "function f(a: number[], b: boolean) { for (const x of a) { if (x) { return 1; } else if (b) { return 2; } else { return 3; } } return 0; }",
      ),
      "5",
    );
  });
});

describe("conditions, jumps and parameters, per the specification", () => {
  it("keeps conditions and loop headers at their statement's level", () => {
    // if 1, ?: in its test 1
    assert.equal(
      only(
        "function f(a: boolean, b: boolean, c: boolean) { if (a ? b : c) { return 1; } return 0; }",
      ),
      "2",
    );
    // if 1, for 2, ?: in init 2, ?: in test 2
    assert.equal(
      only(
        "function f(a: number[]) { if (a) { for (let i = a.length ? 0 : 1; i < (a[0] ? 2 : 3); i++) { a.pop(); } } }",
      ),
      "7",
    );
    // if 1, switch 2, ?: in discriminant 2, ?: in a case test 3
    assert.equal(
      only(
        "function f(a: number) { if (a) { switch (a ? 1 : 2) { case a ? 1 : 2: return 1; } } return 0; }",
      ),
      "8",
    );
    // ?: 1, ?: in its alternate 2
    assert.equal(
      only("function f(a: number) { return a ? 1 : a > 2 ? 2 : 3; }"),
      "3",
    );
  });
  it("counts a break or continue only when it names a label", () => {
    // break label 1, if 1, ?: 1
    assert.equal(
      only(
        "function f(a: boolean) { label: { if (a) { break label; } } return a ? 1 : 0; }",
      ),
      "3",
    );
  });
  it("adds nothing for recursion, optional chaining or straight-line code", () => {
    assert.equal(
      only("function f(n: number): number { return n ? f(n - 1) : 0; }"),
      "1",
    );
    assert.equal(
      only("function f(a?: string) { return a?.length ? 1 : 0; }"),
      "1",
    );
    assert.deepEqual(scores("function f(a: number) { return a + 1; }"), []);
  });
  it("scores defaults in the parameter list", () => {
    assert.equal(
      only("function f(a: boolean, b = a ? 1 : 0) { return b; }"),
      "1",
    );
    assert.equal(only("function f(a: boolean, b = a && a) { return b; }"), "1");
  });
});

describe("logical operators, as eslint-plugin-sonarjs counts them", () => {
  it("adds 1 per run of && and nothing for || or ??", () => {
    assert.equal(
      only(
        "function f(a: boolean, b: boolean, c: boolean) { return a && b && c; }",
      ),
      "1",
    );
    assert.equal(
      only(
        "function f(a: boolean, b: boolean, c: boolean, d: boolean) { return a || b || c && d; }",
      ),
      "1",
    );
    assert.deepEqual(
      scores("function f(a: boolean, b: boolean) { return !a || !b; }"),
      [],
    );
    assert.deepEqual(
      scores(
        "function f(a: number | null, b: number | null) { return a ?? b ?? 0; }",
      ),
      [],
    );
  });
  it("ends a run of && at || or at anything that is not a logical expression", () => {
    assert.equal(
      only(
        "function f(a: boolean, b: boolean, c: boolean) { return a && (b || c) && a; }",
      ),
      "2",
    );
    assert.equal(
      only(
        "function f(a: boolean, b: boolean, c: boolean) { return (a && b) && (c && a); }",
      ),
      "1",
    );
    assert.equal(
      only(
        "function f(a: boolean, b: boolean, c: boolean) { return !(a && b) && c; }",
      ),
      "2",
    );
  });
});

describe("logical expressions, nesting and assignment", () => {
  it("adds no nesting for a logical expression", () => {
    // if 1, ?: 2, && 1
    assert.equal(
      only(
        "function f(a: boolean, b: boolean) { if (a) { return a && b ? 1 : 0; } return 0; }",
      ),
      "4",
    );
  });
  it("does not count logical assignment", () => {
    assert.deepEqual(
      scores(
        "function f(a: boolean, b: boolean) { let x = a; x &&= b; x ||= b; x ??= b; return x; }",
      ),
      [],
    );
  });
});

describe("functions", () => {
  it("scores a nested function on its own, from nesting 0", () => {
    assert.deepEqual(
      scores(
        "function f(a: boolean) { if (a) { const g = (x: boolean, y: boolean) => { if (x && y) { return 1; } return 0; }; return g(a, a); } return 0; }",
      ),
      ["1:10 1", "1:70 2"],
    );
  });
  it("does not add sonarjs's extra level after a function in a ?: branch", () => {
    // eslint-plugin-sonarjs 4.2.2 reports 4: it nests everything after the
    // arrow one level deeper. ?: 1, ?: in its alternate 2.
    assert.equal(
      only(
        "function f(s: string) { return s ? (a: number) => a : s === 'b' ? (a: number) => a : (a: number) => a; }",
      ),
      "3",
    );
  });
  it("reports at an arrow's =>, a name, a key or the function keyword", () => {
    const code = [
      "export const o = { p: function () { return o ? 1 : 0; }, m(a: boolean) { return a ? 1 : 0; }, r: async () => (o ? 1 : 0) };",
      "export class K { constructor(a: boolean) { if (a) { this.x = 1; } } x = 0; ['k'](a: boolean) { return a ? 1 : 0; } f = (a: boolean) => (a ? 1 : 0); }",
      "export default function (a: boolean) { return a ? 1 : 0; }",
      "export function q(a: number[]) { return a.map(function named(x) { return x ? 1 : 0; }); }",
      "export function* g(a: boolean) { if (a) { yield 1; } }",
      "if (o) { console.log(1); }",
    ].join("\n");
    assert.deepEqual(scores(code), [
      "1:20 1",
      "1:58 1",
      "1:107 1",
      "2:18 1",
      "2:77 1",
      "2:133 1",
      "3:16 1",
      "4:47 1",
      "5:18 1",
    ]);
  });
});

describe("the limit", () => {
  // Sixteen ifs in a row score 16.
  const ifs = (n) =>
    `function f(a: boolean) { ${"if (a) { a = !a; } ".repeat(n)}return a; }`;
  it("defaults to 15", () => {
    assert.deepEqual(scores(ifs(15), []), []);
    assert.deepEqual(scores(ifs(16), []), ["1:10 16"]);
  });
  it("takes the limit as its option and names both numbers", () => {
    const [message] = new Linter({ configType: "flat" }).verify(
      ifs(3),
      [
        {
          files: ["**/*.ts"],
          languageOptions: { parser: tseslint.parser },
          plugins: { local: plugin },
          rules: { "local/cognitive-complexity": ["error", 2] },
        },
      ],
      "f.ts",
    );
    assert.equal(
      message.message,
      "Function has a Cognitive Complexity of 3, over the 2 allowed.",
    );
  });
});
