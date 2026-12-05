import {amount,choices,metric} from "./types";
import {dayKey,daysFrom,jsonArray} from "./common";
import type {Inputs,Model} from "./types";
const categories=["Gadget Warranty","Vehicle Insurance / PUC","Domain / Hosting","Subscription","ID / License"];
type Item={name:string;category:string;purchase:string;expiry:string;cost:number;note:string};
const read=(v:Inputs)=>jsonArray(v.items,400).map(row=>{
 const r=row as Item;
 if(!r||typeof r.name!=="string"||typeof r.note!=="string"||!categories.includes(r.category)||!Number.isFinite(r.cost)||r.cost<0)throw Error("Invalid renewal record.");
 daysFrom(r.purchase,0);daysFrom(r.expiry,0);return r;
});
const cal=(text:string)=>text.replaceAll("\\","\\\\").replace(/\r\n?|\n/g,"\\n").replaceAll(",","\\,").replaceAll(";","\\;");
const date=(text:string)=>text.replaceAll("-","");
function reminder(item:Item){
 const stamp=new Date().toISOString().replace(/[-:]|\.\d{3}/g,"");
 const uid=crypto.randomUUID()+"@expiryvault";
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Expiry Vault//Reminders//EN","CALSCALE:GREGORIAN","BEGIN:VEVENT","UID:"+uid,"DTSTAMP:"+stamp,"DTSTART;VALUE=DATE:"+date(item.expiry),"DTEND;VALUE=DATE:"+date(daysFrom(item.expiry,1)),"SUMMARY:"+cal(item.name+" expires"),"DESCRIPTION:"+cal(item.category)];
 for(const delay of [7,1])lines.push("BEGIN:VALARM","TRIGGER:-P"+delay+"D","ACTION:DISPLAY","DESCRIPTION:"+cal(item.name+" expires soon"),"END:VALARM");
  lines.push("END:VEVENT","END:VCALENDAR");
 const encoder=new TextEncoder();
 return lines.map(line=>{
  let result="",bytes=0;
  for(const point of line){const length=encoder.encode(point).length;if(bytes+length>75){result+="\r\n ";bytes=1;}result+=point;bytes+=length;}
  return result;
 }).join("\r\n")+"\r\n";
}
export const model:Model={initial:{items:"[]",name:"",category:"Gadget Warranty",purchase:dayKey(),expiry:daysFrom(dayKey(),30),cost:"0",note:"",selected:"1"},autoSave:true,
 fields:[{key:"name",label:"Item",maxLength:140},{key:"category",label:"Category",kind:"select",options:choices(categories)},{key:"purchase",label:"Purchase date"},{key:"expiry",label:"Expiry date"},{key:"cost",label:"Renewal amount per year (INR)",kind:"number"},{key:"note",label:"Serial or policy note",maxLength:300},{key:"selected",label:"Item row for calendar or removal",kind:"number",min:1,max:400}],
 actions:[{label:"Add item",apply:v=>{const items=read(v),name=v.name.trim();daysFrom(v.purchase,0);daysFrom(v.expiry,0);if(!name||items.length>=400||v.expiry<v.purchase)throw Error("Enter a name and an expiry on or after purchase.");return {...v,name:"",items:JSON.stringify([...items,{name,category:v.category,purchase:v.purchase,expiry:v.expiry,cost:amount(v.cost),note:v.note}])};}},
 {label:"Remove selected item",apply:v=>({...v,items:JSON.stringify(read(v).filter((_,i)=>i!==Number(v.selected)-1))})}],
 run(v){
  const today=dayKey(),list=read(v),selected=list[Number(v.selected)-1],annual=list.filter(r=>r.category==="Subscription"||r.category==="Domain / Hosting").reduce((n,r)=>n+r.cost,0),inr=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n);
  const rows=list.map((item,i)=>{const n=(Date.parse(item.expiry)-Date.parse(today))/86400000;return {n,values:[i+1,item.name,item.category,item.expiry,n,n<0?"Expired":n<7?"Due < 7d":n<30?"Due < 30d":"Safe",inr(item.cost),item.note]};}).sort((a,b)=>a.n-b.n).map(r=>r.values);
  return {metrics:[metric("Tracked items",list.length),metric("Annual recurring cost",inr(annual)),metric("Average monthly cost",inr(annual/12))],table:{headers:["Row","Item","Category","Expiry","Days remaining","Urgency","Renewal","Note"],rows},
   downloads:selected?[{name:"expiry-reminder.ics",blob:new Blob([reminder(selected)],{type:"text/calendar;charset=utf-8"}),label:"Download selected calendar reminder"}]:[],
   caption:"Import the reminder into your calendar to enable alerts seven days and one day before expiry. Notes stay on this device unless you export a backup."};
 }
};
