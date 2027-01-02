import {randomBytes} from 'node:crypto';
import {hashAccessToken} from './hash-access-token.js';

const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 60 * 60 * 24;

/**
 * Get the access token lifetime in seconds.
 *
 * @returns {number}
 */
function getAccessTokenTtlSeconds() {
  const value = Number(process.env['ACCESS_TOKEN_TTL_SECONDS']);
  return Number.isFinite(value) && value > 0
    ? value
    : DEFAULT_ACCESS_TOKEN_TTL_SECONDS;
}

/**
 * Issue a new access token and store only its hash.
 *
 * @param {object} app
 * @param {number} userId
 * @returns {Promise<string>}
 */
export async function issueAccessToken(app, userId) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = Date.now() + getAccessTokenTtlSeconds() * 1000;
  await app.getRepository('accessToken').create({
    tokenHash: hashAccessToken(token),
    userId,
    expiresAt,
  });
  return token;
}
