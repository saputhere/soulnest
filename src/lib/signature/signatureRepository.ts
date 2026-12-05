import { getSql } from "@/lib/db";
import { signatureFromColumns, type Signature } from "./signatureRules";

export async function getProfileSignature(userId: string): Promise<Signature | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT signature_kind, signature_data, signature_text FROM users WHERE id = ${userId}::uuid
  `) as { signature_kind: string | null; signature_data: string | null; signature_text: string | null }[];

  const row = rows[0];
  return signatureFromColumns(row?.signature_kind, row?.signature_data, row?.signature_text);
}

/** Saves the member's signature, or clears it when given null. */
export async function saveProfileSignature(userId: string, signature: Signature | null): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE users
    SET signature_kind = ${signature?.kind ?? null}::text,
        signature_data = ${signature?.data ?? null}::text,
        signature_text = ${signature?.text ?? null}::text
    WHERE id = ${userId}::uuid
  `;
}