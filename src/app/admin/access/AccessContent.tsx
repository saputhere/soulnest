import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AccessPanel } from "./AccessPanel";
import { getOverrides } from "@/lib/access/itemAccess";
import { getAdminViewer } from "@/lib/admin/requireAdmin";
import { listAdminCustomStamps, listAvatars } from "@/lib/library/libraryRepository";
import { customStampKey } from "@/lib/stamps/customStampIds";
import { paperHint, STATIONERY, STATIONERY_IDS } from "@/lib/penpal/slowMailRules";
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

  const catalogStamps = STAMPS.map((stamp) => ({
    key: `stamp:${stamp.id}`,
    label: stamp.label,
    note: stamp.earn.hint,
    rule: overrides.get(`stamp:${stamp.id}`) ?? null,
  }));

  const uploadedStamps = customStamps.map((stamp) => ({
    key: customStampKey(stamp.id),
    label: `${stamp.label} (uploaded)`,
    note: "Everyone (Free and up)",
    rule: overrides.get(customStampKey(stamp.id)) ?? null,
  }));

  return (
    <AccessPanel
      avatars={avatars}
      customStamps={customStamps}
      papers={papers}
      stamps={[...catalogStamps, ...uploadedStamps]}
    />
  );
}