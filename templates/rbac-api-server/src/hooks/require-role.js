import {requireAuth} from './require-auth.js';
import {createHttpError} from '../utils/create-http-error.js';

/**
 * Create a hook that requires a valid access token and the given role.
 *
 * The closure is used only for the role name, and the returned hook can be
 * created once at the module level.
 *
 * @param {string} roleName
 * @returns {Function}
 */
export function requireRole(roleName) {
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
