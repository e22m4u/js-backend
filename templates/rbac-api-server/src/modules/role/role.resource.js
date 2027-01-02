import {requireRole} from '../auth/hooks/require-role.js';
import {USER_ROLES} from './user-roles.js';

export default app => {
  app.defineResource({
    model: 'role',
    preHandler: requireRole(USER_ROLES.ADMIN),
  });
};
