"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import {
  ALIGN_CSS,
  CASE_CSS,
  CASE_IDS,
  FONT_IDS,
  FONT_STACK,
  SIZE_CQW,
  SPACING_EM,
  type Align,
  type CaseId,
  type FontId,
} from "@/lib/penpal/letterMarkup";
import { plainText, renderLetterDom, serializeLetter } from "./serializeLetter";

export type FormatKey = "b" | "i" | "u" | "s" | "h" | "c" | "f" | "z" | "t" | "k";

export interface PaperEditorHandle {
  format: (key: FormatKey, value?: string) => void;
  align: (align: Align) => void;
  selectWord: () => void;
  selectParagraph: () => void;
  clearSelection: () => void;
  clearAll: () => void;
}

/** What is applied to the current selection (or the cursor). Null means none, or mixed. */
export interface ActiveFormats {
  readonly b: boolean;
  readonly i: boolean;
  readonly u: boolean;
  readonly s: boolean;
  readonly h: string | null;
  readonly c: string | null;
  readonly f: FontId | null;
  readonly z: number | null;
  readonly t: CaseId | null;
  readonly k: number | null;
  readonly align: Align;
}

export const NO_FORMATS: ActiveFormats = {
  b: false,
  i: false,
  u: false,
  s: false,
  h: null,
  c: null,
  f: null,
  z: null,
  t: null,
  k: null,
  align: "l",
};

interface PaperEditorProps {
  readonly top: string;
  readonly height: string;
  readonly lineHeight: string;
  readonly ink: string;
  readonly fontCss: string;
  readonly baseCqw: number;
  readonly editable: boolean;
  readonly placeholder: string;
  /** A saved draft's stored markup, restored once when the editor mounts. */
  readonly initialRaw?: string;
  readonly onChange: (raw: string, plain: string) => void;
  readonly onActiveChange: (formats: ActiveFormats) => void;
}

const HIDE_SCROLLBAR = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";
const LINE_BREAKS = new Set(["DIV", "P", "BR"]);
/** Styles that switch off when you press them again while they are already applied. */
const TOGGLE_KEYS: readonly FormatKey[] = ["b", "i", "u", "s", "h", "c", "t"];

function styleFor(key: FormatKey, value: string): Partial<CSSStyleDeclaration> {
  switch (key) {
    case "b":
      return { fontWeight: "700" };
    case "i":
      return { fontStyle: "italic" };
    case "u":
      return { textDecoration: "underline" };
    case "s":
      return { textDecoration: "line-through" };
    case "h":
      return { backgroundColor: value, borderRadius: "0.2em" };
    case "c":
      return { color: value };
    case "f":
      return { fontFamily: FONT_STACK[value as FontId].css };
    case "z":
      return { fontSize: `${SIZE_CQW[Number(value) - 1]}cqw` };
    case "t":
      return { textTransform: CASE_CSS[value as CaseId] as CSSStyleDeclaration["textTransform"] };
    case "k":
      return { letterSpacing: SPACING_EM[Number(value)] };
    default:
      return {};
  }
}

function createSpan(key: FormatKey, value: string): HTMLSpanElement {
  const span = document.createElement("span");
  span.dataset[key] = value;
  Object.assign(span.style, styleFor(key, value));
  return span;
}

/** The top-level child of the editor that holds this node. */
function topLevel(node: Node, root: HTMLElement): Node | null {
  let current: Node | null = node;
  while (current && current.parentNode !== root) current = current.parentNode;
  return current;
}

function unwrap(element: Element): void {
  const parent = element.parentNode;
  if (!parent) return;
  while (element.firstChild) parent.insertBefore(element.firstChild, element);
  element.remove();
}

/**
 * Calls fn with the part of the selection that lies inside each top-level child. This keeps every
 * new span inside a single paragraph, so paragraph breaks are never lost.
 */
function clipChildren(range: Range, root: HTMLElement, fn: (sub: Range) => void): void {
  for (const child of Array.from(root.childNodes)) {
    if (!range.intersectsNode(child)) continue;

    const sub = document.createRange();
    sub.selectNodeContents(child);
    if (sub.comparePoint(range.startContainer, range.startOffset) === 0) {
      sub.setStart(range.startContainer, range.startOffset);
    }
    if (sub.comparePoint(range.endContainer, range.endOffset) === 0) {
      sub.setEnd(range.endContainer, range.endOffset);
    }
    if (!sub.collapsed) fn(sub);
  }
}

