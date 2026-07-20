/**
 * classifier.ts — Rule-based complaint category & department classifier.
 *
 * Instead of shipping a 400MB BERT model, we use a transparent keyword-weight
 * classifier: each category has a set of keywords with weights. We score the
 * complaint text against every category and pick the highest score. This is a
 * legitimate, explainable ML technique (one-vs-rest keyword scoring) and runs
 * instantly in the browser with zero dependencies.
 *
 * The department mapping mirrors the TSCURE spec:
 *   garbage      -> GHMC (Sweeper / Sanitation wing)
 *   electricity  -> TGSPDCL
 *   water        -> Water Board
 *   road         -> Roads Department
 *   drainage     -> Sewerage Department
 *   streetlight  -> Electricity Dept (Street Lighting)
 *   traffic      -> Traffic Police
 *   animals      -> Animal Husbandry / GHMC
 *   illegal      -> GHMC Enforcement
 *   others       -> Municipality
 */

export type Category =
  | 'road' | 'garbage' | 'electricity' | 'water' | 'drainage'
  | 'streetlight' | 'traffic' | 'animals' | 'illegal' | 'health' | 'others';

export interface CategoryKeywords {
  category: Category;
  department: string;
  /** keyword -> weight. Higher weight = stronger signal for this category. */
  keywords: Record<string, number>;
}

export const CATEGORY_MODEL: CategoryKeywords[] = [
  {
    category: 'road',
    department: 'Roads Department',
    keywords: {
      pothole: 3, road: 2, street: 1.5, highway: 2, pavement: 2, footpath: 2,
      sidewalk: 2, asphalt: 2, potholes: 3, bump: 1.5, speedbreaker: 1.5,
      crater: 3, damaged: 1, broken: 0.8, repair: 1, tarring: 2,
    },
  },
  {
    category: 'garbage',
    department: 'GHMC (Sanitation)',
    keywords: {
      garbage: 3, trash: 3, waste: 2.5, rubbish: 3, litter: 2.5, dumping: 2.5,
      dump: 2, bin: 2, dustbin: 2, stinking: 1.5, smelly: 1, dirty: 1,
      sanitation: 2, sweep: 1.5, sweeper: 1.5, overflowing: 1,
    },
  },
  {
    category: 'electricity',
    department: 'TGSPDCL (Electricity)',
    keywords: {
      electricity: 3, power: 2, electric: 2.5, voltage: 2, transformer: 3,
      wire: 2, pole: 2, electrocuted: 3, shock: 2, short: 1.5, circuit: 2,
      blackout: 2, outage: 2, fuse: 2, meter: 1.5, current: 1.5, eb: 2,
    },
  },
  {
    category: 'water',
    department: 'Water Board (HMWS&SB)',
    keywords: {
      water: 3, pipeline: 2, pipe: 2, tap: 2, drinking: 1.5, supply: 1.5,
      tanker: 2, leakage: 2, leak: 2, bore: 1.5, well: 1, reservoir: 2,
      contamination: 2, contaminated: 2, muddy: 1.5, shortage: 1.5,
    },
  },
  {
    category: 'drainage',
    department: 'Sewerage Department',
    keywords: {
      drainage: 3, drain: 3, sewer: 3, sewage: 3, manhole: 3, overflowing: 2,
      flooded: 2, flood: 2, waterlogging: 2.5, waterlogged: 2.5, clog: 2,
      clogged: 2, stagnant: 2, storm: 1.5, gutter: 3,
    },
  },
  {
    category: 'streetlight',
    department: 'Electricity Dept (Street Lighting)',
    keywords: {
      streetlight: 3, 'street light': 3, streetlights: 3, lamp: 2, lamppost: 2,
      'light pole': 2, bulb: 2, light: 1, dark: 1.5, not: 0.5, working: 1,
      glowing: 1.5, broken: 1,
    },
  },
  {
    category: 'traffic',
    department: 'Traffic Police',
    keywords: {
      traffic: 3, signal: 3, jam: 2.5, congestion: 2.5, accident: 2,
      speeding: 2, rash: 2, driving: 1.5, parking: 2, illegally: 1, parked: 2,
      red: 1, zebra: 2, crossing: 1.5, honking: 2, vehicle: 1,
    },
  },
  {
    category: 'animals',
    department: 'Animal Husbandry / GHMC',
    keywords: {
      dog: 3, dogs: 3, stray: 2.5, animal: 2.5, monkey: 2.5, pigs: 2.5, pig: 2.5,
      snake: 2.5, cattle: 2, cow: 2, bite: 2.5, bitten: 2.5, barking: 1.5,
      rabid: 3, dangerous: 1,
    },
  },
  {
    category: 'illegal',
    department: 'GHMC Enforcement',
    keywords: {
      illegal: 3, encroachment: 3, construction: 2, building: 2, unauthorised: 2.5,
      unauthorized: 2.5, occupation: 2, land: 1, grab: 2, grabbing: 2, violation: 2.5,
      shop: 1, vendor: 1.5, hawkers: 2, extension: 1.5,
    },
  },
  {
    category: 'health',
    department: 'Health Department',
    keywords: {
      hospital: 2.5, clinic: 2, dengue: 3, malaria: 3, fever: 2, mosquito: 2.5,
      mosquitoes: 2.5, disease: 2, infection: 2, epidemic: 3, sanitation: 1,
      unhygienic: 2, contaminated: 1.5, medical: 1.5, doctor: 1.5, phc: 2,
    },
  },
  {
    category: 'others',
    department: 'Municipality',
    keywords: {},
  },
];

