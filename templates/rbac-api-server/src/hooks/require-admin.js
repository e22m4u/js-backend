import {USER_ROLES} from '../constants/user-roles.js';
import {requireRole} from './require-role.js';

/**
 * Hook that requires an authenticated user with the admin role.
 *
 * @type {Function}
 */
export const requireAdmin = requireRole(USER_ROLES.ADMIN);
