import {describe,it,expect} from 'vitest';
import {emptyAnswers} from '../src/questionnaire';
import {buildHealthPdf} from '../src/health-print-pdf';
describe('PDF de demonstração',()=>{
 it('gera duas páginas A4 com dados sintéticos e sem assinatura',()=>{
  const a=emptyAnswers('Aluno Exemplo','2026-12-08');
  const pdf=buildHealthPdf(a);
  expect(pdf.getNumberOfPages()).toBe(2);
  expect(pdf.internal.pageSize.getHeight()).toBeCloseTo(297);
  expect(pdf.output('arraybuffer').byteLength).toBeGreaterThan(1000);
 });
});
