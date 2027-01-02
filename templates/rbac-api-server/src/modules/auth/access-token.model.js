import {DataType, RelationType} from '@e22m4u/js-backend';

export default app => {
  app.defineModel({
    name: 'accessToken',
    datasource: 'db',
    properties: {
      tokenHash: {
        type: DataType.STRING,
        required: true,
        unique: true,
      },
      userId: {
        type: DataType.NUMBER,
        required: true,
      },
      createdAt: {
        type: DataType.STRING,
        default: () => new Date().toISOString(),
      },
      expiresAt: {
        type: DataType.NUMBER,
        required: true,
      },
    },
    relations: {
      user: {
        type: RelationType.BELONGS_TO,
        model: 'user',
        foreignKey: 'userId',
      },
    },
    hidden: ['tokenHash'],
  });
};