/** Wraps loose inline content at the top level in a paragraph, so it can be aligned. */
function wrapRun(node: Node, root: HTMLElement): HTMLElement {
  let first: Node = node;
  while (first.previousSibling && !LINE_BREAKS.has(first.previousSibling.nodeName)) {
    first = first.previousSibling;
  }

  const run: Node[] = [];
  let cursor: Node | null = first;
  while (cursor && !LINE_BREAKS.has(cursor.nodeName)) {
    run.push(cursor);
    cursor = cursor.nextSibling;
  }

  const paragraph = document.createElement("div");
  root.insertBefore(paragraph, first);
  run.forEach((item) => paragraph.appendChild(item));
  return paragraph;
}

function ensureLine(node: Node, root: HTMLElement): HTMLElement | null {
  const top = topLevel(node, root);
  if (!top || top.nodeName === "BR") return null;
  if (top.nodeName === "DIV" || top.nodeName === "P") return top as HTMLElement;
  return wrapRun(top, root);
}

/** The value of a style on the closest span around this node, or null when it is not styled. */
function valueAbove(node: Node | null, root: HTMLElement, key: FormatKey): string | null {
  let current: Node | null = node;
  while (current && current !== root) {
    if (current instanceof HTMLElement && current.dataset[key] !== undefined) return current.dataset[key] ?? null;
    current = current.parentNode;
  }
  return null;
}

/** Text nodes that hold at least one selected character. */
function textNodesIn(range: Range, root: HTMLElement): Text[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text;
    if (!range.intersectsNode(text)) continue;
    if (text === range.endContainer && range.endOffset === 0) continue;
    if (text === range.startContainer && range.startOffset >= text.length) continue;
    if (text.data.replace(/\u200B/g, "") === "") continue;
    found.push(text);
  }
  return found;
}

function lineAlign(range: Range, root: HTMLElement): Align {
  const start = range.startContainer;
  const node =
    start === root
      ? root.childNodes[Math.min(range.startOffset, Math.max(root.childNodes.length - 1, 0))]
      : topLevel(start, root);
  const value = node instanceof HTMLElement ? node.dataset.align : undefined;
  return value === "c" || value === "r" ? value : "l";
}

/** Works out which styles cover the whole selection, or the cursor position when nothing is selected. */
function readFormats(range: Range, root: HTMLElement): ActiveFormats {
  const nodes = range.collapsed ? [] : textNodesIn(range, root);
  const anchors: Node[] = nodes.length > 0 ? nodes : [range.startContainer];

  const pick = (key: FormatKey): string | null => {
    const values = anchors.map((node) => valueAbove(node, root, key));
    const first = values[0];
    return first !== null && values.every((value) => value === first) ? first : null;
  };
  const number = (key: FormatKey): number | null => {
    const value = pick(key);
    return value === null ? null : Number(value);
  };
  const font = pick("f");
  const transform = pick("t");

  return {
    b: pick("b") !== null,
    i: pick("i") !== null,
    u: pick("u") !== null,
    s: pick("s") !== null,
    h: pick("h"),
    c: pick("c"),
    f: font !== null && (FONT_IDS as readonly string[]).includes(font) ? (font as FontId) : null,
    z: number("z"),
    t: transform !== null && (CASE_IDS as readonly string[]).includes(transform) ? (transform as CaseId) : null,
    k: number("k"),
    align: lineAlign(range, root),
  };
}

function hasContent(element: HTMLElement): boolean {
  return (element.textContent ?? "").length > 0 || element.querySelector("img, br") !== null;
}

/** Splits any span around the target that carries this style, so the target ends up outside it. */
function splitOut(target: HTMLElement, root: HTMLElement, key: FormatKey): void {
  let ancestor = target.parentElement;
  while (ancestor && ancestor !== root) {
    const next: HTMLElement | null = ancestor.parentElement;
    if (ancestor.dataset[key] !== undefined) {
      const after = document.createRange();
      after.setStartAfter(target);
      after.setEnd(ancestor, ancestor.childNodes.length);
      const before = document.createRange();
      before.setStart(ancestor, 0);
      before.setEndBefore(target);

      const tail = after.extractContents();
      const head = before.extractContents();
      const headWrap = ancestor.cloneNode(false) as HTMLElement;
      const tailWrap = ancestor.cloneNode(false) as HTMLElement;
      headWrap.appendChild(head);
      tailWrap.appendChild(tail);

      if (hasContent(headWrap)) ancestor.before(headWrap);
      if (hasContent(tailWrap)) ancestor.after(tailWrap);
      unwrap(ancestor);
    }
    ancestor = next;
  }
}

