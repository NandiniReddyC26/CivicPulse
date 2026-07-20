/**
 * nlp.ts — Lightweight Natural Language Processing helpers.
 *
 * This file is intentionally written in plain, well-commented JavaScript so
 * college students can read and understand every step. No black-box libraries.
 *
 * Concepts used:
 *  - Tokenization (splitting text into words)
 *  - Stop-word removal (drop common words like "the", "is", "a")
 *  - Stemming (very light — normalises plurals/verb endings)
 *  - Term Frequency (TF)
 *  - TF-IDF weighting (Term Frequency * Inverse Document Frequency)
 *  - Cosine similarity between two TF-IDF vectors
 */

/** Common English stop words we ignore when analysing complaint text. */
export const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'at',
  'by', 'for', 'with', 'about', 'against', 'between', 'into', 'through',
  'during', 'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down',
  'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'once',
  'here', 'there', 'all', 'any', 'both', 'each', 'few', 'more', 'most',
  'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so',
  'than', 'too', 'very', 'can', 'will', 'just', 'should', 'now', 'i', 'me',
  'my', 'we', 'our', 'you', 'your', 'he', 'him', 'his', 'she', 'her', 'it',
  'its', 'they', 'them', 'their', 'what', 'which', 'who', 'whom', 'this',
  'that', 'these', 'those', 'am', 'is', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing',
  'would', 'could', 'may', 'might', 'must', 'shall', 'of', 'as', 'also',
  's', 't', 'd', 'll', 'm', 're', 've',
]);

/**
 * Turn a raw string into an array of clean, lowercased word tokens.
 * Strips punctuation, removes stop words, and applies a tiny stemmer.
 */
export function tokenize(text: string): string[] {
  if (!text) return [];
  // Lowercase and replace anything that isn't a letter or number with a space.
  const cleaned = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const words = cleaned.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  for (const w of words) {
    if (w.length < 2) continue; // skip single chars
    if (STOP_WORDS.has(w)) continue; // skip "the", "is", etc.
    out.push(stem(w));
  }
  return out;
}

/** Very small rule-based stemmer — trims common English suffixes. */
export function stem(word: string): string {
  let w = word;
  const suffixes = ['ing', 'edly', 'ed', 'ly', 'es', 's'];
  for (const suf of suffixes) {
    if (w.length > suf.length + 2 && w.endsWith(suf)) {
      w = w.slice(0, w.length - suf.length);
      break;
    }
  }
  return w;
}

/**
 * Build a term-frequency map: how many times each token appears.
 * Returns { word: count }.
 */
export function termFrequency(tokens: string[]): Record<string, number> {
  const tf: Record<string, number> = {};
  for (const t of tokens) tf[t] = (tf[t] || 0) + 1;
  return tf;
}

/**
 * Compute TF-IDF vector for a document given an IDF map.
 * TF-IDF = (count of word in doc) * idf(word)
 * idf(word) = log( N / df(word) )  where N = total docs, df = docs containing word.
 * We add 1 to the divisor to avoid division by zero for unseen words.
 */
export function tfidfVector(
  tokens: string[],
  idf: Record<string, number>
): Record<string, number> {
  const tf = termFrequency(tokens);
  const vec: Record<string, number> = {};
  for (const word of Object.keys(tf)) {
    const idfVal = idf[word] ?? Math.log(1 + 1); // unknown word fallback
    vec[word] = tf[word] * idfVal;
  }
  return vec;
}

/**
 * Build an IDF map from a list of token arrays (the "corpus").
 * idf(word) = log( (1 + N) / (1 + df) ) + 1   (smoothed, like sklearn's TfidfVectorizer)
 */
export function buildIdf(corpus: string[][]): Record<string, number> {
  const N = corpus.length || 1;
  const df: Record<string, number> = {};
  for (const tokens of corpus) {
    const seen = new Set(tokens);
    for (const w of seen) df[w] = (df[w] || 0) + 1;
  }
  const idf: Record<string, number> = {};
  for (const word of Object.keys(df)) {
    idf[word] = Math.log((1 + N) / (1 + df[word])) + 1;
  }
  return idf;
}

/**
 * Cosine similarity between two sparse vectors (Record<string, number>).
 * Returns a value between 0 (no overlap) and 1 (identical direction).
 * Returns 0 if either vector has zero magnitude.
 */
export function cosineSimilarity(
  a: Record<string, number>,
  b: Record<string, number>
): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  // Iterate the smaller vector for efficiency.
  const [small, large] = Object.keys(a).length < Object.keys(b).length ? [a, b] : [b, a];
  for (const k of Object.keys(small)) {
    if (large[k] !== undefined) dot += small[k] * large[k];
  }
  for (const k of Object.keys(a)) magA += a[k] * a[k];
  for (const k of Object.keys(b)) magB += b[k] * b[k];
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

/**
 * End-to-end text similarity between two strings: tokenize both, build a tiny
 * 2-document IDF, build TF-IDF vectors, and return cosine similarity (0..1).
 * Handy for comparing a new complaint's title+description against an existing one.
 */
export function textSimilarity(a: string, b: string): number {
  const tokensA = tokenize(a);
  const tokensB = tokenize(b);
  if (!tokensA.length || !tokensB.length) return 0;
  const idf = buildIdf([tokensA, tokensB]);
  const va = tfidfVector(tokensA, idf);
  const vb = tfidfVector(tokensB, idf);
  return cosineSimilarity(va, vb);
}
