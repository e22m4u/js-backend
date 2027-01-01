/**
 * Revoke an access token by its id.
 *
 * @param {object} app
 * @param {number} accessTokenId
 * @returns {Promise<void>}
 */
export async function revokeAccessToken(app, accessTokenId) {
  await app.getRepository('accessToken').deleteById(accessTokenId);
}
