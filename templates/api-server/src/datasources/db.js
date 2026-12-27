
export default app => {
  app.defineDatasource({
    name: 'db',
    adapter: 'memory',
  });
};
