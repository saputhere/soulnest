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
  FONT_STACK,
  SIZE_CQW,
  SPACING_EM,
  type Align,
  type CaseId,
  type FontId,
} from "@/lib/penpal/letterMarkup";
import { plainText, serializeLetter } from "./serializeLetter";

export type FormatKey = "b" | "i" | "u" | "s" | "h" | "c" | "f" | "z" | "t" | "k";

export interface PaperEditorHandle {
  format: (key: FormatKey, value?: string) => void;
  align: (align: Align) => void;
  selectWord: () => void;
  selectParagraph: () => void;
  clearSelection: () => void;
  clearAll: () => void;
}

interface PaperEditorProps {
  readonly top: string;
  readonly height: string;
  readonly lineHeight: string;
  readonly ink: string;
  readonly fontCss: string;
  readonly baseCqw: number;
  readonly editable: boolean;
  readonly placeholder: string;
  readonly onChange: (raw: string, plain: string) => void;
}

const HIDE_SCROLLBAR = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";
const LINE_BREAKS = new Set(["DIV", "P", "BR"]);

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

/**
 * The writing surface on top of the paper. It is a real text editor, so typing, selecting,
 * and the ruled lines all behave naturally. Styles are applied to the current selection.
 */
export const PaperEditor = forwardRef<PaperEditorHandle, PaperEditorProps>(function PaperEditor(props, ref) {
  const { top, height, lineHeight, ink, fontCss, baseCqw, editable, placeholder, onChange } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const lastRangeRef = useRef<Range | null>(null);
  const [empty, setEmpty] = useState(true);

  // Remember the last selection inside the editor. Toolbar taps on touch screens can clear
  // the live selection, so the toolbar acts on this saved one.
  useEffect(() => {
    function onSelectionChange(): void {
      const root = rootRef.current;
      const sel = window.getSelection();
      if (!root || !sel || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      if (root.contains(range.commonAncestorContainer)) lastRangeRef.current = range.cloneRange();
    }
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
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
  }

  function format(key: FormatKey, value = "1"): void {
    const root = rootRef.current;
    const range = currentRange();
    if (!root || !range) return;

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
        span.appendChild(sub.extractContents());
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