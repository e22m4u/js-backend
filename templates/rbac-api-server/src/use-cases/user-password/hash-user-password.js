import {promisify} from 'node:util';
import {randomBytes, scrypt as scryptCallback} from 'node:crypto';

const scrypt = promisify(scryptCallback);
const SCRYPT_KEY_LENGTH = 64;

/**
 * Hash a password using scrypt with a random salt.
 *
 * @param {string} password
 * @returns {Promise<string>}
 */
export async function hashUserPassword(password) {
  if (typeof password !== 'string') {
    throw new TypeError('Password must be a string.');
  }
  const salt = randomBytes(16).toString('hex');
  const derivedKey = await scrypt(password, salt, SCRYPT_KEY_LENGTH);
  return `scrypt:${salt}:${derivedKey.toString('hex')}`;
}
