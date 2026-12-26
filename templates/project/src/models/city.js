import {DataType} from '@e22m4u/js-backend';

export default app => {
  app.defineModel({
    name: 'city',
    datasource: 'db',
    properties: {
      name: {type: DataType.STRING, required: true},
    },
  });
};
