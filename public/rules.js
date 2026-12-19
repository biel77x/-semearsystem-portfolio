'use strict';
const initial = () => ({
  paid:false, pass:false, entered:false, checks:[false,false,false],
  review:'Aguardando treino', feedback:'', xp:180, events:[], ledger:[], shared:false
});
const moves = ['Leg press','Remada baixa','Supino com halteres'];
const permissions = {
  staff:['renew','checkin','passGate','gate'],
  admin:['renew','checkin','passGate','gate','refund'],
  student:['exercise','submit','share'],
  teacher:['approve','return']
};
function transition(previous, role, action, value) {
  const requireRule = (ok, message) => { if (!ok) throw Error(message); };
  requireRule(Object.hasOwn(permissions,role) && permissions[role].includes(action),'Ação sem permissão.');
  const s = structuredClone(previous);
  const log = note => s.events.unshift({role, note, id:s.events.length+1});
  switch (action) {
    case 'renew':
      requireRule(!s.paid && value===8000,'Confira o valor ou a renovação já registrada.');
      s.paid=true;
      s.ledger.push(8000);
      log('Rafa · Mensalidade confirmada');
      break;
    case 'refund':
      requireRule(s.paid && ['Duplicidade','Cancelamento'].includes(value),'Selecione um motivo válido.');
      s.paid=false;
      s.entered=false;
      s.ledger.push(-8000);
      log('Rafa · Estorno por '+value.toLowerCase());
      break;
    case 'gate':
      s.entered=s.paid;
      log(s.paid?'Rafa · Entrada liberada':'Rafa · Entrada negada por vencimento');
      break;
    case 'checkin':
      requireRule(!s.pass,'Já há um check-in disponível.');
      s.pass=true;
      log('Dani · Check-in validado');
      break;
    case 'passGate':
      log(s.pass?'Dani · Entrada liberada e check-in consumido':'Dani · Sem check-in válido');
      s.pass=false;
      break;
    case 'exercise':
    case 'submit':
      requireRule(s.entered && s.paid && !['Em revisão','Aprovado'].includes(s.review),'Treino indisponível.');
      if(action==='exercise'){
        requireRule(Number.isInteger(value) && value>=0 && value<moves.length,'Exercício inválido.');
        s.checks[value]=!s.checks[value];
      } else {
        requireRule(s.checks.every(Boolean),'Conclua todos os exercícios.');
        s.review='Em revisão';
        s.feedback='';
        log('Rafa · Treino enviado');
      }
      break;
    case 'return':
    case 'approve':
      requireRule(s.review==='Em revisão','Sem treino pendente.');
      if(action==='return'){
        requireRule(Number.isInteger(value) && value>=0 && value<moves.length,'Selecione um exercício.');
        s.checks[value]=false;
        s.feedback='Revise o registro de '+moves[value]+'.';
        s.review='Devolvido';
      } else {
        s.review='Aprovado';
        s.xp+=50;
      }
      log('Rafa · '+s.review);
      break;
    case 'share':
      requireRule(s.review==='Aprovado' && !s.shared,'Conquista indisponível.');
      s.shared=true;
      log('Rafa · Conquista compartilhada');
  }
  return s;
}
if(typeof module!=='undefined') module.exports={initial,transition};
