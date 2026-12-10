export const CUSTOM_STAMP_PREFIX = "custom:";

export function isCustomStampId(id: string): boolean {
  return id.startsWith(CUSTOM_STAMP_PREFIX);
}

export function customStampUuid(id: string): string {
  return id.slice(CUSTOM_STAMP_PREFIX.length);
}

export function customStampId(uuid: string): string {
  return `${CUSTOM_STAMP_PREFIX}${uuid}`;
}

/** The key used in item_access for an uploaded stamp. */
export function customStampKey(uuid: string): string {
  return `stamp:${customStampId(uuid)}`;
}