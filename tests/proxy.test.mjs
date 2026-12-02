import test from 'node:test';
import assert from 'node:assert/strict';
import proxy from '../server/index.js';
test('el puente conserva origen, cookies y Set-Cookie entre Workers', async () => {
  const request = new Request('https://gastos.example/api/session', { headers: { cookie: '__Host-gastos=example' } });
  const env = {
    API: { fetch: async forwarded => {
      assert.strictEqual(forwarded, request);
      return new Response('{}', { headers: { 'Set-Cookie': '__Host-gastos=new; Path=/; Secure; HttpOnly' } });
    } },
    ASSETS: { fetch: async () => new Response('asset') },
  };
  assert.match((await proxy.fetch(request, env)).headers.get('set-cookie'), /HttpOnly/);
  assert.equal(await (await proxy.fetch(new Request('https://gastos.example/styles.css'), env)).text(), 'asset');
});
