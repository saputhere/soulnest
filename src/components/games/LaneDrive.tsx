"use client";

import { Car, Heart, Play, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { saveDriveResultAction, type SaveResult } from "@/app/play/actions";
import { PlayButton, PlayCard } from "@/components/play/PlayKit";
import { DRIVE_DURATION_MS, DRIVE_GAME_ID, DRIVE_LIVES } from "@/lib/games/gameCatalog";
import { GameResult } from "./GameResult";

const W = 300;
const H = 460;
const LANE_X = [W * 0.25, W * 0.5, W * 0.75];
const PLAYER_Y = H - 90;
const CAR_W = 40;
const CAR_H = 62;
const STAR_R = 13;
const INVULN_MS = 1000;
const CAR_COLORS = ["#ffb8d6", "#ffd29a", "#cfeaff", "#e3d7ff", "#fff3b8"];
const PLAYER_COLOR = "#b5f5da";

interface Vehicle {
  lane: number;
  y: number;
  color: string;
  hit: boolean;
  counted: boolean;
}

interface Pickup {
  lane: number;
  y: number;
  taken: boolean;
}

interface RunState {
  lane: number;
  lives: number;
  stars: number;
  dodged: number;
  elapsed: number;
  distance: number;
  sinceSpawn: number;
  invulnUntil: number;
  vehicles: Vehicle[];
  pickups: Pickup[];
}

interface Hud {
  lives: number;
  stars: number;
  dodged: number;
  secondsLeft: number;
}

type Phase = "ready" | "playing" | "saving" | "done";

function createRun(): RunState {
  return {
    lane: 1,
    lives: DRIVE_LIVES,
    stars: 0,
    dodged: 0,
    elapsed: 0,
    distance: 0,
    sinceSpawn: 0,
    invulnUntil: 0,
    vehicles: [],
    pickups: [],
  };
}

function hudFrom(run: RunState): Hud {
  return {
    lives: run.lives,
    stars: run.stars,
    dodged: run.dodged,
    secondsLeft: Math.max(0, Math.ceil((DRIVE_DURATION_MS - run.elapsed) / 1000)),
  };
}

function moveLane(run: RunState, delta: number): void {
  run.lane = Math.min(2, Math.max(0, run.lane + delta));
}

/** Advances the run by dt milliseconds. Returns true when the drive is over. */
function step(run: RunState, dt: number, now: number): boolean {
  run.elapsed += dt;
  const progress = Math.min(run.elapsed / DRIVE_DURATION_MS, 1);
  const speed = 170 + progress * 110;
  const dy = (speed * dt) / 1000;
  run.distance += dy;

  run.sinceSpawn += dt;
  if (run.sinceSpawn >= 900 - progress * 350) {
    run.sinceSpawn = 0;
    const lane = Math.floor(Math.random() * 3);
    if (Math.random() < 0.3) {
      run.pickups.push({ lane, y: -STAR_R * 2, taken: false });
    } else {
      const color = CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)];
      run.vehicles.push({ lane, y: -CAR_H, color, hit: false, counted: false });
    }
  }

  for (const vehicle of run.vehicles) {
    vehicle.y += dy;
    const overlapping = vehicle.lane === run.lane && Math.abs(vehicle.y - PLAYER_Y) < CAR_H * 0.9;
    if (overlapping && !vehicle.hit) {
      vehicle.hit = true;
      if (now >= run.invulnUntil) {
        run.lives -= 1;
        run.invulnUntil = now + INVULN_MS;
      }
    }
    if (!vehicle.hit && !vehicle.counted && vehicle.y - CAR_H / 2 > H) {
      vehicle.counted = true;
      run.dodged += 1;
    }
  }

  for (const pickup of run.pickups) {
    pickup.y += dy;
    if (!pickup.taken && pickup.lane === run.lane && Math.abs(pickup.y - PLAYER_Y) < CAR_H * 0.7) {
      pickup.taken = true;
      run.stars += 1;
    }
  }

  run.vehicles = run.vehicles.filter((vehicle) => vehicle.y < H + CAR_H);
  run.pickups = run.pickups.filter((pickup) => !pickup.taken && pickup.y < H + STAR_R * 2);

  return run.lives <= 0 || run.elapsed >= DRIVE_DURATION_MS;
}

function drawVehicle(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, isPlayer: boolean): void {
  const left = x - CAR_W / 2;
  const top = y - CAR_H / 2;

  ctx.fillStyle = color;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(left, top, CAR_W, CAR_H, 10);
  else ctx.rect(left, top, CAR_W, CAR_H);
  ctx.fill();

  ctx.fillStyle = "rgba(20, 15, 40, 0.55)";
  ctx.fillRect(left + 6, top + 10, CAR_W - 12, 14);
  ctx.fillRect(left + 6, top + CAR_H - 22, CAR_W - 12, 10);

  if (isPlayer) {
    ctx.fillStyle = "#fff3b8";
    ctx.fillRect(left + 4, top + 2, 6, 4);
    ctx.fillRect(left + CAR_W - 10, top + 2, 6, 4);
  }
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + r * Math.cos(angle);
    const py = y + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = "#ffd98a";
  ctx.shadowColor = "#ffd98a";
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.shadowBlur = 0;
}

