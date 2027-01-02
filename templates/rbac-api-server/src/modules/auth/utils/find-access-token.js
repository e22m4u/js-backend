import {hashAccessToken} from './hash-access-token.js';

/**
 * Find a valid access token by its raw value.
 *
 * @param {object} app
 * @param {string} token
 * @returns {Promise<object|undefined>}
 */
export async function findAccessToken(app, token) {
  if (!token) {
    return undefined;
  }
  const repository = app.getRepository('accessToken');
  const accessToken = await repository.findOne({
    where: {tokenHash: hashAccessToken(token)},
  });
  if (!accessToken) {
    return undefined;
  }
  if (
    typeof accessToken.expiresAt !== 'number' ||
    accessToken.expiresAt <= Date.now()
  ) {
    await repository.deleteById(accessToken.id);
    return undefined;
  }
  return accessToken;
}
