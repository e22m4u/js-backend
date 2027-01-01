import {DataType, RelationType} from '@e22m4u/js-backend';

export default app => {
  app.defineModel({
    name: 'user',
    datasource: 'db',
    properties: {
      username: {
        type: DataType.STRING,
        required: true,
        unique: true,
      },
      password: {
        type: DataType.STRING,
        required: true,
      },
      roleIds: {
        type: DataType.ARRAY,
        itemType: DataType.NUMBER,
      },
    },
    relations: {
      roles: {
        type: RelationType.REFERENCES_MANY,
        model: 'role',
        foreignKey: 'roleIds',
      },
    },
    hidden: ['password'],
  });
};
