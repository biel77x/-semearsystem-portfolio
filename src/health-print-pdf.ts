import {jsPDF} from 'jspdf';
import {regular,bold,supportedHealthGlyph} from './health-print-fonts';
import {CONDITIONS, declarationFor, HEALTH_PRINT_OVERFLOW, HEALTH_PRINT_SIGNATURE, GOALS, PARQ_QUESTIONS, unansweredHealthFields, type Answers, type YesNo} from './questionnaire';

type PrintMeta={completedAt?:string;revision?:number;actorName?:string;enhancedSignature?:string|null};
type Signature={data:string;width:number;height:number};
const isPng=(value:string)=>/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(value);
// Embedded Liberation Sans ensures the Portuguese text and its metrics are
// consistent in PDF viewers. Represent unsupported code points explicitly.
export function printableHealthText(value:string){
 return Array.from(value.normalize('NFC').replace(/\s+/gu,' ').trim()).map(c=>{
   const n=c.codePointAt(0)!;
   return supportedHealthGlyph(n)?c:'[U+'+n.toString(16).toUpperCase()+']';
 }).join('');
}
const valueFor=(s:string)=>printableHealthText(s)||'Não informado';
const yno=(v:YesNo)=>'( '+(v==='Não'?'X':' ')+ ' ) Não    ( '+(v==='Sim'?'X':' ')+ ' ) Sim'+(!v?'    Não respondida':'');
const L=15,R=195,W=R-L,MM=25.4/72;
const date=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)?s.split('-').reverse().join('/'):valueFor(s);
function png(doc:jsPDF,data:string):Signature{
 if(!isPng(data))throw Error(HEALTH_PRINT_SIGNATURE);
 try{const props=doc.getImageProperties(data);if(!props.width||!props.height)throw Error();return{data,width:props.width,height:props.height};}catch{throw Error(HEALTH_PRINT_SIGNATURE);}
}

/** Exact two-page A4 PDF. Each page is measured before drawing; no overflow,
 * lost answers, hidden text, browser headers or accidental third page. */
