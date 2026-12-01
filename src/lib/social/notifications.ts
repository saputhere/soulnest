import { after } from "next/server";
import { escapeHtml, sendEmail } from "@/lib/email/sendEmail";
import { getAuthorName, listNotifiableFollowers } from "./socialRepository";

const MAX_RECIPIENTS_PER_POST = 100;

/**
 * Emails each follower who opted in that the author posted. The email links to the community
 * and does not include the post text, so private content never leaves the site by email.
 * Runs after the response is sent, so the poster isn't kept waiting.
 */
export function notifyFollowersOfPost(authorId: string): void {
  after(async () => {
    try {
      const [authorName, followers] = await Promise.all([
        getAuthorName(authorId),
        listNotifiableFollowers(authorId, MAX_RECIPIENTS_PER_POST),
      ]);
      const name = authorName ?? "A member";
      const base = (process.env.AUTH_URL ?? "").replace(/\/$/, "");
      const link = `${base}/community`;

      for (const follower of followers) {
        const greeting = `Hi ${escapeHtml(follower.name)},`;
        await sendEmail(
          follower.email,
          `${name} shared something new on SoulNest`,
          `<p>${greeting}</p>
           <p><strong>${escapeHtml(name)}</strong> has shared a new post.</p>
           <p><a href="${link}">Read it in the community</a></p>
           <p style="font-size:12px;color:#888">You're getting this because you follow ${escapeHtml(name)}. You can turn these emails off in your Community settings.</p>`,
          `${greeting}\n\n${name} has shared a new post.\nRead it here: ${link}\n\nYou can turn these emails off in your Community settings.`,
        ).catch(() => undefined);
      }
    } catch {
      console.error("[notify] could not send follower emails");
    }
  });
}