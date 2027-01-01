import {USER_ROLES} from '../constants/user-roles.js';
import {createRequireAuthHook} from '../hooks/create-require-auth-hook.js';
import {createRequireRoleHook} from '../hooks/create-require-role-hook.js';

export default app => {
  const requireAuth = createRequireAuthHook(app);
  const requireAdmin = createRequireRoleHook(requireAuth, USER_ROLES.ADMIN);
  app.defineResource({
    model: 'role',
    preHandler: requireAdmin,
  });
};
