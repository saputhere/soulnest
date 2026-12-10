import { ruleAllows, type AccessRule } from "@/lib/access/accessRules";
import { getOverrides } from "@/lib/access/itemAccess";
import { listAvatars, type LibraryAvatar } from "@/lib/library/libraryRepository";
import { accessFor } from "@/lib/penpal/paperRepository";

/** The key used in item_access for one library picture. */
export function avatarKey(id: string): string {
  return `avatar:${id}`;
}

/** The library pictures this viewer's tier allows. Pictures default to Everyone. Admins see all of them. */
export async function avatarsFor(viewerId: string): Promise<LibraryAvatar[]> {
  const [access, overrides, avatars] = await Promise.all([accessFor(viewerId), getOverrides(), listAvatars()]);

  return avatars.filter((avatar) => {
    const rule: AccessRule = overrides.get(avatarKey(avatar.id)) ?? "free";
    return ruleAllows(rule, access);
  });
}

export async function canUseAvatar(viewerId: string, avatarId: string): Promise<boolean> {
  const allowed = await avatarsFor(viewerId);
  return allowed.some((avatar) => avatar.id === avatarId);
}