/**
 * priority.ts — Complaint Priority Prediction Engine.
 *
 * This is the flagship AI feature. Priority is NOT based on submission date
 * alone. We compute a weighted score (0-100) from many signals and map it to
 * one of five priority levels. The scoring is transparent and tunable — every
 * weight is visible below so students can experiment with it.
 *
 * Signals considered:
 *   1. Severity (from category + emergency words)
 *   2. Sentiment score (angry/urgent complaints rank higher)
 *   3. Complaint age (older unresolved -> higher priority)
 *   4. Public impact (support_count / duplicate votes)
 *   5. Emergency word presence
 *   6. Image evidence (has photos -> more credible -> higher)
 *   7. Location risk (near hospital/school -> boost)
 *   8. Department SLA (stricter departments get a slight boost when overdue)
 *
 * Final score is clamped to 0-100 and mapped to:
 *   0-19  Very Low
 *   20-39 Low
 *   40-59 Medium
 *   60-79 High
 *   80-100 Critical
 */

import type { Category } from './classifier';

export type PriorityLevel = 'critical' | 'high' | 'medium' | 'low' | 'very_low';
export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface PriorityInput {
  category: Category;
  sentimentScore: number;       // -1 .. 1
  emergency: boolean;
  supportCount: number;
  hasImages: boolean;
  createdAt: string | Date;     // when complaint was filed
  status?: string;              // resolved complaints freeze priority
  locationRisk?: number;        // optional 0..1 boost (near hospital/school)
  departmentSlaDays?: number;   // expected resolution days for the dept
}

/** Base severity per category — some categories are inherently riskier. */
export const CATEGORY_SEVERITY: Record<Category, Severity> = {
  electricity: 'high',
  water: 'high',
  drainage: 'high',
  road: 'medium',
  garbage: 'low',
  streetlight: 'medium',
  traffic: 'high',
  animals: 'medium',
  illegal: 'medium',
  health: 'high',
  others: 'low',
};

/** Typical department SLA in days (used to judge if a complaint is overdue). */
export const DEPARTMENT_SLA: Record<string, number> = {
  'TGSPDCL (Electricity)': 2,
  'Electricity Dept (Street Lighting)': 3,
  'Water Board (HMWS&SB)': 3,
  'Sewerage Department': 4,
  'Roads Department': 7,
  'Traffic Police': 2,
  'GHMC (Sanitation)': 3,
  'GHMC Enforcement': 10,
  'Animal Husbandry / GHMC': 3,
  'Health Department': 2,
  Municipality: 7,
};

const SEVERITY_VALUE: Record<Severity, number> = {
  low: 15, medium: 35, high: 60, critical: 85,
};

export interface PriorityResult {
  level: PriorityLevel;
  score: number;          // 0..100
  severity: Severity;
  breakdown: { label: string; value: number }[]; // for explainability UI
}

/** Map a 0-100 score to a priority level label. */
export function levelFromScore(score: number): PriorityLevel {
  if (score >= 80) return 'critical';
  if (score >= 60) return 'high';
  if (score >= 40) return 'medium';
  if (score >= 20) return 'low';
  return 'very_low';
}

const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', very_low: 'Very Low',
};
export const PRIORITY_LABEL = (l: PriorityLevel) => PRIORITY_LABELS[l];

/**
 * Compute the priority score for a complaint.
 * All weights are tuned so the final score lands in a sensible 0-100 band.
 */
export function predictPriority(input: PriorityInput): PriorityResult {
  const now = Date.now();
  const created = new Date(input.createdAt).getTime();
  const ageDays = Math.max(0, (now - created) / (1000 * 60 * 60 * 24));

  // 1. Severity base (0-85 depending on category, +20 if emergency words).
  const baseSeverity = input.emergency ? 'critical' : CATEGORY_SEVERITY[input.category];
  let severityScore = SEVERITY_VALUE[baseSeverity];
  if (input.emergency) severityScore = Math.min(100, severityScore + 15);

  // 2. Sentiment contribution (angry/urgent => up to +10, positive => -5).
  // sentimentScore is -1..1. Map to -5..+10.
  const sentimentContrib = Math.max(-5, Math.min(10, input.sentimentScore * -10));
  // (negative sentiment => positive contribution to priority)

  // 3. Age contribution: grows over time, capped at +20 after 14 days.
  const ageContrib = Math.min(20, (ageDays / 14) * 20);

  // 4. Public impact: support_count boosts priority. log scale so 1 vote helps
  //    a lot but 100 votes doesn't dominate. Cap at +15.
  const impactContrib = Math.min(15, Math.log10((input.supportCount || 0) + 1) * 8);

  // 5. Emergency word boost already folded into severity; add explicit +5.
  const emergencyBoost = input.emergency ? 5 : 0;

  // 6. Image evidence: photos make the complaint more credible. +5.
  const evidenceBoost = input.hasImages ? 5 : 0;

  // 7. Location risk (optional 0..1 — e.g. near hospital/school). up to +10.
  const locationBoost = (input.locationRisk ?? 0) * 10;

  // 8. Department SLA overdue boost: if age exceeds SLA, add up to +10.
  const sla = input.departmentSlaDays ?? DEPARTMENT_SLA['Municipality'] ?? 7;
  const overdueBoost = ageDays > sla ? Math.min(10, (ageDays - sla) / sla * 10) : 0;

  // Weighted sum. Weights are chosen so components sum roughly to the right range.
  let score =
    severityScore * 0.45 +
    (sentimentContrib + 5) * 1.0 +     // +5 offset so positive sentiment = 0
    ageContrib * 0.8 +
    impactContrib * 1.2 +
    emergencyBoost * 1.0 +
    evidenceBoost * 1.0 +
    locationBoost * 0.8 +
    overdueBoost * 1.0;

  // Resolved complaints freeze at a low priority (they're done).
  if (input.status === 'resolved' || input.status === 'closed') {
    score = Math.min(score, 15);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const level = levelFromScore(score);

  return {
    level,
    score,
    severity: baseSeverity,
    breakdown: [
      { label: 'Severity', value: Math.round(severityScore * 0.45) },
      { label: 'Sentiment', value: Math.round((sentimentContrib + 5) * 1.0) },
      { label: 'Age', value: Math.round(ageContrib * 0.8) },
      { label: 'Public impact', value: Math.round(impactContrib * 1.2) },
      { label: 'Emergency', value: emergencyBoost },
      { label: 'Evidence', value: evidenceBoost },
      { label: 'Location risk', value: Math.round(locationBoost * 0.8) },
      { label: 'SLA overdue', value: Math.round(overdueBoost) },
    ],
  };
}

/**
 * Re-rank a list of complaints by their priority score (highest first).
 * This is used by the Priority Dashboard to continuously surface the most
 * important complaints. Call after recomputing scores with predictPriority.
 */
export function rankByPriority<T extends { priority_score: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.priority_score - a.priority_score);
}
