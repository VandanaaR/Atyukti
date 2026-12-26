// Picks the sentences of an abstract that state its conclusion.
const sentences = (text) =>
  text.trim().split(/(?<=[.!?])\s+(?=[A-Z0-9])/).filter(Boolean);

const HEADING = /\b(?:conclusions?(?: and relevance)?|interpretation)\s*:/i;
const AFTER = /\b(?:funding|trial registration|keywords?)\s*:/i;
const ADMIN = /\b(funded|supported|sponsored) by\b|^(funding|trial registration|keywords?)\b/i;

export function conclusionSentences(abstract) {
  const parts = abstract.split(HEADING);
  if (parts.length > 1) {
    const found = sentences(parts.at(-1).split(AFTER)[0]);
    if (found.length) return found;
  }
  // No heading: last two sentences, skipping funding and registration notes.
  const all = sentences(abstract);
  const useful = all.filter((s) => !ADMIN.test(s));
  return (useful.length ? useful : all).slice(-2);
}
