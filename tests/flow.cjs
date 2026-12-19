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
const {operate}=require('../public/rules.js');
const {auditPDF}=require('../public/audit.js');
const admin=(s,k,v)=>operate(s,'admin',k,v);
test('Três falhas, bloqueio e recuperação supervisionada',()=>{
 let s=initial();
 for(let i=0;i<3;i++)s=admin(s,'fail');
 assert.equal(s.locked,true);
 assert.throws(()=>admin(s,'login'));
 assert.equal(s.alerts[0].severity,'Crítica');
 s=admin(s,'take',3);
 assert.throws(()=>admin(s,'resolve',3));
 assert.throws(()=>admin(s,'unlock',false));
 s=admin(s,'unlock',true);
 assert.equal(admin(s,'resolve',3).alerts[0].status,'Resolvido');
});
test('Código de uso único, gestão de sessão e encerramento de incidente',()=>{
 let s=admin(initial(),'login');
 const code=s.code;
 s=admin(s,'verify',code);
 assert.throws(()=>admin(s,'verify',code));
 assert.equal(s.alerts[0].kind,'parallel');
 s=admin(s,'take',2);
 assert.throws(()=>admin(s,'resolve',2));
 s=admin(s,'close',2);
 assert.equal(admin(s,'resolve',2).alerts[0].status,'Resolvido');
 assert.throws(()=>admin(s,'close',2));
});
test('Permissão, catraca e estorno geram incidentes',()=>{
 let s=admin(initial(),'permission');
 s=operate(s,'staff','renew',8000);
 assert.equal(s.paid,false);
 assert.equal(s.alerts[0].kind,'denied');
 s=operate(s,'staff','gate');
 assert.equal(s.alerts[0].kind,'gate');
 s=admin(s,'renew',8000);
 s=admin(s,'refund','Cancelamento');
 assert.equal(s.alerts[0].kind,'refund');
 assert.equal(s.ledger.reduce((a,b)=>a+b),0);
});
test('Desafio preserva o recorde e separa os perfis',()=>{
 let s=operate(initial(),'student','join');
 assert.equal(operate(s,'student','score',45).challenge,1);
 s=operate(s,'teacher','score',34);
 assert.throws(()=>operate(s,'teacher','score',30));
 assert.equal(s.challenge,35);
 assert.equal(operate(s,'student','club','Diamond').club,'Diamond');
});
test('Auditoria tem várias páginas e omite códigos',()=>{
 let s=initial();
 for(let i=0;i<13;i++)s=admin(s,'login');
 const pdf=Buffer.from(auditPDF(s)).toString('latin1');
 assert.match(pdf,/\/Count 2/);
 assert.ok(!pdf.includes(s.code));
});
test('Giro, dado, comprovante e uso único',()=>{
 let s=operate(initial(),'student','spin','friend');
 assert.throws(()=>operate(s,'student','spin'));
 s=operate(s,'student','dice');
 assert.throws(()=>operate(s,'student','dice'));
 s=operate(s,'student','voucher');
 const code=s.reward.code;
 assert.equal(operate(s,'student','voucher').reward.code,code);
 s=operate(s,'staff','redeem',code);
 assert.ok(s.reward.used);
 assert.match(operate(s,'staff','redeem',code).events[0].note,/já utilizado/);
});
test('Transferência do título, empate e histórico',()=>{
 let s=operate(initial(),'teacher','mark',{index:0,score:36});
 s=operate(s,'student','equip','Rei / Rainha do Supino');
 s=operate(s,'teacher','mark',{index:2,score:36});
 assert.equal(s.boards[0].leader,0);
 s=operate(s,'teacher','mark',{index:2,score:37});
 assert.equal(s.boards[0].leader,2);
 assert.equal(s.boards[0].champions.length,2);
 assert.equal(s.equipped,'Semente Semear');
});
test('Publicação de pódio e interação entre perfis',()=>{
 let s=operate(waiting,'teacher','approve');
 s=operate(s,'teacher','finishMonth');
 assert.equal(s.medals[0][0],'Rafa');
 s=operate(s,'student','comment',{index:0,text:'Obrigado!'});
 assert.equal(s.feed[0].comments.length,1);
 assert.throws(()=>operate(s,'teacher','finishMonth'));
});

test('Personalização semanal e rotação de quatro categorias independentes',()=>{
 let s=operate(initial(),'teacher','weeklyTitle','Força total');
 assert.equal(s.weeklyTitle,'Força total');
 assert.equal(s.boards.length,4);
 s=operate(s,'teacher','mark',{board:2,index:0,score:40});
 assert.equal(s.boards[0].leader,1);
 const next=operate(s,'teacher','rotate');
 assert.equal(next.history[0].boards[2].leader,0);
 assert.equal(next.weeklyTitle,s.weeklyTitle);
 assert.equal(next.boards.length,4);
 assert.notEqual(next.boards[0].name,s.boards[0].name);
});
test('Semear Security reconhece o aparelho e preserva o histórico de login',()=>{
  const first=admin(initial(),'adminLogin','phone');
  assert.equal(first.alerts[0].kind,'unfamiliar');
  assert.throws(()=>admin(admin(first,'take',1),'resolve',1));
  const trusted=admin(first,'recognize',2);
  const next=admin(trusted,'adminLogin','phone');
  assert.equal(next.alerts.length,1);
  assert.equal(next.alerts[0].status,'Resolvido');
  assert.equal(next.accessHistory.length,2);
  assert.equal(next.accessHistory[0].alert,null);
});
test('Sessão desconhecida é encerrada e gera novo alerta no próximo login',()=>{
  const s=admin(initial(),'adminLogin','tablet');
  const denied=operate(s,'staff','recognize',2);
  assert.equal(denied.trusted.length,1);
  const closed=admin(s,'close',2);
  assert.ok(closed.devices[0].end);
  assert.throws(()=>admin(closed,'recognize',2));
  assert.equal(admin(closed,'adminLogin','tablet').alerts.length,2);
});
