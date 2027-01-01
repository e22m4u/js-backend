import {createHttpError} from '../utils/create-http-error.js';

/**
 * Create a hook that requires a valid access token and the given role.
 *
 * @param {Function} requireAuth
 * @param {string} roleName
 * @returns {Function}
 */
export function createRequireRoleHook(requireAuth, roleName) {
  return async ctx => {
    await requireAuth(ctx);
    const roles = Array.isArray(ctx.state.user?.roles)
      ? ctx.state.user.roles
      : [];
    const allowed = roles.some(role => role && role.name === roleName);
    if (!allowed) {
      throw createHttpError(403, 'Forbidden.');
    }
  };
}
