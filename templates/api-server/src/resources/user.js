export default app => {
  app.defineResource({
    model: 'user',
    path: '/api/users',
  });
};
