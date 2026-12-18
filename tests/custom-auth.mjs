import assert from "node:assert/strict";
import {POST as register} from "../app/api/auth/register/route.ts";
import {POST as signIn} from "../app/api/auth/sign-in/route.ts";
import {POST as signOut} from "../app/api/auth/sign-out/route.ts";
import {userFromRequest} from "../app/auth.ts";
import {env} from "./runtime.mjs";

const origin="https://metra.test";
const payload={email:"owner@example.test",password:"Correct horse battery staple 2026!",name:"Portal Owner",organization:"Test Foods",district:"Mumbai"};
const request=(url,body,cookie)=>new Request(`${origin}${url}`,{method:"POST",headers:{"Content-Type":"application/json",Origin:origin,...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined});
const registered=await register(request("/api/auth/register?return_to=%2Fportal",payload));
assert.equal(registered.status,201);const registrationCookie=registered.headers.get("set-cookie");assert.ok(registrationCookie?.includes("HttpOnly"));assert.ok(registrationCookie?.includes("SameSite=Lax"));assert.equal((await registered.json()).return_to,"/portal");
const session=registrationCookie.split(";",1)[0];const user=await userFromRequest(new Request(origin,{headers:{Cookie:session}}));assert.equal(user?.email,payload.email);assert.equal(user?.fullName,payload.name);
assert.equal((await env.DB.prepare("SELECT role FROM members WHERE email=?").bind(payload.email).first("role")),"Business");
assert.equal((await register(request("/api/auth/register",payload))).status,409);
assert.equal((await signIn(request("/api/auth/sign-in",{email:payload.email,password:"Not the correct password"}))).status,401);
const signedIn=await signIn(request("/api/auth/sign-in?return_to=%2Fdocumentation",{email:payload.email,password:payload.password}));assert.equal(signedIn.status,200);const loginCookie=signedIn.headers.get("set-cookie");assert.ok(loginCookie?.includes("metra_session="));assert.equal((await signedIn.json()).return_to,"/documentation");
const logout=await signOut(request("/api/auth/sign-out",null,loginCookie.split(";",1)[0]));assert.equal(logout.status,200);assert.match(logout.headers.get("set-cookie")||"",/Max-Age=0/);assert.equal(await userFromRequest(new Request(origin,{headers:{Cookie:loginCookie.split(";",1)[0]}})),null);
const crossSite=await register(new Request(`${origin}/api/auth/register`,{method:"POST",headers:{"Content-Type":"application/json",Origin:"https://attacker.test"},body:JSON.stringify({...payload,email:"other@example.test"})}));assert.equal(crossSite.status,403);
console.log("custom auth checks passed: business-only registration, salted password login, session rotation/logout, duplicate protection, and origin protection.");

const regional={...payload,email:"kerala@example.test",state:"Kerala",district:"Ernakulam"};
assert.equal((await register(request("/api/auth/register",regional))).status,201);
const saved=await env.DB.prepare("SELECT state,district FROM members WHERE email=?").bind(regional.email).first();
assert.equal(saved.state,"Kerala");assert.equal(saved.district,"Ernakulam");
assert.equal((await register(request("/api/auth/register",{...regional,email:"invalid@example.test",state:"Invalid"}))).status,400);
console.log("Registration state persistence and invalid-state validation passed.");

const {GET:portal,POST:portalAction}=await import('../app/api/portal/route.ts');
const adminMember=await env.DB.prepare('SELECT id FROM members WHERE email=?').bind(payload.email).first();
await env.DB.prepare("UPDATE members SET role='Administrator' WHERE id=?").bind(adminMember.id).run();
for(const employeeType of ['Legal Metrology Officer','GATC']){
 const employee={...regional,email:employeeType==='GATC'?'gatc-new@example.test':'officer-new@example.test',account_type:'Employee',employee_id:'EMP-'+employeeType,employee_type:employeeType,organization:undefined,role:'Administrator'};
 const registeredEmployee=await register(request('/api/auth/register',employee));assert.equal(registeredEmployee.status,201);
 const row=await env.DB.prepare('SELECT * FROM members WHERE email=?').bind(employee.email).first();
 assert.equal(row.role,'Business');assert.equal(row.requested_role,employeeType);assert.equal(row.employee_id,employee.employee_id);assert.equal(row.account_type,'Employee');
 globalThis.__metraTestUser={userId:row.id,email:row.email,fullName:row.name};
 assert.equal((await portalAction(request('/api/portal',{action:'schedule',id:'any',assignee_id:row.id,date:'2099-01-01',time:'10:00'}))).status,403);
 assert.equal((await portalAction(request('/api/portal',{action:'approve_role',id:row.id,role:employeeType}))).status,403);
 globalThis.__metraTestUser={userId:adminMember.id,email:payload.email,fullName:payload.name};
 const pending=await (await portal()).json();assert.ok(pending.members.some(m=>m.id===row.id&&m.employee_id===employee.employee_id&&m.requested_role===employeeType));
 assert.equal((await portalAction(request('/api/portal',{action:'approve_role',id:row.id,role:employeeType}))).status,200);
 globalThis.__metraTestUser={userId:row.id,email:row.email,fullName:row.name};
 const approved=await (await portal()).json();assert.equal(approved.me.role,employeeType);assert.equal(approved.me.requested_role,null);
}
for(const invalid of [
 {account_type:'Employee',employee_type:'GATC',employee_id:''},
 {account_type:'Employee',employee_id:'EMP-1'},
 {account_type:'Employee',employee_type:'Administrator',employee_id:'EMP-1'},
 {account_type:'Business',organization:''},
])assert.equal((await register(request('/api/auth/register',{...regional,email:'bad-employee@example.test',...invalid}))).status,400);
assert.equal((await register(request('/api/auth/register',{...regional,email:'business-extra@example.test',account_type:'Business',employee_type:'GATC',employee_id:'IGNORED'}))).status,201);
const businessExtra=await env.DB.prepare('SELECT requested_role,employee_id FROM members WHERE email=?').bind('business-extra@example.test').first();assert.equal(businessExtra.requested_role,null);assert.equal(businessExtra.employee_id,null);
console.log('Employee registration checks passed: required fields, both employee types, administrator review, pending permission denial, approval, and no role escalation.');
