/**
 * Plain phrase matching, not a risk assessment. It only decides whether to put
 * a human helpline in front of someone and route the post to a moderator.
 */
const CUES = [
  /\bkill(ing)?\s+my\s*self\b/,
  /\bsuicid(e|al)\b/,
  /\bend(ing)?\s+(my\s+life|it\s+all)\b/,
  /\btake\s+my\s+(own\s+)?life\b/,
  /\bwant\s+to\s+die\b|\bwanna\s+die\b|\bwish\s+i\s+(was|were)\s+dead\b/,
  /\b(don'?t|do\s+not)\s+want\s+to\s+(live|be\s+alive|exist|wake\s+up)\b/,
  /\b(no\s+reason\s+to\s+live|better\s+off\s+without\s+me|can'?t\s+go\s+on)\b/,
  /\b(hurt|harm|cut|hurting|harming|cutting)\s+my\s*self\b|\bself[\s-]?harm\b/,
  /\bmar(na|ne)\s+(chaht[ai]|ka\s+man)\b|\bjeena\s+nah?i\b|\bkhud\s?kushi\b/,
];

export function hasDistressCue(text: string) {
  const t = text.toLowerCase().replace(/[’‘]/g, "'");
  return CUES.some((re) => re.test(t));
}

/** Removes contact details before anything is stored on the server. */
export function scrubPII(text: string) {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email removed]")
    .replace(/https?:\/\/\S+|www\.\S+/gi, "[link removed]")
    .replace(/(?:\+?\d[\s-]?){10,13}/g, (m) => {
      const digits = m.replace(/\D/g, "");
      return digits === "18008914416" ? m : "[number removed] ";
    })
    .replace(/(^|\s)@[\w.]{3,}/g, "$1[handle removed]")
    .replace(/\b\d{2}[a-z]{2,4}\d{3,6}\b/gi, "[roll number removed]")
    .trim();
}
