/**
 * ai.ts — Central AI pipeline that ties every module together.
 *
 * Given the raw complaint text + metadata, produce a single "AI analysis"
 * object containing: category, department, sentiment, severity, priority,
 * summary, keywords, and intent. This is what gets stored in the DB row.
 *
 * Every sub-module is plain JS and fully commented, so the whole pipeline is
 * auditable — no black-box model.
 */

import { classifyComplaint, type Category } from './classifier';
import { analyzeSentiment } from './sentiment';
import { predictPriority, type Severity, type PriorityLevel } from './priority';
import { summarize } from './summarizer';
import { extractKeywords } from './keywords';
import type { SentimentLabel } from './types';

export interface AiAnalysis {
  category: Category;
  department: string;
  sentiment: SentimentLabel;
  sentiment_score: number;
  severity: Severity;
  priority: PriorityLevel;
  priority_score: number;
  summary: string;
  keywords: string[];
  intent: 'complaint' | 'suggestion' | 'emergency';
  confidence: number;
}

export interface AnalyzeInput {
  title: string;
  description: string;
  supportCount?: number;
  hasImages?: boolean;
  createdAt?: string | Date;
  status?: string;
  locationRisk?: number;
}

/**
 * Run the full AI analysis pipeline on a complaint.
 * This is called both when filing a new complaint and when re-scoring an
 * existing one (so priority can evolve over time).
 */
export function analyzeComplaint(input: AnalyzeInput): AiAnalysis {
  const text = `${input.title} ${input.description}`;

  // Module 1: Complaint understanding — category + department.
  const classification = classifyComplaint(text);

  // Module 6: Sentiment analysis (also sets emergency flag).
  const sentiment = analyzeSentiment(text);

  // Keyword extraction (used for display + duplicate scoring).
  const keywords = extractKeywords(text, 8);

  // Module 5: Summarisation for officers.
  const summary = summarize(input.description, 2);

  // Intent detection: emergency words / suggestion markers.
  let intent: AiAnalysis['intent'] = 'complaint';
  if (sentiment.emergency) intent = 'emergency';
  else if (/\b(suggest|request|propose|recommend|should|wish)\b/i.test(input.description)) {
    intent = 'suggestion';
  }

  // Module 3: Priority prediction (the flagship scoring engine).
  const priority = predictPriority({
    category: classification.category,
    sentimentScore: sentiment.score,
    emergency: sentiment.emergency,
    supportCount: input.supportCount ?? 0,
    hasImages: input.hasImages ?? false,
    createdAt: input.createdAt ?? new Date(),
    status: input.status,
    locationRisk: input.locationRisk,
  });

  return {
    category: classification.category,
    department: classification.department,
    sentiment: sentiment.label,
    sentiment_score: Number(sentiment.score.toFixed(3)),
    severity: priority.severity,
    priority: priority.level,
    priority_score: priority.score,
    summary,
    keywords,
    intent,
    confidence: Number(classification.confidence.toFixed(2)),
  };
}

/**
 * Re-score priority for an existing complaint (used by the Priority Dashboard
 * to continuously re-rank as complaints age and gain supports).
 * Accepts a loose category type because DB rows store category as string.
 */
export function recomputePriority(complaint: {
  category: Category | string;
  sentiment_score: number;
  sentiment: SentimentLabel;
  description: string;
  support_count: number;
  image_urls: string[];
  created_at: string;
  status: string;
}): { level: PriorityLevel; score: number; severity: Severity; breakdown: { label: string; value: number }[] } {
  // Re-check emergency words in case text sentiment module would differ.
  const sentiment = analyzeSentiment(complaint.description);
  const result = predictPriority({
    category: complaint.category as Category,
    sentimentScore: complaint.sentiment_score,
    emergency: sentiment.emergency,
    supportCount: complaint.support_count,
    hasImages: complaint.image_urls.length > 0,
    createdAt: complaint.created_at,
    status: complaint.status,
  });
  return { level: result.level, score: result.score, severity: result.severity, breakdown: result.breakdown };
}
