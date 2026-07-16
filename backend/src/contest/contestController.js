import Submission from '../codeforces/submissionModel.js';
import { getContestList } from '../codeforces/cfService.js';
import { getContestStandings, getProblemsByTags } from './contestService.js';

/**
 * @desc    Get paginated list of official CF contests
 * @route   GET /api/contest/list
 * @access  Private
 */
export const listContests = async (req, res, next) => {
  try {
    const all = await getContestList();
    // Only past (FINISHED) contests, sorted newest first
    const finished = all
      .filter((c) => c.phase === 'FINISHED')
      .sort((a, b) => b.startTimeSeconds - a.startTimeSeconds);

    res.json({ success: true, data: finished });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Analyse a specific contest for the logged-in user
 * @route   GET /api/contest/:contestId/analysis
 * @access  Private
 *
 * Returns:
 *   - contest metadata (name, duration, start time)
 *   - problems array with classification per user
 *   - practiceRecommendations (similar problems from CF problemset)
 */
export const analyseContest = async (req, res, next) => {
  try {
    const { contestId } = req.params;
    const userId = req.user._id;

    if (!contestId || isNaN(Number(contestId))) {
      res.status(400);
      throw new Error('Invalid contestId');
    }

    const cid = Number(contestId);

    // 1. Fetch contest metadata + problem list from CF
    const standings = await getContestStandings(cid);
    const contest = standings.contest;
    const cfProblems = standings.problems; // [{index, name, rating, tags}]

    const contestStart = contest.startTimeSeconds * 1000;
    const contestEnd = contestStart + contest.durationSeconds * 1000;

    // 2. Get all user submissions for this contest from local DB
    const userSubs = await Submission.find({ userId, contestId: cid })
      .sort({ creationTime: 1 })
      .lean();

    // Build a map: problemIndex -> { firstAC, attempts, verdict }
    const subMap = {};
    for (const s of userSubs) {
      const idx = s.problemIndex;
      if (!subMap[idx]) {
        subMap[idx] = { firstAC: null, attempts: 0, lastVerdict: s.verdict };
      }
      subMap[idx].attempts++;
      subMap[idx].lastVerdict = s.verdict;
      if (s.verdict === 'OK' && !subMap[idx].firstAC) {
        subMap[idx].firstAC = s.creationTime;
      }
    }

    // 3. Classify each problem
    const problems = cfProblems.map((p) => {
      const info = subMap[p.index];
      let status = 'unsolved';
      let solvedAt = null;
      let solvedDuring = false;

      if (info?.firstAC) {
        solvedAt = info.firstAC;
        const t = new Date(solvedAt).getTime();
        solvedDuring = t >= contestStart && t <= contestEnd;
        status = solvedDuring ? 'solved_during' : 'solved_after';
      }

      return {
        index: p.index,
        name: p.name,
        rating: p.rating || null,
        tags: p.tags || [],
        status,
        solvedAt,
        solvedDuring,
        attempts: info?.attempts || 0,
        lastVerdict: info?.lastVerdict || null,
      };
    });

    // 4. Upsolve order: unsolved problems sorted by rating asc (easiest first)
    const upsolveOrder = problems
      .filter((p) => p.status === 'unsolved')
      .sort((a, b) => {
        if (a.rating == null) return 1;
        if (b.rating == null) return -1;
        return a.rating - b.rating;
      });

    // 5. Practice recommendations: find similar problems from CF problemset
    //    based on tags of the easiest two unsolved problems
    let practiceRecommendations = [];
    if (upsolveOrder.length > 0) {
      const targetTags = [
        ...new Set(upsolveOrder.slice(0, 2).flatMap((p) => p.tags)),
      ].slice(0, 3);

      if (targetTags.length) {
        try {
          const psResult = await getProblemsByTags(targetTags);
          const psProblems = psResult.problems || [];

          // Filter: exclude this contest, rated problems near the upsolve level
          const targetRating = upsolveOrder[0].rating || 1500;
          const minR = targetRating - 200;
          const maxR = targetRating + 300;

          practiceRecommendations = psProblems
            .filter(
              (p) =>
                p.contestId !== cid &&
                p.rating >= minR &&
                p.rating <= maxR
            )
            .sort((a, b) => a.rating - b.rating)
            .slice(0, 8)
            .map((p) => ({
              contestId: p.contestId,
              index: p.index,
              name: p.name,
              rating: p.rating,
              tags: p.tags,
              url: `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`,
            }));
        } catch (_) {
          // Non-fatal: practice recommendations are bonus
        }
      }
    }

    // 6. Summary counts
    const summary = {
      total: problems.length,
      solvedDuring: problems.filter((p) => p.status === 'solved_during').length,
      solvedAfter: problems.filter((p) => p.status === 'solved_after').length,
      unsolved: problems.filter((p) => p.status === 'unsolved').length,
    };

    res.json({
      success: true,
      data: {
        contest: {
          id: cid,
          name: contest.name,
          type: contest.type,
          durationSeconds: contest.durationSeconds,
          startTimeSeconds: contest.startTimeSeconds,
        },
        summary,
        problems,
        upsolveOrder,
        practiceRecommendations,
      },
    });
  } catch (err) {
    next(err);
  }
};
