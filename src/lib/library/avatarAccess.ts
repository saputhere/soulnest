import { ruleAllows, type AccessRule } from "@/lib/access/accessRules";
import { getOverrides } from "@/lib/access/itemAccess";
import { listAvatars, type LibraryAvatar } from "@/lib/library/libraryRepository";
import { accessFor } from "@/lib/penpal/paperRepository";
import { purchasedKeys } from "@/lib/shop/coinRepository";

/** The key used in item_access for one library picture. */
export function avatarKey(id: string): string {
  return `avatar:${id}`;
}

export interface LibraryItem extends LibraryAvatar {
  /** The rule set in the admin permissions grid. Pictures default to Everyone. */
  readonly requiredRule: AccessRule;
  /** True when this viewer can't use the picture yet. */
  readonly locked: boolean;
}

/** Every library picture, with a flag for whether this viewer can use it. */
export async function avatarLibraryFor(viewerId: string): Promise<LibraryItem[]> {
  const [access, overrides, avatars, bought] = await Promise.all([
    accessFor(viewerId),
    getOverrides(),
    listAvatars(),
    purchasedKeys(viewerId),
  ]);

  return avatars.map((avatar) => {
    const key = avatarKey(avatar.id);
    const requiredRule: AccessRule = overrides.get(key) ?? "free";
    const allowed =
      requiredRule === "coins" ? access.isAdmin || bought.has(key) : ruleAllows(requiredRule, access);
    return { ...avatar, requiredRule, locked: !allowed };
  });
}

/** The pictures this viewer may choose. */
export async function avatarsFor(viewerId: string): Promise<LibraryAvatar[]> {
  const library = await avatarLibraryFor(viewerId);
  return library.filter((avatar) => !avatar.locked);
}

export async function canUseAvatar(viewerId: string, avatarId: string): Promise<boolean> {
  const allowed = await avatarsFor(viewerId);
  return allowed.some((avatar) => avatar.id === avatarId);
}