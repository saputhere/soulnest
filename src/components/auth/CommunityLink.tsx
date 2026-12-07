import Link from "next/link";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { getViewer } from "@/lib/community/viewer";

interface CommunityLinkProps {
  readonly className?: string;
  /** Text on the button. Shown to both signed-in and signed-out visitors. */
  readonly label?: string;
}

/**
 * A link to the Community for signed-in members. For everyone else it opens the create-account popup,
 * so the Community is always one step away.
 * Reads the session, so render it inside a Suspense boundary.
 */
export async function CommunityLink({ className, label = "Community" }: CommunityLinkProps) {
  const viewer = await getViewer();

  if (viewer) {
    return (
      <Link href="/community" className={className}>
        {label}
      </Link>
    );
  }

  return <AuthDialog redirectTo="/community" defaultView="signup" label={label} />;
}