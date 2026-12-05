"use client";

import { Eraser, Keyboard, PenLine, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent, type PointerEvent as ReactPointerEvent } from "react";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";
import { ImageError, prepareImage } from "@/lib/social/compressImage";
import { SIGNATURE_TEXT_MAX, type Signature } from "@/lib/signature/signatureRules";

type Mode = "type" | "draw" | "upload";

const CANVAS_W = 600;
const CANVAS_H = 220;
const INK = "#2a1f4a";

const TABS = [
  { id: "type", label: "Type", Icon: Keyboard },
  { id: "draw", label: "Draw", Icon: PenLine },
  { id: "upload", label: "Upload", Icon: Upload },
] as const;

interface SignatureEditorProps {
  readonly saveLabel: string;
  readonly onSave: (signature: Signature) => void;
  readonly onCancel?: () => void;
  readonly busy?: boolean;
}

/** Three ways to sign: type a name, draw on a separate canvas, or upload an image. */
export function SignatureEditor({ saveLabel, onSave, onCancel, busy = false }: SignatureEditorProps) {
  const [mode, setMode] = useState<Mode>("type");
  const [typed, setTyped] = useState("");
  const [uploaded, setUploaded] = useState<string | null>(null);
  const [hasInk, setHasInk] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);

  function pointOn(event: ReactPointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * CANVAS_W) / rect.width,
      y: ((event.clientY - rect.top) * CANVAS_H) / rect.height,
    };
  }

  function handleDown(event: ReactPointerEvent<HTMLCanvasElement>): void {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    const point = pointOn(event);
    lastRef.current = point;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    setHasInk(true);
  }

  function handleMove(event: ReactPointerEvent<HTMLCanvasElement>): void {
    if (!drawingRef.current || !lastRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const point = pointOn(event);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(lastRef.current.x, lastRef.current.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    lastRef.current = point;
  }

  function endStroke(): void {
    drawingRef.current = false;
    lastRef.current = null;
  }

  function clearDrawing(): void {
    canvasRef.current?.getContext("2d")?.clearRect(0, 0, CANVAS_W, CANVAS_H);
    setHasInk(false);
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setPreparing(true);
    setError(null);
    try {
      setUploaded(await prepareImage(file));
    } catch (caught) {
      setError(caught instanceof ImageError ? caught.message : "Couldn't read that image.");
    } finally {
      setPreparing(false);
    }
  }

  function save(): void {
    setError(null);

    if (mode === "type") {
      const name = typed.trim();
      if (!name) {
        setError("Type your name first.");
        return;
      }
      onSave({ kind: "text", data: null, text: name });
      return;
    }

    if (mode === "draw") {
      if (!hasInk || !canvasRef.current) {
        setError("Draw your signature first.");
        return;
      }
      onSave({ kind: "image", data: canvasRef.current.toDataURL("image/png"), text: null });
      return;
    }

    if (!uploaded) {
      setError("Choose an image first.");
      return;
    }
    onSave({ kind: "image", data: uploaded, text: null });
  }

  return (
    <div className="w-full min-w-0 space-y-4">
      <div role="tablist" aria-label="Signature method" className="grid grid-cols-3 gap-1 rounded-2xl bg-white/5 p-1">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            onClick={() => setMode(id)}
            className={`flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition ${
              mode === id ? "bg-[#b5f5da]/20 text-[#b5f5da]" : "text-white/65 hover:text-white"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {mode === "type" ? (
        <div className="space-y-3">
          <label className="block">
            <span className="sr-only">Your signature</span>
            <input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              maxLength={SIGNATURE_TEXT_MAX}
              placeholder="Type your name"
              className="w-full min-w-0 rounded-xl border border-white/15 bg-[#1e1638]/80 px-4 py-3 text-sm text-white placeholder:text-white/35 focus:border-[#b5f5da]/60 focus:outline-none"
            />
          </label>
          <div className="flex min-h-[90px] items-center justify-center overflow-hidden rounded-2xl bg-[#fff8ef] px-4 py-4">
            <span className="max-w-full truncate font-serif text-3xl italic text-[#3b1f3a]">
              {typed.trim() || "Your name"}
            </span>
          </div>
        </div>
      ) : null}

      {mode === "draw" ? (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#fff8ef] p-2">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onPointerDown={handleDown}
              onPointerMove={handleMove}
              onPointerUp={endStroke}
              onPointerLeave={endStroke}
              onPointerCancel={endStroke}
              aria-label="Draw your signature"
              className="block w-full touch-none cursor-crosshair"
              style={{ aspectRatio: `${CANVAS_W} / ${CANVAS_H}` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 text-xs text-white/45">Sign with your mouse, finger, or stylus.</p>
            <button type="button" onClick={clearDrawing} className={`${BTN_SECONDARY} shrink-0`}>
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          </div>
        </div>
      ) : null}

      {mode === "upload" ? (
        <div className="space-y-3">
          <label
            className={`inline-flex max-w-full cursor-pointer items-center gap-2 whitespace-nowrap ${BTN_SECONDARY} ${
              preparing ? "pointer-events-none opacity-50" : ""
            }`}
          >
            <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {preparing ? "Preparing..." : "Choose an image"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={handleFile}
              disabled={preparing}
            />
          </label>
          <p className="text-xs leading-relaxed text-white/45">
            JPG, PNG, or WebP. A photo of your signature on white paper works well.
          </p>
          <div className="flex min-h-[90px] items-center justify-center overflow-hidden rounded-2xl bg-[#fff8ef] p-4">
            {uploaded ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={uploaded}
                alt="Uploaded signature preview"
                className="max-h-24 max-w-full object-contain mix-blend-multiply"
              />
            ) : (
              <span className="text-sm text-[#3b1f3a]/50">No image chosen</span>
            )}
          </div>
        </div>
      ) : null}

      {error ? <p className="text-xs text-rose-300">{error}</p> : null}

      <div className="flex flex-wrap justify-end gap-2">
        {onCancel ? (
          <button type="button" onClick={onCancel} className={BTN_SECONDARY}>
            Cancel
          </button>
        ) : null}
        <button type="button" onClick={save} disabled={busy || preparing} className={BTN_PRIMARY}>
          {saveLabel}
        </button>
      </div>
    </div>
  );
}