/**
 * NotFoundError.
 */
export declare class NotFoundError extends Error {
  /**
   * Status code.
   */
  statusCode: 404;

  /**
   * Constructor.
   */
  constructor(message?: string);
}
