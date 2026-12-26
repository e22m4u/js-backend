import {DataType} from '@e22m4u/js-backend';

export default app => {
  app.defineResource({
    model: 'user',
    expose: [
      'find',
      'findById',
      'count',
      'create',
      'patchById',
      'replaceById',
      'deleteById',
      'activate',
    ],
    operations: {
      activate: {
        method: 'POST',
        path: '/:id/activate',
        description: 'Activates a user',
        params: {id: DataType.NUMBER},
        returns: 'user',
        handler: async ctx => {
          return app
            .getRepository('user')
            .patchById(ctx.params.id, {active: true});
        },
      },
    },
  });
};
