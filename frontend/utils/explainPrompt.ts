import type { ChatMessage, PromptBudget } from "../llm/types";
import type { Trace, Value } from "../types/trace";

// A small local model has a 2048-token window and loses the thread in long
// prompts; a cloud model can use more of the code and longer values.
const LIMITS: Record<PromptBudget, { codeWindow: number; valueChars: number; functionLines: number }> = {
  small: { codeWindow: 6, valueChars: 200, functionLines: 20 },
  large: { codeWindow: 15, valueChars: 600, functionLines: 40 },
};

const SYSTEM = `You are a teaching assistant inside a step-through Python lecture viewer.
The program is paused on one line, the "current line". Explain what that line does and why, using the variable values shown.
In these lectures, text() and note() put lecture text on the screen, and plot() draws a chart.
Be brief: 2-4 sentences of plain language, then nothing else.`;

export function buildExplainMessages(
  trace: Trace, stepIndex: number, env: Record<string, Value>, budget: PromptBudget = "small",
): ChatMessage[] {
  const limits = LIMITS[budget];
  const frame = trace.steps[stepIndex].stack.at(-1)!;
  const lines = (trace.files[frame.path] ?? "").split("\n");
  const current = frame.line_number;
  const start = Math.max(1, current - limits.codeWindow);
  const end = Math.min(lines.length, current + limits.codeWindow);

  const vars = Object.entries(env)
    .map(([name, value]) => `${name} = ${preview(value, limits.valueChars)}`)
    .join("\n");

  // Small models misread markers such as ">>" as code, so the line is numbered and quoted instead.
  const user = [
    `Lecture: ${trace.metadata.title}`,
    lastText(trace, stepIndex) && `Lecture text so far:\n${lastText(trace, stepIndex)}`,
    `Current line (line ${current}, inside ${frame.function_name}()):\n\`\`\`python\n${lines[current - 1]?.trim()}\n\`\`\``,
    `Code around it:\n\`\`\`python\n${numbered(lines, start, end)}\n\`\`\``,
    ...calledFunctions(lines, current, start, end, limits.functionLines),
    vars && `Variables:\n${vars}`,
    // Small models follow the last instruction best, so the task is repeated at the end.
    `Explain only line ${current}, \`${lines[current - 1]?.trim()}\`, in 2-3 sentences.`,
  ].filter(Boolean).join("\n\n");

  return [{ role: "system", content: SYSTEM }, { role: "user", content: user }];
}

function numbered(lines: string[], from: number, to: number): string {
  const width = String(to).length;
  return lines.slice(from - 1, to).map((line, i) => `${String(from + i).padStart(width)} | ${line}`).join("\n");
}

// The source of functions the current line calls that are defined in this file but
// outside the code shown, so the model doesn't have to guess what they do.
function calledFunctions(
  lines: string[], current: number, start: number, end: number, maxLines: number,
): string[] {
  const names = new Set([...(lines[current - 1] ?? "").matchAll(/([A-Za-z_]\w*)\s*\(/g)].map((m) => m[1]));
  const found: string[] = [];
  for (const name of names) {
    const def = lines.findIndex((l) => new RegExp(`^\\s*def ${name}\\s*\\(`).test(l)) + 1;
    if (!def || (def >= start && def <= end)) continue;
    const indent = lines[def - 1].search(/\S/);
    let last = def;
    while (last < lines.length && last - def < maxLines) {
      const next = lines[last];
      if (next.trim() && next.search(/\S/) <= indent) break;
      last++;
    }
    found.push(`Definition of ${name}():\n\`\`\`python\n${numbered(lines, def, last).trimEnd()}\n\`\`\``);
  }
  return found;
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
  return s.length > maxChars ? s.slice(0, maxChars) + "…" : s;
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
