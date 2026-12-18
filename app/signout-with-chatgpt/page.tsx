"use client";
import {useEffect,useState} from "react";
export default function LegacySignOut(){const [message,setMessage]=useState("Signing you out…");useEffect(()=>{void fetch("/api/auth/sign-out",{method:"POST"}).then(response=>{if(!response.ok)throw new Error();window.location.assign("/");}).catch(()=>setMessage("We couldn't sign you out. Return to the home page and try again."));},[]);return <main className="auth-page"><section className="auth-card"><h1>{message}</h1><p className="auth-note">Metra is a private pilot portal.</p></section></main>;}
