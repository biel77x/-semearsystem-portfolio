import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {pathToFileURL} from 'node:url';
// Educational loopback-only server. Every role is intentionally selectable.
// There are no passwords, real accounts, refresh tokens or third-party services.
export function createLab({roles,handle}){
 const sessions=new Map();
 return createServer(async(req,res)=>{
  const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'Referrer-Policy':'no-referrer'});res.end(JSON.stringify(data))};
  const host=req.headers.host??'';
  if(!/^127\.0\.0\.1(?::\d+)?$/.test(host)||req.headers.origin&&req.headers.origin!=='http://'+host)return reply(403,{error:'ORIGIN_DENIED'});
  const method=req.method,path=req.url;
  async function json(){if(req.headers['content-type']!=='application/json')throw Error('FORMAT');let total=0;const chunks=[];for await(const chunk of req){total+=chunk.length;if(total>16384)throw Error('LIMIT');chunks.push(chunk)};return JSON.parse(Buffer.concat(chunks).toString('utf8'))}
  try{
   if(method==='POST'&&path==='/session'){
    const data=await json();if(!data||Object.keys(data).join(',')!=='role'||!roles.includes(data.role))return reply(400,{error:'INVALID_ROLE'});
    for(const [token,v] of sessions)if(v.expires<=Date.now())sessions.delete(token);
    if(sessions.size>=64)return reply(429,{error:'SESSION_LIMIT'});
    const token=randomBytes(24).toString('hex');sessions.set(token,{role:data.role,expires:Date.now()+15*60*1000});return reply(200,{token,expiresInSeconds:900,role:data.role,simulation:true});
   }
   const token=/^Bearer ([a-f0-9]{48})$/.exec(req.headers.authorization??'')?.[1];
   const session=token&&sessions.get(token);
   if(!session||session.expires<=Date.now()){if(token)sessions.delete(token);return reply(401,{error:'SESSION_REQUIRED'});}
   if(method==='DELETE'&&path==='/session'){sessions.delete(token);return reply(200,{signedOut:true});}
   const result=await handle({method,path,role:session.role,json});
   return reply(result.status??200,result.data);
  }catch(e){
   const code=e instanceof Error?e.message:'';
   const safe=['ACESSO_NEGADO','NAO_ENCONTRADO','CONFLITO','CONFLITO_REVISAO','REQUISICAO_INVALIDA','CONFIRMACAO_INVALIDA','FORMAT','LIMIT','FICHA_INVALIDA'];
   return reply(code==='ACESSO_NEGADO'?403:code==='NAO_ENCONTRADO'?404:code.startsWith('CONFLITO')?409:400,{error:safe.includes(code)?code:'INVALID_REQUEST'});
  }
 });
}
export function startIfMain(meta,server,port){if(process.argv[1]&&pathToFileURL(process.argv[1]).href===meta){server.listen(port,'127.0.0.1',()=>console.log('Laboratório fictício: http://127.0.0.1:'+port));}}