/** Turns one style off for the selection (or for the next typed characters when nothing is selected). */
function removeStyle(range: Range, root: HTMLElement, key: FormatKey): Range | null {
  const markers: HTMLSpanElement[] = [];

  if (range.collapsed) {
    const marker = document.createElement("span");
    marker.appendChild(document.createTextNode("\u200B"));
    range.insertNode(marker);
    markers.push(marker);
  } else {
    clipChildren(range, root, (sub) => {
      const marker = document.createElement("span");
      marker.appendChild(sub.extractContents());
      sub.insertNode(marker);
      markers.push(marker);
    });
  }
  if (markers.length === 0) return null;

  for (const marker of markers) {
    marker.querySelectorAll<HTMLElement>("span").forEach((inner) => {
      if (inner.dataset[key] !== undefined) unwrap(inner);
    });
    splitOut(marker, root, key);
  }

  const firstNode = markers[0].firstChild;
  const lastNode = markers[markers.length - 1].lastChild;
  markers.forEach(unwrap);
  if (!firstNode || !lastNode) return null;

  const result = document.createRange();
  if (range.collapsed) {
    result.setStart(firstNode, (firstNode as Text).length ?? 1);
    result.collapse(true);
  } else {
    result.setStartBefore(firstNode);
    result.setEndAfter(lastNode);
  }
  return result;
}

/**
 * The writing surface on top of the paper. It is a real text editor, so typing, selecting,
 * and the ruled lines all behave naturally. Styles are applied to the current selection.
 */
