import {INDIA_REGIONS} from "@/lib/india";
import {z} from "zod";
import {member,seedDemo,portalData,errorResponse,checkOrigin,query,insert,database,audit,uid,now,accessibleApplication,canInspect,admin,digest,HttpError} from "@/lib/server";
import {CATEGORIES,DISTRICTS,ROLES,today,canSchedule} from "@/lib/types";
import type {Instrument,Member} from "@/lib/types";
export const dynamic="force-dynamic";
const short=z.string().trim().min(1).max(160);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v,"Enter a valid date.");
const instrument=z.object({name:short,category:z.string().refine(v=>CATEGORIES.includes(v)),serial:short,manufacturer:short,model:short,capacity:short,division:short,address:z.string().trim().min(5).max(500),state:z.enum(INDIA_REGIONS).default("Maharashtra"),district:z.string().refine(v=>v===""||DISTRICTS.includes(v)).default("")});
const command=z.discriminatedUnion("action",[
 z.object({action:z.literal("apply"),organization:short,kind:z.enum(["Initial verification","Re-verification"]),instrument:instrument.optional(),instrument_id:z.string().optional()}),
 z.object({action:z.literal("schedule"),id:short,assignee_id:short,date:date,time:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)}),
 z.object({action:z.literal("review"),id:short}),
 z.object({action:z.literal("inspect"),id:short,result:z.enum(["Pass","Fail"]),valid_until:date.optional(),observations:z.string().trim().min(8).max(6000),readings:z.array(z.object({nominal:z.number().finite().nonnegative(),measured:z.number().finite(),mpe:z.number().finite().nonnegative(),unit:short})).min(1).max(20)}),
 z.object({action:z.literal("profile"),name:short,organization:short,state:z.enum(INDIA_REGIONS).optional(),district:short,requested_role:z.enum(["Business","Legal Metrology Officer","GATC"]).optional()}),
 z.object({action:z.literal("approve_role"),id:short,role:z.string().refine(v=>ROLES.includes(v as never)&&v!=="Administrator")}),
 z.object({action:z.literal("read_alerts")})
]);
export async function GET(){try{const me=await member();await seedDemo(me);return Response.json(await portalData(me),{headers:{"Cache-Control":"no-store"}});}catch(e){return errorResponse(e);}}
export async function POST(request:Request){try{
 checkOrigin(request);if(Number(request.headers.get("content-length")||0)>65536)throw new HttpError(413,"This request is too large.");
 const me=await member();const body=await request.text();if(body.length>65536)throw new HttpError(413,"This request is too large.");
 let json;try{json=JSON.parse(body);}catch{throw new HttpError(400,"Invalid request.");}
 const parsed=command.safeParse(json);if(!parsed.success)throw new HttpError(400,parsed.error.issues.map(e=>`${e.path.join(" ")}: ${e.message}`).slice(0,3).join(" · "));
 const d=parsed.data;let result:Record<string,unknown>={};
 if(d.action==="apply") {
  let inst:Instrument;const statements:D1PreparedStatement[]=[];
  if(d.instrument_id){const existing=await query("SELECT * FROM instruments WHERE id=?",d.instrument_id).first<Instrument>();if(!existing)throw new HttpError(404,"Instrument not found.");if(me.role!=="Administrator"&&existing.owner_id!==me.id)throw new HttpError(403,"You can only apply for your own instruments.");inst=existing;
   if(await query("SELECT id FROM applications WHERE instrument_id=? AND status IN ('Pending','Scheduled','Under review')",inst.id).first())throw new HttpError(409,"This instrument already has an open application.");
  }else{if(!d.instrument)throw new HttpError(400,"Enter the instrument specifications.");inst={...d.instrument,id:uid("INS-"),owner_id:me.id,sample:0,created_at:now()};if(await query("SELECT id FROM instruments WHERE owner_id=? AND serial=?",me.id,inst.serial).first())throw new HttpError(409,"That serial number is already registered. Select the existing instrument.");statements.push(insert("instruments",inst));}
  const id=uid(`LM-${new Date().getUTCFullYear()}-`);const stamp=now();
  statements.push(insert("applications",{id,owner_id:inst.owner_id,instrument_id:inst.id,organization:d.organization,kind:d.kind,status:"Pending",assignee_id:null,scheduled_at:null,observations:null,readings:null,created_at:stamp,updated_at:stamp,sample:inst.sample}));statements.push(audit(me,"submitted an application",id));await database().batch(statements);result={id};
 }
 if(d.action==="schedule") {
  if(!canSchedule(me))throw new HttpError(403,"Only administrators and approved GATCs can schedule inspections.");const app=await accessibleApplication(d.id,me);if(!["Pending","Scheduled","Under review"].includes(app.status))throw new HttpError(409,"This application has already been completed.");
  if(d.date<today())throw new HttpError(400,"Choose today or a future date.");
  const officer=await query("SELECT * FROM members WHERE id=? AND role IN ('Legal Metrology Officer','GATC','Administrator')",d.assignee_id).first<Member>();if(!officer)throw new HttpError(400,"Select an authorized officer or test centre.");
  const scheduled=new Date(`${d.date}T${d.time}:00+05:30`).toISOString();
  if(await query("SELECT id FROM applications WHERE assignee_id=? AND scheduled_at=? AND status IN ('Scheduled','Under review') AND id<>?",officer.id,scheduled,app.id).first())throw new HttpError(409,"This officer already has an inspection at that time.");
  await database().batch([query("UPDATE applications SET status='Scheduled',assignee_id=?,scheduled_at=?,updated_at=? WHERE id=? AND status IN ('Pending','Scheduled','Under review')",officer.id,scheduled,now(),app.id),audit(me,`scheduled an inspection with ${officer.name}`,app.id)]);
 }
 if(d.action==="review") {const app=await accessibleApplication(d.id,me);canInspect(app,me);if(app.status!=="Scheduled")throw new HttpError(409,"Only a scheduled application can enter review.");await database().batch([query("UPDATE applications SET status='Under review',updated_at=? WHERE id=? AND status='Scheduled'",now(),app.id),audit(me,"started the instrument inspection",app.id)]);}
 if(d.action==="inspect") {
  const app=await accessibleApplication(d.id,me);canInspect(app,me);if(!["Scheduled","Under review"].includes(app.status))throw new HttpError(409,"Schedule this application before recording results. Completed results cannot be changed.");
  const exceeded=d.readings.some(r=>Math.abs(r.measured-r.nominal)>r.mpe+1e-9);if(d.result==="Pass"&&exceeded)throw new HttpError(400,"A measured error exceeds the entered tolerance. Record a failed result or correct the observations.");
  if(d.result==="Pass"&&(!d.valid_until||d.valid_until<=today()))throw new HttpError(400,"Enter a future validity date based on the applicable instrument rules.");
  const stamp=now();const statements=[query("UPDATE applications SET status=?,observations=?,readings=?,updated_at=? WHERE id=? AND status IN ('Scheduled','Under review')",d.result==="Pass"?"Verified":"Rejected",d.observations,JSON.stringify(d.readings),stamp,app.id)];
  if(d.result==="Pass") {
   const inst=await query("SELECT * FROM instruments WHERE id=?",app.instrument_id).first<Instrument>();
   const number=`MH/LM/${new Date().getUTCFullYear()}/${uid("")}`;const certId=uid("CERT-");
   const payload=JSON.stringify({number,application:app.id,instrument:inst,organization:app.organization,issued:today(),validUntil:d.valid_until,officer:me.name,observations:d.observations,readings:d.readings,pilot:true});
   statements.push(insert("certificates",{id:certId,application_id:app.id,instrument_id:app.instrument_id,owner_id:app.owner_id,number,token:crypto.randomUUID(),issue_date:today(),valid_until:d.valid_until,officer_name:me.name,payload,hash:await digest(payload),sample:app.sample,created_at:stamp}));result={certificate_id:certId};
  }
  statements.push(audit(me,d.result==="Pass"?"issued a verification certificate":"recorded a failed verification",app.id));await database().batch(statements);
 }
 if(d.action==="profile") {const requested=d.requested_role&&d.requested_role!==me.role?d.requested_role:null;await database().batch([query("UPDATE members SET name=?,organization=?,state=?,district=?,requested_role=? WHERE id=?",d.name,d.organization,d.state||me.state||"Maharashtra",d.district,requested,me.id),audit(me,"updated their stakeholder profile")]);}
 if(d.action==="approve_role") {admin(me);if(d.id===me.id)throw new HttpError(400,"You cannot change your own administrator role.");const target=await query("SELECT * FROM members WHERE id=? AND sample=0",d.id).first<Member>();if(!target)throw new HttpError(404,"Registered stakeholder not found.");if(target.role==="Administrator")throw new HttpError(400,"An administrator cannot be changed here.");await database().batch([query("UPDATE members SET role=?,requested_role=NULL WHERE id=?",d.role,d.id),audit(me,`approved ${target.name} as ${d.role}`)]);}
 if(d.action==="read_alerts")await query("UPDATE members SET alert_read_at=? WHERE id=?",now(),me.id).run();
 return Response.json({ok:true,...result});
 }catch(e){return errorResponse(e);}}
