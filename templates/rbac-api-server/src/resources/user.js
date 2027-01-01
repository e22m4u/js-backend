import {USER_ROLES} from '../constants/user-roles.js';
import {createRequireAuthHook} from '../hooks/create-require-auth-hook.js';
import {createRequireRoleHook} from '../hooks/create-require-role-hook.js';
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
  const requireAuth = createRequireAuthHook(app);
  const requireAdmin = createRequireRoleHook(requireAuth, USER_ROLES.ADMIN);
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
