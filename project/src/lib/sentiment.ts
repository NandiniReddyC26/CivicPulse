/**
 * sentiment.ts — Lexicon-based sentiment analysis with simple negation handling.
 *
 * A lexicon is just a dictionary of words -> sentiment score.
 * We score each word, flip the sign when a negation word ("not", "never") is
 * nearby, and then map the final score to a label:
 *   angry | frustrated | urgent | neutral | positive
 *
 * This is a real, explainable ML technique (dictionary-based classification).
 */

/** Words with a negative emotional charge and their weights. */
const NEG_LEXICON: Record<string, number> = {
  // anger
  angry: 2, furious: 2.5, rage: 2.5, outrage: 2, irritated: 1.5, mad: 1.5,
  // frustration / suffering
  frustrated: 1.8, terrible: 1.8, horrible: 2, awful: 2, worst: 2.2, bad: 1.2,
  pathetic: 2, disgusting: 2.2, suffering: 1.8, pain: 1.5, helpless: 1.6,
  disappointed: 1.5, annoyed: 1.4, fed: 1.3, upset: 1.4, miserable: 2,
  // urgency / danger
  urgent: 2.5, emergency: 3, critical: 2.5, danger: 2.5, unsafe: 2, hazard: 2.2,
  risk: 1.8, serious: 1.5, immediately: 1.8, bleeding: 2.8, injured: 2.5,
  accident: 2.4, dead: 3, death: 3, fire: 2.6, electrocuted: 2.8, flood: 2.2,
  collapse: 2.5, broken: 1.5, damaged: 1.4, blocked: 1.3, overflowing: 1.6,
  stagnant: 1.3, stinking: 1.3, smelly: 1.2, dirty: 1.2, garbage: 1, waste: 1,
  pothole: 1, sewage: 1.6, leak: 1.4, crack: 1.2, dark: 1.2, thief: 1.8,
  theft: 1.8, crime: 2, fear: 1.8, scared: 1.8, warn: 1.5,
  // civic-specific negatives
  ignored: 1.8, neglect: 1.8, days: 0.6, weeks: 0.8, months: 1, years: 1.2,
  still: 0.5, again: 0.4, repeatedly: 0.7, no: 1, never: 1, nobody: 1,
};

/** Words with a positive emotional charge. */
const POS_LEXICON: Record<string, number> = {
  good: 1.2, great: 1.5, excellent: 1.8, happy: 1.5, satisfied: 1.5, thanks: 1.2,
  grateful: 1.5, appreciate: 1.4, resolved: 1.2, fixed: 1.1, clean: 0.8,
  safe: 0.9, improved: 1, improvement: 1, helpful: 1.2, kind: 1, polite: 0.8,
  quick: 1, fast: 0.9, prompt: 1.1,
};

/** Words that flip the sentiment of the following word(s). */
const NEGATIONS = new Set([
  'not', 'no', 'never', 'none', "n't", 'without', 'hardly', 'barely',
]);

/** Emergency / danger keywords that should always push toward "urgent". */
export const EMERGENCY_WORDS = new Set([
  'emergency', 'urgent', 'fire', 'bleeding', 'injured', 'accident', 'dead',
  'death', 'electrocuted', 'collapse', 'collapsed', 'drowning', 'gas', 'leak',
  'explosion', 'crack', 'live', 'wire', 'short', 'circuit',
]);

export interface SentimentResult {
  label: 'angry' | 'frustrated' | 'urgent' | 'neutral' | 'positive';
  score: number; // -1.0 .. +1.0 (normalised)
  emergency: boolean; // true if strong emergency language detected
}

/**
 * Analyse a piece of text and return its sentiment.
 * The algorithm:
 *  1. Split into words.
 *  2. For each word, look up its lexicon score.
 *  3. If a negation word appeared within the last 3 words, flip the sign.
 *  4. Sum the scores, normalise by word count, clamp to [-1, 1].
 *  5. Decide the label from the score + presence of emergency words.
 */
export function analyzeSentiment(text: string): SentimentResult {
  if (!text || !text.trim()) {
    return { label: 'neutral', score: 0, emergency: false };
  }
  const words = text.toLowerCase().replace(/[^a-z0-9\s']/g, ' ').split(/\s+/).filter(Boolean);
  let raw = 0;
  let negFlag = false;
  let negStepsLeft = 0;
  let emergency = false;
  let scored = 0;

  for (const w of words) {
    if (NEGATIONS.has(w)) {
      negFlag = true;
      negStepsLeft = 3;
      continue;
    }
    if (EMERGENCY_WORDS.has(w)) emergency = true;

    let val = 0;
    if (NEG_LEXICON[w] !== undefined) val = -NEG_LEXICON[w];
    else if (POS_LEXICON[w] !== undefined) val = POS_LEXICON[w];

    if (val !== 0) {
      if (negFlag) val = -val; // "not good" -> negative, "not bad" -> positive
      raw += val;
      scored += 1;
    }

    if (negStepsLeft > 0) {
      negStepsLeft -= 1;
      if (negStepsLeft === 0) negFlag = false;
    }
  }

  // Normalise to [-1, 1]. 6 is an empirical divisor that keeps typical
  // complaint scores in a sensible range without squashing them.
  const score = Math.max(-1, Math.min(1, raw / 6));

  let label: SentimentResult['label'];
  if (emergency) label = 'urgent';
  else if (score <= -0.55) label = 'angry';
  else if (score <= -0.2) label = 'frustrated';
  else if (score < 0.2) label = 'neutral';
  else label = 'positive';

  return { label, score, emergency };
}
