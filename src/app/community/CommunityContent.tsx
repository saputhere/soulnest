import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { MembershipCard } from "@/components/community/MembershipCard";
import { GuestPreview } from "@/components/community/GuestPreview";
import { NameSetup } from "@/components/community/NameSetup";
import { NewPostForm } from "@/components/community/NewPostForm";
import { PostCard } from "@/components/community/PostCard";
import { PublicLetterPost } from "@/components/community/PublicLetterPost";
import { WritePublicLetter } from "@/components/community/WritePublicLetter";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { CirclePanel } from "@/components/social/CirclePanel";
import { CommunitySettings } from "@/components/social/CommunitySettings";
import { MembersDialog } from "@/components/social/MembersDialog";
import { StampAlbum, type AlbumStamp } from "@/components/stamps/StampAlbum";
import { siteContent } from "@/content/siteContent";
import { canEditOwnPublicLetters, letterEditOptionsFor } from "@/lib/access/letterEditAccess";
import { getAccountNames, getMemberName, listVisiblePosts, type FeedPost } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";
import { getMembership } from "@/lib/members/membershipRepository";
import { accessFor } from "@/lib/penpal/paperRepository";
import { listPublicLetters, type PublicLetter } from "@/lib/penpal/publicLetterRepository";
import { getRelationsFor, listPenContacts, type Relations } from "@/lib/penpal/penPalContactsRepository";
import { searchPeople } from "@/lib/social/directoryRepository";
import { listFollowers, listFollowing } from "@/lib/social/circleRepository";
import { getSocialSettings, listIncomingRequests } from "@/lib/social/socialRepository";
import { getProfileSignature } from "@/lib/signature/signatureRepository";
import { allowedCustomStamps, ownedStampsFor } from "@/lib/stamps/stampAccess";
import { premiumStampsList } from "@/lib/stamps/premiumStamps";
import { STAMPS } from "@/lib/stamps/stampCatalog";
import { grantEarnedStamps } from "@/lib/stamps/stampRepository";

const NO_RELATIONS: Relations = { follow: "none", pen: "none" };

/** One item in the feed: either a normal post or a public letter. */
type FeedItem =
  | { readonly kind: "post"; readonly at: number; readonly post: FeedPost }
  | { readonly kind: "letter"; readonly at: number; readonly letter: PublicLetter };

/**
 * Phones and tablets: one column, with the feed first and the side panels below it.
 * Wide screens: left panels, the feed in the middle, and right panels, side by side.
 */
const LAYOUT = "mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[300px_minmax(0,640px)_280px] xl:items-start xl:justify-center";
const SIDE = "relative isolate z-0 min-w-0 space-y-5 xl:sticky xl:top-6";

export async function CommunityContent() {
  await connection();

  const viewer = await getViewer();

  if (!viewer) {
    return (
      <div className={LAYOUT}>
        <section className="order-1 mx-auto w-full min-w-0 max-w-[640px]">
          <GuestPreview />
        </section>

        <aside className={`order-2 ${SIDE}`}>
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
      </div>
    );
  }

  const displayName = await getMemberName(viewer.id);
  const names = await getAccountNames(viewer.id);
  const membership = await getMembership(viewer.id);
  const settings = await getSocialSettings(viewer.id);
  const requests = await listIncomingRequests(viewer.id);
  const posts = await listVisiblePosts(viewer);
  const relations = await getRelationsFor(viewer.id, [...new Set(posts.map((post) => post.authorId))]);

  await grantEarnedStamps(viewer.id);

  const access = await accessFor(viewer.id);
  const [
    followers,
    following,
    penContacts,
    publicLetters,
    stamps,
    customStamps,
    editOptions,
    canEditOwn,
    profileSignature,
  ] = await Promise.all([
    listFollowers(viewer.id),
    listFollowing(viewer.id),
    listPenContacts(viewer.id),
    listPublicLetters(viewer.id),
    ownedStampsFor(viewer.id),
    allowedCustomStamps(viewer.id),
    letterEditOptionsFor(viewer.id),
    canEditOwnPublicLetters(viewer.id),
    getProfileSignature(viewer.id),
  ]);
  const penPals = penContacts.map((contact) => ({ id: contact.id, name: contact.name, avatarData: contact.avatarData }));

  // Every paid-tier stamp goes in the premium section, whether or not the viewer owns it.
  const premium = await premiumStampsList();
  const premiumIds = new Set(premium.map((stamp) => stamp.id));

  // Collected: everything the viewer can use, except paid-tier stamps, which live in the premium section.
  const collected: AlbumStamp[] = [
    ...STAMPS.filter((stamp) => stamps.includes(stamp.id) && !premiumIds.has(stamp.id)).map((stamp) => ({
      id: stamp.id,
      label: stamp.label,
    })),
    ...customStamps.filter((stamp) => !premiumIds.has(stamp.id)),
  ];

  // Admins can use everything, so every premium stamp is shown unlocked for them.
  const viewerTier = access.isAdmin ? "keepsake" : access.tier;

  const people = await searchPeople(viewer.id, "");
  const directoryRelations = await getRelationsFor(viewer.id, people.map((person) => person.id));

  // Posts and public letters share one feed, newest first.
  const feed: FeedItem[] = [
    ...posts.map((post): FeedItem => ({ kind: "post", at: Date.parse(post.createdAt), post })),
    ...publicLetters.map((letter): FeedItem => ({ kind: "letter", at: Date.parse(letter.createdAt), letter })),
  ].sort((a, b) => b.at - a.at);

  return (
    <div className={LAYOUT}>
      <LiveRefresh />

      {/* Centre: posting, writing, and the feed. First on phones. */}
      <section className="order-1 mx-auto w-full min-w-0 max-w-[640px] space-y-5 xl:order-2">
        {displayName ? (
          <>
            <NewPostForm displayName={displayName} avatarData={names.avatarData} />
            <WritePublicLetter
              ownedStamps={stamps}
              customStamps={customStamps}
              ownedPapers={editOptions.papers}
              profileSignature={profileSignature}
            />
          </>
        ) : (
          <NameSetup />
        )}

        {feed.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 p-10 text-center">
            <p className="font-serif text-xl text-white/80">The space is quiet for now.</p>
            <p className="mt-1 text-sm text-white/50">Be the first to share an idea or a thought.</p>
          </div>
        ) : (
          feed.map((item) =>
            item.kind === "post" ? (
              <PostCard
                key={`post-${item.post.id}`}
                post={item.post}
                isSignedIn
                relations={relations.get(item.post.authorId) ?? NO_RELATIONS}
              />
            ) : (
              <PublicLetterPost
                key={`letter-${item.letter.id}`}
                letter={item.letter}
                isAdmin={access.isAdmin}
                canEdit={access.isAdmin || (canEditOwn && item.letter.mine)}
                paperOptions={editOptions.papers}
                stampOptions={editOptions.stamps}
              />
            ),
          )
        )}
      </section>

      {/* Left: membership, members, stamp album. Below the feed on phones. */}
      <aside className={`order-2 xl:order-1 ${SIDE}`}>
        {membership ? <MembershipCard membership={membership} /> : null}
        <MembersDialog people={people} relations={directoryRelations} />
        <StampAlbum collected={collected} premium={premium} viewerTier={viewerTier} />
      </aside>

      {/* Right: settings, circle. Below the left panels on phones. */}
      <aside className={`order-3 xl:order-3 ${SIDE}`}>
        <CommunitySettings settings={settings} requests={requests} />
        <CirclePanel followers={followers} following={following} penPals={penPals} />
      </aside>
    </div>
  );
}