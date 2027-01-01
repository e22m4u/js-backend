import {Service} from '@e22m4u/js-service';
import {InvalidArgumentError} from '@e22m4u/js-repository';

/**
 * Application hook type.
 *
 * @type {{AFTER_BUILD: 'afterBuild'}}
 */
export const ApplicationHookType = {
  AFTER_BUILD: 'afterBuild',
};

/**
 * Application hook types.
 *
 * @type {string[]}
 */
export const APPLICATION_HOOK_TYPES = Object.values(ApplicationHookType);

/**
 * Application hook registry.
 */
export class ApplicationHookRegistry extends Service {
  /**
   * Hooks.
   *
   * @type {Map<string, Function[]>}
   * @private
   */
  _hooks = new Map();

  /**
   * Add hook.
   *
   * @param {string} type
   * @param {Function} hook
   * @returns {this}
   */
  addHook(type, hook) {
    this._assertSupportedType(type);
    if (!hook || typeof hook !== 'function') {
      throw new InvalidArgumentError(
        'Application hook %v must be a Function, but %v was given.',
        type,
        hook,
      );
    }
    const hooks = this._hooks.get(type) || [];
    hooks.push(hook);
    this._hooks.set(type, hooks);
    return this;
  }

  /**
   * Has hook.
   *
   * @param {string} type
   * @param {Function} hook
   * @returns {boolean}
   */
  hasHook(type, hook) {
    this._assertSupportedType(type);
    if (!hook || typeof hook !== 'function') {
      throw new InvalidArgumentError(
        'Application hook %v must be a Function, but %v was given.',
        type,
        hook,
      );
    }
    const hooks = this._hooks.get(type) || [];
    return hooks.indexOf(hook) > -1;
  }

  /**
   * Get hooks.
   *
   * @param {string} type
   * @returns {Function[]}
   */
  getHooks(type) {
    this._assertSupportedType(type);
    return this._hooks.get(type) || [];
  }

  /**
   * Invoke hooks sequentially.
   *
   * @param {string} type
   * @param {...*} args
   * @returns {Promise<void>}
   */
  async invokeHooks(type, ...args) {
    const hooks = this.getHooks(type).slice();
    for (const hook of hooks) {
      await hook(...args);
    }
  }

  /**
   * Assert that the hook type is supported.
   *
   * @param {*} type
   * @private
   */
  _assertSupportedType(type) {
    if (!type || typeof type !== 'string') {
      throw new InvalidArgumentError(
        'Hook type is required, but %v was given.',
        type,
      );
    }
    if (!APPLICATION_HOOK_TYPES.includes(type)) {
      throw new InvalidArgumentError('Hook type %v is not supported.', type);
    }
  }
}
