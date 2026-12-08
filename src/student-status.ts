// Presentation only: provider classification is independent from billing and never authorizes entry.
export const isPassStudent=(origin:unknown)=>origin==='wellhub'||origin==='totalpass';
export const studentSituation=(student:{ativo?:boolean;origem?:unknown})=>isPassStudent(student.origem)?'Pass':student.ativo?'Ativo':'Inativo';
export const passProviderName=(origin:unknown)=>origin==='wellhub'?'Wellhub (Gympass)':origin==='totalpass'?'TotalPass':'Pass';
