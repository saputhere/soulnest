import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { MembershipCard } from "@/components/community/MembershipCard";
import { NameSetup } from "@/components/community/NameSetup";
import { NewPostForm } from "@/components/community/NewPostForm";
import { PostCard } from "@/components/community/PostCard";
import { CommunitySettings } from "@/components/social/CommunitySettings";
import { siteContent } from "@/content/siteContent";
import { getMemberName, listVisiblePosts } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";
import { getMembership } from "@/lib/members/membershipRepository";
import { getRelationsFor, type Relations } from "@/lib/penpal/penPalContactsRepository";
import { getSocialSettings, listIncomingRequests } from "@/lib/social/socialRepository";

const NO_RELATIONS: Relations = { follow: "none", pen: "none" };

/**
 * Layout: your space on the left, the feed in the centre, and your membership on the right.
 * The posting card sits below the feed, centred.
 */
export async function CommunityContent() {
  await connection();

  const viewer = await getViewer();
  const displayName = viewer ? await getMemberName(viewer.id) : null;
  const membership = viewer ? await getMembership(viewer.id) : null;
  const settings = viewer ? await getSocialSettings(viewer.id) : null;
  const requests = viewer ? await listIncomingRequests(viewer.id) : [];
  const posts = await listVisiblePosts(viewer);
  const relations = viewer
    ? await getRelationsFor(viewer.id, [...new Set(posts.map((post) => post.authorId))])
    : new Map<string, Relations>();

  return (
    <>
      <div className="mt-8 grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)_300px] xl:items-start">
        <aside className="space-y-5 xl:sticky xl:top-6">
          {!viewer ? (
            <div className="rounded-3xl border border-white/10 bg-[#241a40]/80 p-6 shadow-xl backdrop-blur">
              <p className="font-serif text-xl text-white">Come share a little of your heart.</p>
              <p className="mt-2 text-sm leading-relaxed text-white/65">
                Sign in with Patreon or create a SoulNest account to post, follow, and connect.
              </p>
              <div className="mt-5 flex flex-col gap-3">
                <AuthDialog redirectTo="/community" />
                <a
                  href={siteContent.subscribeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Subscribe on Patreon
                </a>
              </div>
            </div>
          ) : settings ? (
            <CommunitySettings settings={settings} requests={requests} />
          ) : null}
        </aside>

        <section className="min-w-0">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-2xl text-white">Latest from the circle</h2>
            <span className="text-xs text-white/45">
              {posts.length} {posts.length === 1 ? "post" : "posts"}
            </span>
          </div>

          {posts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 p-10 text-center">
              <p className="font-serif text-xl text-white/80">The space is quiet for now.</p>
              <p className="mt-1 text-sm text-white/50">Be the first to share an idea or a thought.</p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isSignedIn={viewer !== null}
                  relations={relations.get(post.authorId) ?? NO_RELATIONS}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-5 xl:sticky xl:top-6">
          {membership ? <MembershipCard membership={membership} /> : null}
        </aside>
      </div>

      {viewer ? (
        <section className="mx-auto mt-12 w-full max-w-2xl">
          {displayName ? <NewPostForm displayName={displayName} /> : <NameSetup />}
        </section>
      ) : null}
    </>
  );
}