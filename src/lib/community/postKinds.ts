/** Post kinds members can choose from. The database check and the form both use this list. */
export const POST_KINDS = [
  "idea",
  "thought",
  "reflection",
  "gratitude",
  "memory",
  "question",
  "goal",
  "quote",
  "wish",
] as const;

export type PostKind = (typeof POST_KINDS)[number];

export const POST_KIND_LABEL: Record<PostKind, string> = {
  idea: "Idea",
  thought: "Thought",
  reflection: "Reflection",
  gratitude: "Gratitude",
  memory: "Memory",
  question: "Question",
  goal: "Goal",
  quote: "Quote",
  wish: "Wish",
};

export const POST_KIND_HINT: Record<PostKind, string> = {
  idea: "Something you're thinking of making or trying.",
  thought: "A passing thought you want to share.",
  reflection: "Something you learned or noticed about yourself.",
  gratitude: "Something or someone you're thankful for today.",
  memory: "A moment you want to keep.",
  question: "Something you'd like the community's view on.",
  goal: "Something you're working toward.",
  quote: "Words that stayed with you, with the source if you know it.",
  wish: "Something you hope for, for yourself or someone else.",
};

export function isPostKind(value: unknown): value is PostKind {
  return typeof value === "string" && (POST_KINDS as readonly string[]).includes(value);
}