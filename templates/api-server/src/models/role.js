import {DataType} from '@e22m4u/js-backend';

export default (app, dbs) => {
  app.defineModel({
    name: 'role',
    datasource: 'db',
    properties: {
      name: {
        type: DataType.STRING,
        required: true,
        unique: true,
      },
    },
  });
};
