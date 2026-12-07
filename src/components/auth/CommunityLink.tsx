import Link from "next/link";
import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { getViewer } from "@/lib/community/viewer";

interface CommunityLinkProps {
  readonly className?: string;
  /** Text on the link or button. */
  readonly label?: string;
}

/**
 * A link to the Community for signed-in members. For everyone else it opens the create-account popup,
 * styled with the same classes, so the Community is always one step away.
 */
export async function CommunityLink({ className, label = "Community" }: CommunityLinkProps) {
  await connection();
  const viewer = await getViewer();

  if (viewer) {
    return (
      <Link href="/community" className={className}>
        {label}
      </Link>
    );
  }

  return (
    <AuthDialog redirectTo="/community" defaultView="signup" trigger={label} triggerClassName={className} />
  );
}