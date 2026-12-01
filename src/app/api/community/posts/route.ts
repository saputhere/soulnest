import { after, NextResponse } from "next/server";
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

  const id = await createPost(viewer.id, {
    kind: parsed.data.kind,
    body: parsed.data.body,
    imageData: image.value,
  });
  if (!id) {
    return NextResponse.json({ error: "Choose your community name before sharing." }, { status: 403 });
  }

  notifyFollowersOfPost(viewer.id);
  return NextResponse.json({ id }, { status: 201 });
}