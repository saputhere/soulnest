import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { MembershipCard } from "@/components/community/MembershipCard";
import { GuestPreview } from "@/components/community/GuestPreview";
import { NameSetup } from "@/components/community/NameSetup";
import { NewPostForm } from "@/components/community/NewPostForm";
import { PostCard } from "@/components/community/PostCard";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { CirclePanel } from "@/components/social/CirclePanel";
import { CommunitySettings } from "@/components/social/CommunitySettings";
import { MemberDirectory } from "@/components/social/MemberDirectory";
import { MembersPanel } from "@/components/social/MembersPanel";
import { siteContent } from "@/content/siteContent";
import { getMemberName, listVisiblePosts } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";
import { getMembership } from "@/lib/members/membershipRepository";
import { getRelationsFor, listPenContacts, type Relations } from "@/lib/penpal/penPalContactsRepository";
import { searchPeople } from "@/lib/social/directoryRepository";
import { listFollowers, listFollowing } from "@/lib/social/circleRepository";
import { getSocialSettings, listIncomingRequests } from "@/lib/social/socialRepository";

const NO_RELATIONS: Relations = { follow: "none", pen: "none" };

/**
 * Left column: membership and subscription, then the members panel.
 * Centre: posting and the feed. Right: your settings, circle, and pen pals.
 */
export async function CommunityContent() {
  await connection();

  const viewer = await getViewer();

  if (!viewer) {
    return (
      <div className="mt-8 grid gap-6 xl:grid-cols-[300px_minmax(0,640px)_280px] xl:justify-center xl:items-start">
        <aside className="space-y-5 xl:sticky xl:top-6">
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
        </aside>

        <section className="mx-auto w-full max-w-[640px] min-w-0">
          <GuestPreview />
        </section>
      </div>
    );
  }

  const displayName = await getMemberName(viewer.id);
  const membership = await getMembership(viewer.id);
  const settings = await getSocialSettings(viewer.id);
  const requests = await listIncomingRequests(viewer.id);
  const posts = await listVisiblePosts(viewer);
  const relations = await getRelationsFor(viewer.id, [...new Set(posts.map((post) => post.authorId))]);

  const [followers, following, penContacts] = await Promise.all([
    listFollowers(viewer.id),
    listFollowing(viewer.id),
    listPenContacts(viewer.id),
  ]);
  const penPals = penContacts.map((contact) => ({ id: contact.id, name: contact.name }));

  const people = await searchPeople(viewer.id, "");
  const directoryRelations = await getRelationsFor(viewer.id, people.map((person) => person.id));

  return (
    <div className="mt-8 grid gap-6 xl:grid-cols-[300px_minmax(0,640px)_280px] xl:justify-center xl:items-start">
      <LiveRefresh />

      {/* Left: membership first, then the members panel */}
      <aside className="space-y-5 xl:sticky xl:top-6">
        {membership ? <MembershipCard membership={membership} /> : null}
        <MembersPanel count={people.length}>
          <MemberDirectory people={people} relations={directoryRelations} />
        </MembersPanel>
      </aside>

      {/* Centre: posting and feed */}
      <section className="mx-auto w-full max-w-[640px] min-w-0 space-y-5">
        {displayName ? <NewPostForm displayName={displayName} /> : <NameSetup />}

        {posts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 p-10 text-center">
            <p className="font-serif text-xl text-white/80">The space is quiet for now.</p>
            <p className="mt-1 text-sm text-white/50">Be the first to share an idea or a thought.</p>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard key={post.id} post={post} isSignedIn relations={relations.get(post.authorId) ?? NO_RELATIONS} />
          ))
        )}
      </section>

      {/* Right: settings, circle, and pen pals */}
      <aside className="space-y-5 xl:sticky xl:top-6">
        <CommunitySettings settings={settings} requests={requests} />
        <CirclePanel followers={followers} following={following} penPals={penPals} />
      </aside>
    </div>
  );
}