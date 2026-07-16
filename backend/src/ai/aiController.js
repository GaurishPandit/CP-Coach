import * as aiService from './aiService.js';
import Submission from '../codeforces/submissionModel.js';
import Mistake from '../mistakes/mistakeModel.js';
import User from '../auth/authModel.js';
import { getContestStandings } from '../contest/contestService.js';
import { computeTopicStats } from '../shared/utils/analyticsHelpers.js';

/**
 * Helper to build problem detail context
 */
const getProblemContext = async (userId, contestId, problemIndex) => {
  const cid = Number(contestId);
  const pIdx = problemIndex.trim().toUpperCase();

  // Try fetching local submissions for attempts count
  const attempts = await Submission.countDocuments({ userId, contestId: cid, problemIndex: pIdx });

  // Try fetching user logged mistake notes
  const mistake = await Mistake.findOne({ userId, contestId: cid, problemIndex: pIdx }).lean();

  // Resolve problem metadata (name, rating, tags)
  let name = `Problem ${pIdx}`;
  let rating = null;
  let tags = [];

  // Try local submission cache
  const cachedSub = await Submission.findOne({ contestId: cid, problemIndex: pIdx });
  if (cachedSub) {
    name = cachedSub.problemName;
    rating = cachedSub.problemRating;
    tags = cachedSub.tags;
  } else {
    // Try contest standings
    try {
      const standings = await getContestStandings(cid);
      const problem = standings.problems.find(
        (p) => p.index.toUpperCase() === pIdx
      );
      if (problem) {
        name = problem.name;
        rating = problem.rating || null;
        tags = problem.tags || [];
      }
    } catch (_) {}
  }

  return {
    contestId: cid,
    problemIndex: pIdx,
    name,
    rating,
    tags,
    attempts,
    notes: mistake ? mistake.notes : '',
  };
};

/**
 * @desc    Get sequential hints for a problem
 * @route   POST /api/ai/hints
 * @access  Private
 * @body    { contestId, problemIndex, problemStatement? }
 */
export const getHints = async (req, res, next) => {
  try {
    const { contestId, problemIndex, problemStatement } = req.body;
    const userId = req.user._id;

    if (!contestId || !problemIndex) {
      res.status(400);
      throw new Error('Please provide contestId and problemIndex');
    }

    const problemInfo = await getProblemContext(userId, contestId, problemIndex);
    // Attach user-supplied statement (truncated to stay within token limits)
    problemInfo.problemStatement = problemStatement
      ? problemStatement.trim().slice(0, 2500)
      : null;

    const hints = await aiService.generateHints(problemInfo);
    res.json({ success: true, data: hints });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get editorial simplification for a problem
 * @route   POST /api/ai/editorial
 * @access  Private
 * @body    { contestId, problemIndex, problemStatement? }
 */
export const getEditorialSimplification = async (req, res, next) => {
  try {
    const { contestId, problemIndex, problemStatement } = req.body;
    const userId = req.user._id;

    if (!contestId || !problemIndex) {
      res.status(400);
      throw new Error('Please provide contestId and problemIndex');
    }

    const problemInfo = await getProblemContext(userId, contestId, problemIndex);
    problemInfo.problemStatement = problemStatement
      ? problemStatement.trim().slice(0, 2500)
      : null;

    const simplification = await aiService.generateEditorialSimplification(problemInfo);
    res.json({ success: true, data: simplification });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get personalized weakness roadmap based on history & mistakes
 * @route   GET /api/ai/roadmap
 * @access  Private
 */
export const getWeaknessRoadmap = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId).lean();

    if (!user || !user.cfHandle) {
      res.status(400);
      throw new Error('Please bind your Codeforces handle on the profile settings page.');
    }

    // 1. Fetch weak topics (failRatio > 30%)
    const topicStats = await computeTopicStats(userId);
    const weakTopics = topicStats.filter((t) => t.failRatio > 30).slice(0, 5);

    // 2. Fetch recent logged mistakes
    const mistakeLogs = await Mistake.find({ userId })
      .select('contestId problemIndex category notes')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    // 3. Request Gemini AI analysis
    const roadmap = await aiService.generateWeaknessRoadmap(
      user.cfHandle,
      weakTopics,
      mistakeLogs
    );

    res.json({
      success: true,
      data: roadmap,
    });
  } catch (error) {
    next(error);
  }
};
