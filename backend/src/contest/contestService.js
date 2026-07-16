import crypto from 'crypto';
import Cache from '../codeforces/cacheModel.js';

// Thin fetch-with-cache utility (shared pattern with cfService)
const fetchCF = async (url, endpoint, params = {}, ttlMs = 30 * 60 * 1000) => {
  const hash = crypto.createHash('md5')
    .update(JSON.stringify(params)).digest('hex');

  const hit = await Cache.findOne({ endpoint, paramsHash: hash });
  if (hit && hit.expiresAt > new Date()) return hit.response;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
  });
  if (!res.ok) throw new Error(`CF API ${res.status}`);
  const data = await res.json();
  if (data.status !== 'OK') throw new Error(data.comment || 'CF API error');

  await Cache.findOneAndUpdate(
    { endpoint, paramsHash: hash },
    { response: data.result, expiresAt: new Date(Date.now() + ttlMs) },
    { upsert: true }
  );
  return data.result;
};

/**
 * Fetch contest standings (we only need 1 row to get contest metadata + problem list).
 * Cached 12 hours — problem structure of a past contest never changes.
 */
export const getContestStandings = async (contestId) => {
  const url = `https://codeforces.com/api/contest.standings?contestId=${contestId}`;
  return fetchCF(url, 'contest.standings', { contestId }, 12 * 60 * 60 * 1000);
};

/**
 * Fetch problemset problems filtered by a set of tags.
 * Cached 6 hours.
 */
export const getProblemsByTags = async (tags = []) => {
  const tagStr = tags.slice(0, 3).join(';'); // CF API limits tag count
  const url = `https://codeforces.com/api/problemset.problems?tags=${encodeURIComponent(tagStr)}`;
  return fetchCF(url, 'problemset.problems', { tags: tagStr }, 6 * 60 * 60 * 1000);
};
