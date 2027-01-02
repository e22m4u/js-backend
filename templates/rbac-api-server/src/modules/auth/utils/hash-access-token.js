import {createHash} from 'node:crypto';

/**
 * Hash a raw access token for storage.
 *
 * @param {string} token
 * @returns {string}
 */
export function hashAccessToken(token) {
  return createHash('sha256').update(token).digest('hex');
}
