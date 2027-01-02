import getSwaggerUiPath from 'swagger-ui-dist/absolute-path.js';

export default app => {
  app.defineStaticRoute({
    urlPath: '/docs',
    fsPath: 'swagger/index.html',
  });

  app.defineStaticRoute({
    urlPath: '/docs/assets',
    fsPath: getSwaggerUiPath(),
  });
};
