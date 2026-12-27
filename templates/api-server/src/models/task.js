import {DataType} from '@e22m4u/js-backend';

export default app => {
  app.defineModel({
    name: 'task',
    datasource: 'db',
    properties: {
      title: {
        type: DataType.STRING,
        required: true,
        unique: true,
      },
      completed: {
        type: DataType.BOOLEAN,
        default: false,
      },
      createdAt: {
        type: DataType.STRING,
        default: () => new Date().toISOString(),
      },
    },
    readOnly: ['createdAt'],
  });
};
