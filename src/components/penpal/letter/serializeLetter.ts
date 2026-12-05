import { escapeText } from "@/lib/penpal/letterMarkup";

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