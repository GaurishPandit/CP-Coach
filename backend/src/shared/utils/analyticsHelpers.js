import Submission from '../../codeforces/submissionModel.js';

/**
 * Compute current and longest solve streaks from local submissions.
 * A "day" counts if the user had at least one AC submission that calendar day.
 */
export const computeStreaks = async (userId) => {
  const acSubs = await Submission.find({ userId, verdict: 'OK' })
    .select('creationTime')
    .sort({ creationTime: 1 })
    .lean();

  if (!acSubs.length) return { currentStreak: 0, longestStreak: 0 };

  // Deduplicate to unique calendar days (UTC)
  const daySet = new Set(
    acSubs.map((s) => new Date(s.creationTime).toISOString().slice(0, 10))
  );
  const days = [...daySet].sort();

  let longest = 1;
  let current = 1;
  let runLen = 1;

  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1]);
    const curr = new Date(days[i]);
    const diff = (curr - prev) / (1000 * 60 * 60 * 24);

    if (diff === 1) {
      runLen++;
      if (runLen > longest) longest = runLen;
    } else {
      runLen = 1;
    }
  }

  // Current streak: does the last day touch today or yesterday?
  const lastDay = new Date(days[days.length - 1]);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const diffToday = (today - lastDay) / (1000 * 60 * 60 * 24);

  if (diffToday > 1) {
    current = 0; // streak is broken
  } else {
    // Re-walk from the end to find current run
    let run = 1;
    for (let i = days.length - 1; i > 0; i--) {
      const d = (new Date(days[i]) - new Date(days[i - 1])) / (1000 * 60 * 60 * 24);
      if (d === 1) run++;
      else break;
    }
    current = run;
  }

  return { currentStreak: current, longestStreak: longest };
};

/**
 * Aggregate solved problem count and average rating from local submissions.
 */
export const computeSolvedStats = async (userId) => {
  const result = await Submission.aggregate([
    { $match: { userId, verdict: 'OK', problemRating: { $ne: null } } },
    {
      $group: {
        _id: { contestId: '$contestId', problemIndex: '$problemIndex' },
        rating: { $first: '$problemRating' },
      },
    },
    {
      $group: {
        _id: null,
        totalSolved: { $sum: 1 },
        avgRating: { $avg: '$rating' },
      },
    },
  ]);

  if (!result.length) return { totalSolved: 0, avgRating: 0 };

  return {
    totalSolved: result[0].totalSolved,
    avgRating: Math.round(result[0].avgRating || 0),
  };
};

/**
 * Build per-topic stats: total attempts, AC count, fail ratio.
 * Returns an array sorted by fail ratio desc (weakest first).
 */
export const computeTopicStats = async (userId) => {
  const subs = await Submission.find({ userId, tags: { $exists: true, $ne: [] } })
    .select('contestId problemIndex tags verdict')
    .lean();

  const topicMap = {};

  // Track unique problems per tag to avoid counting the same problem twice
  const problemTagMap = {};

  for (const sub of subs) {
    const key = `${sub.contestId}-${sub.problemIndex}`;
    for (const tag of sub.tags) {
      if (!topicMap[tag]) topicMap[tag] = { tag, attempts: 0, solved: 0 };
      if (!problemTagMap[key]) problemTagMap[key] = new Set();

      if (!problemTagMap[key].has(tag)) {
        problemTagMap[key].add(tag);
        topicMap[tag].attempts++;
        if (sub.verdict === 'OK') topicMap[tag].solved++;
      }
    }
  }

  return Object.values(topicMap)
    .map((t) => ({
      ...t,
      failRatio: t.attempts > 0 ? +((1 - t.solved / t.attempts) * 100).toFixed(1) : 0,
    }))
    .sort((a, b) => b.failRatio - a.failRatio);
};

/**
 * Count solved problems grouped by calendar month.
 * Returns array of { month: "YYYY-MM", count }
 */
export const computeSolvedByMonth = async (userId) => {
  const result = await Submission.aggregate([
    { $match: { userId, verdict: 'OK' } },
    {
      $group: {
        _id: {
          contestId: '$contestId',
          problemIndex: '$problemIndex',
          month: { $dateToString: { format: '%Y-%m', date: '$creationTime' } },
        },
      },
    },
    {
      $group: {
        _id: '$_id.month',
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return result.map((r) => ({ month: r._id, count: r.count }));
};

/**
 * Difficulty distribution: count of unique solved problems per rating bucket.
 */
export const computeDifficultyDistribution = async (userId) => {
  const result = await Submission.aggregate([
    { $match: { userId, verdict: 'OK', problemRating: { $ne: null, $gt: 0 } } },
    {
      $group: {
        _id: { contestId: '$contestId', problemIndex: '$problemIndex' },
        rating: { $first: '$problemRating' },
      },
    },
    {
      $bucket: {
        groupBy: '$rating',
        boundaries: [800, 1000, 1200, 1400, 1600, 1800, 2000, 2200, 2400, 2600, 3500],
        default: 'Other',
        output: { count: { $sum: 1 } },
      },
    },
  ]);

  return result.map((r) => ({
    range: r._id === 'Other' ? 'Other' : `${r._id}-${r._id + 199}`,
    count: r.count,
  }));
};

/**
 * Aggregate all analytics in a single efficient call.
 */
export const computeFullAnalytics = async (userId) => {
  const [streaks, solvedStats, topicStats, solvedByMonth, difficultyDist] =
    await Promise.all([
      computeStreaks(userId),
      computeSolvedStats(userId),
      computeTopicStats(userId),
      computeSolvedByMonth(userId),
      computeDifficultyDistribution(userId),
    ]);

  const weakTopics = topicStats.filter((t) => t.failRatio > 30).slice(0, 8);
  const strongTopics = topicStats.filter((t) => t.failRatio <= 20).slice(0, 8);
  const mostPracticedTopic = [...topicStats].sort((a, b) => b.attempts - a.attempts)[0] || null;

  return {
    streaks,
    solvedStats,
    topicStats: topicStats.slice(0, 20),
    weakTopics,
    strongTopics,
    mostPracticedTopic,
    solvedByMonth,
    difficultyDistribution: difficultyDist,
  };
};
