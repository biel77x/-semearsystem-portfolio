'use strict';
const el = id => document.getElementById(id);
let state=initial();
const roles={staff:'Recepção',admin:'Gestão',student:'Aluno',teacher:'Professor'};
const button=(key,label,primary=false,disabled=false)=>`<button data-act="${key}" class="${primary?'primary':''}" ${disabled?'disabled':''}>${label}</button>`;
const stat=(title,value)=>`<article>${title}<b>${value}</b></article>`;
const money=cents=>(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const line=(left,right)=>`<div class="row"><span>${left}</span><b>${right}</b></div>`;
function desk(s,admin){
  return `<small>SEMEARSYSTEM / 08 DEZ 2026</small><h1>${admin?'Gestão e auditoria':'Recepção e acesso'}</h1>
  <p>Simule a entrada de Rafa antes e depois da renovação. Depois de liberar a entrada, troque para o perfil Aluno.</p>
  <div class="stats">${stat('Mensalidade',s.paid?'Ativa':'Vencida')}${stat('Entrada',s.entered?'Liberada':'Pendente')}${stat(admin?'Saldo do dia':'Check-in Pass',admin?money(s.ledger.reduce((a,b)=>a+b,0)):s.pass?'Válido':'Ausente')}</div>
  <div class="grid"><section><small>01 / PLANO MENSAL</small><h2>Rafa · DEMO-01</h2>
  ${line('Vencimento',s.paid?'07/01/2027':'07/12/2026')}
  ${!s.paid?'<p><label><input id="confirm" type="checkbox"> Confirmo o recebimento fictício de R$ 80,00</label></p>':''}
  <div class="row">${button('renew','Renovar 30 dias',true,s.paid)}${button('gate','Simular entrada')}</div>
  ${admin&&s.paid?'<div class="row"><select aria-label="Motivo do estorno" id="reason"><option value="">Motivo do estorno</option><option>Duplicidade</option><option>Cancelamento</option></select>'+button('refund','Estornar')+'</div>':''}
  </section><section><small>02 / PASS</small><h2>Dani · DEMO-02</h2>
  ${line('Check-in',s.pass?'Disponível':'Pendente')}<p>Cada check-in libera uma única entrada.</p>
  <div class="row">${button('checkin','Validar check-in',false,s.pass)}${button('passGate','Usar Pass',true)}</div></section></div>
  <section><h2>${admin?'Auditoria de eventos':'Monitor da recepção'}</h2>
  ${s.events.filter(e=>admin||e.role==='staff').map(e=>line('#'+e.id+' · '+e.note,roles[e.role])).join('')||'Sem eventos neste perfil.'}</section>
  ${admin?'<br><section><h2>Movimentações</h2>'+s.ledger.map((c,i)=>line('#'+(i+1)+(c>0?' Renovação':' Estorno'),money(c))).join('')+'</section>':''}`;
}
function gym(s,teacher){
  const count=s.checks.filter(Boolean).length;
  const pending=s.review==='Em revisão',done=s.review==='Aprovado';
  const ranking=[['Lia',220],['Rafa',s.xp],['Caio',195]].sort((a,b)=>b[1]-a[1]);
  return `<small>SEMEARGYM / ${teacher?'PROFESSORES':'MOBILE'}</small><h1>${teacher?'Revisão de treinos':'Olá, Rafa'}</h1>
  <p>${!s.entered&&!done?'Na Recepção, confirme a renovação de Rafa e simule a entrada.':pending?'O professor já pode revisar o treino.':done?'Treino validado. Rafa ganhou 50 XP.':teacher?'O aluno precisa concluir e enviar o treino.':'Marque os exercícios concluídos e envie ao professor.'}</p>
  <div class="stats">${stat('Exercícios',count+'/3')}${stat('Pontuação',s.xp+' XP')}${stat('Ranking',ranking.findIndex(x=>x[0]==='Rafa')+1+'º')}</div>
  <div class="grid"><section><small>${s.review.toUpperCase()}</small><h2>Rafa · Treino A</h2>
  <progress max="3" value="${count}" aria-label="Exercícios concluídos"></progress>
  <p>${s.feedback}</p>
  ${teacher&&!pending&&!done?'<p>Fila vazia</p>':!teacher&&!s.entered&&!done?'Aguardando entrada.':moves.map((m,i)=>line(teacher||pending||done?m+' '+(s.checks[i]?'✓':''):'<label><input type="checkbox" data-act="exercise" value="'+i+'" '+(s.checks[i]?'checked':'')+'> '+m+'</label>','3 × 10')).join('')}
  ${teacher&&pending?'<div class="row"><select id="fix" aria-label="Exercício para revisão">'+moves.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')+'</select>'+button('return','Devolver')+button('approve','Aprovar treino',true)+'</div>':!teacher&&!done&&!pending?button('submit','Enviar ao professor',true,count!==3||!s.entered):''}
  ${done&&!teacher&&!s.shared?button('share','Compartilhar conquista',true):''}</section>
  <section><small>DEZEMBRO</small><h2>Ranking mensal</h2>${ranking.map(([n,x],i)=>line((i+1)+'º · '+n,x+' XP')).join('')}</section></div>
  <section><h2>Comunidade</h2>${s.shared?line('Rafa concluiu o treino A','+50 XP'):'Nenhuma conquista compartilhada.'}</section>`;
}
const areas={admin:['Segurança','Sessões','Financeiro','Recepção','Auditoria'],staff:['Recepção','Biometria'],student:['Treino','Desafios','Semear Club'],teacher:['Revisão','Desafios','Edits AL']};
const topics=['Como revisar um treino?','Como validar o desafio?','Como organizar a ficha?'];
const advice=[
  'Abra Revisão. Selecione o exercício que precisa de correção e clique em Devolver. Após o reenvio, aprove a ficha para creditar 50 XP.',
  'Peça que Rafa entre em Desafios. No painel do professor, registre as repetições validadas em um minuto. A maior marca permanece.',
  'No editor do portfólio, selecione dois ou três exercícios para formar um bi-set ou tri-set. Confira a ordem e as repetições antes de salvar.'
];
let area='Recepção',filter='Pendentes',range=7,topic=0,scanTimer;
const action=(key,id,label)=>`<button data-act="${key}" value="${id}">${label}</button>`;
const title=(label,heading,sub)=>`<small>${label}</small><h1>${heading}</h1><p>${sub}</p>`;
const active=s=>s.devices.filter(d=>!d.end).length;
const pending=s=>s.alerts.filter(a=>a.status!=='Resolvido');
function soc(s){
  const list=s.alerts.filter(a=>filter==='Todos'||(filter==='Pendentes'?a.status!=='Resolvido':a.status===filter));
  return title('SEMEAR / SOC','Central de Segurança','Acompanhe os eventos desta aba. Comece simulando uma falha de login ou um acesso negado.')+
  `<div class="stats">${stat('Pendentes',pending(s).length)}${stat('Críticos',pending(s).filter(a=>a.severity==='Crítica').length)}${stat('Sessões ativas',active(s))}</div>
  <div class="grid"><section><div class="row"><h2>Incidentes</h2><select id="filter" aria-label="Filtrar alertas">${['Pendentes','Em análise','Resolvido','Todos'].map(v=>'<option '+(filter===v?'selected':'')+'>'+v+'</option>').join('')}</select></div>
  ${list.map(a=>`<div class="case"><small class="risk" data-level="${a.severity}">${a.severity} · #${a.id} · ${a.at}</small><h3>${a.title}</h3>${a.note}
  <p>${a.guide}</p><div class="row"><b>${a.status} ${a.updated||''}</b>${a.status==='Resolvido'?'':a.status==='Aberto'?action('take',a.id,'Investigar'):action('resolve',a.id,'Resolver')}</div></div>`).join('')||'<p>Nenhum incidente neste filtro.</p>'}</section>
  <div><section><small>SIMULADOR DE EVENTOS</small><h2>Conta da recepção</h2>
  ${line('Falhas consecutivas',s.fails+'/3')}${line('Conta de teste',s.locked?'Bloqueada':'Ativa')}
  <div class="actions">${button('fail','Simular falha',true,s.locked)}${button('deniedDemo','Simular acesso negado')}${action('tab',1,'Ver sessões')}</div>
  <p>Três falhas bloqueiam o login fictício. O seletor de perfis continua disponível para explorar o cenário.</p></section>
  <br><section><h2>Permissões</h2>${line('Renovação pela recepção',s.renewal?'Ativa':'Suspensa')}${button('permission',s.renewal?'Suspender renovação':'Restaurar renovação')}</section></div></div>`;
}
function sessions(s){
  return title('IDENTIDADE / AMBIENTE DE TESTE','Sessões e dispositivos','Os dois fatores são simulados na mesma tela. Use apenas o código de demonstração.')+
    `<div class="grid"><section><h2>Acesso da recepção</h2>${line('Tentativas incorretas',s.fails+'/3')}
    ${s.locked?'<p><label><input type="checkbox" id="verified"> Confirmei a identidade fictícia</label></p>'+button('unlock','Desbloquear conta',true):
    s.code?`<p>Celular simulado · código <b>${s.code}</b></p><label>Código de seis dígitos <input id="otp" type="text" inputmode="numeric" autocomplete="off" maxlength="6"></label>${button('verify','Validar código',true)}`:
    '<p>Simule a validação da senha da conta de teste para receber o segundo fator.</p>'+button('login','Simular senha correta',true)}
    </section><section><h2>Histórico de sessões</h2>${s.devices.map(d=>`<div class="row"><span>${d.name}<br><small>${d.start} · ${d.end?'Encerrada '+d.end:'Ativa'}</small></span>${d.end?'':action('close',d.id,'Encerrar')}</div>`).join('')}</section></div>`;
}
function finance(s){
  const days=[18000,26000,15500,31000,21500,28500,0].slice(-range);
  const paid=s.ledger.filter(v=>v>0).reduce((a,b)=>a+b,0),refund=-s.ledger.filter(v=>v<0).reduce((a,b)=>a+b,0);
  days[days.length-1]=paid-refund;
  const max=Math.max(...days,8000);
  return title('SEMEARSYSTEM / CAIXA','Fluxo financeiro','Histórico de exemplo até 07/12. O dia 08/12 reflete as operações da aba Recepção.')+
    `<div class="stats">${stat('Recebido hoje',money(paid))}${stat('Estornos hoje',money(refund))}${stat('Saldo hoje',money(paid-refund))}</div>
    <section><div class="row"><h2>Saldo diário · ${money(days.reduce((a,b)=>a+b,0))}</h2><select aria-label="Período" id="range">${[1,3,7].map(n=>'<option value="'+n+'" '+(range===n?'selected':'')+'>'+n+(n===1?' dia':' dias')+'</option>').join('')}</select></div>
    ${days.map((v,i)=>`<div class="bar"><span>0${9-days.length+i}/12</span><progress max="${max}" value="${v}" aria-label="Saldo em centavos"></progress><b>${money(v)}</b></div>`).join('')}
    </section><br><section><h2>Caixa de hoje</h2>${s.ledger.map((v,i)=>line('#'+(i+1)+(v>0?' Renovação':' Estorno'),money(v))).join('')||'Nenhuma movimentação.'}</section>`;
}
function gatePanel(s){
  return title('CATRACA / DEMO-01','Leitor de acesso','Simulação visual sem câmera, sensor ou coleta de digitais.')+
  `<section class="reader"><div class="finger" id="finger"><svg viewBox="0 0 100 100" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round">
  <path d="M10 43 C15 0 81 -3 91 42 M14 63 C6 13 78 0 83 49 Q84 66 92 71 M16 76 Q22 68 21 51 C20 15 75 17 75 51 Q76 76 87 81 M24 84 Q31 72 30 50 C30 26 66 26 66 50 Q66 77 79 87 M34 89 Q39 74 39 50 C39 39 57 39 57 50 Q57 76 68 92 M48 51 Q48 78 44 93 M54 80 L58 94"/></g></svg></div>
  <h2>Rafa · ${s.paid?'Plano ativo':'Plano vencido'}</h2>
  ${button('scan','Simular leitura',true)}<div class="turn"><div id="arm" class="${s.entered?'open':''}"></div></div>
  <p id="result">${s.entered?'Entrada liberada · giro confirmado':'Aguardando leitura'}</p></section>`;
}
function challenge(s,teacher){
  const scores=[['Lia',32],['Caio',25]];
  if(s.challenge>1)scores.push(['Rafa',s.challenge-1]);
  scores.sort((a,b)=>b[1]-a[1]);
  return title('SEMEARGYM / SEMANAL','Supere seu limite','Agachamentos em um minuto · vale a maior marca validada pelo professor.')+
    `<section><h2>Rafa · ${!s.challenge?'Inscrição aberta':s.challenge===1?'Aguardando marca':(s.challenge-1)+' repetições'}</h2>
    ${teacher?s.challenge?'<label>Repetições <input type="number" min="1" max="120" id="score"></label>'+button('score','Validar marca',true):'Aguarde a inscrição do aluno.':button('join',s.challenge?'Inscrição confirmada':'Participar',true,!!s.challenge)}</section>
    <br><section><h2>Classificação semanal</h2>${scores.map(([who,n],i)=>line((i+1)+'º · '+who,n+' rep.')).join('')}</section>`;
}
function club(s){
  const perks={Silver:'Moldura prateada',Gold:'Moldura dourada e selo de destaque',Diamond:'Moldura cristalina e título Diamond'};
  return title('BENEFÍCIOS / PRÉVIA','Semear Club','Escolha uma categoria para visualizar a identificação no perfil. Sem cobrança.')+
    `<section class="club ${s.club}"><small>RAFA / ${s.xp} XP</small><h2>${s.club}</h2>${perks[s.club]}</section>
    <div class="actions">${Object.keys(perks).map(name=>action('club',name,name)).join('')}</div>`;
}
function edits(s){
  return title('PROFESSORES / ASSISTENTE LOCAL','Edits AL','Respostas demonstrativas por assunto, sem envio de dados para serviços de IA.')+
    `<section><h2>Olá, professor!</h2><p>Treino de Rafa · ${s.review}</p>
    <div class="actions">${topics.map((t,i)=>action('topic',i,t)).join('')}</div>
    <div class="case"><b>${topics[topic]}</b><p>${advice[topic]}</p></div></section>`;
}
function render(message=''){
  const role=el('role').value,s=state;
  document.body.dataset.role=role;
  if(!areas[role].includes(area))area=areas[role][0];
  el('menu').innerHTML=areas[role].map((name,i)=>`<button data-act="tab" value="${i}" aria-pressed="${area===name}">${name}${name==='Segurança'?' · '+pending(s).length:''}</button>`).join('');
  const views={
    'Recepção':()=>desk(s,role==='admin'),'Segurança':()=>soc(s),'Sessões':()=>sessions(s),
    'Financeiro':()=>finance(s),'Biometria':()=>gatePanel(s),'Edits AL':()=>edits(s),
    'Auditoria':()=>title('SEMEAR / REGISTROS','Auditoria','Eventos desta sessão em ordem de registro. Horário de Recife.')+
      '<section>'+button('pdf','Baixar relatório PDF',true)+s.events.map(e=>line('#'+e.id+' · '+e.at+' · '+e.note,roles[e.role])).join('')+'</section>',
    'Treino':()=>gym(s,false),'Revisão':()=>gym(s,true),
    'Desafios':()=>challenge(s,role==='teacher'),'Semear Club':()=>club(s)
  };
  el('app').innerHTML=role==='student'?'<div class="phone"><div class="speaker"></div>'+views[area]()+'</div>':views[area]();
  el('msg').textContent=message;
}
function stopScan(){clearTimeout(scanTimer)}
function clickAction(event){
  const target=event.target,key=target.dataset.act,role=el('role').value;
  if(!key)return;
  stopScan();
  if(key==='tab'){area=areas[role][Number(target.value)];render();return}
  if(key==='topic'){topic=Number(target.value);render();return}
  if(key==='pdf'&&role==='admin'){
    const link=document.createElement('a');
    const url=URL.createObjectURL(new Blob([auditPDF(state)],{type:'application/pdf'}));
    link.href=url;link.download='Semear-Auditoria.pdf';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);return;
  }
  if(key==='scan'&&role==='staff'){
    target.disabled=true;
    el('finger').classList.add('reading');
    el('arm').classList.remove('open');
    el('result').textContent='Validando cadastro fictício…';
    scanTimer=setTimeout(()=>{
      state=operate(state,role,'gate');
      target.disabled=false;el('finger').classList.remove('reading');
      el('arm').classList.toggle('open',state.entered);
      el('result').textContent=state.events[0].note;
    },1200);return;
  }
  const inputs={renew:()=>el('confirm')?.checked?8000:0,refund:()=>el('reason').value,
    return:()=>Number(el('fix').value),verify:()=>el('otp').value,unlock:()=>el('verified').checked,
    score:()=>Number(el('score').value),club:()=>target.value};
  try{
    state=key==='deniedDemo'&&role==='admin'?operate(state,'staff','refund'):
      operate(state,role,key,inputs[key]?inputs[key]():Number(target.value));
    render(key==='exercise'?'':state.events[0].note);
    if(key==='exercise')el('app').querySelector('[value="'+target.value+'"]')?.focus();
  }catch(error){el('msg').textContent=error.message;}
}
el('menu').onclick=clickAction;
el('app').onclick=clickAction;
el('app').onchange=event=>{
  if(event.target.id==='filter'){filter=event.target.value;render()}
  if(event.target.id==='range'){range=Number(event.target.value);render()}
};
el('reset').onclick=()=>{stopScan();state=initial();filter='Pendentes';range=7;topic=0;el('role').value='staff';area='Recepção';render('Cenário reiniciado.');};
el('role').onchange=()=>{stopScan();area=areas[el('role').value][0];render()};
if(location.hash==='#soc')el('role').value='admin';
if(location.hash==='#mobile')el('role').value='student';
area=areas[el('role').value][0];
render();
