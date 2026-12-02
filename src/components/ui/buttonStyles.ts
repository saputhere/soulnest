/** One height for every community button, so rows line up. Width is left to the content. */
const BASE =
  "inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50";

/** Main action: warm coral to apricot gradient with deep plum text. Used for every "do something" button. */
export const BTN_PRIMARY = `${BASE} bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] text-[#3b1f3a] shadow-md shadow-[#ff9e8a]/25 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#ff9e8a]/35`;

/** Secondary action: warm outline with a soft rose tint. Used for cancel, decline, and neutral actions. */
export const BTN_SECONDARY = `${BASE} border border-[#ffb8d6]/40 bg-[#ffb8d6]/10 text-[#ffd6e6] hover:bg-[#ffb8d6]/20 hover:text-white`;

/** Read-only status (for example "Pending"). Same height, no hover, so it reads as information. */
export const BTN_STATUS = `${BASE} border border-[#ffd29a]/25 bg-[#ffd29a]/10 text-[#ffe6bd]`;