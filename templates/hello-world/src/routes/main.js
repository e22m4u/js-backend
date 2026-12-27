
export default app => {
  app.defineRoute({
    method: 'GET',
    path: '/',
    handler: () => 'Hello World!',
  });
};
