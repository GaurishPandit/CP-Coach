import Revision from './revisionModel.js';
import Submission from '../codeforces/submissionModel.js';
import Mistake from '../mistakes/mistakeModel.js';
import User from '../auth/authModel.js';
import { sm2, confidenceToQuality, computePriority } from '../shared/utils/spacedRepetition.js';
import { getProblemsByTags } from '../contest/contestService.js';

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Resolve problem metadata from local submissions */
const resolveFromSubmissions = async (contestId, problemIndex) => {
  const sub = await Submission.findOne({ contestId, problemIndex, verdict: 'OK' })
    .sort({ creationTime: -1 })
    .lean();
  if (!sub) return null;
  return {
    problemName: sub.problemName,
    rating: sub.problemRating,
    tags: sub.tags,
  };
};

/** Get user's current CF rating (needed for priority computation) */
const getUserRating = async (userId) => {
  const user = await User.findById(userId).lean();
  return user?.cfRating || null; // stored after sync — may be null
};

// ─── Controllers ────────────────────────────────────────────────────────────

/**
 * @desc    Get today's revision queue (due or overdue cards)
 * @route   GET /api/revision/today
 * @access  Private
 */
export const getTodaysQueue = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const today = new Date();
    today.setUTCHours(23, 59, 59, 999);

    const cards = await Revision.find({
      userId,
      nextRevisionDate: { $lte: today },
    }).sort({ nextRevisionDate: 1 });

    res.json({ success: true, data: cards });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all revision cards for the user
 * @route   GET /api/revision
 * @access  Private
 */
