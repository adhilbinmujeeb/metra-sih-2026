import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import ts from '../node_modules/typescript/lib/typescript.js';
const root=fileURLToPath(new URL('../',import.meta.url));
export async function resolve(specifier,context,next){
 if(specifier==='cloudflare:workers')return {url:new URL('./runtime.mjs',import.meta.url).href,shortCircuit:true};
 if(specifier==='next/headers'||specifier==='next/navigation')return {url:new URL('./next.mjs',import.meta.url).href,shortCircuit:true};
 if(specifier==='@/app/auth'&&context.parentURL?.includes('/lib/server.ts'))return {url:new URL('./auth.mjs',import.meta.url).href,shortCircuit:true};
 if(specifier.startsWith('@/'))return {url:pathToFileURL(path.join(root,specifier.slice(2)+'.ts')).href,shortCircuit:true};
 if(specifier.startsWith('.')&&context.parentURL?.endsWith('.ts')){const u=new URL(specifier+'.ts',context.parentURL);if(existsSync(u))return {url:u.href,shortCircuit:true};}
 return next(specifier,context);
}
export async function load(url,context,next){if(url.endsWith('.ts')){const source=await readFile(new URL(url),'utf8');return {format:'module',source:ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText,shortCircuit:true};}return next(url,context);}
