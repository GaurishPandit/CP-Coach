import * as cheerio from 'cheerio';
import Cache from '../../codeforces/cacheModel.js';
import crypto from 'crypto';

/**
 * Scrape and cache the full problem statement from Codeforces.
 * Cached for 7 days — problem statements never change after publication.
 *
 * Returns an object: { title, legend, inputSpec, outputSpec, sampleInput, sampleOutput, notes }
 */
export const fetchProblemStatement = async (contestId, problemIndex) => {
  const endpoint = 'problem.statement';
  const paramsHash = crypto
    .createHash('md5')
    .update(`${contestId}-${problemIndex}`)
    .digest('hex');

  // 1. Cache hit
  const cached = await Cache.findOne({ endpoint, paramsHash });
  if (cached && cached.expiresAt > new Date()) {
    return cached.response;
  }

  // 2. Fetch HTML
  const url = `https://codeforces.com/problemset/problem/${contestId}/${problemIndex.toUpperCase()}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
        '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml',
    },
  });

  if (!res.ok) {
    throw new Error(`Could not fetch problem page (HTTP ${res.status}). ` +
      `Check that contest ${contestId} problem ${problemIndex} exists.`);
  }

  const html = await res.text();
  const $ = cheerio.load(html);

  // Cheerio helper: extract text content from a section, trim whitespace
  const sectionText = (selector) => {
    const el = $(selector);
    // Remove any <p class="section-title"> headings
    el.find('.section-title').remove();
    return el.text().replace(/\s+/g, ' ').trim();
  };

  const statement = $('.problem-statement');

  if (!statement.length) {
    throw new Error(
      `Problem statement not found for ${contestId}${problemIndex}. ` +
      `The contest may require login, or the problem may not exist.`
    );
  }

  const result = {
    title:        statement.find('.header .title').text().trim(),
    legend:       sectionText('.legend'),
    inputSpec:    sectionText('.input-specification'),
    outputSpec:   sectionText('.output-specification'),
    sampleInput:  statement.find('.sample-tests .input pre').first().text().trim(),
    sampleOutput: statement.find('.sample-tests .output pre').first().text().trim(),
    notes:        sectionText('.note'),
    url,
  };

  // 3. Cache for 7 days
  await Cache.findOneAndUpdate(
    { endpoint, paramsHash },
    { response: result, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
    { upsert: true }
  );

  return result;
};

/**
 * Format a fetched problem statement into a compact string for Gemini prompts.
 * Truncated to `maxChars` to stay within free-tier token limits.
 */
export const formatStatementForPrompt = (stmt, maxChars = 2000) => {
  const parts = [
    `PROBLEM STATEMENT: ${stmt.legend}`,
    stmt.inputSpec  ? `INPUT: ${stmt.inputSpec}`   : '',
    stmt.outputSpec ? `OUTPUT: ${stmt.outputSpec}`  : '',
    stmt.sampleInput
      ? `SAMPLE INPUT:\n${stmt.sampleInput}\nSAMPLE OUTPUT:\n${stmt.sampleOutput}`
      : '',
    stmt.notes ? `NOTES: ${stmt.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  return parts.length > maxChars
    ? parts.slice(0, maxChars) + '\n[...truncated for brevity]'
    : parts;
};
