// Fine-print rules. Cut-offs are our own choices; show them in the app.
export const SMALL_SAMPLE = 50;
export const SHORT_WEEKS = 12;

const sentences = (text) => text.split(/(?<=[.!?])\s+(?=[A-Z0-9])/);
const find = (text, re) => sentences(text).find((s) => re.test(s));

// Fires when the abstract mentions something and the headline does not.
function omitted(id, label, inAbstract, inHeadline) {
  return (headline, abstract) => {
    const sentence = find(abstract, inAbstract);
    return sentence && !(inHeadline && inHeadline.test(headline))
      ? { id, label, sentence } : null;
  };
}

export const animalStudy = omitted("animal", "Animal study",
  /\b(mice|mouse|rats?|murine)\b/i, /\b(mice|mouse|rats?|rodents?|animals?)\b/i);

export const labStudy = omitted("lab", "Lab study",
  /\b(in vitro|cell lines?|cultured cells?)\b/i, /\b(cells?|lab|laboratory|in vitro|dish)\b/i);

export const earlyWork = omitted("early", "Early work",
  /\b(pilot|preliminary|feasibility)\b/i, /\b(early|small|pilot|preliminary)\b/i);

export const notPeerReviewed = omitted("preprint", "Not peer reviewed",
  /\bpreprint\b|\bnot (yet )?(been )?peer[- ]reviewed\b/i, /\bpreprint\b|peer[- ]review/i);

export const funding = omitted("funding", "Funding",
  /\b(funded|supported|sponsored) by\b/i, null);

export function smallSample(headline, abstract) {
  const re = /\bn\s*=\s*(\d[\d,]*)|\b(\d[\d,]*)\s+(?:healthy\s+|adult\s+)?(?:participants|patients|subjects|adults|children|people|volunteers|mice|rats)\b/gi;
  const counts = [...abstract.matchAll(re)].map((m) => ({
    n: Number((m[1] || m[2]).replace(/,/g, "")), text: m[0],
  }));
  if (!counts.length) return null;
  // Use the largest count so that subgroups don't raise a false alarm.
  const top = counts.reduce((a, b) => (b.n > a.n ? b : a));
  return top.n < SMALL_SAMPLE
    ? { id: "sample", label: "Small sample", sentence: sentences(abstract).find((s) => s.includes(top.text)) }
    : null;
}

export function shortDuration(headline, abstract) {
  const re = /\b(\d+)[- ](day|week)s?\b(?![- ]old)/gi;
  const spans = [...abstract.matchAll(re)].map((m) => ({
    weeks: m[2].toLowerCase() === "day" ? Number(m[1]) / 7 : Number(m[1]), text: m[0],
  }));
  if (!spans.length) return null;
  const top = spans.reduce((a, b) => (b.weeks > a.weeks ? b : a));
  return top.weeks < SHORT_WEEKS
    ? { id: "duration", label: "Short study", sentence: sentences(abstract).find((s) => s.includes(top.text)) }
    : null;
}

const RULES = [animalStudy, labStudy, smallSample, earlyWork, shortDuration, notPeerReviewed, funding];

export function runRules(headline, abstract) {
  return RULES.map((rule) => rule(headline, abstract)).filter(Boolean);
}
