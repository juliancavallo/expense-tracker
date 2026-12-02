import test from 'node:test';
import assert from 'node:assert/strict';
import { storageAdapter } from '../js/storage.js';
test('el almacenamiento bloqueado o corrupto no rompe la aplicación', () => {
  const blocked = storageAdapter({getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}});
  assert.equal(blocked.get('selection'),null); assert.equal(blocked.set('x',{}),false);
  const corrupt = storageAdapter({getItem:()=>'{invalid'});
  assert.deepEqual(corrupt.get('draft',{}),{});
});
