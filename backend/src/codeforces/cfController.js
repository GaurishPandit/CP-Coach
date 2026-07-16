import {
  getUserInfo,
  getUserRating,
  getContestList,
  syncUserSubmissions,
} from './cfService.js';
import User from '../auth/authModel.js';

/**
 * @desc    Synchronize user submissions from Codeforces API
 * @route   POST /api/codeforces/sync
 * @access  Private
 */
export const syncData = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user || !user.cfHandle) {
      res.status(400);
      throw new Error('Please bind your Codeforces handle on the Profile page before syncing.');
    }

    const syncResult = await syncUserSubmissions(user._id, user.cfHandle);
    
    res.json({
      success: true,
      data: syncResult,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get Codeforces profile and rating history
 * @route   GET /api/codeforces/profile-data
 * @access  Private
 */
export const getCFProfileData = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user || !user.cfHandle) {
      return res.json({
        success: true,
        data: null, // Return null if handle is not set, client will show Bind Handle view
      });
    }

    // Parallel fetch user info and rating graph
    const [infoList, ratingList] = await Promise.all([
      getUserInfo(user.cfHandle),
      getUserRating(user.cfHandle).catch(() => []), // Fallback to empty array if rating fails (e.g. unrated user)
    ]);

    res.json({
      success: true,
      data: {
        userInfo: infoList[0],
        ratingHistory: ratingList,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get list of official contests
 * @route   GET /api/codeforces/contests
 * @access  Private
 */
export const getContests = async (req, res, next) => {
  try {
    const contests = await getContestList();
    res.json({
      success: true,
      data: contests,
    });
  } catch (error) {
    next(error);
  }
};
