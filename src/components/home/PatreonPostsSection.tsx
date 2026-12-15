import { PatreonCarousel } from "./PatreonCarousel";
import { getPublicPatreonPosts } from "@/lib/patreon/patreonPosts";

/** Server component. Loads cached posts, logs any failure, and renders nothing when there are no public posts. */
export async function PatreonPostsSection() {
  // Skip the cached fetch entirely when this optional integration is absent.
  if (!process.env.PATREON_CREATOR_ACCESS_TOKEN || !process.env.PATREON_CAMPAIGN_ID) return null;
  let posts;
  try {
    posts = await getPublicPatreonPosts();
    if (posts.length === 0) {
      console.info("[patreon] no public posts to show");
      return null;
    }
  } catch (error) {
    console.error("[patreon] carousel hidden:", error instanceof Error ? error.message : error);
    return null;
  }
  return <PatreonCarousel posts={posts} />;
}