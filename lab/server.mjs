import {createLab,startIfMain} from './session-server.mjs';
import {seed,roles,view,renew,recordAccess,allowed,decideAccess} from '../src/domain.mjs';
export function makeServer(){
 let state=seed();
 return createLab({roles,handle:async({method,path,role,json})=>{
  if(method==='GET'&&path==='/api/students')return {data:view(state,role)};
  if(method==='GET'&&path==='/api/finance'){if(!allowed(role,'finance'))throw Error('ACESSO_NEGADO');return {data:{receipts:structuredClone(state.receipts),audit:structuredClone(state.audit)}};}
  if(method==='POST'&&path==='/api/renew'){const payload=await json();state=renew(state,role,payload);return {data:{confirmed:true}};}
  if(method==='POST'&&path==='/api/access'){const {memberId}=await json();state=recordAccess(state,role,memberId);return {data:{...decideAccess(state.members.find(s=>s.id===memberId)),simulation:true}};}
  return {status:404,data:{error:'NOT_FOUND'}};
 }});
}
startIfMain(import.meta.url,makeServer(),19131);
