import {requireRole} from '../auth/hooks/require-role.js';
import {USER_ROLES} from '../role/user-roles.js';
import {hashPasswordInBody} from './hooks/hash-password-in-body.js';

export default app => {
  app.defineResource({
    model: 'user',
    preHandler: requireRole(USER_ROLES.ADMIN),
    overrides: {
      create: {preHandler: hashPasswordInBody},
      patchById: {preHandler: hashPasswordInBody},
      replaceById: {preHandler: hashPasswordInBody},
    },
  });
};
