import {readdirSync,readFileSync} from 'node:fs';
import {join,relative} from 'node:path';
const root=process.cwd();
const skip=new Set(['.git','node_modules','dist','coverage']);
const patterns=[
  ['host de banco externo', /https?:\/\/[a-z0-9.-]+\.supabase\.co\b/i],
  ['token de banco', /\bsb_(?:secret|publishable)_[A-Za-z0-9_-]{15,}/],
  ['JWT', /\beyJ[A-Za-z0-9_-]{12,}\.eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}/],
  ['chave privada', /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----/],
  ['token GitHub', /\b(?:gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ['chave AWS', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/]
];
let count=0,failed=false;
function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){
 const p=join(dir,e.name),rel=relative(root,p).replaceAll('\\','/');
 if(skip.has(e.name))continue;
 if(e.isSymbolicLink()||/^\.env(?:\.|$)/.test(e.name)||/\.(?:db|sqlite3?|csv|sql|pem|key|pfx|zip|log|exe|bak)$/i.test(e.name)){console.error('Arquivo não permitido:',rel);failed=true;continue;}
 if(e.isDirectory()){walk(p);continue}
 if(!e.isFile()||rel==='scripts/check-public.mjs')continue;
 if(!/^(src|public|lab|tests|docs|scripts|\.github)\//.test(rel)&&!['.gitignore','README.md','SECURITY.md','package.json','package-lock.json','index.html','vite.config.ts','tsconfig.json'].includes(rel)){console.error('Arquivo não previsto:',rel);failed=true;continue;}
 const content=readFileSync(p,'utf8');count++;
 for(const [name,pattern] of patterns)if(pattern.test(content)){console.error('Padrão de risco:',name,rel);failed=true;}
}}
walk(root);
if(failed)process.exitCode=1;else console.log('Triagem concluída:',count,'arquivos; nenhum padrão listado encontrado.');
