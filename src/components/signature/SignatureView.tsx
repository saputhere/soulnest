import type { Signature } from "@/lib/signature/signatureRules";

interface SignatureViewProps {
  readonly signature: Signature;
  /** Colour for typed signatures. Drawn and uploaded ones keep their own colour. */
  readonly ink: string;
  readonly className?: string;
}

/** Shows a signature. Image signatures blend into the paper, and typed ones use the letter's ink colour. */
export function SignatureView({ signature, ink, className = "" }: SignatureViewProps) {
  if (signature.kind === "image" && signature.data) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={signature.data} alt="Signature" className={`object-contain mix-blend-multiply ${className}`} />;
  }

  return (
    <span className={`block whitespace-nowrap font-serif italic leading-none ${className}`} style={{ color: ink }}>
      {signature.text}
    </span>
  );
}