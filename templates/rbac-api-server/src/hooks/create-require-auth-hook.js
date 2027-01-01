import {getBearerToken} from '../utils/get-bearer-token.js';
import {createHttpError} from '../utils/create-http-error.js';
import {findAccessToken} from '../use-cases/access-token/find-access-token.js';

/**
 * Create a hook that requires a valid access token and exposes the current
 * user in ctx.state.
 *
 * @param {object} app
 * @returns {Function}
 */
export function createRequireAuthHook(app) {
  return async ctx => {
    const token = getBearerToken(ctx);
    if (!token) {
      throw createHttpError(401, 'Access token is required.');
    }
    const accessToken = await findAccessToken(app, token);
    if (!accessToken) {
      throw createHttpError(401, 'Access token is invalid.');
    }
    const user = await app
      .getRepository('user')
      .findOne({where: {id: accessToken.userId}, include: 'roles'});
    if (!user) {
      throw createHttpError(401, 'Access token is invalid.');
    }
    ctx.state.user = user;
    ctx.state.accessToken = accessToken;
  };
}
