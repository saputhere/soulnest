import { NextResponse } from "next/server";
import { z } from "zod";
import { getViewer } from "@/lib/community/viewer";
import { insertDirectMessage, isApprovedPartner } from "@/lib/social/connectionRepository";
import { listMessages } from "@/lib/social/socialRepository";
import { checkImageDataUrl, MAX_MESSAGE_LENGTH } from "@/lib/social/socialRules";

interface RouteContext {
  readonly params: Promise<{ userId: string }>;
}

const NO_STORE = { "Cache-Control": "no-store" } as const;
const uuid = z.uuid();
const messageSchema = z.object({
  body: z.string().trim().max(MAX_MESSAGE_LENGTH),
  imageData: z.unknown().optional(),
});

export async function GET(_request: Request, context: RouteContext): Promise<NextResponse> {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Please sign in." }, { status: 401, headers: NO_STORE });

  const { userId } = await context.params;
  if (!uuid.safeParse(userId).success) return NextResponse.json({ error: "Not found." }, { status: 404, headers: NO_STORE });
  if (!(await isApprovedPartner(viewer.id, userId))) {
    return NextResponse.json({ error: "You can message approved members only." }, { status: 403, headers: NO_STORE });
  }

  return NextResponse.json({ messages: await listMessages(viewer.id, userId) }, { headers: NO_STORE });
}

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const { userId } = await context.params;
  if (!uuid.safeParse(userId).success) return NextResponse.json({ error: "Not found." }, { status: 404 });

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = messageSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Message is too long." }, { status: 400 });

  const image = checkImageDataUrl(parsed.data.imageData);
  if (!image.ok) return NextResponse.json({ error: image.message }, { status: 400 });

  if (!parsed.data.body && !image.value) {
    return NextResponse.json({ error: "Write a message or add a photo." }, { status: 400 });
  }

  if (!(await isApprovedPartner(viewer.id, userId))) {
    return NextResponse.json({ error: "You can message approved members only." }, { status: 403 });
  }

  await insertDirectMessage(viewer.id, userId, parsed.data.body, image.value);
  return NextResponse.json({ status: "sent" }, { status: 201 });
}