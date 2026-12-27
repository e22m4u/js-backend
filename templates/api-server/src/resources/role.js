
export default (app, dbs) => {
  app.defineResource({
    model: 'role',
    path: '/api/roles',
  });
};
