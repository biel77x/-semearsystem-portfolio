const traditionalMonthlyCents=8000;
const promotions:Record<number,string>={3:'trimestral',6:'semestral',12:'anual'};
type Plan={name:string;price:number;months:number};
export function promotionalSavings(plan:Plan|undefined|null){
 if(!plan||!promotions[plan.months]||typeof plan.name!=='string'||!plan.name.toLocaleLowerCase('pt-BR').includes(promotions[plan.months]!)||!Number.isFinite(plan.price)||plan.price<=0)return null;
 const price=Math.round(plan.price*100),normal=traditionalMonthlyCents*plan.months,saving=normal-price;
 if(saving<=0)return null;
 return {traditional:normal/100,saving:saving/100,percent:100*saving/normal,monthly:price/plan.months/100};
}
// Same rule as the server: preference starts no earlier than next calendar month
// and no earlier than the new contract start. Never modifies paid coverage.
export function preferredBillingDate(today:string,start:string,day:number):string|null{
 const valid=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
 if(!valid(today)||!valid(start)||!Number.isInteger(day)||day<1||day>31)return null;
 const [y=0,m=0]=today.split('-').map(Number);
 const next=new Date(Date.UTC(y,m,1)).toISOString().slice(0,10);
 const floor=start>next?start:next;
 const [year=0,month=0]=floor.split('-').map(Number);
 const date=(offset:number)=>{const d=new Date(Date.UTC(year,month-1+offset,1));d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));return d.toISOString().slice(0,10);};
 const first=date(0);
 return first<floor?date(1):first;
}

export const validIsoDate=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export function addCalendarMonths(date:string,months:number):string{
 const [y,m,d]=date.split('-').map(Number);
 const first=new Date(Date.UTC(y,m-1+months,1));
 first.setUTCDate(Math.min(d,new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate()));
 return first.toISOString().slice(0,10);
}
export function calendarDueBounds(today:string,normal:string,start:string){
 const next=addCalendarMonths(today.slice(0,7)+'-01',1);
 return {min:start>next?start:next,max:addCalendarMonths(normal,36)};
}
export function validCalendarDue(today:string,normal:string,date:string,start:string){
 if(!validIsoDate(today)||!validIsoDate(normal)||!validIsoDate(date)||!validIsoDate(start)||normal<start||start<today)return false;
 const {min,max}=calendarDueBounds(today,normal,start);
 return date>=min&&date<=max;
}
