export default (app, router) => {
  router.defineRoute({
    method: 'GET',
    path: '/',
    handler: () => 'Hello World!',
  });
};
