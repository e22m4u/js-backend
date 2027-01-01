import {promisify} from 'node:util';
import {timingSafeEqual, scrypt as scryptCallback} from 'node:crypto';

const scrypt = promisify(scryptCallback);
const SCRYPT_KEY_LENGTH = 64;

/**
 * Verify a password against a stored scrypt hash.
 *
 * @param {string} password
 * @param {string} storedPassword
 * @returns {Promise<boolean>}
 */
export async function verifyUserPassword(password, storedPassword) {
  if (typeof password !== 'string' || typeof storedPassword !== 'string') {
    return false;
  }
  const [scheme, salt, expectedHex] = storedPassword.split(':');
  if (scheme !== 'scrypt' || !salt || !expectedHex) {
    return false;
  }
  const expectedKey = Buffer.from(expectedHex, 'hex');
  if (expectedKey.length !== SCRYPT_KEY_LENGTH) {
    return false;
  }
  const derivedKey = await scrypt(password, salt, SCRYPT_KEY_LENGTH);
  return timingSafeEqual(derivedKey, expectedKey);
}
