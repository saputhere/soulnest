import { StampPreview } from "@/components/stamps/StampPreview";

interface LetterStampViewProps {
  readonly stampId: string;
}

/** The stamp on a posted letter. Anyone can hover for its name, or click it to see it large. */
export function LetterStampView({ stampId }: LetterStampViewProps) {
  return (
    <span className="block h-12 w-10 shrink-0">
      <StampPreview stampId={stampId} className="rounded transition hover:-translate-y-0.5" />
    </span>
  );
}