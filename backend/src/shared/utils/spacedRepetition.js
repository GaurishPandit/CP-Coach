/**
 * SM-2 Spaced Repetition Algorithm
 *
 * @param {number} quality  - 0 to 5 (0-1: blackout, 2: fail, 3: correct with difficulty, 4: correct, 5: perfect)
 * @param {number} n        - Current repetitions count
 * @param {number} interval - Current interval in days
 * @param {number} ef       - Current ease factor (default 2.5)
 * @returns {{ n, interval, ef, nextDate }}
 */
export const sm2 = (quality, n, interval, ef = 2.5) => {
  let newN = n;
  let newI = interval;
  let newEF = ef;

  if (quality >= 3) {
    // Correct response
    if (n === 0) newI = 1;
    else if (n === 1) newI = 6;
    else newI = Math.round(interval * ef);

    newEF = ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    if (newEF < 1.3) newEF = 1.3;
    newN = n + 1;
  } else {
    // Incorrect response — reset
    newN = 0;
    newI = 1;
    newEF = ef; // EF unchanged on failure per SM-2 spec
  }

  const nextDate = new Date();
  nextDate.setUTCHours(0, 0, 0, 0);
  nextDate.setDate(nextDate.getDate() + newI);

  return {
    n: newN,
    interval: newI,
    ef: parseFloat(newEF.toFixed(4)),
    nextDate,
  };
};

/**
 * Convert a 1-5 confidence score (from Mistake Journal) to an SM-2 quality score (0-5).
 * Confidence 1 → quality 1, Confidence 5 → quality 5
 */
export const confidenceToQuality = (confidence) => Math.max(0, Math.min(5, confidence));

/**
 * Compute revision priority: 'high' | 'medium' | 'low'
 *
 * Factors:
 *  - daysOverdue: how many days past nextRevisionDate
 *  - ratingDiff: how hard the problem is relative to user (>300 = hard)
 *  - confidence: from mistake journal (1-5)
 *  - mistakeCount: number of logged mistakes for this problem
 */
export const computePriority = ({ nextRevisionDate, rating, userRating, confidence, mistakeCount = 0 }) => {
  let score = 0;

  // Days overdue (max contribution 40 pts)
  const now = new Date();
  const daysOverdue = Math.max(0, (now - new Date(nextRevisionDate)) / (1000 * 60 * 60 * 24));
  score += Math.min(daysOverdue * 4, 40);

  // Problem difficulty relative to user rating (max 30 pts)
  if (rating && userRating) {
    const diff = rating - userRating;
    if (diff > 300) score += 30;
    else if (diff > 100) score += 20;
    else if (diff > 0) score += 10;
  }

  // Low confidence boosts priority (max 20 pts)
  if (confidence <= 2) score += 20;
  else if (confidence === 3) score += 10;

  // Mistake history (max 10 pts)
  score += Math.min(mistakeCount * 5, 10);

  if (score >= 50) return 'high';
  if (score >= 25) return 'medium';
  return 'low';
};
