import {member,accessibleApplication,bucket,query,database,insert,audit,uid,now,HttpError,checkOrigin,errorResponse} from "@/lib/server";
import type {Attachment} from "@/lib/types";
export const dynamic="force-dynamic";
export async function POST(request:Request){try{
 checkOrigin(request);const me=await member();if(Number(request.headers.get("content-length")||0)>6*1024*1024)throw new HttpError(413,"Choose a file smaller than 5 MB.");
 const form=await request.formData();const file=form.get("file");const app=await accessibleApplication(String(form.get("application_id")||""),me);
 if(["Verified","Rejected"].includes(app.status))throw new HttpError(409,"Attachments are locked after verification.");
 if(!(file instanceof File)||!file.size||file.size>5*1024*1024)throw new HttpError(400,"Choose a PDF, JPEG or PNG file smaller than 5 MB.");
 const count=await query("SELECT COUNT(*) n FROM attachments WHERE application_id=?",app.id).first<{n:number}>();if((count?.n||0)>=6)throw new HttpError(400,"Each application supports up to six attachments.");
 const bytes=await file.arrayBuffer();const head=new Uint8Array(bytes).slice(0,8);const png=head[0]===137&&head[1]===80&&head[2]===78&&head[3]===71;const jpeg=head[0]===255&&head[1]===216&&head[2]===255;const pdf=String.fromCharCode(...head.slice(0,5))==="%PDF-";
 if(!png&&!jpeg&&!pdf)throw new HttpError(400,"Only PDF, JPEG and PNG files are supported.");
 const mime=png?"image/png":jpeg?"image/jpeg":"application/pdf";const id=uid("FILE-");const key=`applications/${app.id}/${id}`;const name=file.name.replace(/[\r\n\x00]/g,"").slice(0,180);
 await bucket().put(key,bytes,{httpMetadata:{contentType:mime}});
 try{await database().batch([insert("attachments",{id,application_id:app.id,owner_id:me.id,name,mime,size:file.size,storage_key:key,created_at:now()}),audit(me,`attached ${name}`,app.id)]);}catch(e){await bucket().delete(key);throw e;}
 return Response.json({ok:true,id});
 }catch(e){return errorResponse(e);}}
export async function GET(request:Request){try{const me=await member();const id=new URL(request.url).searchParams.get("id");const f=await query("SELECT * FROM attachments WHERE id=?",id).first<Attachment>();if(!f)throw new HttpError(404,"File not found.");await accessibleApplication(f.application_id,me);const file=await bucket().get(f.storage_key);if(!file)throw new HttpError(404,"File not found.");return new Response(file.body,{headers:{"Content-Type":f.mime,"Content-Disposition":`attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`,"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}});}catch(e){return errorResponse(e);}}
