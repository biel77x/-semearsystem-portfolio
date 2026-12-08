import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeServer} from '../lab/server.mjs';
import {once} from 'node:events';
const gym=false;
test('loopback session, scope, origin and logout',async()=>{
 const server=makeServer();server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 const login=async(role)=>{const r=await fetch(base+'/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role})});assert.equal(r.status,200);return (await r.json()).token;};
 try{
  assert.equal((await fetch(base+'/api/students')).status,401);
  assert.equal((await fetch(base+'/api/students',{headers:{'X-Role':'admin'}})).status,401);
  assert.equal((await fetch(base+'/session',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://example.invalid'},body:JSON.stringify({role:'admin'})})).status,403);
  const token=await login(gym?'student-a':'staff'),headers={Authorization:'Bearer '+token,'X-Role':'admin'};
  const r=await fetch(base+'/api/students',{headers});assert.equal(r.status,200);const result=await r.json();
  if(gym){assert.equal(result.length,1);assert.equal((await fetch(base+'/api/team',{headers})).status,403);assert.equal((await fetch(base+'/api/workout/00000000-0000-4000-8000-000000000003',{headers})).status,403);}
  else{assert.equal(result.receipts,undefined);assert.equal((await fetch(base+'/api/finance',{headers})).status,403);}
  assert.equal((await fetch(base+'/session',{method:'DELETE',headers})).status,200);
  assert.equal((await fetch(base+'/api/students',{headers})).status,401);
 }finally{server.close();await once(server,'close');}
});
