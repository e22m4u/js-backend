import {requireAdmin} from '../hooks/require-admin.js';

export default app => {
  app.defineResource({
    model: 'role',
    preHandler: requireAdmin,
  });
};
