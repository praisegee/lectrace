import type { ChatMessage, PromptBudget } from "../llm/types";
import type { Trace, Value } from "../types/trace";

// How much of each part fits, in tokens (see cost()). A small local model has a
// 2048-token window, and going over it fails the whole answer, so its parts plus
// the system prompt and the answer must stay under that. Shorter is also faster.
interface Limits { text: number; code: number; called: number; vars: number; line: number; valueChars: number; codeLines: number }
const LIMITS: Record<PromptBudget, Limits> = {
  small: { text: 200, code: 650, called: 250, vars: 350, line: 80, valueChars: 200, codeLines: 24 },
  large: { text: 1000, code: 3000, called: 1500, vars: 2000, line: 300, valueChars: 600, codeLines: 60 },
};

const SYSTEM = `You are a teaching assistant inside a step-through Python lecture viewer.
The program is paused on one line, the "current line". Explain what that line does and why, using the variable values shown.
In these lectures, text() and note() put lecture text on the screen, and plot() draws a chart.
Be brief: 2-4 sentences of plain language, then nothing else.`;

/**
 * The parts are ordered from what changes least between steps to what changes most:
 * the engines keep the work they did on the start of the last prompt, so stepping
 * through one function only costs them the variables and the line.
 */
export function buildExplainMessages(
  trace: Trace, stepIndex: number, env: Record<string, Value>, budget: PromptBudget = "small",
): ChatMessage[] {
  const limits = LIMITS[budget];
  const frame = trace.steps[stepIndex].stack.at(-1)!;
  const lines = (trace.files[frame.path] ?? "").split("\n");
  const current = frame.line_number;
  const line = clip(lines[current - 1]?.trim() ?? "", limits.line);
  const [start, end] = codeRange(lines, current, limits);
  const text = clip(lastText(trace, stepIndex), limits.text);
  const vars = variables(env, line, limits);

  // Small models misread markers such as ">>" as code, so the line is numbered and quoted instead.
  const user = [
    `Lecture: ${clip(trace.metadata.title, limits.line)}`,
    `Code:\n\`\`\`python\n${numbered(lines, start, end)}\n\`\`\``,
    text && `Lecture text so far:\n${text}`,
    ...calledFunctions(lines, current, start, end, limits),
    vars && `Variables:\n${vars}`,
    `Current line (line ${current}, inside ${frame.function_name}()):\n\`\`\`python\n${line}\n\`\`\``,
    // Small models follow the last instruction best, so the task is repeated at the end.
    `Explain only line ${current} in 2-3 sentences.`,
  ].filter(Boolean).join("\n\n");

  return [{ role: "system", content: SYSTEM }, { role: "user", content: user }];
}

// A deliberately high estimate of the tokens in a text. Words average several
// letters a token, but digits, symbols and non-Latin letters take about one each.
function cost(text: string): number {
  let total = 0;
  for (const c of text) total += /[A-Za-z_ ]/.test(c) ? 0.35 : 1;
  return total;
}

function clip(text: string, tokens: number): string {
  let total = 0;
  let kept = 0;
  for (const c of text) {
    total += cost(c);
    if (total > tokens) return text.slice(0, kept) + "…";
    kept += c.length;
  }
  return text;
}

/** The first `chars` of a text, without splitting an emoji in half. */
function cut(text: string, chars: number): string {
  return text.length > chars ? text.slice(0, chars).replace(/[\uD800-\uDBFF]$/, "") + "…" : text;
}

// Longer lines are cut, so one embedded blob can't crowd out the code around it.
const MAX_LINE_CHARS = 160;

function numbered(lines: string[], from: number, to: number): string {
  const width = String(to).length;
  return lines.slice(from - 1, to).map((line, i) => {
    const shown = cut(line, MAX_LINE_CHARS);
    return `${String(from + i).padStart(width)} | ${shown}`;
  }).join("\n");
}

const indentOf = (line: string) => line.search(/\S/);

