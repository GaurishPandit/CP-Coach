import { computeFullAnalytics } from '../shared/utils/analyticsHelpers.js';
import User from '../auth/authModel.js';
import { getUserRating } from '../codeforces/cfService.js';

/**
 * @desc    Get full analytics for the logged-in user
 * @route   GET /api/analytics/summary
 * @access  Private
 */
export const getAnalyticsSummary = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId).lean();

    // Fetch local submission-based analytics
    const analytics = await computeFullAnalytics(userId);

    // Fetch CF rating history (cached via cfService)
    let ratingHistory = [];
    if (user?.cfHandle) {
      try {
        ratingHistory = await getUserRating(user.cfHandle);
      } catch (_) {
        // non-fatal: return empty array if CF API down
      }
    }

    // Compute average contest rank from rating history
    let avgContestRank = null;
    if (ratingHistory.length) {
      const ranks = ratingHistory.map((r) => r.rank).filter(Boolean);
      if (ranks.length) {
        avgContestRank = Math.round(ranks.reduce((a, b) => a + b, 0) / ranks.length);
      }
    }

    res.json({
      success: true,
      data: {
        ...analytics,
        ratingHistory: ratingHistory.map((r) => ({
          contestName: r.contestName,
          rating: r.newRating,
          rank: r.rank,
          date: new Date(r.ratingUpdateTimeSeconds * 1000).toISOString(),
        })),
        avgContestRank,
      },
    });
  } catch (error) {
    next(error);
  }
};
