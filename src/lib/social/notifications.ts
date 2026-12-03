import { after } from "next/server";
import { reserveEmailForUser } from "@/lib/email/emailBudget";
import { escapeHtml, sendEmail } from "@/lib/email/sendEmail";
import { reserveSiteEmail } from "@/lib/email/siteBudget";
import { getAuthorName, listNotifiableFollowers } from "./socialRepository";

/** At most this many follower emails per post. Keeps one post from using up the day's budget. */
const MAX_RECIPIENTS_PER_POST = 20;

/**
 * Emails opted-in followers that the author posted. The email has no post text.
 * Runs after the response is sent. Stops early if the site's notification budget runs out.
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
        if (!(await reserveSiteEmail("notification"))) {
          console.warn("[notify] site notification budget reached for today");
          break;
        }
        if (!(await reserveEmailForUser(follower.id))) continue;

        const greeting = `Hi ${escapeHtml(follower.name)},`;
        await sendEmail(
          follower.email,
          `${name} shared something new on SoulNest`,
          `<p>${greeting}</p>
           <p><strong>${escapeHtml(name)}</strong> has shared a new post.</p>
           <p><a href="${link}">Read it in the community</a></p>
           <p style="font-size:12px;color:#888">You're getting this because you follow ${escapeHtml(name)} and turned on follower emails. You can turn them off in your Community settings.</p>`,
          `${greeting}\n\n${name} has shared a new post.\nRead it here: ${link}\n\nYou can turn these emails off in your Community settings.`,
        ).catch(() => undefined);
      }
    } catch {
      console.error("[notify] could not send follower emails");
    }
  });
}