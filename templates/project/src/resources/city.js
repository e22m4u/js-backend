export default app => {
  app.defineResource({
    model: 'city',
    expose: ['find', 'findById', 'count', 'create'],
  });
};