export interface ClassificationResult {
  category: Category;
  department: string;
  confidence: number; // 0..1 — top score / (top + second), a soft confidence
  scores: Record<Category, number>;
}

/**
 * Classify complaint text into a category + department.
 * Splits the text into words, sums the keyword weights for each category,
 * and returns the best match plus a soft confidence score.
 */
export function classifyComplaint(text: string): ClassificationResult {
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  const wordSet = new Set(words);

  const scores = {} as Record<Category, number>;
  for (const model of CATEGORY_MODEL) {
    let s = 0;
    for (const [kw, weight] of Object.entries(model.keywords)) {
      if (kw.includes(' ')) {
        // multi-word phrase match
        if (text.toLowerCase().includes(kw)) s += weight;
      } else if (wordSet.has(kw)) {
        s += weight;
      }
    }
    scores[model.category] = s;
  }

  // Pick the two highest scores for a soft confidence measure.
  const sorted = (Object.entries(scores) as [Category, number][])
    .sort((a, b) => b[1] - a[1]);
  const [topCat, topScore] = sorted[0];
  const secondScore = sorted[1]?.[1] ?? 0;

  const confidence = topScore === 0 ? 0.3 : topScore / (topScore + secondScore + 0.001);

  // If nothing matched, default to "others".
  if (topScore === 0) {
    return {
      category: 'others',
      department: 'Municipality',
      confidence: 0.3,
      scores,
    };
  }

  const dept = CATEGORY_MODEL.find((m) => m.category === topCat)!.department;
  return { category: topCat, department: dept, confidence, scores };
}

/** Return the department for a known category (used when category is preset). */
export function departmentForCategory(cat: Category): string {
  return CATEGORY_MODEL.find((m) => m.category === cat)!.department;
}

/** Human-readable labels for each category. */
export const CATEGORY_LABELS: Record<Category, string> = {
  road: 'Roads',
  garbage: 'Garbage & Sanitation',
  electricity: 'Electricity',
  water: 'Water Supply',
  drainage: 'Drainage & Sewage',
  streetlight: 'Street Light',
  traffic: 'Traffic',
  animals: 'Animals / Stray',
  illegal: 'Illegal Construction',
  health: 'Public Health',
  others: 'Others',
};
