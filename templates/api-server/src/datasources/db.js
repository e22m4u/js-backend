
export default (app, dbs) => {
  dbs.defineDatasource({
    name: 'db',
    adapter: 'memory',
  });
};
