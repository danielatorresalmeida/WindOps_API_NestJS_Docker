import assert from 'node:assert/strict';
assert.ok(process.env.CI === 'true' && process.env.RUNNER_TEMP, 'CI-only test');
const token = process.env.WINDOPS_DEMO_TOKEN;
assert.match(token, /^[a-f0-9]{64}$/);
const base = 'http://127.0.0.1:8083';
async function call(path, status, { key, method = 'GET', body } = {}) {
  const res = await fetch(base + path, { method, signal: AbortSignal.timeout(10000), headers: {
    ...(key ? { authorization: 'Bearer ' + key } : {}),
    ...(body ? { 'content-type': 'application/json' } : {}),
  }, ...(body ? { body: JSON.stringify(body) } : {}) });
  assert.equal(res.status, status, method + ' ' + path);
  return res.json();
}
await call('/health', 200);
await call('/turbines', 401);
await call('/turbines', 401, {key: '0'.repeat(64)});
await call('/turbines', 401, {method: 'POST', body:{name:'Rejected',location:'Test',capacityKw:1}});
assert.deepEqual(await call('/turbines', 200, {key:token}), []);
const turbine = await call('/turbines', 201, {key:token,method:'POST',body:{name:'Synthetic CI turbine',location:'Test site',capacityKw:2500}});
await call('/turbines/' + turbine.id + '/status', 401, {method:'PATCH',body:{status:'OFFLINE'}});
assert.equal((await call('/turbines/' + turbine.id, 200, {key:token})).status, 'ACTIVE');
console.log('Private demo access checks passed.');
