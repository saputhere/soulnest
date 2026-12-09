"use client";

import { Brush, Check, Eraser, Trash2, Undo2, X } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { setWorkBusy } from "@/components/live/LiveRefresh";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";

const WIDTH = 720;
const HEIGHT = 480;
const MAX_UNDO = 12;
const COLORS = ["#3b1f3a", "#ff9e8a", "#ffd29a", "#b5f5da", "#cfeaff", "#b9a2f5", "#ffb8d6", "#7a5c24"] as const;
const SIZES = [3, 7, 14] as const;

interface DrawingPadProps {
  readonly onDone: (dataUrl: string) => void;
  readonly onClose: () => void;
}

const TOOL =
  "flex h-9 w-9 items-center justify-center rounded-full border transition hover:-translate-y-0.5 disabled:opacity-40";

/** A small drawing canvas. Strokes are kept in memory and exported as a PNG when the member presses Done. */
export function DrawingPad({ onDone, onClose }: DrawingPadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const [color, setColor] = useState<string>(COLORS[0]);
  const [size, setSize] = useState<number>(SIZES[1]);
  const [erasing, setErasing] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [hasInk, setHasInk] = useState(false);

  // Tell the page to hold its refresh while the pad is open, and resume when it closes.
  useEffect(() => {
    setWorkBusy(true);
    return () => setWorkBusy(false);
  }, []);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function pointFrom(event: ReactPointerEvent<HTMLCanvasElement>): { x: number; y: number } {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (WIDTH / rect.width),
      y: (event.clientY - rect.top) * (HEIGHT / rect.height),
    };
  }

  function pushSnapshot(): void {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    historyRef.current = [...historyRef.current.slice(-(MAX_UNDO - 1)), ctx.getImageData(0, 0, WIDTH, HEIGHT)];
    setCanUndo(true);
  }

  function strokeStyle(ctx: CanvasRenderingContext2D): void {
    ctx.strokeStyle = erasing ? "#ffffff" : color;
    ctx.fillStyle = erasing ? "#ffffff" : color;
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLCanvasElement>): void {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    pushSnapshot();
    drawingRef.current = true;

    const point = pointFrom(event);
    lastRef.current = point;
    strokeStyle(ctx);
    ctx.beginPath();
    ctx.arc(point.x, point.y, size / 2, 0, Math.PI * 2);
    ctx.fill();
    setHasInk(true);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>): void {
    if (!drawingRef.current || !lastRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    const point = pointFrom(event);
    strokeStyle(ctx);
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

  function undo(): void {
    const ctx = canvasRef.current?.getContext("2d");
    const previous = historyRef.current.pop();
    if (!ctx || !previous) return;
    ctx.putImageData(previous, 0, 0);
    setCanUndo(historyRef.current.length > 0);
  }

  function clearAll(): void {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    pushSnapshot();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    setHasInk(false);
  }

  function finish(): void {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onDone(canvas.toDataURL("image/png"));
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Draw a picture">
      <button type="button" aria-label="Close drawing" onClick={onClose} className="absolute inset-0 bg-[#140f2a]/75 backdrop-blur-sm" />

      <div className="relative w-full max-w-3xl overflow-hidden rounded-[2rem] border border-white/10 bg-[#241a40] p-5 shadow-2xl sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-white/45">Draw</p>
            <h2 className="font-serif text-2xl text-white">Sketch something</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className={`${TOOL} border-white/15 text-white/70 hover:bg-white/10`}>
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
            {COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                role="radio"
                aria-checked={color === swatch && !erasing}
                aria-label={`Colour ${swatch}`}
                onClick={() => {
                  setColor(swatch);
                  setErasing(false);
                }}
                className={`h-7 w-7 rounded-full border-2 transition hover:scale-110 ${
                  color === swatch && !erasing ? "border-white scale-110" : "border-white/20"
                }`}
                style={{ background: swatch }}
              />
            ))}
          </div>

          <div className="flex items-center gap-2" role="radiogroup" aria-label="Brush size">
            {SIZES.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={size === option}
                aria-label={`Brush size ${option}`}
                onClick={() => setSize(option)}
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                  size === option ? "border-[#b5f5da]/60 bg-[#b5f5da]/15" : "border-white/15 hover:bg-white/10"
                }`}
              >
                <span className="rounded-full bg-white" style={{ width: option + 4, height: option + 4 }} />
              </button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setErasing((value) => !value)}
              aria-pressed={erasing}
              aria-label="Eraser"
              className={`${TOOL} ${erasing ? "border-[#b5f5da]/60 bg-[#b5f5da]/15 text-white" : "border-white/15 text-white/70 hover:bg-white/10"}`}
            >
              <Eraser className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" className={`${TOOL} border-white/15 text-white/70 hover:bg-white/10`}>
              <Undo2 className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={clearAll} aria-label="Clear" className={`${TOOL} border-white/15 text-white/70 hover:bg-white/10`}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-white shadow-inner">
          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endStroke}
            onPointerCancel={endStroke}
            onPointerLeave={endStroke}
            className="block aspect-[3/2] w-full touch-none cursor-crosshair"
            aria-label="Drawing area"
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-xs text-white/50">
            <Brush className="h-3.5 w-3.5" aria-hidden="true" />
            Use your finger, a mouse, or a stylus.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="button" onClick={finish} disabled={!hasInk} className={BTN_PRIMARY}>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Use drawing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}