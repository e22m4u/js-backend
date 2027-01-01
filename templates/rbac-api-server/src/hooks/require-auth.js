import {Application} from '@e22m4u/js-backend';
import {getBearerToken} from '../utils/get-bearer-token.js';
import {createHttpError} from '../utils/create-http-error.js';
import {findAccessToken} from '../use-cases/access-token/find-access-token.js';

/**
 * Hook that requires a valid access token and exposes the current user and
 * the access token in ctx.state.
 *
 * The application instance is resolved from the request container
 * (`ctx.container`), so the hook does not need to be created by a factory
 * function. The hook is idempotent: when the current user has already been
 * resolved by a previous hook, nothing is queried again.
 *
 * @param {object} ctx
 * @returns {Promise<void>}
 */
export async function requireAuth(ctx) {
  if (ctx.state.user) {
    return;
  }
  const token = getBearerToken(ctx);
  if (!token) {
    throw createHttpError(401, 'Access token is required.');
  }
  const app = ctx.container.get(Application);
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
}
