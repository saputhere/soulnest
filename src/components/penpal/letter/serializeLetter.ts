import {
  ALIGN_CSS,
  CASE_CSS,
  escapeText,
  FONT_STACK,
  parseLines,
  SIZE_CQW,
  SPACING_EM,
  type Run,
} from "@/lib/penpal/letterMarkup";

const ZERO_WIDTH = /\u200B/g;
/** Outer tags first. Closing tags are emitted in reverse order. */
const KEYS = ["k", "t", "f", "z", "c", "h", "b", "i", "u", "s"] as const;
const BARE = new Set<string>(["b", "i", "u", "s"]);

function isBlock(node: Node): boolean {
  return node.nodeName === "DIV" || node.nodeName === "P";
}

function openClose(el: HTMLElement): [string, string] {
  let open = "";
  const closers: string[] = [];
  for (const key of KEYS) {
    const value = el.dataset[key];
    if (!value) continue;
    open += BARE.has(key) ? `{${key}}` : `{${key}:${value}}`;
    closers.unshift(`{/${key}}`);
  }
  return [open, closers.join("")];
}

/** Converts one node to markup. Line breaks become newlines. */
function inline(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeText((node.textContent ?? "").replace(ZERO_WIDTH, ""));
  }
  if (node.nodeName === "BR") return "\n";
  if (!(node instanceof HTMLElement)) return "";

  const inner = Array.from(node.childNodes).map(inline).join("");
  if (node.nodeName !== "SPAN") return inner;

  const [open, close] = openClose(node);
  return open + inner + close;
}

/** One paragraph becomes one or more lines, each carrying its alignment. */
function paragraphLines(el: HTMLElement): string[] {
  const align = el.dataset.align === "c" || el.dataset.align === "r" ? el.dataset.align : "l";
  const prefix = align === "l" ? "" : `{a:${align}}`;
  const body = inline(el).replace(/\n$/, "");
  return body.split("\n").map((line) => prefix + line);
}

/** Turns the editable paper into the stored markup. */
export function serializeLetter(root: HTMLElement): string {
  const lines: string[] = [];
  let buffer = "";

  for (const node of Array.from(root.childNodes)) {
    if (isBlock(node)) {
      if (buffer) {
        lines.push(buffer);
        buffer = "";
      }
      lines.push(...paragraphLines(node as HTMLElement));
    } else if (node.nodeName === "BR") {
      lines.push(buffer);
      buffer = "";
    } else {
      buffer += inline(node);
    }
  }
  if (buffer) lines.push(buffer);

  while (lines.length > 0 && lines[lines.length - 1].replace(/^\{a:[lcr]\}/, "") === "") {
    lines.pop();
  }
  return lines.join("\n");
}

/** The words only, with no markup. Used to check the letter is not empty. */
export function plainText(root: HTMLElement): string {
  return (root.textContent ?? "").replace(ZERO_WIDTH, "");
}

/** One styled run as a span. Each style is stored in a data attribute, so serializeLetter reads it back. */
function runToSpan(run: Run): HTMLSpanElement {
  const span = document.createElement("span");
  const style = span.style;

  if (run.bold) {
    span.dataset.b = "1";
    style.fontWeight = "700";
  }
  if (run.italic) {
    span.dataset.i = "1";
    style.fontStyle = "italic";
  }
  if (run.underline) span.dataset.u = "1";
  if (run.strike) span.dataset.s = "1";
  const decoration = [run.underline && "underline", run.strike && "line-through"].filter(Boolean).join(" ");
  if (decoration) style.textDecoration = decoration;

  if (run.highlight) {
    span.dataset.h = run.highlight;
    style.backgroundColor = run.highlight;
    style.borderRadius = "0.2em";
  }
  if (run.color) {
    span.dataset.c = run.color;
    style.color = run.color;
  }
  if (run.font) {
    span.dataset.f = run.font;
    style.fontFamily = FONT_STACK[run.font].css;
  }
  if (run.size) {
    span.dataset.z = String(run.size);
    style.fontSize = `${SIZE_CQW[run.size - 1]}cqw`;
  }
  if (run.transform) {
    span.dataset.t = run.transform;
    style.textTransform = CASE_CSS[run.transform] as CSSStyleDeclaration["textTransform"];
  }
  if (run.spacing) {
    span.dataset.k = String(run.spacing);
    style.letterSpacing = SPACING_EM[run.spacing];
  }

  span.textContent = run.text;
  return span;
}

/** Rebuilds the editable paper from stored markup, so a saved draft opens exactly as it was written. */
export function renderLetterDom(root: HTMLElement, text: string): void {
  root.replaceChildren();
  for (const line of parseLines(text)) {
    const div = document.createElement("div");
    if (line.align !== "l") {
      div.dataset.align = line.align;
      div.style.textAlign = ALIGN_CSS[line.align];
    }
    if (line.runs.length === 0) div.appendChild(document.createElement("br"));
    for (const run of line.runs) div.appendChild(runToSpan(run));
    root.appendChild(div);
  }
}