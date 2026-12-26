import {DataType, RelationType} from '@e22m4u/js-backend';

export default app => {
  app.defineModel({
    name: 'user',
    datasource: 'db',
    properties: {
      name: {type: DataType.STRING, required: true},
      email: {type: DataType.STRING, required: true},
      password: {type: DataType.STRING, required: true},
      active: {type: DataType.BOOLEAN, default: true},
      cityId: DataType.NUMBER,
      createdAt: {
        type: DataType.STRING,
        default: () => new Date().toISOString(),
      },
    },
    relations: {
      city: {
        type: RelationType.BELONGS_TO,
        model: 'city',
        foreignKey: 'cityId',
      },
    },
    hidden: ['password'],
    readOnly: ['createdAt'],
  });
};
