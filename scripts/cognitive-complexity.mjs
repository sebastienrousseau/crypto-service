// SPDX-License-Identifier: Apache-2.0 OR MIT
//
// Cognitive Complexity per function, as an ESLint rule. Written from
// SonarSource's specification (G. Ann Campbell, "Cognitive Complexity",
// 2017) and checked against eslint-plugin-sonarjs 4.2.2, whose scores the
// complexity gate was calibrated on; it replaces that plugin, which
// brought ten packages into the lockfile for this one rule.
//
// Counting, per the specification:
// - +1 for if, else if, else, ?:, switch, each loop, catch, and a break
//   or continue to a label;
// - if, ?:, switch, loops and catch also add the nesting level they sit
//   at, and their bodies (else branches, case clauses, ?: branches) sit
//   one level deeper; a condition or loop header stays at the level of
//   its statement.
// Where eslint-plugin-sonarjs 4.2.2 departs from the specification, this
// rule follows it, so the gate's scores do not move:
// - among logical operators only `&&` counts: +1 for each run of `&&` in
//   a logical expression's operators read left to right; `||` and `??`
//   add nothing but end a run (the specification counts every run);
// - every function is scored on its own from nesting 0, and a nested
//   function adds nothing to its parent;
// - recursion adds nothing, and code outside any function is not scored.
// One departure is not followed: eslint-plugin-sonarjs 4.2.2 adds a
// nesting level to everything after a function that is a branch of `?:`
// (`s ? () => a : t ? b : c` scores 4 there, 3 here). No function in this
// workspace has that shape, so the gate's results are the same.

const FUNCTIONS = new Set([
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
]);

/** A visitor-key value (a node, an array of nodes or nothing) as an array. */
const nodesOf = (value) =>
  (Array.isArray(value) ? value : [value]).filter(Boolean);

/** The score of `nodes`, each at nesting `level`. */
const sum = (nodes, level, keys) =>
  nodes.reduce((total, node) => total + walk(node, level, keys), 0);

/**
 * A structure that nests: +1 plus its level, with the children under
 * `deeper` one level down and the rest (conditions, headers) at its level.
 */
const nesting =
  (...deeper) =>
  (node, level, keys) => {
    let total = 1 + level;
    for (const key of keys[node.type]) {
      const depth = deeper.includes(key) ? level + 1 : level;
      total += sum(nodesOf(node[key]), depth, keys);
    }
    return total;
  };

/** An if, with its else-if chain (+1 each) and final else (+1). */
function ifStatement(node, level, keys, increment = 1 + level) {
  const total =
    increment +
    walk(node.test, level, keys) +
    walk(node.consequent, level + 1, keys);
  const next = node.alternate;
  if (!next) return total;
  if (next.type === "IfStatement")
    return total + ifStatement(next, level, keys, 1);
  return total + 1 + walk(next, level + 1, keys);
}

/** The operators and operands of a logical expression, left to right. */
function flatten(node, operators, operands) {
  if (node.type !== "LogicalExpression") {
    operands.push(node);
    return;
  }
  flatten(node.left, operators, operands);
  operators.push(node.operator);
  flatten(node.right, operators, operands);
}

/** +1 per run of `&&`; the operands are scored at the same level. */
function logical(node, level, keys) {
  const operators = [];
  const operands = [];
  flatten(node, operators, operands);
  const runs = operators.filter(
    (op, i) => op === "&&" && operators[i - 1] !== "&&",
  ).length;
  return runs + sum(operands, level, keys);
}

/** A break or continue counts only when it names a label. */
const jump = (node) => (node.label ? 1 : 0);

const SCORERS = {
  IfStatement: ifStatement,
  ConditionalExpression: nesting("consequent", "alternate"),
  SwitchStatement: nesting("cases"),
  ForStatement: nesting("body"),
  ForInStatement: nesting("body"),
  ForOfStatement: nesting("body"),
  WhileStatement: nesting("body"),
  DoWhileStatement: nesting("body"),
  CatchClause: nesting("body"),
  BreakStatement: jump,
  ContinueStatement: jump,
  LogicalExpression: logical,
};

/** The score of `node` at nesting `level`; nested functions score 0. */
function walk(node, level, keys) {
  if (FUNCTIONS.has(node.type)) return 0;
  const scorer = SCORERS[node.type];
  if (scorer) return scorer(node, level, keys);
  const children = keys[node.type].flatMap((key) => nodesOf(node[key]));
  return sum(children, level, keys);
}

/** The Cognitive Complexity of one function: its parameters' defaults and body. */
export function score(fn, keys) {
  return sum([...fn.params, fn.body], 0, keys);
}

/**
 * Where a report points: an arrow's `=>`, a declaration's name, a method's
 * or property's key, else the `function` keyword.
 */
export function headLoc(fn, sourceCode) {
  if (fn.type === "ArrowFunctionExpression")
    return sourceCode.getTokenBefore(fn.body, {
      filter: (token) => token.value === "=>",
    }).loc;
  if (fn.type === "FunctionDeclaration" && fn.id) return fn.id.loc;
  const { parent } = fn;
  if (parent.type === "MethodDefinition" || parent.type === "Property")
    return parent.key.loc;
  return sourceCode.getFirstToken(fn, {
    filter: (token) => token.value === "function",
  }).loc;
}

export const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Limit the Cognitive Complexity of each function.",
    },
    schema: [{ type: "integer", minimum: 0 }],
    messages: {
      tooComplex:
        "Function has a Cognitive Complexity of {{score}}, over the {{max}} allowed.",
    },
  },
  create(context) {
    const max = context.options[0] ?? 15;
    const { sourceCode } = context;
    const check = (fn) => {
      const value = score(fn, sourceCode.visitorKeys);
      if (value > max)
        context.report({
          loc: headLoc(fn, sourceCode),
          messageId: "tooComplex",
          data: { score: value, max },
        });
    };
    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
};

/** The ESLint plugin: `cognitive-complexity`. */
export default { rules: { "cognitive-complexity": rule } };
