// A deliberately isolated, synthetic data model for the portfolio.
// No database, biometric device, real identity or production transport.
export const roles=['admin','staff'];
const fixedDay='2026-12-08';
export const demoDate=fixedDay;
export const plans=Object.freeze([{id:'monthly',name:'Mensal',days:30,cents:8000},{id:'quarter',name:'Trimestral',days:90,cents:21000}]);
/** @typedef {{id:string,name:string,origin:string,active:boolean,due:string|null,checkin:boolean}} Member */
/** @typedef {{requestId:string,memberId:string,planId:string,cents:number,due:string,role:string}} Receipt */
/** @typedef {{action:string,memberId:string,role:string,requestId?:string,reason?:string}} Audit */
/** @typedef {{members:Member[],receipts:Receipt[],audit:Audit[]}} State */
/** @returns {State} */
export function seed(){return {members:[
 {id:'demo-001',name:'Aluno Exemplo A',origin:'member',active:true,due:'2026-12-15',checkin:false},
 {id:'demo-002',name:'Aluno Exemplo B',origin:'member',active:true,due:'2026-12-07',checkin:false},
 {id:'demo-003',name:'Aluno Exemplo C',origin:'pass',active:true,due:null,checkin:true},
 {id:'demo-004',name:'Aluno Exemplo D',origin:'pass',active:true,due:null,checkin:false},
 {id:'demo-005',name:'Aluno Exemplo E',origin:'freepass',active:true,due:'2026-12-31',checkin:false},
 {id:'demo-006',name:'Aluno Exemplo F',origin:'member',active:false,due:'2026-12-31',checkin:false}
],receipts:[],audit:[]}}
const knownRole=r=>roles.includes(r);
export function decideAccess(member,today=demoDate){
 if(!member||!member.active)return {allowed:false,reason:'Cadastro inativo'};
 if(member.origin==='pass')return {allowed:member.checkin===true,reason:member.checkin===true?'Check-in confirmado':'Check-in pendente'};
 if(!member.due||member.due<today)return {allowed:false,reason:'Vigência vencida'};
 return {allowed:true,reason:'Vigência válida'};
}
export function allowed(role,action){return knownRole(role)&&(['list','access','renew','health'].includes(action)||role==='admin'&&['finance','audit','team'].includes(action))}
/** @param {State} state @param {string} role @returns {{members:Member[],receipts?:Receipt[],audit?:Audit[]}} */
export function view(state,role){
 if(!allowed(role,'list'))throw Error('ACESSO_NEGADO');
 return {members:structuredClone(state.members),...(allowed(role,'finance')?{receipts:structuredClone(state.receipts),audit:structuredClone(state.audit)}:{})};
}
/** @param {State} state @param {string} role @param {{memberId:string,planId:string,requestId:string,confirmed:boolean,cents:number}} input @returns {State} */
export function renew(state,role,{memberId,planId,requestId,confirmed,cents}){
 if(!allowed(role,'renew'))throw Error('ACESSO_NEGADO');
 if(typeof requestId!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(requestId))throw Error('REQUISICAO_INVALIDA');
 const member=state.members.find(m=>m.id===memberId),plan=plans.find(p=>p.id===planId);
 if(!member||member.origin!=='member'||!plan||confirmed!==true||cents!==plan.cents)throw Error('CONFIRMACAO_INVALIDA');
 const prior=state.receipts.find(r=>r.requestId===requestId);
 if(prior){if(prior.memberId!==memberId||prior.planId!==planId||prior.cents!==cents)throw Error('CONFLITO');return state;}
 const start=member.due&&member.due>=demoDate?member.due:demoDate;
 const due=new Date(start+'T00:00:00Z');due.setUTCDate(due.getUTCDate()+plan.days);
 const nextDate=due.toISOString().slice(0,10);
 return {...state,members:state.members.map(m=>m.id===memberId?{...m,active:true,due:nextDate}:m),
 receipts:[...state.receipts,{requestId,memberId,planId,cents,due:nextDate,role}],
 audit:[...state.audit,{action:'RENEW',memberId,role,requestId}]};
}
/** @param {State} state @param {string} role @param {string} memberId @returns {State} */
export function recordAccess(state,role,memberId){
 if(!allowed(role,'access'))throw Error('ACESSO_NEGADO');
 const member=state.members.find(m=>m.id===memberId);if(!member)throw Error('NAO_ENCONTRADO');
 const decision=decideAccess(member);return {...state,audit:[...state.audit,{action:decision.allowed?'ALLOW_SIMULATED':'DENY_SIMULATED',memberId,role,reason:decision.reason}]};
}
