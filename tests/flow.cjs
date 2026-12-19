const {test}=require('node:test');
const assert=require('node:assert/strict');
const {initial,transition:go}=require('../public/rules.js');
const paid=go(initial(),'staff','renew',8000);
const visit=go(paid,'staff','gate');
const complete=[0,1,2].reduce((s,i)=>go(s,'student','exercise',i),visit);
const waiting=go(complete,'student','submit');
test('Vencimento, confirmação e duplicidade',()=>{
 assert.equal(go(initial(),'staff','gate').entered,false);
 assert.throws(()=>go(initial(),'staff','renew',0));
 assert.throws(()=>go(paid,'staff','renew',8000));
 assert.equal(visit.entered,true);
});
test('Estorno exige motivo, preserva histórico e retira acesso',()=>{
 assert.throws(()=>go(visit,'staff','refund','Duplicidade'));
 assert.throws(()=>go(visit,'admin','refund',''));
 const s=go(visit,'admin','refund','Cancelamento');
 assert.deepEqual(s.ledger,[8000,-8000]);
 assert.equal(s.entered,false);
 assert.throws(()=>go(s,'student','exercise',0));
 assert.equal(visit.entered,true);
});
test('Pass vale para um único giro',()=>{
 const s=go(go(initial(),'staff','checkin'),'staff','passGate');
 assert.equal(s.pass,false);
 assert.match(go(s,'staff','passGate').events[0].note,/Sem check-in/);
});
test('Perfis e conclusão obrigatória',()=>{
 assert.throws(()=>go(visit,'student','submit'));
 assert.throws(()=>go(waiting,'student','approve'));
 assert.throws(()=>go(initial(),'teacher','renew',8000));
 assert.throws(()=>go(initial(),'unknown','gate'));
});
test('Correção, reenvio, XP e publicação única',()=>{
 const back=go(waiting,'teacher','return',1);
 assert.deepEqual(back.checks,[true,false,true]);
 const sent=go(go(back,'student','exercise',1),'student','submit');
 const done=go(sent,'teacher','approve');
 assert.equal(done.xp,230);
 assert.throws(()=>go(done,'teacher','approve'));
 assert.throws(()=>go(go(done,'student','share'),'student','share'));
});
