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
  const ranking=standings(s);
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
  <section><h2>Comunidade</h2>${line(s.feed[0].author,escapeText(s.feed[0].text))}</section>`;
}
const areas={admin:['Segurança','Sessões','Financeiro','Recepção','Auditoria','Resgates','Semear Security'],staff:['Recepção','Biometria','Resgates'],student:['Treino','Roleta','Notificações','Semear Club','Ranking semanal','Disputa quinzenal','Ranking mensal','Títulos','Comunidade'],teacher:['Revisão','Ranking semanal','Disputa quinzenal','Ranking mensal','Comunidade','Edits AL']};
const topics=['Como revisar um treino?','Como validar o desafio?','Como organizar a ficha?'];
const advice=[
  'Abra Revisão. Selecione o exercício que precisa de correção e clique em Devolver. Após o reenvio, aprove a ficha para creditar 50 XP.',
  'Peça que Rafa entre em Ranking semanal. No painel do professor, registre as repetições validadas em um minuto. A maior marca permanece.',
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
  <p>${a.guide}</p>${a.kind==='unfamiliar'?action('tab',areas.admin.indexOf('Semear Security'),'Revisar login'):''}<div class="row"><b>${a.status} ${a.updated||''}</b>${a.status==='Resolvido'||a.kind==='unfamiliar'?'':a.status==='Aberto'?action('take',a.id,'Investigar'):action('resolve',a.id,'Resolver')}</div></div>`).join('')||'<p>Nenhum incidente neste filtro.</p>'}</section>
  <div><section><small>SIMULADOR DE EVENTOS</small><h2>Conta da recepção</h2>
  ${line('Falhas consecutivas',s.fails+'/3')}${line('Conta de teste',s.locked?'Bloqueada':'Ativa')}
  <div class="actions">${button('fail','Simular falha',true,s.locked)}${button('deniedDemo','Simular acesso negado')}${action('tab',1,'Ver sessões')}</div>
  <p>Três falhas bloqueiam o login fictício. O seletor de perfis continua disponível para explorar o cenário.</p></section>
  <br><section><h2>Permissões</h2>${line('Renovação pela recepção',s.renewal?'Ativa':'Suspensa')}${button('permission',s.renewal?'Suspender renovação':'Restaurar renovação')}</section></div></div>`;
}
function securityPanel(s){
  const pendingAccess=s.accessHistory.filter(entry=>entry.alert&&!entry.decision);
  const cards=s.accessHistory.map(entry=>{
    const device=securityDevices[entry.key];
    const session=s.devices.find(d=>d.id===entry.id);
    const status=entry.decision||(entry.alert?'Revisão pendente':'Conhecido');
    return `<section class="access-card">
      <small>${entry.date} · ${entry.at} · RECIFE</small>
      <h2>${device.name}</h2>
      ${line(device.browser,session.end?'Encerrada às '+session.end:'Ativa')}
      ${line(device.city,device.ip)}
      ${line('Identificação',status)}
      ${entry.alert?`<details ${entry.decision?'':'open'}>
        <summary>Prévia do e-mail · alerta #${entry.alert}</summary>
        <p>Para admin@semear.example</p>
        <b>Novo acesso à sua conta Semear</b>
        <p>Registramos um login em ${device.city} em ${entry.date} às ${entry.at}, usando ${device.browser}. Se você desconhece esse acesso, encerre a sessão no Semear Security.</p>
      </details>`:''}
      <div class="actions">
        ${entry.alert&&!entry.decision?action('recognize',entry.id,'Reconhecer aparelho'):''}
        ${session.end?'':action('close',entry.id,entry.alert&&!entry.decision?'Não reconheço · encerrar sessão':'Encerrar sessão')}
      </div></section>`;
  });
  return title('GESTÃO / QI','Semear Security','Simule um login da administração. Os dispositivos, endereços e e-mails são fictícios.')+
    `<div class="stats">${stat('Logins',cards.length)}${stat('Em revisão',pendingAccess.length)}${stat('Confiáveis',s.trusted.length)}</div>
    <div class="grid security-grid"><div><section>
      <h2>Simular login</h2>
      <p>Escolha um aparelho novo para ver a prévia do e-mail de alerta.</p>
      ${Object.entries(securityDevices).map(([key,device])=>`<button class="device" data-act="adminLogin" value="${key}">${device.name} · ${s.trusted.includes(key)?'Conhecido':'Novo'}</button>`).join('')}
    </section></div>
    <div aria-live="polite"><h2>Histórico de login</h2>
    ${cards.join('')||'<section>O primeiro acesso simulado aparecerá aqui.</section>'}</div></div>`;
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
  return title('RANKING SEMANAL',s.weeklyTitle,'Agachamentos em um minuto · vale a maior marca validada pelo professor.')+
    (teacher?'<section><label>Título personalizado da semana<input type="text" id="weeklyName" maxlength="44" value="'+s.weeklyTitle+'"></label>'+button('weeklyTitle','Salvar título semanal',true)+'</section><br>':'')+
    `<section><h2>Rafa · ${!s.challenge?'Inscrição aberta':s.challenge===1?'Aguardando marca':(s.challenge-1)+' repetições'}</h2>
    ${teacher?s.challenge?'<label>Repetições <input type="number" min="1" max="120" id="score"></label>'+button('score','Validar marca',true):'Aguarde a inscrição do aluno.':button('join',s.challenge?'Inscrição confirmada':'Participar',true,!!s.challenge)}</section>
    <br><section><h2>Classificação semanal</h2><p>O primeiro lugar recebe o título da semana.</p>${scores.map(([who,n],i)=>line((i+1)+'º · '+who,n+' rep.')).join('')}</section>`;
}
function club(s){
  const perks={Silver:'Trimestral · Moldura prateada',Gold:'Semestral · Moldura dourada e selo de destaque',Diamond:'Anual · Moldura cristalina e selo Diamond'};
  return title('BENEFÍCIOS / PRÉVIA','Semear Club','Escolha uma categoria para visualizar a identificação no perfil. Sem cobrança.')+
    `<section class="club ${s.club}"><small>RAFA / ${s.xp} XP</small><h2>${s.club}</h2>${perks[s.club]}</section>
    <div class="actions">${Object.keys(perks).map(name=>action('club',name,name)).join('')}</div>
    <section class="feed"><h2>Benefícios liberados</h2>
    <small class="tag ${s.club}">Rafa · ${s.equipped}</small>
    <p>Seu selo aparece nas publicações da comunidade.</p>
    ${line('Desconto em produtos',({Silver:5,Gold:10,Diamond:15})[s.club]+'%')}
    ${line('Convites por mês',({Silver:1,Gold:2,Diamond:3})[s.club])}
    <p>Benefícios fictícios para demonstração.</p></section>`;
}
function edits(s){
  return title('PROFESSORES / ASSISTENTE LOCAL','Edits AL','Respostas demonstrativas por assunto, sem envio de dados para serviços de IA.')+
    `<section><h2>Olá, professor!</h2><p>Treino de Rafa · ${s.review}</p>
    <div class="actions">${topics.map((t,i)=>action('topic',i,t)).join('')}</div>
    <div class="case"><b>${topics[topic]}</b><p>${advice[topic]}</p></div></section>`;
}
let spinning=false,followingOnly=false,spinTimer;
function wheel(s){
  const r=s.reward;
  const show=!r||spinning;
  const disk=`<div class="wheelBox"><div class="disk slot${r?.index||0} ${spinning?'rolling':''}">
    <span>Amigo</span><span>Diária</span><span>Avaliação</span><span>10% OFF</span></div></div>`;
  if(show)return title('SEMEARGYM','Roleta Semear','Um giro por sessão. Prêmios fictícios válidos por sete dias.')+
    disk+(spinning?'<p role="status">Sorteando…</p>':'<div class="actions">'+button('spin','Girar roleta',true)+action('spin','friend','Giro guiado · desconto amigo')+'</div>');
  if(r.index===0&&!r.face)return '<section class="win"><h2>Você ganhou o desconto amigo!</h2><div class="die">⚄</div><p>Cada ponto vale 10% de desconto para seu convidado.</p>'+button('dice','Jogar dado',true)+'</section>';
  const status=r.used?'Resgatado':r.expires<=Date.now()?'Vencido':'Disponível';
  return `<section class="win"><small>ROLETA SEMEAR</small><h2>Parabéns, Rafa!</h2>
    ${r.face?'<div class="die">'+['','⚀','⚁','⚂','⚃','⚄','⚅'][r.face]+'</div>':''}
    <h2>${r.label}</h2><p>${status} · validade até ${new Date(r.expires).toLocaleString('pt-BR')}</p>
    ${r.code?'<b>'+r.code+'</b><p>Troque para Recepção e abra Resgates nesta aba.</p>':''}
    ${status==='Disponível'?'<div class="actions">'+(r.code?'':button('voucher','Falar com a recepção',true))+button('savePrize','Continuar')+'</div>':''}</section>`;
}
function redeemPanel(s){
  const r=s.reward;
  return title('RECEPÇÃO','Resgates','Confira o comprovante de Rafa. Repita a validação para testar o bloqueio de uso duplo.')+
    (r?.code?`<section><h2>${r.label}</h2>${line('Situação',r.used?'Resgatado':r.expires<=Date.now()?'Vencido':'Disponível')}
    <label>Código do comprovante<input type="text" id="voucherCode" maxlength="12" value="${r.code}"></label>
    <div class="actions">${button('redeem','Validar resgate',true)}${button('expire','Simular vencimento',false,r.used||r.expires<=Date.now())}</div></section>`:
    '<p>Em Aluno, abra Roleta e selecione Falar com a recepção após o sorteio.</p>');
}
function periodLabel(period){
  const start=new Date(2026,11+Math.floor(period/2),1);
  const last=new Date(start.getFullYear(),start.getMonth()+1,0).getDate();
  return (period%2?'16 a '+last:'1 a 15')+' de '+start.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
}
function fortnight(s,teacher){
  const panels=s.boards.map((board,i)=>{
    const rows=athletes.map((name,k)=>({name,score:board.marks[k],leader:k===board.leader}));
    rows.sort((a,b)=>b.score-a.score||Number(b.leader)-Number(a.leader));
    return `<section class="win"><small>♛ ${board.name}</small><h2>${athletes[board.leader]} · ${board.marks[board.leader]} pts</h2>
      ${rows.map((a,k)=>line((k+1)+'º · '+a.name,a.score||'Sem marca')).join('')}
      ${teacher?`<label>Atleta <select id="athlete${i}">${athletes.map(n=>'<option>'+n+'</option>').join('')}</select></label>
      <label>Pontos da quinzena<input id="resultMark${i}" type="number" min="1" max="120"></label>${action('mark',i,'Registrar pontuação')}`:''}
      ${board.champions.map(t=>'<p>'+t+'</p>').join('')}</section>`;
  });
  const history=s.history.map(h=>'<section><h2>'+periodLabel(h.period)+'</h2>'+h.boards.map(b=>line(b.name,athletes[b.leader])).join('')+'</section>').join('');
  return title(periodLabel(s.period),'Disputa quinzenal','Quatro títulos do catálogo por quinzena. Em caso de empate, o líder mantém o título.')+
    panels.join('')+(teacher?button('rotate','Simular próxima quinzena',true):'')+history;
}
function monthly(s,teacher){
  const ranks=s.monthlyClosed?s.medals:standings(s);
  const rewards=['Mensalidade','Avaliação','Diária'];
  return title('DEZEMBRO','Ranking mensal',s.monthlyClosed?'Pódio final e prêmios fictícios.':'A aprovação do treino soma 50 XP. O professor encerra o mês após validar a ficha.')+
    `<section>${teacher?'':button('filterRanks',followingOnly?'Mostrar todos':'Seguindo')}
    ${ranks.map(([name,xp],i)=>{
      const follows=s.following.includes(name);
      if(!teacher&&followingOnly&&!follows&&name!=='Rafa')return '';
      return '<div class="row"><div>'+['🥇','🥈','🥉'][i]+' '+name+' · '+xp+' XP<br><small>'+rewards[i]+'</small></div>'+
        (teacher||name==='Rafa'?'':action('follow',name,follows?'Deixar de seguir':'Seguir'))+'</div>';
    }).join('')}
    ${teacher?button('finishMonth',s.monthlyClosed?'Mês encerrado':'Encerrar mês',true,s.monthlyClosed||s.review!=='Aprovado'):''}</section>`;
}
function badges(s){
  const names=titles(s);
  return title('PERFIL','Meus títulos','Escolha o título exibido na comunidade.')+
    '<section>'+['Semente Semear','Treino validado',s.weeklyTitle,...s.boards.map(b=>b.name),'Pódio de dezembro'].map((name,i)=>
      line(name,s.equipped===name?'Equipado':names.includes(name)?action('equip',name,'Equipar'):['','Aprove o treino','Lidere o semanal','Lidere a categoria','Lidere a categoria','Lidere a categoria','Lidere a categoria','Conclua o mês'][i])).join('')+'</section>';
}
function escapeText(text){
  return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}
function community(s,teacher){
  const who=teacher?'Professor':'Rafa';
  return title('SEMEAR','Comunidade','Use apenas exemplos fictícios. As publicações ficam nesta aba.')+
    '<section><label>Nova publicação<textarea id="draft" maxlength="180"></textarea></label>'+button('post','Publicar',true)+'</section>'+
    s.feed.map((item,i)=>`<section class="feed"><b>${item.author}</b>
    ${item.author==='Rafa'?'<small class="tag '+s.club+'">'+s.club+' · '+s.equipped+'</small>':''}
    <p>${escapeText(item.text)}</p>
    ${action('like',i,(item.likes.includes(who)?'♥':'♡')+' '+item.likes.length)}
    ${item.comments.map(c=>'<p><b>'+c.who+'</b> '+escapeText(c.text)+'</p>').join('')}
    <label>Comentário<textarea id="reply${i}" maxlength="180" rows="1"></textarea></label>${action('comment',i,'Comentar')}</section>`).join('');
}
function render(message=''){
  const role=el('role').value,s=state;
  document.body.dataset.role=role;
  if(!areas[role].includes(area))area=areas[role][0];
  el('menu').innerHTML=areas[role].map((name,i)=>`<button data-act="tab" value="${i}" aria-pressed="${area===name}">${name}${name==='Segurança'?' · '+pending(s).length:name==='Notificações'&&s.reward&&!s.reward.used?' · 1':''}</button>`).join('');
  const teacher=role==='teacher';
  const views={
    'Semear Security':()=>securityPanel(s),
    'Roleta':()=>wheel(s),'Resgates':()=>redeemPanel(s),
    'Notificações':()=>s.reward?wheel(s):'<section>Nenhum prêmio pendente.</section>',
    'Disputa quinzenal':()=>fortnight(s,teacher),
    'Ranking mensal':()=>monthly(s,teacher),
    'Títulos':()=>badges(s),'Comunidade':()=>community(s,teacher),
    'Recepção':()=>desk(s,role==='admin'),'Segurança':()=>soc(s),'Sessões':()=>sessions(s),
    'Financeiro':()=>finance(s),'Biometria':()=>gatePanel(s),'Edits AL':()=>edits(s),
    'Auditoria':()=>title('SEMEAR / REGISTROS','Auditoria','Eventos desta sessão em ordem de registro. Horário de Recife.')+
      '<section>'+button('pdf','Baixar relatório PDF',true)+s.events.map(e=>line('#'+e.id+' · '+e.at+' · '+e.note,roles[e.role])).join('')+'</section>',
    'Treino':()=>gym(s,false),'Revisão':()=>gym(s,true),
    'Ranking semanal':()=>challenge(s,role==='teacher'),'Semear Club':()=>club(s)
  };
  el('app').innerHTML=role==='student'?'<div class="phone"><div class="speaker"></div>'+views[area]()+'</div>':views[area]();
  el('msg').textContent=message;
}
function stopScan(){clearTimeout(scanTimer)}
function clickAction(event){
  const target=event.target,key=target.dataset.act,role=el('role').value;
  if(!key)return;
  if(key==='filterRanks'){followingOnly=!followingOnly;render();return}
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
  const inputs={adminLogin:()=>target.value,
    spin:()=>target.value,follow:()=>target.value,equip:()=>target.value,
    redeem:()=>el('voucherCode').value.trim().toUpperCase(),
    weeklyTitle:()=>el('weeklyName').value,
    mark:()=>({board:Number(target.value),index:el('athlete'+target.value).selectedIndex,score:Number(el('resultMark'+target.value).value)}),
    post:()=>({text:el('draft').value}),like:()=>({index:Number(target.value)}),
    comment:()=>({index:Number(target.value),text:el('reply'+target.value).value}),
    renew:()=>el('confirm')?.checked?8000:0,refund:()=>el('reason').value,
    return:()=>Number(el('fix').value),verify:()=>el('otp').value,unlock:()=>el('verified').checked,
    score:()=>Number(el('score').value),club:()=>target.value};
  try{
    state=key==='deniedDemo'&&role==='admin'?operate(state,'staff','refund'):
      operate(state,role,key,inputs[key]?inputs[key]():Number(target.value));
    if(key==='spin'){
      spinning=true;
      render();
      spinTimer=setTimeout(()=>{spinning=false;if(['Roleta','Notificações'].includes(area))render()},matchMedia('(prefers-reduced-motion: reduce)').matches?10:2400);
      return;
    }
    if(key==='savePrize')area='Treino';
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
el('reset').onclick=()=>{stopScan();clearTimeout(spinTimer);spinning=false;followingOnly=false;state=initial();filter='Pendentes';range=7;topic=0;el('role').value='staff';area='Recepção';render('Cenário reiniciado.');};
el('role').onchange=()=>{stopScan();area=areas[el('role').value][0];render()};
if(['#soc','#security'].includes(location.hash))el('role').value='admin';
if(['#mobile','#roleta'].includes(location.hash))el('role').value='student';
area=location.hash==='#security'?'Semear Security':location.hash==='#roleta'?'Roleta':areas[el('role').value][0];
render();
