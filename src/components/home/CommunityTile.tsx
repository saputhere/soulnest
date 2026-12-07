import { Users } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { TILE, TileBody } from "@/components/home/TileBody";
import { getViewer } from "@/lib/community/viewer";

const COMMUNITY_TONE = { icon: "from-[#ffd1e5] to-[#ff9e8a]", glow: "bg-[#ffb8d6]/40" } as const;

/**
 * The Community tile on the home page. Signed-in members open the Community.
 * Everyone else sees the same tile, and it opens the create-account popup.
 */
export async function CommunityTile() {
  await connection();
  const viewer = await getViewer();

  const body = (
    <TileBody
      title="Community"
      description="Share thoughts, follow friends, and chat privately."
      Icon={Users}
      status="Open"
      tone={COMMUNITY_TONE}
    />
  );

  if (viewer) {
    return (
      <Link href="/community" className={TILE}>
        {body}
      </Link>
    );
  }

  return <AuthDialog redirectTo="/community" defaultView="signup" trigger={body} triggerClassName={TILE} />;
}