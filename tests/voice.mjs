import assert from 'node:assert/strict';
import {localExtract} from '../lib/voice.ts';
import {POST} from '../app/api/voice-assist/route.ts';
import {env} from './runtime.mjs';
let checks=0;
const check=(actual,expected)=>{assert.deepEqual(actual,expected);checks++;};
let fields=localExtract('Register my Essae weighing scale serial ABC123, capacity 30 kg, for Test Foods in Mumbai.');
check(fields.category,'Electronic weighing scale');check(fields.serial,'ABC123');check(fields.capacity,'30 kg');check(fields.organization,'Test Foods');check(fields.manufacturer,'Essae');check(fields.district,'Mumbai');
fields=localExtract('Register a weighing scale. Business: Test Foods; serial number: ABC123; manufacturer: Essae; model: DS-252; capacity: 30 kg; scale interval: 5 g; address: 12 Market Road, Mumbai; district: Mumbai.');
for(const [key,value] of Object.entries({intent:'Initial verification',organization:'Test Foods',serial:'ABC123',manufacturer:'Essae',model:'DS-252',capacity:'30 kg',division:'5 g',address:'12 Market Road, Mumbai',district:'Mumbai'}))check(fields[key],value);
fields=localExtract('business Test Foods serial number ABC123 manufacturer Essae model DS-252 capacity 30 kg scale interval 5 g address 12 Market Road district Mumbai');
check(fields.serial,'ABC123');check(fields.organization,'Test Foods');check(fields.model,'DS-252');check(fields.division,'5 g');
fields=localExtract('Hello, what is the weather?');check(fields.intent,'Unknown');check(fields.category,null);check(fields.capacity,null);
check(localExtract('I want to renew my platform scale').intent,'Re-verification');
check(localExtract('capacity 30 kg').category,null);
check(localExtract('Register a measuring vessel').category,'Capacity measure');
check(localExtract('Mumbai or Pune').district,null);
for(const transcript of [
 'नवीनीकरण तराजू, दुकान का नाम: गणेश स्टोर; सीरियल नंबर: AB123; क्षमता: ३० किलो; जिला: मुंबई',
 'वजन काटा नवीकरण, व्यवसायाचे नाव: गणेश; क्रमांक: AB123; क्षमता: ३० किलो; जिल्हा: पुणे',
 'பதிவு தராசு, நிறுவனம்: கடை; வரிசை எண்: AB123; கொள்ளளவு: ௩௦ kg; மாவட்டம்: மும்பை',
 'నమోదు తూకం, సంస్థ: స్టోర్; సీరియల్ నంబర్: AB123; సామర్థ్యం: ౩౦ kg; జిల్లా: ముంబై',
]){fields=localExtract(transcript);check(fields.serial,'AB123');check(fields.capacity,'30 kg');check(fields.category,'Electronic weighing scale');}
const request=(body,origin='https://metra.test')=>new Request('https://metra.test/api/voice-assist',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(body)});
const user={userId:'voice-user',email:'voice@example.test',fullName:'Voice User'};
globalThis.__metraTestUser=null;check((await POST(request({transcript:'Register a scale'}))).status,401);
globalThis.__metraTestUser=user;
check((await POST(request({transcript:'Register a scale'},'https://evil.test'))).status,403);
check((await POST(request({transcript:'a'}))).status,400);check((await POST(request({transcript:'a'.repeat(1001)}))).status,400);
check((await POST(request({transcript:'a'.repeat(9000)}))).status,413);
let response=await POST(request({transcript:'Register a weighing scale serial ABC123'}));check(response.status,200);check(response.headers.get('Cache-Control'),'no-store');check((await response.json()).mode,'local');
const originalFetch=globalThis.fetch;
env.OPENAI_API_KEY='test-only';
try{
 for(const failure of [async()=>{throw new Error('network');},async()=>new Response('{}',{status:429}),async()=>Response.json({output_text:'invalid json'}),async()=>Response.json({output_text:JSON.stringify({category:'invented'})})]){
  globalThis.fetch=failure;response=await POST(request({transcript:'Register weighing scale serial ABC123'}));const body=await response.json();check(response.status,200);check(body.mode,'local');check(body.fields.serial,'ABC123');
 }
 const ai=localExtract('Register a weighing scale serial ABC123');
 globalThis.fetch=async(url,init)=>{const input=JSON.parse(init.body);check(input.store,false);check(input.text.format.type,'json_schema');check(!!init.signal,true);return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(ai)}]}]});};
 response=await POST(request({transcript:'Register a weighing scale serial ABC123'}));const body=await response.json();check(body.mode,'ai');check(body.fields,ai);
}finally{globalThis.fetch=originalFetch;delete env.OPENAI_API_KEY;}
console.log(`${checks} voice checks passed: field extraction, five language examples, unknown input, authentication, limits, provider failure fallback and AI response handling.`);
