'use strict';
const initial = () => ({
  ...securitySeed(),paid:false, pass:false, entered:false, checks:[false,false,false],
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
  const log = (note,kind) => record(s,role,note,kind);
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
      log('Rafa · Estorno por '+value.toLowerCase(),'refund');
      break;
    case 'gate':
      s.entered=s.paid;
      log(s.paid?'Rafa · Entrada liberada':'Rafa · Entrada negada por vencimento',s.paid?null:'gate');
      break;
    case 'checkin':
      requireRule(!s.pass,'Já há um check-in disponível.');
      s.pass=true;
      log('Dani · Check-in validado');
      break;
    case 'passGate':
      log(s.pass?'Dani · Entrada liberada e check-in consumido':'Dani · Sem check-in válido',s.pass?null:'gate');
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
const incidents = {
  fail:['Média','Falha no login','Confira o dispositivo e valide a identidade.'],
  lock:['Crítica','Conta bloqueada','Confirme a identidade e desbloqueie a conta.'],
  parallel:['Alta','Sessões simultâneas','Confira os dispositivos e encerre a sessão extra.'],
  refund:['Alta','Estorno no dia da renovação','Compare o motivo do estorno com o lançamento no caixa.'],
  denied:['Média','Operação sem permissão','Confira o perfil e as permissões da recepção.'],
  gate:['Média','Acesso físico negado','Verifique a mensalidade ou o check-in antes de liberar.'],
  grant:['Alta','Permissão de renovação alterada','Confirme o escopo de trabalho da recepção.']
};
function securitySeed(){
  return {alerts:[],fails:0,locked:false,code:null,devices:[{id:1,name:'Terminal da recepção',start:'13:45:00',end:null}],
    renewal:true,challenge:0,club:'Silver',visit:false};
}
function record(s,role,note,kind,at=new Date().toLocaleTimeString('pt-BR',{timeZone:'America/Recife'})){
  const id=s.events.length+1;
  s.events.unshift({id,role,note,at});
  if(kind){
    const [severity,title,guide]=incidents[kind];
    s.alerts.unshift({id,kind,title,severity,guide,note,at,status:'Aberto'});
  }
}
function operate(previous,role,key,value){
  const s=structuredClone(previous);
  const check=(condition,msg)=>{if(!condition)throw Error(msg)};
  const log=(note,kind)=>record(s,role,note,kind);
  const deny=()=>{log('Ação bloqueada para este perfil · '+key,'denied');return s};
  check(Object.hasOwn(permissions,role),'Perfil inválido.');
  if(permissions[role].includes(key)){
    if(role==='staff' && key==='renew' && !s.renewal)return deny();
    const next=transition(s,role,key,value);
    if(key==='gate'){
      next.visit=next.entered;
      if(next.entered && !s.visit)record(next,role,'Biometria fictícia · giro confirmado');
    }
    return next;
  }
  if(key==='join'){
    if(role!=='student')return deny();
    check(!s.challenge,'Você já entrou no desafio.');
    s.challenge=1;log('Rafa entrou no desafio de 1 minuto');return s;
  }
  if(key==='score'){
    if(role!=='teacher')return deny();
    check(s.challenge>0 && Number.isInteger(value) && value>=1 && value<=120,'Informe de 1 a 120 repetições após a inscrição.');
    check(value+1>s.challenge,'A maior marca já está registrada.');
    s.challenge=value+1;log('Desafio validado · '+value+' repetições');return s;
  }
  if(key==='club'){
    if(role!=='student')return deny();
    check(['Silver','Gold','Diamond'].includes(value),'Categoria inválida.');
    s.club=value;log('Prévia do Semear Club · '+value);return s;
  }
  if(role!=='admin')return deny();
  switch(key){
    case 'permission':
      s.renewal=!s.renewal;
      log('Recepção · renovação '+(s.renewal?'permitida':'suspensa'),'grant');break;
    case 'fail':
    case 'login':
    case 'verify':
      check(!s.locked,'Conta de teste bloqueada. Valide a identidade para desbloquear.');
      if(key==='login'){
        s.code=String(Math.floor(100000+Math.random()*900000));
        log('Primeiro fator aceito · código didático emitido');break;
      }
      if(key==='verify'){
        check(s.code,'Inicie o login fictício.');
        if(value===s.code){
          s.code=null;s.fails=0;
          const id=s.devices.length+1;
          log('Login com dois fatores · celular '+id,s.devices.some(d=>!d.end)?'parallel':null);
          s.devices.unshift({id,name:'Celular de teste '+id,start:s.events[0].at,end:null});break;
        }
      }
      if(key==='fail')s.code=null;
      s.locked=++s.fails>=3;
      if(s.locked)s.code=null;
      log((key==='fail'?'Senha fictícia incorreta':'Código incorreto')+' · '+s.fails+'/3',s.locked?'lock':'fail');
      break;
    case 'unlock':
      check(s.locked && value===true,'Confirme a identidade fictícia.');
      s.fails=0;s.locked=false;log('Identidade confirmada · acesso restaurado');break;
    case 'close':{
      const device=s.devices.find(d=>d.id===value);
      check(device&&!device.end,'Sessão indisponível.');
      log('Sessão encerrada · '+device.name);device.end=s.events[0].at;break;
    }
    case 'take':
    case 'resolve':{
      const incident=s.alerts.find(a=>a.id===value);
      check(incident && incident.status===(key==='take'?'Aberto':'Em análise'),'Etapa inválida.');
      if(key==='resolve'){
        check(incident.kind!=='lock'||!s.locked,'Desbloqueie a conta na aba Sessões.');
        check(incident.kind!=='parallel'||s.devices.filter(d=>!d.end).length<=1,'Encerre as sessões extras na aba Sessões.');
      }
      incident.status=key==='take'?'Em análise':'Resolvido';
      log('Incidente #'+value+' · '+incident.status+' pela gestão');
      incident.updated=s.events[0].at;
      break;
    }
    default: throw Error('Ação indisponível.');
  }
  return s;
}
if(typeof module!=='undefined') module.exports={initial,transition,operate};