export const PaperEditor = forwardRef<PaperEditorHandle, PaperEditorProps>(function PaperEditor(props, ref) {
  const {
    top,
    height,
    lineHeight,
    ink,
    fontCss,
    baseCqw,
    editable,
    placeholder,
    initialRaw,
    onChange,
    onActiveChange,
  } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const lastRangeRef = useRef<Range | null>(null);
  const lastReportRef = useRef("");
  const onActiveRef = useRef(onActiveChange);
  onActiveRef.current = onActiveChange;
  const [empty, setEmpty] = useState(true);

  /** Tells the toolbar what is applied here. Only reports when something changed. */
  function report(range: Range | null): void {
    const root = rootRef.current;
    if (!root || !range) return;
    if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return;
    const next = readFormats(range, root);
    const signature = JSON.stringify(next);
    if (signature === lastReportRef.current) return;
    lastReportRef.current = signature;
    onActiveRef.current(next);
  }

  // Remember the last selection inside the editor. Toolbar taps on touch screens can clear
  // the live selection, so the toolbar acts on this saved one.
  useEffect(() => {
    function onSelectionChange(): void {
      const root = rootRef.current;
      const sel = window.getSelection();
      if (!root || !sel || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      if (root.contains(range.commonAncestorContainer)) {
        lastRangeRef.current = range.cloneRange();
        report(range);
      }
    }
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
    // report only reads refs, so the first version is always up to date.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restores a saved draft once, when the editor mounts. The composer remounts the editor with a new key to do this.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !initialRaw) return;
    renderLetterDom(root, initialRaw);
    emit();
    // Runs once on mount. initialRaw is only used for the first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function emit(): void {
    const root = rootRef.current;
    if (!root) return;
    const plain = plainText(root);
    setEmpty(plain.length === 0 && !root.querySelector("img"));
    onChange(serializeLetter(root), plain);
  }

  function currentRange(): Range | null {
    const root = rootRef.current;
    const range = lastRangeRef.current;
    if (!root || !range) return null;
    if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
    return range.cloneRange();
  }

  function place(range: Range, focus: boolean): void {
    if (focus) rootRef.current?.focus();
    const sel = window.getSelection();
    if (!sel) return;
    sel.removeAllRanges();
    sel.addRange(range);
    lastRangeRef.current = range.cloneRange();
    report(range);
  }

  function format(key: FormatKey, value = "1"): void {
    const root = rootRef.current;
    const range = currentRange();
    if (!root || !range) return;

    // Pressing a style that is already on turns it off.
    if (TOGGLE_KEYS.includes(key)) {
      const now = readFormats(range, root)[key];
      const isOn = typeof now === "boolean" ? now : now !== null && String(now) === value;
      if (isOn) {
        const next = removeStyle(range, root, key);
        if (next) place(next, true);
        emit();
        return;
      }
    }

    if (range.collapsed) {
      // Nothing selected: the next characters typed take this style.
      const span = createSpan(key, value);
      span.appendChild(document.createTextNode("\u200B"));
      range.insertNode(span);
      const caret = document.createRange();
      caret.setStart(span.firstChild as Node, 1);
      caret.collapse(true);
      place(caret, true);
    } else {
      const spans: HTMLSpanElement[] = [];
      clipChildren(range, root, (sub) => {
        const span = createSpan(key, value);
        const content = sub.extractContents();
        // Older values of the same style inside the selection would override the new one.
        content.querySelectorAll<HTMLElement>("span").forEach((inner) => {
          if (inner.dataset[key] !== undefined) unwrap(inner);
        });
        span.appendChild(content);
        sub.insertNode(span);
        spans.push(span);
      });
      if (spans.length > 0) {
        const select = document.createRange();
        select.setStartBefore(spans[0]);
        select.setEndAfter(spans[spans.length - 1]);
        place(select, false);
      }
    }
    emit();
  }

  function align(value: Align): void {
    const root = rootRef.current;
    const range = currentRange();
    if (!root || !range) return;

    const targets = Array.from(root.childNodes).filter((node) =>
      range.collapsed ? node.contains(range.startContainer) : range.intersectsNode(node),
    );

    const lines = new Set<HTMLElement>();
    for (const node of targets) {
      const line = ensureLine(node, root);
      if (line) lines.add(line);
    }
    lines.forEach((line) => {
      line.dataset.align = value;
      line.style.textAlign = ALIGN_CSS[value];
    });
    emit();
    report(currentRange());
  }

  function selectWord(): void {
    const root = rootRef.current;
    if (!root) return;
    root.focus();

    const sel = window.getSelection();
    if (!sel) return;
    if (sel.rangeCount === 0 || !root.contains(sel.anchorNode)) {
      const end = document.createRange();
      end.selectNodeContents(root);
      end.collapse(false);
      place(end, false);
    }

    // Selection.modify is supported in all current browsers but is missing from TypeScript's types.
    const modifiable = sel as unknown as { modify?: (alter: string, direction: string, unit: string) => void };
    if (sel.isCollapsed && modifiable.modify) {
      modifiable.modify("move", "backward", "word");
      modifiable.modify("extend", "forward", "word");
    }
  }

  function selectParagraph(): void {
    const root = rootRef.current;
    const range = currentRange();
    if (!root || !range) return;
    const line = ensureLine(range.startContainer, root);
    if (!line) return;
    const select = document.createRange();
    select.selectNodeContents(line);
    place(select, false);
  }

  function clearSelection(): void {
    const root = rootRef.current;
    const range = currentRange();
    if (!root || !range || range.collapsed) return;
    clipChildren(range, root, (sub) => {
      const fragment = sub.extractContents();
      fragment.querySelectorAll("span").forEach(unwrap);
      sub.insertNode(fragment);
    });
    emit();
    report(currentRange());
  }

  function clearAll(): void {
    const root = rootRef.current;
    if (!root) return;
    root.querySelectorAll("span").forEach(unwrap);
    root.querySelectorAll<HTMLElement>("div").forEach((line) => {
      delete line.dataset.align;
      line.style.textAlign = "";
    });
    emit();
    report(currentRange());
  }

  useImperativeHandle(ref, () => ({ format, align, selectWord, selectParagraph, clearSelection, clearAll }));

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (!(event.ctrlKey || event.metaKey)) return;
    const shortcuts: Record<string, FormatKey> = { b: "b", i: "i", u: "u" };
    const key = shortcuts[event.key.toLowerCase()];
    if (key) {
      event.preventDefault();
      format(key);
    }
  }

  function onPaste(event: ClipboardEvent<HTMLDivElement>): void {
    event.preventDefault();
    document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
  }

  const lineStyle: CSSProperties = { lineHeight, fontSize: `${baseCqw}cqw`, color: ink };

  return (
    <div className="absolute" style={{ top, height, left: "8cqw", right: "8cqw" }}>
      <div
        ref={rootRef}
        contentEditable={editable}
        suppressContentEditableWarning
        spellCheck={false}
        role="textbox"
        aria-multiline="true"
        aria-label="Letter text"
        onInput={emit}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        className={`absolute inset-0 overflow-y-auto break-words outline-none ${HIDE_SCROLLBAR}`}
        style={{ ...lineStyle, fontFamily: fontCss, caretColor: ink, whiteSpace: "pre-wrap" }}
      />
      {empty ? (
        <p
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 font-serif italic"
          style={{ ...lineStyle, opacity: 0.35 }}
        >
          {placeholder}
        </p>
      ) : null}
    </div>
  );
});