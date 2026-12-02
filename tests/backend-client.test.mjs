import test from 'node:test';
import assert from 'node:assert/strict';
import { BackendConnection, BackendStore } from '../js/backend.js';
test('un reintento envía el mismo ID y 401 conserva el gasto pendiente', async () => {
  const original = globalThis.fetch;
  const connection = new BackendConnection(); connection.authorized = true;
  const store = new BackendStore(connection);
  const pending = { sheetId: 'fixed', movement: { id: 'stable', amount: 12500.5 } };
  const before = structuredClone(pending); const sent = [];
  try {
    globalThis.fetch = async (url, options) => {
      assert.equal(url, '/api/movements'); assert.equal(options.credentials, 'same-origin');
      sent.push(JSON.parse(options.body));
      return sent.length === 1 ? Response.json({ error: 'Iniciá sesión' }, { status: 401 }) : Response.json({ alreadySaved: true });
    };
    await assert.rejects(store.saveMovement(pending), /Iniciá sesión/);
    assert.equal(connection.authorized, false); assert.deepEqual(pending, before);
    assert.deepEqual(await store.saveMovement(pending), { alreadySaved: true });
    assert.deepEqual(sent[0], sent[1]);
  } finally { globalThis.fetch = original; }
});
