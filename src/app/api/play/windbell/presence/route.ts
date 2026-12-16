import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { getViewer } from "@/lib/community/viewer";
import { getSql } from "@/lib/db";

/** A team or player that hasn't sent a heartbeat for this long is removed. */
const INACTIVE_INTERVAL = "5 minutes";
const TEAM_SIZE = 4;
const ROOM_CODE = /^[a-z0-9]{8}$/;

const heartbeatSchema = z
  .object({
    roomCode: z.string().regex(ROOM_CODE).nullable(),
    isHost: z.boolean(),
  })
  .refine((body) => !body.isHost || body.roomCode !== null, { message: "Hosts need a room code." });

/** Removes inactive members, and clears the team code from anyone whose team has no host left. */
async function removeInactive(): Promise<void> {
  const sql = getSql();
  await sql`DELETE FROM windbell_presence WHERE last_seen_at < now() - ${INACTIVE_INTERVAL}::interval`;
  await sql`
    UPDATE windbell_presence AS p
    SET room_code = NULL, is_host = false
    WHERE p.room_code IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM windbell_presence AS h WHERE h.room_code = p.room_code AND h.is_host
      )
  `;
}

/** Teams and players that are active right now, for the signed-in member. */
export async function GET() {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to see who is flying." }, { status: 401 });

  const sql = getSql();
  const rows = (await sql`
    SELECT p.user_id, p.room_code, p.is_host,
      COALESCE(u.display_name, 'Member') AS name,
      (SELECT count(*)::int FROM windbell_presence m
        WHERE m.room_code = p.room_code AND m.last_seen_at >= now() - ${INACTIVE_INTERVAL}::interval) AS seats
    FROM windbell_presence p
    JOIN users u ON u.id = p.user_id
    WHERE p.last_seen_at >= now() - ${INACTIVE_INTERVAL}::interval
    ORDER BY p.is_host DESC, name ASC
  `) as { user_id: string; room_code: string | null; is_host: boolean; name: string; seats: number }[];

  const teams = rows
    .filter((row) => row.is_host && row.room_code !== null)
    .map((row) => ({ code: row.room_code as string, host: row.name, seats: row.seats }));

  const players = rows.map((row) => ({
    name: row.name,
    inTeam: row.room_code !== null,
    isMe: row.user_id === viewer.id,
  }));

  return NextResponse.json({ teams, players, teamSize: TEAM_SIZE });
}

/** Called by the game about once a minute, and when the member joins or leaves a team. */
export async function POST(request: Request) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to fly with friends." }, { status: 401 });

  const parsed = heartbeatSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  await removeInactive();
  const sql = getSql();
  await sql`
    INSERT INTO windbell_presence (user_id, room_code, is_host, last_seen_at)
    VALUES (${viewer.id}::uuid, ${parsed.data.roomCode}::text, ${parsed.data.isHost}::boolean, now())
    ON CONFLICT (user_id) DO UPDATE
      SET room_code = EXCLUDED.room_code, is_host = EXCLUDED.is_host, last_seen_at = now()
  `;

  return NextResponse.json({ ok: true });
}