import Mistake from './mistakeModel.js';
import Submission from '../codeforces/submissionModel.js';
import { getContestStandings } from '../contest/contestService.js';

/**
 * Helper to auto-resolve problem metadata (name, rating)
 */
const resolveProblemDetails = async (contestId, problemIndex) => {
  // 1. Try local Submission cache
  const cachedSub = await Submission.findOne({ contestId, problemIndex });
  if (cachedSub) {
    return {
      problemName: cachedSub.problemName,
      rating: cachedSub.problemRating,
    };
  }

  // 2. Try fetching contest standings from CF
  try {
    const standings = await getContestStandings(contestId);
    const problem = standings.problems.find(
      (p) => p.index.toUpperCase() === problemIndex.toUpperCase()
    );
    if (problem) {
      return {
        problemName: problem.name,
        rating: problem.rating || null,
      };
    }
  } catch (err) {
    console.error(`[Mistake Resolve Error] ${err.message}`);
  }

  return null;
};

/**
 * @desc    Create a new mistake entry
 * @route   POST /api/mistakes
 * @access  Private
 */
export const createMistake = async (req, res, next) => {
  try {
    const { contestId, problemIndex, category, notes, confidence, timeTaken } = req.body;
    const userId = req.user._id;

    if (!contestId || !problemIndex || !category || !confidence || !timeTaken) {
      res.status(400);
      throw new Error('Please fill in all required fields');
    }

    const cid = Number(contestId);
    const pIdx = problemIndex.trim().toUpperCase();

    // Prevent duplicate entries
    const existing = await Mistake.findOne({ userId, contestId: cid, problemIndex: pIdx });
    if (existing) {
      res.status(400);
      throw new Error(`A mistake for Problem ${cid}${pIdx} has already been logged.`);
    }

    // Resolve name and rating
    const details = await resolveProblemDetails(cid, pIdx);
    if (!details) {
      res.status(400);
      throw new Error(`Could not resolve problem details for ${cid}${pIdx}. Verify contest ID and problem index.`);
    }

    const mistake = await Mistake.create({
      userId,
      contestId: cid,
      problemIndex: pIdx,
      problemName: details.problemName,
      rating: details.rating,
      category,
      notes: notes || '',
      confidence: Number(confidence),
      timeTaken: Number(timeTaken),
    });

    res.status(201).json({
      success: true,
      data: mistake,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all mistake entries for logged-in user
 * @route   GET /api/mistakes
 * @access  Private
 */
export const getMistakes = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { category } = req.query;

    const query = { userId };
    if (category) {
      query.category = category;
    }

    const mistakes = await Mistake.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: mistakes,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a mistake entry
 * @route   DELETE /api/mistakes/:id
 * @access  Private
 */
export const deleteMistake = async (req, res, next) => {
  try {
    const mistake = await Mistake.findOne({ _id: req.params.id, userId: req.user._id });

    if (!mistake) {
      res.status(404);
      throw new Error('Mistake entry not found or unauthorized');
    }

    await mistake.deleteOne();

    res.json({
      success: true,
      message: 'Mistake log removed successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get aggregate stats of mistakes for analytics charts
 * @route   GET /api/mistakes/stats
 * @access  Private
 */
export const getMistakeStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const stats = await Mistake.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: null,
          totalLogged: { $sum: 1 },
          avgConfidence: { $avg: '$confidence' },
          avgTimeTaken: { $avg: '$timeTaken' },
        },
      },
    ]);

    const categoryDistribution = await Mistake.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    res.json({
      success: true,
      data: {
        summary: stats[0] || { totalLogged: 0, avgConfidence: 0, avgTimeTaken: 0 },
        categories: categoryDistribution.map((c) => ({
          category: c._id,
          count: c.count,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};
