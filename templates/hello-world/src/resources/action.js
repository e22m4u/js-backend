import {DataType} from '@e22m4u/js-backend';

export default app => {
  app.defineResource({
    path: '/action',
    operations: {
      hello: {
        method: 'GET',
        path: '/',
        description: 'Returns a greeting',
        returns: {
          message: {
            type: DataType.STRING,
          },
        },
        handler: () => ({
          message: 'Hello world!',
        }),
      },
    },
  });
};
