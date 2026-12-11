import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AccessPanel } from "./AccessPanel";
import { EDIT_PUBLIC_LETTER_KEY } from "@/lib/access/letterEditAccess";
import { getOverrides } from "@/lib/access/itemAccess";
import { getAdminViewer } from "@/lib/admin/requireAdmin";
import { avatarKey } from "@/lib/library/avatarAccess";
import { listAdminCustomStamps, listAvatars } from "@/lib/library/libraryRepository";
import { paperHint, STATIONERY, STATIONERY_IDS } from "@/lib/penpal/slowMailRules";
import { customStampKey } from "@/lib/stamps/customStampIds";
import { STAMPS } from "@/lib/stamps/stampCatalog";

/** Loads the permissions and the library for an admin. Runs inside Suspense, so the page can prerender. */
export async function AccessContent() {
  await connection();

  const admin = await getAdminViewer();
  if (!admin) notFound();

  const [overrides, avatars, customStamps] = await Promise.all([
    getOverrides(),
    listAvatars(),
    listAdminCustomStamps(),
  ]);

  const papers = STATIONERY_IDS.map((id) => ({
    key: `paper:${id}`,
    label: STATIONERY[id].label,
    note: paperHint(id) || "Everyone (Free and up)",
    rule: overrides.get(`paper:${id}`) ?? null,
  }));

  const stamps = [
    ...STAMPS.map((stamp) => ({
      key: `stamp:${stamp.id}`,
      label: stamp.label,
      note: stamp.earn.hint,
      rule: overrides.get(`stamp:${stamp.id}`) ?? null,
    })),
    ...customStamps.map((stamp) => ({
      key: customStampKey(stamp.id),
      label: `${stamp.label} (uploaded)`,
      note: "Everyone (Free and up)",
      rule: overrides.get(customStampKey(stamp.id)) ?? null,
      thumb: stamp.imageData,
    })),
  ];

  const avatarRules = avatars.map((avatar) => ({
    key: avatarKey(avatar.id),
    label: avatar.label,
    note: "Everyone (Free and up)",
    rule: overrides.get(avatarKey(avatar.id)) ?? null,
    thumb: avatar.imageData,
  }));

  const features = [
    {
      key: EDIT_PUBLIC_LETTER_KEY,
      label: "Edit own public letters",
      note: "Built-in rule: Admins only. Also controls changing the stamp on your letters.",
      rule: overrides.get(EDIT_PUBLIC_LETTER_KEY) ?? null,
    },
  ];

  return (
    <AccessPanel
      avatars={avatars}
      customStamps={customStamps}
      papers={papers}
      stamps={stamps}
      avatarRules={avatarRules}
      features={features}
    />
  );
}