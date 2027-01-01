import {Service} from '@e22m4u/js-service';
import type {Application} from './application.js';

/**
 * Application hook type.
 */
export declare const ApplicationHookType: {
  AFTER_BUILD: 'afterBuild';
};

/**
 * Application hook type.
 */
export type ApplicationHookType =
  (typeof ApplicationHookType)[keyof typeof ApplicationHookType];

/**
 * Application hook types.
 */
export declare const APPLICATION_HOOK_TYPES: ApplicationHookType[];

/**
 * Application hook.
 */
export type ApplicationHook = (app: Application) => unknown;

/**
 * Application hook registry.
 */
export declare class ApplicationHookRegistry extends Service {
  addHook(type: ApplicationHookType, hook: ApplicationHook): this;
  hasHook(type: ApplicationHookType, hook: ApplicationHook): boolean;
  getHooks(type: ApplicationHookType): ApplicationHook[];
  invokeHooks(type: ApplicationHookType, ...args: unknown[]): Promise<void>;
}
