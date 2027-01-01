import {expect} from 'chai';
import {InvalidArgumentError} from '@e22m4u/js-repository';

import {
  ModelMetaRegistry,
  normalizePropertyList,
} from './model-meta-registry.js';

describe('ModelMetaRegistry', function () {
  describe('normalizePropertyList', function () {
    it('should return an empty array when the value is undefined', function () {
      expect(normalizePropertyList('user', 'hidden', undefined)).to.eql([]);
    });

    it('should normalize valid arrays', function () {
      expect(
        normalizePropertyList('user', 'hidden', ['password', 'token']),
      ).to.eql(['password', 'token']);
    });

    it('should validate the list shape', function () {
      const throwable = value => () =>
        normalizePropertyList('user', 'hidden', value);
      expect(throwable('password')).to.throw(InvalidArgumentError);
      expect(throwable(null)).to.throw(InvalidArgumentError);
      expect(throwable({})).to.throw(InvalidArgumentError);
    });

    it('should require non-empty string items', function () {
      const throwable = value => () =>
        normalizePropertyList('user', 'hidden', value);
      expect(throwable([''])).to.throw(InvalidArgumentError);
      expect(throwable([10])).to.throw(InvalidArgumentError);
      expect(throwable([null])).to.throw(InvalidArgumentError);
    });

    it('should reject duplicate property names', function () {
      expect(() =>
        normalizePropertyList('user', 'hidden', ['a', 'a']),
      ).to.throw(InvalidArgumentError);
    });
  });

  describe('set and get', function () {
    it('should return empty meta for an unknown model', function () {
      const registry = new ModelMetaRegistry();
      expect(registry.get('unknown')).to.eql({hidden: [], readOnly: []});
      expect(registry.has('unknown')).to.be.false;
    });

    it('should snapshot arrays on set', function () {
      const registry = new ModelMetaRegistry();
      const hidden = ['password'];
      registry.set('user', {hidden, readOnly: ['createdAt']});
      hidden.push('token');
      expect(registry.get('user')).to.eql({
        hidden: ['password'],
        readOnly: ['createdAt'],
      });
      expect(registry.has('user')).to.be.true;
    });
  });
});
