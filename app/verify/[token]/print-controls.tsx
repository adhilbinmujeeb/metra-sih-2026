"use client";
import {Printer,Link as LinkIcon,ArrowLeft} from "lucide-react";
import {useState} from "react";
export default function PrintControls(){const [copied,setCopied]=useState(false);return <div className="certificate-toolbar no-print"><a href="/" className="text-link"><ArrowLeft size={14}/>Home</a><div className="flex gap-2"><button className="button" onClick={async()=>{try{await navigator.clipboard.writeText(window.location.href);setCopied(true);}catch{setCopied(false);}}}><LinkIcon size={14}/>{copied?"Link copied":"Copy link"}</button><button className="button primary" onClick={()=>window.print()}><Printer size={14}/>Print / Save PDF</button></div></div>;}
