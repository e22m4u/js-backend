import {DataType, RelationType} from '@e22m4u/js-backend';

export default (app, dbs) => {
  app.defineModel({
    name: 'user',
    datasource: 'db',
    properties: {
      username: {
        type: DataType.STRING,
        required: true,
        unique: true,
      },
    },
    relations: {
      roles: {
        type: RelationType.REFERENCES_MANY,
        model: 'role',
        foreignKey: 'roleIds',
      },
    },
  });
};
