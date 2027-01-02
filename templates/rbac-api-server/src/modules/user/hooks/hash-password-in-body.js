import {hashUserPassword} from '../../auth/utils/hash-user-password.js';

/**
 * Hash the password in the request body before the operation handler.
 *
 * @param {object} ctx
 * @returns {Promise<void>}
 */
export async function hashPasswordInBody(ctx) {
  if (ctx.body && typeof ctx.body.password === 'string') {
    ctx.body = {
      ...ctx.body,
      password: await hashUserPassword(ctx.body.password),
    };
  }
}