/** The last line of the function that starts on line `def`, both counted from 1. */
function endOfFunction(lines: string[], def: number): number {
  const indent = indentOf(lines[def - 1]);
  let last = def;
  for (let n = def + 1; n <= lines.length; n++) {
    const line = lines[n - 1];
    if (!line.trim()) continue;
    // The ")" that closes a signature spread over several lines isn't the end of it.
    if (indentOf(line) <= indent && !/^\s*\)/.test(line)) break;
    last = n;
  }
  return last;
}

/** The code to show: the whole function if it fits, or else the part around the current line. */
function codeRange(lines: string[], current: number, limits: Limits): [number, number] {
  let start = 1;
  let end = lines.length;
  for (let n = current; n >= 1; n--) {
    if (/^\s*(async\s+)?def\s/.test(lines[n - 1]) && endOfFunction(lines, n) >= current) {
      [start, end] = [n, endOfFunction(lines, n)];
      break;
    }
  }
  if (end - start >= limits.codeLines) {
    // Move in jumps, not with every line, so nearby steps still share their prompt.
    const jump = Math.floor(limits.codeLines / 4);
    const block = start + Math.floor((current - start) / jump) * jump;
    start = Math.max(start, block - jump);
    end = Math.min(end, block + 2 * jump - 1);
  }
  while (start < end && cost(numbered(lines, start, end)) > limits.code) {
    if (current - start > end - current) start++;
    else end--;
  }
  return [start, end];
}

// The source of functions the current line calls that are defined in this file but
// outside the code shown, so the model doesn't have to guess what they do.
function calledFunctions(
  lines: string[], current: number, start: number, end: number, limits: Limits,
): string[] {
  const names = new Set([...(lines[current - 1] ?? "").matchAll(/([A-Za-z_]\w*)\s*\(/g)].map((m) => m[1]));
  const found: string[] = [];
  let left = limits.called;
  for (const name of names) {
    const def = lines.findIndex((l) => new RegExp(`^\\s*def ${name}\\s*\\(`).test(l)) + 1;
    if (!def || (def >= start && def <= end)) continue;
    const source = clip(numbered(lines, def, endOfFunction(lines, def)), left);
    left -= cost(source);
    found.push(`Definition of ${name}():\n\`\`\`python\n${source}\n\`\`\``);
    if (left < 20) break;
  }
  return found;
}

/** The variables that fit, starting with the ones the current line uses. */
function variables(env: Record<string, Value>, line: string, limits: Limits): string {
  const used = new Set(line.match(/[A-Za-z_]\w*/g));
  const entries = Object.entries(env);
  const ordered = [...entries.filter(([n]) => used.has(n)), ...entries.filter(([n]) => !used.has(n))];
  const shown: string[] = [];
  let left = limits.vars;
  for (const [name, value] of ordered) {
    const text = clip(`${name} = ${preview(value, limits.valueChars)}`, left);
    left -= cost(text);
    shown.push(text);
    if (left < 10) break;
  }
  return shown.join("\n");
}

function lastText(trace: Trace, stepIndex: number): string {
  return trace.steps
    .slice(0, stepIndex + 1)
    .flatMap((s) => s.renderings)
    .filter((r) => r.type === "markdown" || r.type === "note")
    .slice(-2)
    .map((r) => r.data)
    .join("\n");
}

function preview(value: Value, maxChars: number): string {
  if ("shape" in value && value.shape) {
    return `${value.type} shape=${JSON.stringify(value.shape)} dtype=${value.dtype}`;
  }
  const s = JSON.stringify(plain(value));
  return cut(s, maxChars);
}

function plain(value: unknown): unknown {
  if (!isValue(value)) return value;
  const c = value.contents;
  if (Array.isArray(c)) return c.map(plain);
  if (c && typeof c === "object") {
    return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, plain(v)]));
  }
  return c;
}

function isValue(x: unknown): x is Value {
  return typeof x === "object" && x !== null && "type" in x && "contents" in x;
}
