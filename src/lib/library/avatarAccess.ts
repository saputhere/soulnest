import { ruleAllows, type AccessRule } from "@/lib/access/accessRules";
import { getOverrides } from "@/lib/access/itemAccess";
import { listAvatars, type LibraryAvatar } from "@/lib/library/libraryRepository";
import { accessFor } from "@/lib/penpal/paperRepository";

/** The key used in item_access for one library picture. */
export function avatarKey(id: string): string {
  return `avatar:${id}`;
}

export interface LibraryItem extends LibraryAvatar {
  /** The rule set in the admin permissions grid. Pictures default to Everyone. */
  readonly requiredRule: AccessRule;
  /** True when this viewer's plan does not include the picture. */
  readonly locked: boolean;
}

/** Every library picture, with a flag for whether this viewer's plan includes it. */
export async function avatarLibraryFor(viewerId: string): Promise<LibraryItem[]> {
  const [access, overrides, avatars] = await Promise.all([accessFor(viewerId), getOverrides(), listAvatars()]);

  return avatars.map((avatar) => {
    const requiredRule: AccessRule = overrides.get(avatarKey(avatar.id)) ?? "free";
    return { ...avatar, requiredRule, locked: !ruleAllows(requiredRule, access) };
  });
}

/** The pictures this viewer may choose. Used by the server check when a picture is saved. */
export async function avatarsFor(viewerId: string): Promise<LibraryAvatar[]> {
  const library = await avatarLibraryFor(viewerId);
  return library.filter((avatar) => !avatar.locked);
}

export async function canUseAvatar(viewerId: string, avatarId: string): Promise<boolean> {
  const allowed = await avatarsFor(viewerId);
  return allowed.some((avatar) => avatar.id === avatarId);
}