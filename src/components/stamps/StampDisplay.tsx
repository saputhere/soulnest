import { StampArt } from "@/components/stamps/StampArt";
import { customStampUuid, isCustomStampId } from "@/lib/stamps/customStampIds";

type ArtStampId = Parameters<typeof StampArt>[0]["stampId"];

interface StampDisplayProps {
  readonly stampId: string;
  readonly locked?: boolean;
}

/** One stamp, whether it comes from the built-in catalogue or was uploaded by an admin. */
export function StampDisplay({ stampId, locked = false }: StampDisplayProps) {
  if (isCustomStampId(stampId)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/stamp/${customStampUuid(stampId)}`}
        alt=""
        loading="lazy"
        className={`h-full w-full object-contain ${locked ? "opacity-40 grayscale" : ""}`}
      />
    );
  }

  return <StampArt stampId={stampId as ArtStampId} locked={locked} />;
}