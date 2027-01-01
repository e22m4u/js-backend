/**
 * Extract a Bearer token from the request headers.
 *
 * @param {object} ctx
 * @returns {string|undefined}
 */
export function getBearerToken(ctx) {
  const header = ctx.headers?.authorization;
  if (typeof header !== 'string') {
    return undefined;
  }
  const [scheme, ...rest] = header.trim().split(/\s+/);
  if (!scheme || scheme.toLowerCase() !== 'bearer' || rest.length !== 1) {
    return undefined;
  }
  return rest[0];
}