function draw(ctx: CanvasRenderingContext2D, run: RunState, now: number): void {
  const background = ctx.createLinearGradient(0, 0, 0, H);
  background.addColorStop(0, "#2a1f4a");
  background.addColorStop(1, "#171230");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
  ctx.fillRect(W * 0.125, 0, W * 0.75, H);

  ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
  const dashOffset = run.distance % 40;
  for (const x of [W * 0.375, W * 0.625]) {
    for (let y = -40 + dashOffset; y < H; y += 40) ctx.fillRect(x - 2, y, 4, 22);
  }

  for (const pickup of run.pickups) {
    drawStar(ctx, LANE_X[pickup.lane], pickup.y, STAR_R);
  }

  for (const vehicle of run.vehicles) {
    drawVehicle(ctx, LANE_X[vehicle.lane], vehicle.y, vehicle.color, false);
  }

  const flashing = now < run.invulnUntil && Math.floor(now / 120) % 2 === 0;
  if (!flashing) {
    drawVehicle(ctx, LANE_X[run.lane], PLAYER_Y, PLAYER_COLOR, true);
  }
}

export function LaneDrive({ best }: { readonly best: number | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runRef = useRef<RunState>(createRun());
  const submittedRef = useRef(false);
  const [phase, setPhase] = useState<Phase>("ready");
  const [hud, setHud] = useState<Hud>(() => hudFrom(runRef.current));
  const [result, setResult] = useState<{ points: number | null; error: string | null }>({ points: null, error: null });

  function startRun(): void {
    runRef.current = createRun();
    submittedRef.current = false;
    setHud(hudFrom(runRef.current));
    setPhase("playing");
  }

  // Game loop: runs only while playing. Cleaned up when the phase changes or the page unmounts.
  useEffect(() => {
    if (phase !== "playing") return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    const run = runRef.current;
    let frame = 0;
    let last: number | null = null;
    let lastHudUpdate = 0;

    function loop(now: number): void {
      const dt = last === null ? 16 : Math.min(now - last, 50);
      last = now;

      const over = step(run, dt, now);
      draw(ctx!, run, now);

      if (over || now - lastHudUpdate > 200) {
        lastHudUpdate = now;
        setHud(hudFrom(run));
      }

      if (over) {
        setPhase("saving");
        return;
      }
      frame = requestAnimationFrame(loop);
    }

    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  // Keyboard steering: arrow keys or A and D.
  useEffect(() => {
    if (phase !== "playing") return;
    function onKey(event: KeyboardEvent): void {
      const key = event.key.toLowerCase();
      if (key === "arrowleft" || key === "a") {
        event.preventDefault();
        moveLane(runRef.current, -1);
      } else if (key === "arrowright" || key === "d") {
        event.preventDefault();
        moveLane(runRef.current, 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  // Submit the final stats once. The guard stops a double save in development.
  useEffect(() => {
    if (phase !== "saving" || submittedRef.current) return;
    submittedRef.current = true;

    const run = runRef.current;
    saveDriveResultAction({ gameId: DRIVE_GAME_ID, stars: run.stars, dodged: run.dodged })
      .then((saved: SaveResult) => {
        setResult(
          saved.status === "saved"
            ? { points: saved.points, error: null }
            : { points: null, error: saved.message },
        );
      })
      .catch(() => {
        setResult({ points: null, error: "Could not save this drive. Please try again." });
      })
      .finally(() => setPhase("done"));
  }, [phase]);

  if (phase === "done") {
    return <GameResult points={result.points} best={best} error={result.error} onAgain={startRun} />;
  }

  if (phase === "saving") {
    return (
      <PlayCard>
        <p className="py-10 text-center text-white/60">Saving your drive...</p>
      </PlayCard>
    );
  }

  return (
    <PlayCard>
      <div className="flex items-center justify-between text-xs text-white/55">
        <span className="flex items-center gap-2">
          <Car className="h-4 w-4 text-[#b5f5da]" aria-hidden="true" />
          Lane Drive
        </span>
        <span>{phase === "playing" ? `${hud.secondsLeft}s left` : "Ready"}</span>
      </div>

      {phase === "ready" ? (
        <div className="flex flex-col items-center gap-5 py-10 text-center">
          <p className="max-w-sm text-sm leading-relaxed text-white/65">
            Steer between the three lanes. Collect stars and let the cars pass. You have {DRIVE_LIVES} hearts, and the
            drive lasts 45 seconds. There&apos;s no rush.
          </p>
          <PlayButton onClick={startRun}>
            <span className="inline-flex items-center gap-2">
              Start drive
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </PlayButton>
        </div>
      ) : (
        <>
          <div className="mt-4 flex justify-center">
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              aria-label="Lane Drive road"
              className="w-full max-w-[300px] rounded-2xl border border-white/10"
              style={{ aspectRatio: `${W} / ${H}` }}
            />
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-white/70">
            <span className="flex items-center gap-1.5" aria-label={`${hud.lives} hearts left`}>
              {Array.from({ length: DRIVE_LIVES }, (_, index) => (
                <Heart
                  key={index}
                  className={`h-4 w-4 ${index < hud.lives ? "fill-[#ffb8d6] text-[#ffb8d6]" : "text-white/20"}`}
                  aria-hidden="true"
                />
              ))}
            </span>
            <span className="flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5 text-[#ffd98a]" aria-hidden="true" />
              {hud.stars}
            </span>
            <span>Cars passed: {hud.dodged}</span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onPointerDown={() => moveLane(runRef.current, -1)}
              aria-label="Move left"
              className="h-14 touch-manipulation rounded-2xl border border-white/15 bg-white/5 text-sm text-white/85 transition hover:bg-white/10 active:scale-95"
            >
              Left
            </button>
            <button
              type="button"
              onPointerDown={() => moveLane(runRef.current, 1)}
              aria-label="Move right"
              className="h-14 touch-manipulation rounded-2xl border border-white/15 bg-white/5 text-sm text-white/85 transition hover:bg-white/10 active:scale-95"
            >
              Right
            </button>
          </div>

          {best !== null ? <p className="mt-4 text-center text-xs text-white/40">Your best: {best}</p> : null}
        </>
      )}
    </PlayCard>
  );
}