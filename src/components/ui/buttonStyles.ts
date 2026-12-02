/** One height for every community button, so rows line up. Width is left to the content. */
const BASE =
  "inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50";

/** Main action: mint-to-sky gradient with dark text. Used for every "do something" button. */
export const BTN_PRIMARY = `${BASE} bg-gradient-to-r from-[#c9f7e3] to-[#cfeaff] text-[#2a1f4a] shadow-md hover:-translate-y-0.5 hover:shadow-lg`;

/** Secondary action: outlined, same height. Used for cancel, decline, and neutral actions. */
export const BTN_SECONDARY = `${BASE} border border-white/20 bg-white/5 text-white hover:bg-white/10`;

/** Read-only status (for example "Pending"). Same height, no hover, so it reads as information. */
export const BTN_STATUS = `${BASE} border border-white/10 bg-white/5 text-white/60`;