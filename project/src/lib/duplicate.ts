/**
 * duplicate.ts — Duplicate Complaint Detection Engine.
 *
 * This is the core feature requested: when a citizen files a complaint, we
 * check whether a similar complaint already exists nearby. If so, instead of
 * creating a duplicate, we offer to "support" the existing one.
 *
 * We combine FOUR signals:
 *   1. Text similarity  — TF-IDF cosine similarity of title + description.
 *   2. Geo proximity     — Haversine distance between GPS coordinates (meters).
 *   3. Category match    — same AI category (exact match required for auto-merge).
 *   4. Time window       — only consider complaints filed in the last 30 days.
 *
 * Auto-merge rule (mirrors the spec):
 *   similarity > 0.90 AND distance < 30m AND same category  => duplicate
 *
 * A softer "similar" rule flags near-duplicates for manual review:
 *   similarity > 0.55 AND distance < 200m                   => similar
 */

import { tokenize, buildIdf, tfidfVector, cosineSimilarity } from './nlp';
import type { Category } from './classifier';

/** One row from the complaints table — the fields we need for matching. */
export interface CandidateComplaint {
  id: string;
  title: string;
  description: string;
  category: string;
  lat: number | null;
  lng: number | null;
  created_at: string;
  status: string;
  support_count: number;
}

export interface DuplicateMatch {
  complaint: CandidateComplaint;
  textSimilarity: number; // 0..1
  distanceMeters: number | null;
  isExact: boolean;       // true => auto-merge candidate (>90% & <30m & same cat)
  isSimilar: boolean;     // true => soft similar
  reasons: string[];      // human-readable explanation
}

/**
 * Haversine distance between two GPS points, in meters.
 * Great-circle distance on a sphere — accurate enough for civic complaints.
 */
export function haversineMeters(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371000; // Earth radius in meters
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const DAY_MS = 1000 * 60 * 60 * 24;

/**
 * Find duplicates of a new complaint among existing complaints.
 *
 * @param newTitle       new complaint title
 * @param newDescription new complaint description
 * @param newCategory    AI-predicted category of the new complaint
 * @param newLat         GPS latitude (nullable)
 * @param newLng         GPS longitude (nullable)
 * @param candidates     existing complaints to search within
 * @param maxAgeDays     only consider complaints filed within this many days (default 30)
 */
export function findDuplicates(
  newTitle: string,
  newDescription: string,
  newCategory: Category,
  newLat: number | null,
  newLng: number | null,
  candidates: CandidateComplaint[],
  maxAgeDays = 30
): DuplicateMatch[] {
  const now = Date.now();
  const newText = `${newTitle} ${newDescription}`;
  const newTokens = tokenize(newText);

  // Build an IDF over the new complaint + all candidates so the TF-IDF
  // weighting reflects the actual vocabulary of this comparison.
  const corpus = [newTokens, ...candidates.map((c) => tokenize(`${c.title} ${c.description}`))];
  const idf = buildIdf(corpus);
  const newVec = tfidfVector(newTokens, idf);

  const matches: DuplicateMatch[] = [];

  for (const c of candidates) {
    // Skip already-resolved/closed complaints — duplicates of those don't matter.
    if (c.status === 'resolved' || c.status === 'closed') continue;

    // Time window filter.
    const ageDays = (now - new Date(c.created_at).getTime()) / DAY_MS;
    if (ageDays > maxAgeDays) continue;

    // Text similarity.
    const cTokens = tokenize(`${c.title} ${c.description}`);
    const cVec = tfidfVector(cTokens, idf);
    const textSim = cosineSimilarity(newVec, cVec);

    // Geo distance (if both have coordinates).
    let distance: number | null = null;
    if (newLat != null && newLng != null && c.lat != null && c.lng != null) {
      distance = haversineMeters(newLat, newLng, c.lat, c.lng);
    }

    const sameCategory = c.category === newCategory;

    const reasons: string[] = [];
    let isExact = false;
    let isSimilar = false;

    // EXACT duplicate: >90% text, <30m, same category.
    if (textSim > 0.9 && distance != null && distance < 30 && sameCategory) {
      isExact = true;
      reasons.push('Text is >90% similar');
      reasons.push(`Only ${Math.round(distance)}m away`);
      reasons.push('Same category');
    }
    // SOFT similar: >55% text AND <200m, OR >70% text AND <500m.
    else if (
      (textSim > 0.55 && distance != null && distance < 200) ||
      (textSim > 0.7 && distance != null && distance < 500)
    ) {
      isSimilar = true;
      if (textSim > 0.55) reasons.push(`Text is ${Math.round(textSim * 100)}% similar`);
      if (distance != null) reasons.push(`${Math.round(distance)}m away`);
      if (sameCategory) reasons.push('Same category');
    }
    // Also flag very high text similarity even without geo (e.g. same text, no GPS).
    else if (textSim > 0.75 && sameCategory) {
      isSimilar = true;
      reasons.push(`Text is ${Math.round(textSim * 100)}% similar`);
      reasons.push('Same category');
    }

    if (isExact || isSimilar) {
      matches.push({ complaint: c, textSimilarity: textSim, distanceMeters: distance, isExact, isSimilar, reasons });
    }
  }

  // Sort: exact duplicates first, then by similarity desc.
  matches.sort((a, b) => {
    if (a.isExact !== b.isExact) return a.isExact ? -1 : 1;
    return b.textSimilarity - a.textSimilarity;
  });

  return matches;
}
