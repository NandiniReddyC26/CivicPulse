/**
 * keywords.ts — Extract the most important keywords from complaint text.
 *
 * Uses a simple but effective approach: score each word by
 *   (term frequency) * (rarity weight)
 * where the rarity weight rewards words that appear in few documents of a
 * reference corpus. For a single complaint (no corpus) we fall back to a
 * civic-specific boost list so domain words like "pothole" or "sewage" rank
 * higher than generic words.
 */

import { tokenize, buildIdf, tfidfVector } from './nlp';

/** Civic-domain words that should always be considered important. */
const CIVIC_BOOST: Record<string, number> = {
  pothole: 2, potholes: 2, road: 1.5, garbage: 2, trash: 2, sewage: 2, drain: 1.8,
  drainage: 2, water: 1.5, electricity: 2, power: 1.5, streetlight: 2, transformer: 2,
  leakage: 1.8, leak: 1.5, flood: 1.8, waterlogging: 2, manhole: 2, stray: 1.8,
  dog: 1.5, dogs: 1.5, encroachment: 2, illegal: 2, construction: 1.5, mosquito: 1.8,
  dengue: 2, malaria: 2, signal: 1.5, traffic: 1.5, accident: 2, wire: 1.5, pole: 1.5,
  broken: 1.3, damaged: 1.3, overflowing: 1.8, stagnant: 1.8, stinking: 1.5,
};

/**
 * Extract up to `max` keywords from `text`.
 * If `corpus` (other complaint texts) is provided, true TF-IDF is used.
 */
export function extractKeywords(text: string, max = 8, corpus: string[] = []): string[] {
  const tokens = tokenize(text);
  if (!tokens.length) return [];

  let vec: Record<string, number>;
  if (corpus.length > 1) {
    const idf = buildIdf([tokens, ...corpus.map((t) => tokenize(t))]);
    vec = tfidfVector(tokens, idf);
  } else {
    // No corpus: use term frequency * civic boost.
    const tf: Record<string, number> = {};
    for (const t of tokens) tf[t] = (tf[t] || 0) + 1;
    vec = {};
    for (const [w, c] of Object.entries(tf)) {
      vec[w] = c * (CIVIC_BOOST[w] ?? 1);
    }
  }

  return Object.entries(vec)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([w]) => w);
}
