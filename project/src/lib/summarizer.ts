/**
 * summarizer.ts — Extractive summarisation for officers.
 *
 * "Extractive" means we pick the most important sentences from the original
 * text (we don't generate new sentences). For each sentence we compute a score
 * based on:
 *   - how many keywords it contains,
 *   - how early it appears in the text (lead sentences are usually key),
 *   - whether it contains emergency / impact words.
 * We then return the top 1-2 sentences as a 2-line summary.
 */

import { tokenize } from './nlp';
import { extractKeywords } from './keywords';
import { EMERGENCY_WORDS } from './sentiment';

/** Split text into sentences on . ! ? while keeping them readable. */
function splitSentences(text: string): string[] {
  return text
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Produce a short (<= 2 line) summary of the complaint description.
 * Falls back to the first sentence if the text is very short.
 */
export function summarize(text: string, maxSentences = 2): string {
  if (!text || !text.trim()) return '';
  const sentences = splitSentences(text);
  if (sentences.length <= maxSentences) return sentences.join(' ');

  const keywords = new Set(extractKeywords(text, 10));
  const scored = sentences.map((s, i) => {
    const words = tokenize(s);
    let kwHits = 0;
    let emergencyHits = 0;
    for (const w of words) {
      if (keywords.has(w)) kwHits += 1;
      if (EMERGENCY_WORDS.has(w)) emergencyHits += 2;
    }
    const positionBonus = 1 - i / sentences.length; // earlier = higher
    const lengthPenalty = s.length > 200 ? 0.5 : 1; // skip run-on sentences
    const score = (kwHits * 1.5 + emergencyHits + positionBonus) * lengthPenalty;
    return { s, score, i };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.i - b.i) // restore original order for readability
    .map((x) => x.s)
    .join(' ');
}
