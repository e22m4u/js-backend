import {requireAdmin} from '../hooks/require-admin.js';
import {hashUserPassword} from '../use-cases/user-password/hash-user-password.js';

/**
 * Hash the password in the request body before the operation handler.
 *
 * @param {object} ctx
 * @returns {Promise<void>}
 */
async function hashPasswordInBody(ctx) {
  if (ctx.body && typeof ctx.body.password === 'string') {
    ctx.body = {
      ...ctx.body,
      password: await hashUserPassword(ctx.body.password),
    };
  }
}

export default app => {
  app.defineResource({
    model: 'user',
    preHandler: requireAdmin,
    overrides: {
      create: {preHandler: hashPasswordInBody},
      patchById: {preHandler: hashPasswordInBody},
      replaceById: {preHandler: hashPasswordInBody},
    },
  });
};
