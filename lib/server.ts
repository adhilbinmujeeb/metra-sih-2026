import { env } from "cloudflare:workers";
import { getCurrentUser } from "@/app/auth";
import type { Member, Application, Instrument, Certificate } from "./types";
import { CATEGORIES, DISTRICTS, canSchedule } from "./types";

export class HttpError extends Error { constructor(public status:number,message:string){super(message);} }
export function database():D1Database {const db=(env as unknown as {DB:D1Database}).DB;if(!db)throw new HttpError(503,"The records service is temporarily unavailable. Please try again.");return db;}
export function bucket():R2Bucket {const b=(env as unknown as {BUCKET:R2Bucket}).BUCKET;if(!b)throw new HttpError(503,"File storage is temporarily unavailable.");return b;}
export const uid=(prefix:string)=>prefix+crypto.randomUUID().replaceAll("-","").slice(0,12).toUpperCase();
export const now=()=>new Date().toISOString();
export async function digest(text:string) {return [...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text)))].map(x=>x.toString(16).padStart(2,"0")).join("");}
export function query(sql:string,...params:unknown[]) {return database().prepare(sql).bind(...params);}
export function insert(table:string,record:Record<string,unknown>,ignore=false) {const keys=Object.keys(record);return query(`INSERT ${ignore?"OR IGNORE ":""}INTO ${table} (${keys.join(",")}) VALUES (${keys.map(()=>"?").join(",")})`,...keys.map(k=>record[k]));}
export function audit(me:Member,event:string,application_id:string|null=null) {return insert("activity",{id:uid("EVT-"),actor_id:me.id,actor_name:me.name,event,application_id,created_at:now()});}
export function checkOrigin(request:Request) {const origin=request.headers.get("origin");if(origin && origin!==new URL(request.url).origin)throw new HttpError(403,"This request must come from the portal.");if(request.headers.get("sec-fetch-site")==="cross-site")throw new HttpError(403,"Cross-site requests are not allowed.");}
export function errorResponse(error:unknown) {if(error instanceof HttpError)return Response.json({error:error.message},{status:error.status});console.error("Portal request failed",error);return Response.json({error:"We couldn't save or load the record. Your changes have been kept in the form. Please try again."},{status:503});}
export async function member():Promise<Member> {
 const user=await getCurrentUser();if(!user)throw new HttpError(401,"Please sign in to continue.");
 let me=await query("SELECT * FROM members WHERE id = ?",user.userId).first<Member>();
 if(!me){const created=now();await query("INSERT OR IGNORE INTO members (id,name,email,organization,role,requested_role,district,sample,alert_read_at,created_at) VALUES (?,?,?,?,?,NULL,'Mumbai',0,NULL,?)",user.userId,user.fullName||user.email.split("@")[0],user.email,"My organization","Business",created).run();me=await query("SELECT * FROM members WHERE id = ?",user.userId).first<Member>();}
 if(!me)throw new HttpError(401,"Your session is no longer valid. Please sign in again.");
 return me;
}
export const isOfficer=(me:Member)=>["Administrator","Legal Metrology Officer","GATC"].includes(me.role);
export function admin(me:Member) {if(me.role!=="Administrator")throw new HttpError(403,"Only administrators can perform this action.");}
export async function accessibleApplication(id:string,me:Member):Promise<Application> {
 const app=await query("SELECT * FROM applications WHERE id = ?",id).first<Application>();
 if(!app)throw new HttpError(404,"Application not found.");
 if(!canSchedule(me) && app.owner_id!==me.id && !(isOfficer(me)&&app.assignee_id===me.id))throw new HttpError(403,"You do not have access to this application.");
 return app;
}
export function canInspect(app:Application,me:Member) {if(!isOfficer(me)||(me.role!=="Administrator"&&app.assignee_id!==me.id))throw new HttpError(403,"Only the assigned officer or an administrator can record results.");}
export async function seedDemo(me:Member) {
 if(me.role!=="Administrator" || await query("SELECT id FROM settings WHERE id='sample_data_v1'").first())return;
 const at=(days:number,h=10)=>{const d=new Date();d.setUTCDate(d.getUTCDate()+days);d.setUTCHours(h,0,0,0);return d.toISOString();};
 const officers=[{id:"demo-officer-1",name:"Ananya Deshmukh",role:"Legal Metrology Officer",district:"Mumbai"},{id:"demo-officer-2",name:"Rahul Patil",role:"Legal Metrology Officer",district:"Pune"},{id:"demo-officer-3",name:"Priya Sharma",role:"Legal Metrology Officer",district:"Nagpur"},{id:"demo-gatc-1",name:"Precision Test Centre",role:"GATC",district:"Nashik"}];
 const statements:D1PreparedStatement[]=[];
 for(const o of officers)statements.push(insert("members",{...o,email:"",organization:o.role==="GATC"?o.name:"Maharashtra Legal Metrology · Sample",requested_role:null,sample:1,alert_read_at:null,created_at:at(-100)},true));
 const names=["Sahyadri Foods Pvt. Ltd.","Aarav Retail Solutions","Western Fuel Services","Prakash Agro Industries","Precision Pharma Labs","Shree Ganesh Traders","Deccan Logistics","Narmada Manufacturing","Sudarshan Jewellers","Lotus Supermarket","Konkan Cold Storage","Greenfield Dairy"];
 const makers=["Essae","Avery India","Gilbarco","Mettler Toledo","Aczet","Contech"];
 for(let i=0;i<48;i++) {
  const id=`LM-${new Date().getUTCFullYear()}-${String(1048-i).padStart(4,"0")}`; const instrument_id=`INS-${String(2048-i).padStart(5,"0")}`;
  const owner="demo-business-"+(i%names.length);
  if(i<names.length)statements.push(insert("members",{id:owner,name:names[i],email:"",organization:names[i],role:"Business",requested_role:null,district:DISTRICTS[i%5],sample:1,alert_read_at:null,created_at:at(-150)},true));
  const category=CATEGORIES[i%6]; const title=["Electronic weighing scale","Industrial platform scale","Road weighbridge","Petrol dispensing unit","Analytical precision balance","Standard capacity measure"][i%6];
  const created=at(-Math.floor(i*2.7),9+i%6);
  const status=i<8?"Pending":i<15?"Scheduled":i<18?"Under review":i<20?"Rejected":"Verified";
  const off=officers[i%4];
  const inst:Instrument={id:instrument_id,owner_id:owner,name:title,category,serial:`${["ES","AV","WB","FD","PB","CM"][i%6]}-${new Date().getUTCFullYear()}-${4801+i}`,manufacturer:makers[i%6],model:["DS-252","PF-500","WB-60T","Encore 500","ATX-224","CM-20L"][i%6],capacity:["30 kg","500 kg","60 t","50 L/min","220 g","20 L"][i%6],division:["5 g","100 g","10 kg","0.01 L","0.1 mg","10 mL"][i%6],address:`Unit ${i+1}, Industrial Estate, ${DISTRICTS[i%5]}, Maharashtra`,district:DISTRICTS[i%5],sample:1,created_at:created};
  statements.push(insert("instruments",inst,true));
  const app:Application={id,owner_id:owner,instrument_id,organization:names[i%12],kind:i%3===0?"Re-verification":"Initial verification",status,assignee_id:status==="Pending"?null:off.id,scheduled_at:status==="Scheduled"?at(Math.floor((i-8)/3),10+(i%3)*2):status==="Under review"?at(-1):status==="Verified"?at(-Math.floor(i*2.7)+2):null,observations:status==="Verified"?"Sample inspection: instrument identification, zero indication and repeatability checked. Observed error within the entered tolerance.":null,readings:status==="Verified"?JSON.stringify([{nominal:10,measured:10.001,mpe:0.005,unit:"kg"}]):null,created_at:created,updated_at:status==="Verified"?at(-Math.floor(i*2.7)+2):created,sample:1};
  statements.push(insert("applications",app,true));
  statements.push(insert("activity",{id:`demo-evt-${i}`,application_id:id,actor_id:status==="Verified"?off.id:owner,actor_name:status==="Verified"?off.name:names[i%12],event:status==="Verified"?"issued a verification certificate":status==="Scheduled"?"scheduled a field inspection":"submitted an application",created_at:i<8?at(0,8+(i%5)):app.updated_at},true));
  if(status==="Verified") {
   const issued=at(-Math.floor(i*2.7)+2).slice(0,10); const valid=at(i<26?[4,7,12,18,23,29][i-20]:i===26?-4:70+(i%9)*20).slice(0,10);
   const number=`MH/LM/${new Date().getUTCFullYear()}/${String(8200+i)}`;
   const payload=JSON.stringify({number,application:id,instrument:inst,organization:app.organization,issued,validUntil:valid,officer:off.name,observations:app.observations,readings:JSON.parse(app.readings!),pilot:true});
   statements.push(insert("certificates",{id:`CERT-${8200+i}`,application_id:id,instrument_id,owner_id:owner,number,token:crypto.randomUUID(),issue_date:issued,valid_until:valid,officer_name:off.name,payload,hash:await digest(payload),sample:1,created_at:app.updated_at},true));
  }
 }
 statements.push(insert("settings",{id:"sample_data_v1",value:now()},true));
 await database().batch(statements);
}
export async function portalData(me:Member) {
 const unrestricted=canSchedule(me);
 const where=unrestricted?"1=1":isOfficer(me)?"(a.owner_id = ? OR a.assignee_id = ?)":"a.owner_id = ?";
 const params=unrestricted?[]:isOfficer(me)?[me.id,me.id]:[me.id];
 const [apps,inst,certs,events,files,people]=await Promise.all([
  query(`SELECT a.*, i.name instrument_name, i.category, i.serial, i.state, i.district, m.name officer_name, c.id certificate_id FROM applications a JOIN instruments i ON i.id=a.instrument_id LEFT JOIN members m ON m.id=a.assignee_id LEFT JOIN certificates c ON c.application_id=a.id WHERE ${where} ORDER BY a.created_at DESC`,...params).all(),
  unrestricted?query("SELECT * FROM instruments ORDER BY created_at DESC").all():query(`SELECT DISTINCT i.* FROM instruments i LEFT JOIN applications a ON a.instrument_id=i.id WHERE i.owner_id=? OR ${where} ORDER BY i.created_at DESC`,me.id,...params).all(),
  query(`SELECT c.*, i.name instrument_name,i.serial,i.state,i.district,a.organization FROM certificates c JOIN applications a ON a.id=c.application_id JOIN instruments i ON i.id=c.instrument_id WHERE ${where} ORDER BY c.created_at DESC`,...params).all(),
  query(`SELECT e.* FROM activity e LEFT JOIN applications a ON a.id=e.application_id WHERE ${unrestricted?"1=1":`e.actor_id=? OR (${where})`} ORDER BY e.created_at DESC LIMIT 60`,...(unrestricted?[]:[me.id,...params])).all(),
  query(`SELECT f.* FROM attachments f JOIN applications a ON a.id=f.application_id WHERE ${where} ORDER BY f.created_at DESC`,...params).all(),
  me.role==="Administrator"?query("SELECT * FROM members ORDER BY sample ASC,name ASC").all():query("SELECT id,name,'' email,organization,role,NULL requested_role,district,sample,NULL alert_read_at,created_at FROM members WHERE id=? OR role IN ('Administrator','Legal Metrology Officer','GATC')",me.id).all()
 ]);
 return {me,applications:apps.results,instruments:inst.results,certificates:certs.results,activity:events.results,attachments:files.results,members:people.results};
}
