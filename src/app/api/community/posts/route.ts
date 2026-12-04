import { NextResponse } from "next/server";
import { z } from "zod";
import { createPost } from "@/lib/community/communityRepository";
import { createPostSchema } from "@/lib/community/postSchema";
import { getViewer } from "@/lib/community/viewer";
import { notifyFollowersOfPost } from "@/lib/social/notifications";
import { checkImageDataUrl } from "@/lib/social/socialRules";

const requestSchema = createPostSchema.extend({ imageData: z.unknown().optional() });

export async function POST(request: Request): Promise<NextResponse> {
  const viewer = await getViewer();
  if (!viewer) {
    return NextResponse.json({ error: "Please sign in to share a thought." }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check your message and try again." }, { status: 400 });
  }

  const image = checkImageDataUrl(parsed.data.imageData);
  if (!image.ok) {
    return NextResponse.json({ error: image.message }, { status: 400 });
  }

  // Anything other than "private" is treated as public, so a bad value can't make a post private by accident.
  const visibility = (json as { visibility?: unknown }).visibility === "private" ? "private" : "public";

  const id = await createPost(viewer.id, {
    kind: parsed.data.kind,
    body: parsed.data.body,
    imageData: image.value,
    visibility,
  });
  if (!id) {
    return NextResponse.json({ error: "Choose your community name before sharing." }, { status: 403 });
  }

  // Only public posts email followers. Private posts stay within the circle.
  if (visibility === "public") notifyFollowersOfPost(viewer.id);

  return NextResponse.json({ id, visibility }, { status: 201 });
}