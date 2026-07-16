import crypto from 'crypto';
import Cache from './cacheModel.js';
import Submission from './submissionModel.js';

// Helper to hash query parameters
const getParamsHash = (params) => {
  const str = typeof params === 'string' ? params : JSON.stringify(params || {});
  return crypto.createHash('md5').update(str).digest('hex');
};

/**
 * Generic caching wrapper for HTTP requests
 * @param {string} url - Target URL
 * @param {string} endpoint - Logical cache key name
 * @param {object} params - Query parameters object
 * @param {number} cacheDurationMs - Cache duration in milliseconds
 */
const fetchWithCache = async (url, endpoint, params = {}, cacheDurationMs = 30 * 60 * 1000) => {
  const paramsHash = getParamsHash(params);
  
  // 1. Check database cache
  try {
    const cachedData = await Cache.findOne({ endpoint, paramsHash });
    if (cachedData && cachedData.expiresAt > new Date()) {
      console.log(`[Cache Hit] Endpoint: ${endpoint}, Hash: ${paramsHash}`);
      return cachedData.response;
    }
  } catch (err) {
    console.error(`[Cache Read Error] ${err.message}`);
  }

  // 2. Fetch fresh data from Codeforces API
  console.log(`[Cache Miss] Fetching fresh data for: ${url}`);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Codeforces API responded with status ${res.status}: ${errorText}`);
    }
    
    const data = await res.json();
    if (data.status !== 'OK') {
      throw new Error(`Codeforces API error: ${data.comment || 'Unknown error'}`);
    }

    // 3. Save to cache
    const expiresAt = new Date(Date.now() + cacheDurationMs);
    await Cache.findOneAndUpdate(
      { endpoint, paramsHash },
      { response: data.result, expiresAt },
      { upsert: true, new: true }
    );

    return data.result;
  } catch (error) {
    console.error(`[CF Service Fetch Error] ${error.message}`);
    // If external fetch fails, check if we have expired cache and return that as fallback
    const expiredData = await Cache.findOne({ endpoint, paramsHash });
    if (expiredData) {
      console.warn(`[Cache Fallback] Returning expired cache for: ${endpoint}`);
      return expiredData.response;
    }
    throw error;
  }
};

/**
 * Fetch Codeforces User Information
 */
export const getUserInfo = async (handle) => {
  const url = `https://codeforces.com/api/user.info?handles=${handle}`;
  // Cache user info for 1 hour
  return await fetchWithCache(url, 'user.info', { handle }, 60 * 60 * 1000);
};

/**
 * Fetch Codeforces User Rating history
 */
export const getUserRating = async (handle) => {
  const url = `https://codeforces.com/api/user.rating?handle=${handle}`;
  // Cache rating data for 1 hour
  return await fetchWithCache(url, 'user.rating', { handle }, 60 * 60 * 1000);
};

/**
 * Fetch Codeforces User Submissions (Raw Status)
 */
export const getUserStatus = async (handle, count = 10000) => {
  const url = `https://codeforces.com/api/user.status?handle=${handle}&from=1&count=${count}`;
  // Cache submissions list for 15 minutes
  return await fetchWithCache(url, 'user.status', { handle, count }, 15 * 60 * 1000);
};

/**
 * Fetch list of official contests
 */
export const getContestList = async () => {
  const url = 'https://codeforces.com/api/contest.list?gym=false';
  // Cache official contest list for 12 hours (it rarely changes)
  return await fetchWithCache(url, 'contest.list', {}, 12 * 60 * 60 * 1000);
};

/**
 * Sync user submissions with local MongoDB cache
 * @param {string} userId - Mongo user ID
 * @param {string} handle - Codeforces handle
 */
export const syncUserSubmissions = async (userId, handle) => {
  if (!handle) return { synced: 0, message: 'No handle provided' };

  try {
    // 1. Fetch raw status from Codeforces API (15-min cache-wrapped)
    const submissions = await getUserStatus(handle);

    // 2. Query our database for the latest cached submission to perform delta-sync
    const latestSub = await Submission.findOne({ userId }).sort({ creationTime: -1 });
    const latestTime = latestSub ? latestSub.creationTime : new Date(0);

    // 3. Filter submissions that are newer than latestTime
    const freshSubs = submissions.filter((sub) => {
      const subTime = new Date(sub.creationTimeSeconds * 1000);
      return subTime > latestTime;
    });

    if (freshSubs.length === 0) {
      return { synced: 0, message: 'All submissions are already synchronized.' };
    }

    // 4. Format submissions into our local database schema
    const formattedSubs = freshSubs.map((sub) => ({
      userId,
      contestId: sub.contestId,
      problemIndex: sub.problem.index,
      problemName: sub.problem.name,
      verdict: sub.verdict,
      programmingLanguage: sub.programmingLanguage,
      creationTime: new Date(sub.creationTimeSeconds * 1000),
      passedTests: sub.passedTests,
      problemRating: sub.problem.rating || null,
      tags: sub.problem.tags || [],
    }));

    // 5. Bulk insert (ignore duplicate keys if any slip through)
    let insertCount = 0;
    try {
      const result = await Submission.insertMany(formattedSubs, { ordered: false });
      insertCount = result.length;
    } catch (bulkError) {
      // insertMany with ordered: false throws if there are duplicates, but inserts non-duplicates
      if (bulkError.insertedDocs) {
        insertCount = bulkError.insertedDocs.length;
      } else {
        // If it throws complete failure, check write results
        insertCount = bulkError.result?.nInserted || 0;
      }
    }

    console.log(`[CF Sync] Synced ${insertCount} submissions for user: ${handle}`);
    return { synced: insertCount, message: `Successfully synced ${insertCount} new submissions.` };
  } catch (error) {
    console.error(`[CF Sync Error] Failed to sync handle ${handle}: ${error.message}`);
    throw error;
  }
};