export function buildHealthPdf(a:Answers,meta:PrintMeta={}){
 const doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
 doc.addFileToVFS('LiberationSans-Regular.ttf',regular);
 doc.addFileToVFS('LiberationSans-Bold.ttf',bold);
 doc.addFont('LiberationSans-Regular.ttf','LiberationSans','normal');
 doc.addFont('LiberationSans-Bold.ttf','LiberationSans','bold');
 const original=a.signature?png(doc,a.signature):null;
 let enhanced:Signature|null=null;
 if(original&&a.signatureSource==='paper'&&meta.enhancedSignature){
  try{enhanced=png(doc,meta.enhancedSignature);}catch{/* original remains authoritative */}
 }
 const incomplete=unansweredHealthFields(a).length>0;
 const completed=meta.completedAt?new Date(meta.completedAt):null;
 const metadata=[meta.revision!==undefined?'Versão '+meta.revision:'',completed&&Number.isFinite(+completed)?'Concluída em '+completed.toLocaleString('pt-BR',{timeZone:'America/Recife'}):'',meta.actorName?'Registrada por: '+meta.actorName:''].filter(Boolean).join(' | ');
 function render(page:1|2,scale:number,spacing:number,draw:boolean){
  let y=12;
  const type=(size:number,bold=false,color=20)=>{doc.setFont('LiberationSans',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(color);};
  const lines=(s:string,w:number,size:number,bold=false)=>{
   type(size,bold);
   const result=doc.splitTextToSize(printableHealthText(s)||' ',w) as string[];
   // jsPDF measures words and wraps long tokens; reject any unexpected overflow.
   if(result.some(t=>doc.getTextWidth(t)>w+0.15))throw Error(HEALTH_PRINT_OVERFLOW);
   return result;
  };
  const put=(s:string,x:number,top:number,w:number,size=10*scale,bold=false,color=20)=>{
   const ls=lines(s,w,size,bold),lh=size*MM*1.18;
   if(draw){type(size,bold,color);ls.forEach((t,i)=>doc.text(t,x,top+size*MM*.83+i*lh));}
   return ls.length*lh;
  };
  const rule=(at:number,x=L,x2=R,gray=50)=>{if(draw){doc.setDrawColor(gray);doc.setLineWidth(.18);doc.line(x,at,x2,at);}};
  const gap=(n:number)=>{y+=n*spacing;};
  const para=(s:string,bold=false,size=10*scale,color=20)=>{y+=put(s,L,y,W,size,bold,color);gap(.85);};
  const section=(s:string)=>{gap(3.5);para(s,true,11*scale);gap(1.3);};
  // Values use the form's underlined fields. The height grows with the answer;
  // related fields share a row but have independent wrapping.
  const fields=(items:{label:string;value:string;weight?:number}[])=>{
   const available=W-(items.length-1)*4,weights=items.reduce((n,i)=>n+(i.weight??1),0);
   let x=L,max=0;
   for(const it of items){
    const w=available*(it.weight??1)/weights;
    const labelH=put(it.label,x,y,w,9*scale,true);
    const h=put(valueFor(it.value),x,y+labelH+.55,w,10*scale);
    max=Math.max(max,labelH+h+1.2);x+=w+4;
   }
   x=L;
   for(const it of items){const w=available*(it.weight??1)/weights;rule(y+max,x,x+w,105);x+=w+4;}
   y+=max;gap(1.6);
  };
  const question=(label:string,v:YesNo)=>{
   // The radio display always includes a third, explicit unanswered state when needed.
   const aw=v?45:78;
   const h=Math.max(put(label,L,y,W-aw-3,10*scale,true),put(yno(v),R-aw,y,aw,9*scale));
   y+=h;gap(1.1);
  };
  const choices=(arr:readonly string[],selected:readonly string[],cols:number)=>{
   const w=W/cols;
   for(let i=0;i<arr.length;i+=cols){
    let h=0;
    for(let j=0;j<cols&&i+j<arr.length;j++){
     const item=arr[i+j]!;
     h=Math.max(h,put('( '+(selected.includes(item)?'X':' ')+ ' ) '+item,L+j*w,y,w-2,9.6*scale));
    }
    y+=h;gap(.6);
   }
  };
  const image=(sig:Signature,x:number,top:number,w:number,h:number)=>{
   const fit=Math.min((w-2)/sig.width,(h-2)/sig.height);
   const iw=sig.width*fit,ih=sig.height*fit;
   if(draw){
    doc.setDrawColor(120);doc.setLineWidth(.15);doc.rect(x,top,w,h);
    try{doc.addImage(sig.data,'PNG',x+(w-iw)/2,top+(h-ih)/2,iw,ih,undefined,'FAST');}catch{throw Error(HEALTH_PRINT_SIGNATURE);}
   }
  };
  // Original forms: white paper, discreet yellow brand, black heading,
  // numbered sections, ruled answers and individually marked options.
  if(draw){doc.setFont('LiberationSans','bold');doc.setFontSize(9);doc.setTextColor(185,141,0);doc.text('SEMEAR FITNESS · DEMONSTRAÇÃO',L,y+3,{charSpace:1.1});doc.setCharSpace(0);}
  y+=5;
  if(page===1){
   y+=Math.max(put('FICHA DE ANAMNESE',L,y,120,17,true),put('Data: '+date(a.date),R-45,y+1.5,45,10,true));
  }else{
   y+=put('PAR-Q - QUESTIONÁRIO DE PRONTIDÃO PARA ATIVIDADE FÍSICA',L,y,W,13.1,true);
  }
  y+=2;rule(y);y+=2;
  if(page===1){
   section('1. DADOS PESSOAIS');
   fields([{label:'Nome completo',value:a.name}]);
   fields([{label:'Contato de emergência',value:a.emergencyContact,weight:2.3},{label:'Telefone',value:a.emergencyPhone}]);
   section('2. OBJETIVO DO ALUNO');
   choices(GOALS.slice(0,3),a.goals,3);
   choices(GOALS.slice(3),a.goals,1);
   if(a.goals.includes('Outro'))fields([{label:'Outro:',value:a.goalOther}]);
   if(!a.goals.length)para('Objetivo não informado.',false,9*scale,70);
   section('3. HISTÓRICO DE ATIVIDADE FÍSICA');
   question('Pratica ou já praticou atividade física?',a.practiced);
   if(a.practiced==='Sim')fields([{label:'Atividade',value:a.activity,weight:2},{label:'Frequência (x por semana)',value:a.frequency}]);
   question('Está treinando atualmente?',a.trainingNow);
   section('4. HISTÓRICO DE SAÚDE');
   question('Possui ou já possuiu alguma doença ou condição de saúde?',a.hasCondition);
   // Match physical two-column ordering.
   choices(CONDITIONS.slice(0,-1),a.hasCondition==='Sim'?a.conditions:[],2);
   choices(['Outra'],a.hasCondition==='Sim'?a.conditions:[],1);
   if(a.hasCondition==='Sim'&&a.conditions.includes('Outra'))fields([{label:'Outra:',value:a.conditionOther}]);
   if(a.hasCondition==='Sim'&&!a.conditions.length)para('Condição não informada.',false,9*scale,70);
   fields([{label:'ALTURA (m)',value:a.height},{label:'PESO (kg)',value:a.weight}]);
   section('5. LESÕES, DORES E CIRURGIAS');
   question('Possui dor atualmente?',a.pain);
   if(a.pain==='Sim')fields([{label:'Local',value:a.painLocal,weight:3},{label:'Intensidade 0-10',value:a.painIntensity}]);
   question('Possui ou já teve alguma lesão?',a.injury);
   if(a.injury==='Sim')fields([{label:'Qual/região',value:a.injuryWhich}]);
   question('Já realizou alguma cirurgia?',a.surgery);
   if(a.surgery==='Sim')fields([{label:'Qual/quando',value:a.surgeryWhich}]);
   fields([{label:'Movimento ou exercício que deve ser evitado:',value:a.avoid}]);
  }else{
   para('Aluno: '+valueFor(a.name)+' | Data da ficha: '+date(a.date),true,9*scale);
   section('6. USO DE MEDICAMENTOS');
   question('Utiliza medicamento atualmente?',a.meds);
   if(a.meds==='Sim')fields([{label:'Qual(is)?',value:a.medsWhich,weight:1.2},{label:'Finalidade',value:a.medsPurpose}]);
   section('7. RESPONDA SIM OU NÃO');
   for(const [key,q] of PARQ_QUESTIONS){
    const v=a.parq[key],aw=35;
    const answer=v?'SIM ( '+(v==='Sim'?'X':' ')+ ' )  NÃO ( '+(v==='Não'?'X':' ')+ ' )':'Não respondida';
    const h=Math.max(put(key+'.  '+q,L,y,W-aw-3,9.6*scale),put(answer,R-aw,y,aw,9*scale,true));
    y+=h+.65;rule(y,L,R,150);gap(.9);
   }
   fields([{label:'Se respondeu SIM, explique:',value:a.parqExplain||(!PARQ_QUESTIONS.some(([k])=>a.parq[k]==='Sim')?'Sem explicação registrada':'')}]);
   section('8. INFORMAÇÕES ADICIONAIS');
   fields([{label:'Informações de saúde ou recomendações de profissionais que devemos conhecer:',value:a.additional}]);
   section('9. DECLARAÇÃO DO ALUNO');
   for(const p of declarationFor(a))para(p,false,9.6*scale);
   para(a.declarationAccepted?(a.signatureSource==='paper'?'Declaração e respostas conferidas no documento físico original.':'Declaração confirmada pelo aluno.'):'Declaração não confirmada.',true,9*scale);
   if(PARQ_QUESTIONS.some(([k])=>a.parq[k]==='Sim'))para('Há resposta SIM no PAR-Q. Encaminhe para avaliação adequada quando necessário.',true,9*scale);
   section('10. ASSINATURA DO ALUNO');
   if(original){
    const paper=a.signatureSource==='paper';
    if(paper)para('Assinatura anexada - reprodução da ficha física original.',true,9*scale);
    const w=enhanced?(W-5)/2:Math.min(W,125),h=Math.max(21,32*spacing);
    const labels=enhanced?['Foto original (referência)','Visualização auxiliar realçada da assinatura em papel']:['Assinatura:'];
    const labelH=Math.max(...labels.map((lab,i)=>put(lab,L+i*(w+5),y,w,8.5*scale,true)));
    y+=labelH+.7;
    image(original,L,y,w,h);
    if(enhanced)image(enhanced,L+w+5,y,w,h);
    y+=h;gap(.8);
    if(enhanced)para('O filtro pode omitir traços pouco visíveis; não constitui uma nova assinatura digital.',false,8.5*scale,65);
   }else para('Assinatura não informada.',true,9*scale);
  }
  gap(1.3);
  if(metadata)para(metadata,false,8.3*scale,65);
  if(incomplete)para('Ficha concluída com respostas não informadas. Resposta em branco não significa NÃO.',true,8.6*scale,55);
  if(draw){
   rule(281,L,R,130);type(8,false,65);
   doc.text('Dados de saúde restritos à equipe autorizada. A ficha não equivale à liberação médica.',L,285);
   doc.text('SEMEAR FITNESS - Amostra demonstrativa, sem validade clínica.',L,289);
   doc.text(page+' / 2',R,289,{align:'right'});
  }
  return y;
 }
 for(const page of [1,2] as const){
  if(page===2)doc.addPage('a4','portrait');
  // Reduce unused spacing first, then type in small steps. Never go below
  // 7.5 pt for answers; reject unusually oversized historical records instead
  // of shrinking indefinitely or printing truncated health information.
  let selected:{scale:number;spacing:number}|null=null;
  for(const scale of [1,.95,.9,.85,.8,.75]){
   for(const spacing of [1.5,1.2,1,.8,.6]){
    if(render(page,scale,spacing,false)<=277){selected={scale,spacing};break;}
   }
   if(selected)break;
  }
  if(!selected)throw Error(HEALTH_PRINT_OVERFLOW);
  render(page,selected.scale,selected.spacing,true);
 }
 doc.setProperties({title:'Semear Fitness - Anamnese e PAR-Q',creator:'SemearSystem'});
 return doc;
}
