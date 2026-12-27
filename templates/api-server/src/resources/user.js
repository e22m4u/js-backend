
export default (app, dbs) => {
  app.defineResource({
    model: 'user',
    path: '/api/users',
  });
};
