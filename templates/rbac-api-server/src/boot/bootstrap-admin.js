import {USER_ROLES} from '../constants/user-roles.js';
import {ApplicationHookType} from '@e22m4u/js-backend';
import {hashUserPassword} from '../use-cases/user-password/hash-user-password.js';

/**
 * Ensure the default admin role and admin user exist.
 *
 * @param {object} app
 * @returns {Promise<void>}
 */
export default app => {
  app.addHook(ApplicationHookType.AFTER_BUILD, async function () {
    const username = process.env['ADMIN_USERNAME'] || 'admin';
    const password = process.env['ADMIN_PASSWORD'] || 'admin';
    const roleRepository = app.getRepository('role');
    let adminRole = await roleRepository.findOne({
      where: {name: USER_ROLES.ADMIN},
    });
    if (!adminRole) {
      adminRole = await roleRepository.create({name: USER_ROLES.ADMIN});
    }
    const userRepository = app.getRepository('user');
    const adminUser = await userRepository.findOne({where: {username}});
    if (!adminUser) {
      await userRepository.create({
        username,
        password: await hashUserPassword(password),
        roleIds: [adminRole.id],
      });
      return;
    }
    const roleIds = Array.isArray(adminUser.roleIds) ? adminUser.roleIds : [];
    if (!roleIds.includes(adminRole.id)) {
      await userRepository.patchById(adminUser.id, {
        roleIds: [...roleIds, adminRole.id],
      });
    }
  });
};
