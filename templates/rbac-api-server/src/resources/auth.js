import {DataType} from '@e22m4u/js-backend';
import {requireAuth} from '../hooks/require-auth.js';
import {createHttpError} from '../utils/create-http-error.js';
import {issueAccessToken} from '../use-cases/access-token/issue-access-token.js';
import {revokeAccessToken} from '../use-cases/access-token/revoke-access-token.js';
import {verifyUserPassword} from '../use-cases/user-password/verify-user-password.js';

export default app => {
  app.defineResource({
    path: '/auth',
    operations: {
      login: {
        method: 'POST',
        path: '/login',
        openApi: {
          description: 'Authenticates a user and issues an access token.',
        },
        body: {
          username: {type: DataType.STRING, required: true},
          password: {type: DataType.STRING, required: true},
        },
        returns: {
          accessToken: {type: DataType.STRING, required: true},
          user: {type: DataType.OBJECT, model: 'user'},
        },
        handler: async ctx => {
          const {username, password} = ctx.body;
          const user = await app
            .getRepository('user')
            .findOne({where: {username}, include: 'roles'});
          if (!user || !(await verifyUserPassword(password, user.password))) {
            throw createHttpError(401, 'Invalid username or password.');
          }
          const accessToken = await issueAccessToken(app, user.id);
          return {accessToken, user};
        },
      },
      me: {
        method: 'GET',
        path: '/me',
        openApi: {description: 'Returns the currently authenticated user.'},
        returns: 'user',
        preHandler: requireAuth,
        handler: ctx => ctx.state.user,
      },
      logout: {
        method: 'POST',
        path: '/logout',
        openApi: {description: 'Revokes the current access token.'},
        status: 204,
        preHandler: requireAuth,
        handler: async ctx => {
          await revokeAccessToken(app, ctx.state.accessToken.id);
        },
      },
    },
  });
};
