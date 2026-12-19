'use strict';
const initial = () => ({
  ...securitySeed(),...socialSeed(),paid:false, pass:false, entered:false, checks:[false,false,false],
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
  unfamiliar:['Alta','Novo dispositivo','Abra Semear Security para reconhecer o aparelho ou encerrar a sessão.'],
  fail:['Média','Falha no login','Confira o dispositivo e valide a identidade.'],
  lock:['Crítica','Conta bloqueada','Confirme a identidade e desbloqueie a conta.'],
  parallel:['Alta','Sessões simultâneas','Confira os dispositivos e encerre a sessão extra.'],
  refund:['Alta','Estorno no dia da renovação','Compare o motivo do estorno com o lançamento no caixa.'],
  denied:['Média','Operação sem permissão','Confira o perfil e as permissões da recepção.'],
  gate:['Média','Acesso físico negado','Verifique a mensalidade ou o check-in antes de liberar.'],
  grant:['Alta','Permissão de renovação alterada','Confirme o escopo de trabalho da recepção.']
};
function securitySeed(){
  return {trusted:['desktop'],accessHistory:[],alerts:[],fails:0,locked:false,code:null,devices:[{id:1,name:'Terminal da recepção',start:'13:45:00',end:null}],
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
  const next=applyAction(previous,role,key,value);
  publishTitles(previous,next);
  if(key==='share'&&next.shared&&!previous.shared)next.feed.unshift(post('Rafa','Treino A concluído · +50 XP'));
  return next;
}
const securityDevices = {
  desktop: {name:'Computador da gestão', browser:'Chrome · Windows', city:'Igarassu', ip:'192.0.2.10'},
  phone: {name:'iPhone de teste', browser:'Safari · iOS', city:'Recife', ip:'198.51.100.42'},
  tablet: {name:'Tablet de teste', browser:'Chrome · Android', city:'Olinda', ip:'203.0.113.17'}
};
function simulateAdminLogin(s,key){
  const device=securityDevices[key];
  const trusted=s.trusted.includes(key);
  const id=s.devices.length+1;
  record(s,'admin','Login da gestão · '+device.name+(trusted?' · conhecido':' · novo'),trusted?null:'unfamiliar');
  const event=s.events[0];
  const date=new Date().toLocaleDateString('pt-BR',{timeZone:'America/Recife'});
  s.devices.unshift({id,name:device.name,start:event.at,end:null,adminLogin:true});
  s.accessHistory.unshift({id,key,date,at:event.at,alert:trusted?null:event.id});
}
function reviewAccess(s,entry,recognize){
  const session=s.devices.find(d=>d.id===entry.id);
  const incident=s.alerts.find(a=>a.id===entry.alert);
  if(recognize && !s.trusted.includes(entry.key))s.trusted.push(entry.key);
  record(s,'admin',(recognize?'Aparelho reconhecido':'Sessão encerrada')+' · '+session.name+' #'+session.id);
  if(!recognize)session.end=s.events[0].at;
  if(incident && incident.status!=='Resolvido'){
    incident.status='Resolvido';
    incident.updated=s.events[0].at;
    entry.decision=recognize?'Reconhecido':'Acesso encerrado';
    record(s,'admin','Incidente #'+entry.alert+' · '+entry.decision);
  }
}
function applyAction(previous,role,key,value){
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
  if(key==='adminLogin'||key==='recognize'){
    if(role!=='admin')return deny();
    if(key==='adminLogin'){
      check(Object.hasOwn(securityDevices,value),'Aparelho inválido.');
      simulateAdminLogin(s,value);
    }else{
      const entry=s.accessHistory.find(e=>e.id===value);
      check(entry?.alert&&!entry.decision,'Alerta já tratado ou indisponível.');
      reviewAccess(s,entry,true);
    }
    return s;
  }
  if(!['permission','fail','login','verify','unlock','close','take','resolve'].includes(key)){
    return communityAction(s,role,key,value,check,log,deny);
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
          log('Login com dois fatores · celular '+id,s.devices.some(d=>!d.end&&!d.adminLogin)?'parallel':null);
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
      const entry=s.accessHistory.find(e=>e.id===value);
      if(entry){reviewAccess(s,entry,false);break;}
      log('Sessão encerrada · '+device.name);device.end=s.events[0].at;break;
    }
    case 'take':
    case 'resolve':{
      const incident=s.alerts.find(a=>a.id===value);
      check(incident && incident.status===(key==='take'?'Aberto':'Em análise'),'Etapa inválida.');
      if(key==='resolve'){
        check(incident.kind!=='unfamiliar','Revise o acesso no Semear Security.');
        check(incident.kind!=='lock'||!s.locked,'Desbloqueie a conta na aba Sessões.');
        check(incident.kind!=='parallel'||s.devices.filter(d=>!d.end&&!d.adminLogin).length<=1,'Encerre as sessões extras na aba Sessões.');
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
const prizes=['Desconto amigo','Diária grátis','Avaliação física','10% na mensalidade'];
const athletes=['Rafa','Lia','Caio'];
function post(author,text){
  return {author,text,likes:[],comments:[]};
}
const catalog=['Rei / Rainha do Supino','Titã do Leg Day','Asas de Aço','Ombros de Titã','Titã do Terra','Braço de Aço','Quadríceps de Aço','Costas de Titã','Muralha da Semear'];
function contests(period){
  return Array.from({length:4},(_,i)=>({
    name:catalog[(period*4+i)%catalog.length],marks:[0,35,29],leader:1,champions:[]
  }));
}
function socialSeed(){
  return {
    reward:null,period:0,boards:contests(0),weeklyTitle:"Supere seu limite",equipped:'Semente Semear',
    following:['Lia'],feed:[post('Lia','35 repetições na disputa quinzenal! Quem vem comigo?'),
      post('Professor','Registre sua melhor marca até 15 de dezembro.')],
    monthlyClosed:false,medals:[],history:[]
  };
}
function standings(s){
  return [['Rafa',s.xp],['Lia',220],['Caio',195]].sort((a,b)=>b[1]-a[1]);
}
function titles(s){
  const list=['Semente Semear'];
  if(s.review==='Aprovado')list.push('Treino validado');
  if(s.challenge-1>32)list.push(s.weeklyTitle);
  for(const board of s.boards)if(board.leader===0)list.push(board.name);
  if(s.monthlyClosed)list.push('Pódio de dezembro');
  return list;
}
function publishTitles(before,s){
  const owned=titles(s);
  if(!owned.includes(s.equipped))s.equipped=owned[0];
  for(const name of owned){
    if(!titles(before).includes(name))s.feed.unshift(post('Rafa','Conquistei o título “'+name+'”!'));
  }
}
function communityAction(s,role,key,value,check,log,deny){
  const who=role==='teacher'?'Professor':'Rafa';
  if(['redeem','expire'].includes(key)){
    if(!['staff','admin'].includes(role))return deny();
    const r=s.reward;
    check(r?.code,'Aguardando emissão do comprovante.');
    if(key==='expire'){
      check(!r.used && r.expires>Date.now(),'Prêmio indisponível.');
      r.expires=Date.now()-1000;
      log('Validade encerrada em simulação');return s;
    }
    const error=value!==r.code?'Código inválido':r.used?'Código já utilizado':Date.now()>=r.expires?'Prêmio vencido':'';
    if(error)log('Resgate negado · '+error,'denied');
    else{
      r.used=true;
      log('Resgate aprovado · '+r.label);
    }
    return s;
  }
  if(key==='weeklyTitle'){
    if(role!=='teacher')return deny();
    const name=value.trim().replace(/\s+/g,' ');
    check(/^[\p{L}\p{N} .!?-]{3,44}$/u.test(name),'Use de 3 a 44 caracteres, letras e números.');
    check(![...catalog,'Semente Semear','Treino validado','Pódio de dezembro'].some(t=>t.localeCompare(name,'pt-BR',{sensitivity:'base'})===0),'Escolha um título exclusivo do semanal.');
    s.weeklyTitle=name;
    log('Título semanal definido · '+name);return s;
  }
  if(key==='rotate'){
    if(role!=='teacher')return deny();
    s.history.unshift({period:s.period,boards:s.boards});
    s.period++;
    s.boards=contests(s.period);
    log('Quinzena encerrada · quatro títulos em disputa');return s;
  }
  if(key==='mark'||key==='finishMonth'){
    if(role!=='teacher')return deny();
    if(key==='finishMonth'){
      check(!s.monthlyClosed && s.review==='Aprovado','Valide o treino antes de fechar o mês.');
      s.monthlyClosed=true;
      s.medals=standings(s);
      s.feed.unshift(post(who,'Pódio de dezembro · '+s.medals.map(([n],i)=>(i+1)+'º '+n).join(' · ')));
      log('Ranking de dezembro encerrado');return s;
    }
    const board=s.boards[value.board??0];
    check(board,'Categoria inválida.');
    const {index,score}=value;
    check(Number.isInteger(index)&&athletes[index]&&Number.isInteger(score)&&score>=1&&score<=120,'Informe de 1 a 120 repetições.');
    check(score>board.marks[index],'A maior marca permanece registrada.');
    const old=board.leader;
    const leader=score>Math.max(...board.marks);
    board.marks[index]=score;
    if(leader && old!==index){
      board.leader=index;
      board.champions.unshift(athletes[old]+' → '+athletes[index]+' · '+score+' pontos');
      s.feed.unshift(post(who,athletes[index]+' conquistou '+board.name+' com '+score+' pontos.'));
    }
    log(athletes[index]+' · '+score+' pontos · '+board.name);return s;
  }
  if(['post','like','comment'].includes(key)){
    if(!['student','teacher'].includes(role))return deny();
    const item=s.feed[value.index];
    if(key==='like'){
      check(item,'Publicação indisponível.');
      item.likes=item.likes.includes(who)?item.likes.filter(n=>n!==who):[...item.likes,who];
      log('Reação atualizada');return s;
    }
    const text=value.text.trim();
    check(text && text.length<=180,'Escreva de 1 a 180 caracteres.');
    if(key==='post')s.feed.unshift(post(who,text));
    else item.comments.push({who,text});
    log(key==='post'?'Publicação criada':'Comentário publicado');return s;
  }
  if(role!=='student')return deny();
  switch(key){
    case 'spin':{
      check(!s.reward,'Giro já realizado nesta sessão.');
      const index=value==='friend'?0:Math.floor(Math.random()*prizes.length);
      s.reward={index,label:prizes[index],expires:Date.now()+7*86400000,used:false};
      log('Roleta · prêmio sorteado');break;
    }
    case 'dice':{
      const r=s.reward;
      check(r?.index===0&&!r.face,'Dado indisponível.');
      r.face=1+Math.floor(Math.random()*6);
      r.label='Desconto amigo de '+r.face*10+'%';
      log('Desconto sorteado · '+r.face*10+'%');break;
    }
    case 'voucher':
    case 'savePrize':{
      const r=s.reward;
      check(r&&(r.index!==0||r.face)&&!r.used&&Date.now()<r.expires,'Prêmio indisponível.');
      if(key==='voucher'){
        r.code??='SF-'+Math.floor(100000+Math.random()*900000);
        log('Comprovante disponível na recepção');
      }else{
        r.saved=true;log('Prêmio salvo em Notificações');
      }
      break;
    }
    case 'equip':
      check(titles(s).includes(value),'Título indisponível.');
      s.equipped=value;log('Título equipado · '+value);break;
    case 'follow':
      check(['Lia','Caio'].includes(value),'Perfil indisponível.');
      s.following=s.following.includes(value)?s.following.filter(n=>n!==value):[...s.following,value];
      log('Lista de seguidores atualizada');break;
    default:throw Error('Ação indisponível.');
  }
  return s;
}
if(typeof module!=='undefined') module.exports={initial,transition,operate};
