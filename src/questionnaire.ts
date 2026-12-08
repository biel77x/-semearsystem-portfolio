/** Anamnese + PAR-Q content transcribed from the Semear Fitness reference PDFs (2026). Do not paraphrase. */
export type YesNo = '' | 'Sim' | 'Não';
export const GOALS = ['Emagrecimento', 'Hipertrofia / ganho de massa', 'Condicionamento / Saúde', 'Outro'] as const;
export const CONDITIONS = ['Hipertensão', 'Problemas na coluna', 'Diabetes', 'Artrose', 'Colesterol / triglicerídeos elevados', 'Artrite', 'Problemas cardíacos', 'Osteoporose', 'Problemas respiratórios', 'Problemas nas articulações', 'Asma', 'Outra'] as const;
export const PARQ_QUESTIONS = [
  ['A', 'Alguma vez um médico disse que você possui algum problema cardíaco e que deveria realizar atividade física somente sob orientação médica?'],
  ['B', 'Você sente dor no peito durante a prática de atividade física?'],
  ['C', 'No último mês, você sentiu dor no peito mesmo estando em repouso?'],
  ['D', 'Você apresenta tonturas frequentes, perda de equilíbrio ou episódios de desmaio?'],
  ['E', 'Você possui algum problema ósseo ou articular que possa ser agravado pela prática de atividade física?'],
  ['F', 'Você utiliza atualmente algum medicamento para pressão arterial ou para algum problema cardíaco?'],
  ['G', 'Existe alguma outra razão pela qual você não deveria praticar atividade física ou deveria consultar um médico antes de iniciar?'],
] as const;
export type ParqKey = (typeof PARQ_QUESTIONS)[number][0];
export const DECLARATION = [
  'Declaro que as informações fornecidas nesta ficha são verdadeiras e completas e comprometo-me a informar à Semear Fitness qualquer alteração relevante em meu estado de saúde, dores, lesões ou sintomas.',
  'Estou ciente de que, quando necessário, poderei ser orientado a procurar avaliação ou liberação de profissional de saúde habilitado antes do início ou progressão dos exercícios.',
];
export const Q_SIMULATION_NOTE = 'Preenchimento simulado · respostas e assinatura ficam apenas na memória desta demonstração e não são armazenadas permanentemente. Preencher a ficha não indica liberação médica.';

export type Answers = {
  date: string; name: string; emergencyContact: string; emergencyPhone: string;
  goals: string[]; goalOther: string;
  practiced: YesNo; activity: string; frequency: string; trainingNow: YesNo;
  hasCondition: YesNo; conditions: string[]; conditionOther: string; height: string; weight: string;
  pain: YesNo; painLocal: string; painIntensity: string; injury: YesNo; injuryWhich: string; surgery: YesNo; surgeryWhich: string; avoid: string;
  meds: YesNo; medsWhich: string; medsPurpose: string;
  parq: Record<ParqKey, YesNo>; parqExplain: string; additional: string;
  declarationAccepted: boolean; signature: string; signatureSource?: 'paper';
};
export type QStatus = 'Não preenchida' | 'Rascunho' | 'Preenchida';
export type QVersion = { id: string; answers: Answers; completedAt: string };
export type QRecord = { draft?: Answers; versions: QVersion[] };

export const emptyAnswers = (name = '', date = ''): Answers => ({
  date, name, emergencyContact: '', emergencyPhone: '', goals: [], goalOther: '', practiced: '', activity: '', frequency: '', trainingNow: '',
  hasCondition: '', conditions: [], conditionOther: '', height: '', weight: '', pain: '', painLocal: '', painIntensity: '', injury: '', injuryWhich: '',
  surgery: '', surgeryWhich: '', avoid: '', meds: '', medsWhich: '', medsPurpose: '',
  parq: { A: '', B: '', C: '', D: '', E: '', F: '', G: '' }, parqExplain: '', additional: '', declarationAccepted: false, signature: '',
});

export function qStatus(r?: QRecord): QStatus { return r?.draft ? 'Rascunho' : r?.versions.length ? 'Preenchida' : 'Não preenchida'; }

