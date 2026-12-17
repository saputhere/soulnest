import { readFile } from "node:fs/promises";
import path from "node:path";
import { connection, NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/community/viewer";

const GAMES: readonly string[] = ["lantern-catch", "postal-sort"];

/** Serves an arcade game page to signed-in members only. */
export async function GET(_request: Request, context: { params: Promise<{ game: string }> }) {
  await connection();
  const { game } = await context.params;
  if (!GAMES.includes(game)) return new NextResponse("Not found", { status: 404 });

  const viewer = await getViewer();
  if (!viewer) redirect("/play");

  const html = await readFile(path.join(process.cwd(), "src", "games", "arcade", `${game}.html`), "utf8");
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}