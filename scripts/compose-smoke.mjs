// Disposable CI stack only. Never target a real deployment.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const base = 'http://127.0.0.1:3000';
const fixture = process.env.RUNNER_TEMP + '/windops-smoke-id';
assert.ok(process.env.CI === 'true' && process.env.RUNNER_TEMP, 'CI-only test');
async function call(path, status, method = 'GET', body) {
  const res = await fetch(base + path, { method, signal: AbortSignal.timeout(10000),
    ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  assert.equal(res.status, status, method + ' ' + path);
  return res.json();
}
assert.deepEqual(await call('/health', 200), {status:'ok', service:'windops-api'});
if (process.argv.includes('--verify-persistence')) {
  const id = fs.readFileSync(fixture, 'utf8');
  assert.equal((await call('/turbines/' + id, 200)).status, 'MAINTENANCE');
  assert.ok((await call('/turbines/' + id + '/maintenance', 200)).some(x => x.notes === 'CI inspection'));
} else {
  const turbine = await call('/turbines', 201, 'POST', { name:'CI-T01', location:'Test site', capacityKw:2500 });
  assert.match(turbine.id, /^[a-f0-9-]{36}$/);
  assert.equal(turbine.status,'ACTIVE');
  assert.ok((await call('/turbines',200)).some(x=>x.id===turbine.id));
  await call('/turbines',400,'POST',{name:'bad',location:'Test site',capacityKw:-1,unexpected:true});
  await call('/turbines/not-a-uuid',400);
  await call('/turbines/00000000-0000-4000-8000-000000000001',404);
  assert.equal((await call('/turbines/'+turbine.id+'/status',200,'PATCH',{status:'MAINTENANCE'})).status,'MAINTENANCE');
  await call('/turbines/'+turbine.id+'/maintenance',201,'POST',{notes:'CI inspection'});
  assert.ok((await call('/turbines/'+turbine.id+'/maintenance',200)).some(x=>x.notes==='CI inspection'));
  fs.writeFileSync(fixture,turbine.id,{mode:0o600});
}
console.log('WindOps Compose smoke checks passed.');
