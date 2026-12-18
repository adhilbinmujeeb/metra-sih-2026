"use client";
import {useEffect,useRef,useState} from "react";
import {Loader2,Mic,Sparkles,Square} from "lucide-react";
import {voiceLabels,voiceSchema,type VoiceFields} from "@/lib/voice";
export type {VoiceFields} from "@/lib/voice";
type RecognitionResultEvent=Event&{results:{[index:number]:{[index:number]:{transcript:string}};length:number}};
type Recognition={lang:string;interimResults:boolean;continuous:boolean;start:()=>void;stop:()=>void;abort:()=>void;onresult:((event:RecognitionResultEvent)=>void)|null;onerror:((event:{error:string})=>void)|null;onend:(()=>void)|null};
type RecognitionConstructor=new()=>Recognition;
declare global {interface Window {SpeechRecognition?:RecognitionConstructor;webkitSpeechRecognition?:RecognitionConstructor}}
const languages=[{value:"hi-IN",label:"हिन्दी"},{value:"mr-IN",label:"मराठी"},{value:"ta-IN",label:"தமிழ்"},{value:"te-IN",label:"తెలుగు"},{value:"en-IN",label:"English"}];
export default function VoiceApplicationAssistant({onApply,disabled=false}:{onApply:(fields:VoiceFields)=>void;disabled?:boolean}){
 const [language,setLanguage]=useState("en-IN"),[listening,setListening]=useState(false),[working,setWorking]=useState(false),[message,setMessage]=useState("");
 const [transcript,setTranscript]=useState(""),[preview,setPreview]=useState<VoiceFields|null>(null),[notice,setNotice]=useState("");
 const recognition=useRef<Recognition|null>(null),pending=useRef<AbortController|null>(null),textArea=useRef<HTMLTextAreaElement|null>(null);
 useEffect(()=>{
  if(!window.isSecureContext)setNotice("Direct microphone access needs HTTPS on your phone. Tap the text box and use your keyboard’s microphone to dictate, or type your request.");
  else if(!(window.SpeechRecognition||window.webkitSpeechRecognition))setNotice("This browser does not support direct speech recognition. Use your keyboard’s microphone in the text box, or type your request.");
  return()=>{pending.current?.abort();const r=recognition.current;if(r){r.onresult=null;r.onerror=null;r.onend=null;r.abort();}};
 },[]);
 const analyse=async()=>{
  if(working||disabled||transcript.trim().length<2)return;
  const controller=new AbortController();pending.current=controller;setWorking(true);setPreview(null);setMessage("Extracting details…");
  const timeout=setTimeout(()=>controller.abort(),15000);
  try{
   const response=await fetch("/api/voice-assist",{method:"POST",signal:controller.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({transcript:transcript.trim()})});
   const body=await response.json() as {fields?:VoiceFields;error?:string;mode?:string};
   if(!response.ok)throw new Error(body.error||"We could not understand that request.");
   const parsed=voiceSchema.safeParse(body.fields);if(!parsed.success)throw new Error("The extracted details were incomplete. Please retry.");
   const found=Object.entries(parsed.data).some(([,value])=>value&&value!=="Unknown");
   if(!found){setMessage("No application details found. Try the example below and include labels such as serial number, capacity, and address.");return;}
   setPreview(parsed.data);setMessage(body.mode==="ai"?"Review the extracted details, then fill the application.":"Review the details found using field labels and keywords. Unrecognized details will stay unchanged; enter them manually in the application.");
  }catch(error){if(pending.current===controller)setMessage(error instanceof Error&&error.name==="AbortError"?"The request timed out. Your transcript is still here; please retry.":error instanceof Error?error.message:"Please retry.");}
  finally{clearTimeout(timeout);if(pending.current===controller){pending.current=null;setWorking(false);}}
 };
 const start=()=>{
  const Constructor=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!window.isSecureContext||!Constructor){textArea.current?.focus();setMessage(notice||"Use keyboard dictation or type your request below.");return;}
  const next=new Constructor();recognition.current=next;next.lang=language;next.interimResults=false;next.continuous=false;
  let heard=false,failed=false;
  next.onresult=event=>{heard=true;const text=Array.from({length:event.results.length},(_,i)=>event.results[i][0].transcript).join(" ");setTranscript(text.slice(0,1000));setPreview(null);setMessage("Check the transcript, then select Extract details.");};
  next.onerror=event=>{failed=true;setListening(false);const errors:Record<string,string>={"not-allowed":"Microphone access was denied. Allow it in the browser’s site settings, or use keyboard dictation below.","service-not-allowed":"Speech recognition is blocked by this browser. Use keyboard dictation below.","audio-capture":"No microphone was found. Check your device’s microphone settings.","network":"Speech recognition could not connect. Check your internet connection or use keyboard dictation.","no-speech":"No speech was detected. Try again or dictate into the text box.","language-not-supported":"This speech language is unavailable in your browser. Choose another language or use keyboard dictation."};setMessage(errors[event.error]||"Speech recognition stopped. Try again or use the text box.");};
  next.onend=()=>{recognition.current=null;setListening(false);if(!heard&&!failed)setMessage("No speech was captured. Try again or use the text box.");};
  try{next.start();setListening(true);setMessage("Listening… describe your verification request.");}catch{recognition.current=null;setListening(false);setMessage("Could not start the microphone. Try again or use keyboard dictation below.");}
 };
 return <section className="readonly-note"><div className="flex items-center gap-2"><Sparkles size={16}/><b>Voice-assisted application</b></div>
 <p className="mt-2">Speak your request, review the transcript, then fill the application. For best results, say each field’s label before its value.</p>
 {notice&&<p className="mt-2 text-xs">{notice}</p>}
 <div className="flex flex-wrap items-center gap-2 mt-3"><select value={language} onChange={e=>setLanguage(e.target.value)} aria-label="Spoken language" disabled={disabled||listening||working}>{languages.map(l=><option key={l.value} value={l.value}>{l.label}</option>)}</select><button type="button" className="button soft" onClick={listening?()=>recognition.current?.stop():start} disabled={disabled||working}>{listening?<Square/>:<Mic/>}{listening?"Stop listening":"Speak your request"}</button></div>
 <label className="field mt-3"><span>Transcript — edit, type, or use keyboard dictation</span><textarea ref={textArea} value={transcript} onChange={e=>{setTranscript(e.target.value);setPreview(null);setMessage("");}} rows={4} maxLength={1000} disabled={disabled||working||listening} placeholder="Register a weighing scale. Business: Test Foods; serial number: ABC123; manufacturer: Essae; model: DS-252; capacity: 30 kg; scale interval: 5 g; address: 12 Market Road, Mumbai; state: Maharashtra."/></label>
 <button type="button" className="button soft mt-3" disabled={disabled||working||listening||transcript.trim().length<2} onClick={()=>void analyse()}>{working?<Loader2 className="animate-spin"/>:<Sparkles/>}Extract details</button>
 {message&&<p role="status" className="mt-3 text-xs">{message}</p>}
 {preview&&<><dl className="detail-grid mt-3">{Object.entries(preview).filter(([,value])=>value&&value!=="Unknown").map(([key,value])=><div key={key}><dt>{voiceLabels[key as keyof VoiceFields]}</dt><dd>{value}</dd></div>)}</dl><button type="button" className="button primary mt-3" disabled={disabled||working||listening} onClick={()=>{onApply(preview);setPreview(null);setMessage("Details filled. Review the application and complete any missing fields before submitting.");}}>Fill application with these details</button></>}
 <p className="mt-3 text-xs">Nothing is submitted automatically. Your browser or keyboard may use its speech provider to transcribe audio. Extraction sends text to Metra and, when configured, its AI provider.</p></section>;
}