/** Returns the first missing requirement for completion, or null. Hidden follow-ups keep their text but are only required when applicable. */
export function completionError(a: Answers, today: string): string | null {
  if (!a.date) return 'Informe a data da ficha.';
  if (a.date > today) return 'A data da ficha não pode ser futura.';
  if (a.name.trim().length < 3) return 'Informe o nome completo.';
  if (a.goals.includes('Outro') && !a.goalOther.trim()) return 'Descreva o objetivo em "Outro".';
  if (!a.practiced) return 'Responda se pratica ou já praticou atividade física.';
  if (!a.trainingNow) return 'Responda se está treinando atualmente.';
  if (!a.hasCondition) return 'Responda se possui ou já possuiu alguma doença ou condição de saúde.';
  if (a.hasCondition === 'Sim' && !a.conditions.length) return 'Selecione a doença ou condição de saúde.';
  if (a.hasCondition === 'Sim' && a.conditions.includes('Outra') && !a.conditionOther.trim()) return 'Descreva a condição em "Outra".';
  if (!a.pain) return 'Responda se possui dor atualmente.';
  if (a.pain === 'Sim' && (!a.painLocal.trim() || a.painIntensity === '')) return 'Informe o local e a intensidade da dor.';
  if (!a.injury) return 'Responda se possui ou já teve alguma lesão.';
  if (a.injury === 'Sim' && !a.injuryWhich.trim()) return 'Informe qual lesão e região.';
  if (!a.surgery) return 'Responda se já realizou alguma cirurgia.';
  if (a.surgery === 'Sim' && !a.surgeryWhich.trim()) return 'Informe qual cirurgia e quando.';
  if (!a.meds) return 'Responda se utiliza medicamento atualmente.';
  if (a.meds === 'Sim' && !a.medsWhich.trim()) return 'Informe qual(is) medicamento(s).';
  const missing = PARQ_QUESTIONS.filter(([k]) => !a.parq[k]).map(([k]) => k);
  if (missing.length) return `Responda todas as perguntas do PAR-Q (faltam: ${missing.join(', ')}).`;
  if (PARQ_QUESTIONS.some(([k]) => a.parq[k] === 'Sim') && !a.parqExplain.trim()) return 'Explique as respostas SIM do PAR-Q.';
  if (!a.declarationAccepted) return 'Confirme a declaração do aluno.';
  if (!a.signature) return 'Colete a assinatura do aluno.';
  return null;
}

/** In reception, a signed record can honestly preserve unanswered questions. */
export function unansweredHealthFields(a: Answers): string[] {
  const result: string[] = [];
  const required = [['practiced','Histórico de atividade'],['trainingNow','Treinamento atual'],['hasCondition','Condições de saúde'],['pain','Dor'],['injury','Lesão'],['surgery','Cirurgia'],['meds','Medicamentos']] as const;
  for (const [key,label] of required) if (!a[key]) result.push(label);
  for (const [key] of PARQ_QUESTIONS) if (!a.parq[key]) result.push('PAR-Q '+key);
  if(a.goals.includes('Outro')&&!a.goalOther.trim())result.push('Outro objetivo');
  if(a.hasCondition==='Sim'&&(!a.conditions.length||a.conditions.includes('Outra')&&!a.conditionOther.trim()))result.push('Detalhe da condição');
  if(a.pain==='Sim'&&(!a.painLocal.trim()||!a.painIntensity))result.push('Detalhe da dor');
  if(a.injury==='Sim'&&!a.injuryWhich.trim())result.push('Detalhe da lesão');
  if(a.surgery==='Sim'&&!a.surgeryWhich.trim())result.push('Detalhe da cirurgia');
  if(a.meds==='Sim'&&!a.medsWhich.trim())result.push('Detalhe dos medicamentos');
  if(PARQ_QUESTIONS.some(([k])=>a.parq[k]==='Sim')&&!a.parqExplain.trim())result.push('Explicação PAR-Q');
  return result;
}
export function realCompletionError(a: Answers, today: string): string | null {
  if(!a.date) return 'Informe a data da ficha.';
  if(a.date>today) return 'A data da ficha não pode ser futura.';
  if(a.name.trim().length<3) return 'Informe o nome completo.';
  if(!a.declarationAccepted) return 'Confirme a declaração do aluno.';
  if(!a.signature) return 'Colete a assinatura do aluno.';
  return null;
}

/** The declaration always reflects the actual completeness of the recorded answers. */
export const declarationFor=(a:Answers)=>unansweredHealthFields(a).length?['Declaro que as informações que forneci são verdadeiras e que deixei perguntas sem resposta. Comprometo-me a informar alterações relevantes de saúde à Semear Fitness.',DECLARATION[1]]:DECLARATION;

export const HEALTH_PRINT_OVERFLOW='O conteúdo desta ficha não cabe em duas páginas A4 com leitura segura. Nenhuma resposta foi cortada. Confira os textos antes de imprimir.';
export const HEALTH_PRINT_SIGNATURE='Não foi possível reproduzir a assinatura registrada. A impressão foi interrompida para preservar a integridade da ficha.';
