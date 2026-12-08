import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { MembershipCard } from "@/components/community/MembershipCard";
import { GuestPreview } from "@/components/community/GuestPreview";
import { NameSetup } from "@/components/community/NameSetup";
import { NewPostForm } from "@/components/community/NewPostForm";
import { PostCard } from "@/components/community/PostCard";
import { PublicLettersSection } from "@/components/community/PublicLettersSection";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { CirclePanel } from "@/components/social/CirclePanel";
import { CommunitySettings } from "@/components/social/CommunitySettings";
import { MemberDirectory } from "@/components/social/MemberDirectory";
import { MembersPanel } from "@/components/social/MembersPanel";
import { StampAlbum } from "@/components/stamps/StampAlbum";
import { siteContent } from "@/content/siteContent";
import { getMemberName, listVisiblePosts } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";
import { getMembership } from "@/lib/members/membershipRepository";
import { listPublicLetters } from "@/lib/penpal/publicLetterRepository";
import { getRelationsFor, listPenContacts, type Relations } from "@/lib/penpal/penPalContactsRepository";
import { searchPeople } from "@/lib/social/directoryRepository";
import { listFollowers, listFollowing } from "@/lib/social/circleRepository";
import { getSocialSettings, listIncomingRequests } from "@/lib/social/socialRepository";
import { grantEarnedStamps, ownedStampIds } from "@/lib/stamps/stampRepository";

const NO_RELATIONS: Relations = { follow: "none", pen: "none" };

/**
 * Layout notes
 * - Mobile / tablet: a single column. The feed comes first, then the left and right sidebars.
 *   Nothing is sticky here, so sidebars can never float over posts.
 * - xl and up: three columns. Sidebars become sticky, capped to the viewport height and scrollable
 *   inside themselves, so a tall sidebar can never spill over the feed.
 *
 * Left: membership, members, and stamp album.
 * Centre: posting, public letters, and the feed.
 * Right: settings, circle, and pen pals.
 */
const GRID =
  "mt-6 grid grid-cols-1 gap-6 sm:mt-8 xl:grid-cols-[300px_minmax(0,640px)_280px] xl:items-start xl:justify-center";

const SIDEBAR =
  "min-w-0 space-y-5 xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto xl:pr-1 xl:[scrollbar-width:thin]";

const FEED = "mx-auto w-full min-w-0 max-w-[640px] space-y-5";

export async function CommunityContent() {
  await connection();

  const viewer = await getViewer();

  if (!viewer) {
    return (
      <div className={GRID}>
        <aside className={`order-2 xl:order-1 ${SIDEBAR}`}>
          <div className="rounded-3xl border border-white/10 bg-[#241a40]/80 p-5 shadow-xl backdrop-blur sm:p-6">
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

        <section className={`order-1 xl:order-2 ${FEED}`}>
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

  await grantEarnedStamps(viewer.id);

  const [followers, following, penContacts, publicLetters, ownedStamps] = await Promise.all([
    listFollowers(viewer.id),
    listFollowing(viewer.id),
    listPenContacts(viewer.id),
    listPublicLetters(viewer.id),
    ownedStampIds(viewer.id),
  ]);
  const penPals = penContacts.map((contact) => ({ id: contact.id, name: contact.name }));

  const people = await searchPeople(viewer.id, "");
  const directoryRelations = await getRelationsFor(viewer.id, people.map((person) => person.id));

  return (
    <div className={GRID}>
      <LiveRefresh />

      {/* Centre: posting, public letters, feed. First on mobile. */}
      <section className={`order-1 xl:order-2 ${FEED}`}>
        {displayName ? <NewPostForm displayName={displayName} /> : <NameSetup />}

        {displayName ? <PublicLettersSection letters={publicLetters} ownedStamps={ownedStamps} /> : null}

        {posts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 p-8 text-center sm:p-10">
            <p className="font-serif text-xl text-white/80">The space is quiet for now.</p>
            <p className="mt-1 text-sm text-white/50">Be the first to share an idea or a thought.</p>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard key={post.id} post={post} isSignedIn relations={relations.get(post.authorId) ?? NO_RELATIONS} />
          ))
        )}
      </section>

      {/* Right: settings, circle, pen pals. Second on mobile. */}
      <aside className={`order-2 xl:order-3 ${SIDEBAR}`}>
        <CommunitySettings settings={settings} requests={requests} />
        <CirclePanel followers={followers} following={following} penPals={penPals} />
      </aside>

      {/* Left: membership, members, stamp album. Last on mobile. */}
      <aside className={`order-3 xl:order-1 ${SIDEBAR}`}>
        {membership ? <MembershipCard membership={membership} /> : null}
        <MembersPanel count={people.length}>
          <MemberDirectory people={people} relations={directoryRelations} />
        </MembersPanel>
        <StampAlbum owned={ownedStamps} />
      </aside>
    </div>
  );
}