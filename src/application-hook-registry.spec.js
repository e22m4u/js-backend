import {expect} from 'chai';
import {InvalidArgumentError} from '@e22m4u/js-repository';

import {
  ApplicationHookRegistry,
  ApplicationHookType,
} from './application-hook-registry.js';

describe('ApplicationHookRegistry', function () {
  it('should add and get hooks', function () {
    const registry = new ApplicationHookRegistry();
    const hook = () => {};
    expect(registry.addHook(ApplicationHookType.AFTER_BUILD, hook)).to.equal(
      registry,
    );
    expect(registry.getHooks(ApplicationHookType.AFTER_BUILD)).to.eql([hook]);
    expect(registry.hasHook(ApplicationHookType.AFTER_BUILD, hook)).to.be.true;
  });

  it('should validate the hook type and hook function', function () {
    const registry = new ApplicationHookRegistry();
    expect(() => registry.addHook(undefined, () => {})).to.throw(
      InvalidArgumentError,
      'Hook type is required',
    );
    expect(() => registry.addHook('unknown', () => {})).to.throw(
      InvalidArgumentError,
      'Hook type "unknown" is not supported.',
    );
    expect(() =>
      registry.addHook(ApplicationHookType.AFTER_BUILD, 'hook'),
    ).to.throw(InvalidArgumentError);
    expect(() =>
      registry.getHooks(ApplicationHookType.AFTER_BUILD),
    ).to.not.throw();
    expect(() =>
      registry.hasHook(ApplicationHookType.AFTER_BUILD, null),
    ).to.throw(InvalidArgumentError);
  });

  it('should invoke hooks sequentially and await them', async function () {
    const registry = new ApplicationHookRegistry();
    const calls = [];
    const app = {name: 'app'};
    registry.addHook(ApplicationHookType.AFTER_BUILD, async value => {
      expect(value).to.equal(app);
      calls.push('first');
      await Promise.resolve();
      calls.push('first:end');
    });
    registry.addHook(ApplicationHookType.AFTER_BUILD, value => {
      expect(value).to.equal(app);
      calls.push('second');
    });
    await registry.invokeHooks(ApplicationHookType.AFTER_BUILD, app);
    expect(calls).to.eql(['first', 'first:end', 'second']);
  });

  it('should stop invoking hooks on the first error', async function () {
    const registry = new ApplicationHookRegistry();
    const calls = [];
    registry.addHook(ApplicationHookType.AFTER_BUILD, () => {
      calls.push('first');
    });
    registry.addHook(ApplicationHookType.AFTER_BUILD, async () => {
      calls.push('second');
      throw new Error('hook boom');
    });
    registry.addHook(ApplicationHookType.AFTER_BUILD, () => {
      calls.push('third');
    });
    await expect(
      registry.invokeHooks(ApplicationHookType.AFTER_BUILD, {}),
    ).to.be.rejectedWith('hook boom');
    expect(calls).to.eql(['first', 'second']);
  });
});
