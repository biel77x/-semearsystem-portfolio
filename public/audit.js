'use strict';
// PDF 1.4, texto WinAnsi com um byte por caractere e páginas A4.
function auditPDF(s){
  const rows=s.events.map(e=>{
    const alert=s.alerts.find(a=>a.id===e.id);
    return ['#'+e.id+'  '+e.at+'  /  '+({staff:'Recepção',admin:'Gestão',teacher:'Professor',student:'Aluno'})[e.role],e.note,alert?alert.severity+'  /  '+alert.status:''];
  });
  if(!rows.length)rows.push(['Sem eventos','','']);
  const count=Math.ceil(rows.length/12);
  const objects=['','<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count '+count+' /Kids ['+Array.from({length:count},(_,i)=>(4+2*i)+' 0 R').join(' ')+'] >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
  const safe=t=>t.replace(/[^ -~\xa0-\xff]/g,' ').replace(/[()\\]/g,c=>'\\'+c);
  const text=(x,y,n,t)=>'BT /F '+n+' Tf '+x+' '+y+' Td ('+safe(t)+') Tj ET\n';
  for(let i=0;i<count;i++){
    let body='0.05 0.12 0.17 rg 0 740 595 102 re f 1 0.83 0.31 rg\n'+text(36,794,21,'Semear  /  Auditoria de eventos')+
      text(36,764,11,'DADOS FICTÍCIOS     |     '+s.events.length+' eventos     |     '+s.alerts.length+' alertas     |     Horário de Recife')+'0.08 0.15 0.22 rg\n';
    rows.slice(i*12,i*12+12).forEach(([top,note,status],j)=>{
      const y=710-j*55;
      body+=text(36,y,10,top)+text(405,y,10,status)+text(36,y-18,11,note)+'0.8 G 36 '+(y-31)+' m 559 '+(y-31)+' l S\n';
    });
    body+=text(36,29,10,'Gabriel Martins Barros    /    Portfólio Semear                                      Página '+(i+1)+' de '+count);
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F 3 0 R >> >> /Contents '+(5+2*i)+' 0 R >>','<< /Length '+body.length+' >>\nstream\n'+body+'endstream');
  }
  let pdf='%PDF-1.4\n',xref='xref\n0 '+objects.length+'\n0000000000 65535 f \n';
  for(let i=1;i<objects.length;i++){
    xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';
    pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n';
  }
  pdf+=xref+'trailer\n<< /Root 1 0 R /Size '+objects.length+' >>\nstartxref\n'+pdf.length+'\n%%EOF';
  return Uint8Array.from(pdf,c=>c.charCodeAt(0));
}
if(typeof module!=='undefined')module.exports={auditPDF};
