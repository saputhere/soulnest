import { NextResponse } from "next/server";
import { z } from "zod";
import { getViewer } from "@/lib/community/viewer";
import { isConnected, listMessages, sendMessage } from "@/lib/social/socialRepository";
import { checkImageDataUrl, MAX_MESSAGE_LENGTH } from "@/lib/social/socialRules";

interface RouteContext {
  readonly params: Promise<{ userId: string }>;
}

const uuid = z.uuid();
const messageSchema = z.object({
  body: z.string().trim().max(MAX_MESSAGE_LENGTH),
  imageData: z.unknown().optional(),
});

/** Private messages. Only members who are connected (an accepted follow either way) can read or send. */
export async function GET(_request: Request, context: RouteContext): Promise<NextResponse> {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const { userId } = await context.params;
  if (!uuid.safeParse(userId).success) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (!(await isConnected(viewer.id, userId))) {
    return NextResponse.json({ error: "You can message members you're connected with." }, { status: 403 });
  }

  return NextResponse.json({ messages: await listMessages(viewer.id, userId) });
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

  const sent = await sendMessage(viewer.id, userId, parsed.data.body, image.value);
  if (!sent) return NextResponse.json({ error: "You can message members you're connected with." }, { status: 403 });

  return NextResponse.json({ status: "sent" }, { status: 201 });
}