export const getAllCards = async (req, res, next) => {
  try {
    const cards = await Revision.find({ userId: req.user._id })
      .sort({ nextRevisionDate: 1 });
    res.json({ success: true, data: cards });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Manually add a problem to revision queue
 * @route   POST /api/revision
 * @access  Private
 */
export const addCard = async (req, res, next) => {
  try {
    const { contestId, problemIndex } = req.body;
    const userId = req.user._id;

    if (!contestId || !problemIndex) {
      res.status(400);
      throw new Error('contestId and problemIndex are required');
    }

    const cid = Number(contestId);
    const pIdx = problemIndex.trim().toUpperCase();

    const existing = await Revision.findOne({ userId, contestId: cid, problemIndex: pIdx });
    if (existing) {
      res.status(400);
      throw new Error(`Problem ${cid}${pIdx} is already in your revision queue.`);
    }

    const meta = await resolveFromSubmissions(cid, pIdx);
    if (!meta) {
      res.status(400);
      throw new Error(`Could not resolve problem ${cid}${pIdx}. Make sure you have attempted it and synced your submissions.`);
    }

    const card = await Revision.create({
      userId,
      contestId: cid,
      problemIndex: pIdx,
      problemName: meta.problemName,
      rating: meta.rating,
      tags: meta.tags,
      nextRevisionDate: new Date(), // Due today
    });

    res.status(201).json({ success: true, data: card });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Submit a review result and update SM-2 schedule
 * @route   POST /api/revision/:id/review
 * @access  Private
 * @body    { quality: 0-5 }
 */
export const submitReview = async (req, res, next) => {
  try {
    const { quality } = req.body;
    const userId = req.user._id;

    if (quality === undefined || quality < 0 || quality > 5) {
      res.status(400);
      throw new Error('quality must be an integer between 0 and 5');
    }

    const card = await Revision.findOne({ _id: req.params.id, userId });
    if (!card) {
      res.status(404);
      throw new Error('Revision card not found');
    }

    // Run SM-2
    const result = sm2(quality, card.repetitions, card.interval, card.easeFactor);

    // Look up mistake count + confidence to enrich priority computation
    const mistake = await Mistake.findOne({
      userId,
      contestId: card.contestId,
      problemIndex: card.problemIndex,
    }).lean();
    const userRating = await getUserRating(userId);

    const priority = computePriority({
      nextRevisionDate: result.nextDate,
      rating: card.rating,
      userRating,
      confidence: mistake?.confidence || 3,
      mistakeCount: mistake ? 1 : 0,
    });

    card.repetitions = result.n;
    card.interval = result.interval;
    card.easeFactor = result.ef;
    card.nextRevisionDate = result.nextDate;
    card.lastReviewedAt = new Date();
    card.priority = priority;

    await card.save();

    res.json({ success: true, data: card });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a revision card
 * @route   DELETE /api/revision/:id
 * @access  Private
 */
export const deleteCard = async (req, res, next) => {
  try {
    const card = await Revision.findOne({ _id: req.params.id, userId: req.user._id });
    if (!card) {
      res.status(404);
      throw new Error('Revision card not found');
    }
    await card.deleteOne();
    res.json({ success: true, message: 'Revision card removed' });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Auto-import solved problems from submission cache into revision queue
 * @route   POST /api/revision/import
 * @access  Private
 * @body    { limit: number (default 20) }
 */
export const autoImport = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const limit = Math.min(Number(req.body?.limit) || 20, 50);

    // Fetch unique solved problems not already in revision
    const existing = await Revision.find({ userId }).select('contestId problemIndex').lean();
    const existingKeys = new Set(existing.map((r) => `${r.contestId}-${r.problemIndex}`));

    // Get recent unique AC submissions
    const solvedProblems = await Submission.aggregate([
      { $match: { userId, verdict: 'OK' } },
      { $sort: { creationTime: -1 } },
      {
        $group: {
          _id: { contestId: '$contestId', problemIndex: '$problemIndex' },
          problemName: { $first: '$problemName' },
          rating: { $first: '$problemRating' },
          tags: { $first: '$tags' },
        },
      },
      { $limit: 100 },
    ]);

    const toImport = solvedProblems
      .filter((p) => !existingKeys.has(`${p._id.contestId}-${p._id.problemIndex}`))
      .slice(0, limit);

    if (!toImport.length) {
      return res.json({ success: true, data: { imported: 0, message: 'No new problems to import.' } });
    }

    const docs = toImport.map((p) => ({
      userId,
      contestId: p._id.contestId,
      problemIndex: p._id.problemIndex,
      problemName: p.problemName,
      rating: p.rating,
      tags: p.tags,
      nextRevisionDate: new Date(),
    }));

    const result = await Revision.insertMany(docs, { ordered: false }).catch((e) => ({
      insertedDocs: e.insertedDocs || [],
    }));

    const imported = Array.isArray(result) ? result.length : (result.insertedDocs?.length || 0);
    res.json({ success: true, data: { imported, message: `Imported ${imported} problems into revision queue.` } });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Generate personalized daily practice queue
 * @route   GET /api/revision/practice-queue
 * @access  Private
 *
 * Finds problems the user hasn't solved yet in their weakest topics,
 * rated within their current range.
 */
export const getPracticeQueue = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // 1. Compute weak topics from submission history
    const tagStats = await Submission.aggregate([
      { $match: { userId, tags: { $ne: [] } } },
      { $unwind: '$tags' },
      {
        $group: {
          _id: { tag: '$tags', contestId: '$contestId', problemIndex: '$problemIndex' },
          verdict: { $first: '$verdict' },
        },
      },
      {
        $group: {
          _id: '$_id.tag',
          attempts: { $sum: 1 },
          solved: { $sum: { $cond: [{ $eq: ['$verdict', 'OK'] }, 1, 0] } },
        },
      },
      {
        $project: {
          tag: '$_id',
          attempts: 1,
          solved: 1,
          failRatio: {
            $multiply: [
              { $subtract: [1, { $divide: ['$solved', '$attempts'] }] },
              100,
            ],
          },
        },
      },
      { $sort: { failRatio: -1 } },
      { $limit: 3 },
    ]);

    const weakTags = tagStats.map((t) => t.tag);

    if (!weakTags.length) {
      return res.json({ success: true, data: [], message: 'Sync your submissions to generate a practice queue.' });
    }

    // 2. Get already-solved problem keys
    const solvedKeys = new Set(
      (await Submission.find({ userId, verdict: 'OK' }).select('contestId problemIndex').lean())
        .map((s) => `${s.contestId}-${s.problemIndex}`)
    );

    // 3. Fetch CF problems by weak tags
    let recommendations = [];
    try {
      const psResult = await getProblemsByTags(weakTags.slice(0, 3));
      const problems = psResult.problems || [];

      // 4. Filter: not solved, rated 800-3000, sort by solved count desc (easier to find solutions for learning)
      const filtered = problems
        .filter((p) => p.rating && !solvedKeys.has(`${p.contestId}-${p.index}`))
        .sort((a, b) => a.rating - b.rating);

      recommendations = filtered.slice(0, 8).map((p) => ({
        contestId: p.contestId,
        index: p.index,
        name: p.name,
        rating: p.rating,
        tags: p.tags,
        url: `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`,
      }));
    } catch (_) {
      // Non-fatal
    }

    res.json({ success: true, data: recommendations, weakTopics: weakTags });
  } catch (err) {
    next(err);
  }
};
