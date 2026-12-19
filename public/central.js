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
function render(message=''){
  const role=el('role').value;
  document.body.dataset.role=role;
  el('app').innerHTML=['staff','admin'].includes(role)?desk(state,role==='admin'):gym(state,role==='teacher');
  el('msg').textContent=message;
}
el('app').addEventListener('click',event=>{
  const key=event.target.dataset.act;
  if(!key)return;
  const value=key==='renew'?(el('confirm')?.checked?8000:0):key==='refund'?el('reason').value:key==='return'?Number(el('fix').value):Number(event.target.value);
  try{
    state=transition(state,el('role').value,key,value);
    render(key==='exercise'?'':state.events[0].note);
    if(key==='exercise')el('app').querySelector('[value="'+value+'"]')?.focus();
  }catch(error){el('msg').textContent=error.message;}
});
el('reset').onclick=()=>{state=initial();el('role').value='staff';render('Cenário reiniciado.');};
el('role').onchange=()=>render();
render();
