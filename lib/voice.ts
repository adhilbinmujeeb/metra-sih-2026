import {INDIA_REGIONS} from "./india";
import {z} from "zod";
import {CATEGORIES,DISTRICTS} from "./types";

const field=z.string().trim().min(1).max(160).nullable();
export const voiceSchema=z.object({
 state:z.enum(INDIA_REGIONS).nullable().default(null),intent:z.enum(["Initial verification","Re-verification","Unknown"]),
 organization:field,name:field,category:z.string().refine(v=>CATEGORIES.includes(v)).nullable(),
 serial:field,manufacturer:field,model:field,capacity:field,division:field,
 address:z.string().trim().min(1).max(500).nullable(),district:z.string().refine(v=>DISTRICTS.includes(v)).nullable(),
});
export type VoiceFields=z.infer<typeof voiceSchema>;
export const voiceLabels:Record<keyof VoiceFields,string>={state:"State / Union territory",intent:"Verification type",organization:"Business / organization",name:"Instrument name",category:"Instrument category",serial:"Serial number",manufacturer:"Manufacturer",model:"Model",capacity:"Maximum capacity",division:"Scale interval",address:"Installation address",district:"District"};

// Explicit labels delimit fields even when recognition omits punctuation.
const labels:Record<string,string>={
 organization:"business(?: name)?|organi[sz]ation(?: name)?|shop name|company(?: name)?|दुकान का नाम|व्यवसायाचे नाव|कंपनी|நிறுவனம்|கடை பெயர்|సంస్థ|దుకాణం పేరు",
 name:"instrument name|उपकरण का नाम|यंत्राचे नाव|கருவியின் பெயர்|పరికరం పేరు",
 serial:"serial(?: number| no\\.?)?|सीरियल(?: नंबर| नम्बर)?|क्रमांक|வரிசை எண்|సీరియల్ నంబర్",
 manufacturer:"manufacturer|brand|made by|निर्माता|ब्रांड|உற்பத்தியாளர்|తయారీదారు",
 model:"model(?: number)?|मॉडल|मॉडेल|மாடல்|మోడల్",
 capacity:"(?:maximum )?capacity|क्षमता|கொள்ளளவு|సామర్థ్యం",
 division:"scale interval|least count|division|resolution|विभाजन|अल्पतमांक|குறைந்தபட்ச அளவு|విభజన",
 address:"(?:installation )?address|located at|पता|पत्ता|முகவரி|చిరునామా",
 state:"state|union territory|राज्य|மாநிலம்|రాష్ట్రం",
 district:"district|जिला|जिल्हा|மாவட்டம்|జిల్లా",
};
const marker=new RegExp(`(?<![\\p{L}\\p{N}])(${Object.values(labels).join("|")})(?![\\p{L}\\p{N}])\\s*(?:(?:is|है|आहे)\\s+|[:=]\\s*)?`,"giu");
const categories:[RegExp,string][]=[
 [/\bweigh\s?bridge\b|वेटब्रिज|वेब्रिज|எடைப்பாலம்|వేబ్రిడ్జ్/iu,"Weighbridge"],
 [/\b(?:fuel|petrol|diesel) (?:dispenser|pump)\b|पेट्रोल पंप|ईंधन|எரிபொருள்|ఇంధన/iu,"Fuel dispenser"],
 [/\bplatform scale\b|प्लेटफॉर्म|பிளாட்பார்ம்|ప్లాట్‌ఫార్మ్/iu,"Platform scale"],
 [/\b(?:precision|analytical) balance\b|सटीक तराजू|துல்லிய தராசு/iu,"Precision balance"],
 [/\b(?:weighing scale|electronic scale|digital scale|weighing machine)\b|तराजू|वजन काटा|वजनकाटा|தராசு|తూకం/iu,"Electronic weighing scale"],
 [/\b(?:standard )?capacity measure\b|\bmeasuring (?:jug|vessel)\b|माप पात्र/iu,"Capacity measure"],
];
const districts:[string,RegExp][]=[["Mumbai",/\bmumbai\b|मुंबई|மும்பை|ముంబై/iu],["Pune",/\bpune\b|पुणे|புனே|పుణే/iu],["Nagpur",/\bnagpur\b|नागपुर|नागपूर|நாக்பூர்|నాగ్‌పూర్/iu],["Nashik",/\bna[s]?hik\b|नाशिक|நாசிக்|నాసిక్/iu],["Thane",/\bthane\b|ठाणे|தானே|థానే/iu]];
function clean(value:string){return value.replace(/^[\s,:;=–-]+|[\s,;।]+$/gu,"").replace(/\.$/,"").replace(/\s+(?:and|और|आणि|है|आहे)$/iu,"").trim();}
function digits(value:string){return value.replace(/[०-९௦-௯౦-౯]/g,c=>String(c.charCodeAt(0)-(c>="౦"?0x0c66:c>="௦"?0x0be6:0x0966)));}
function measurement(value:string|null){if(!value)return null;const m=value.match(/\d+(?:\.\d+)?\s*(?:kilograms?|kilogrammes?|kilos?|kg|grams?|g|milligrams?|mg|litres?|liters?|l|millilitres?|ml|tonnes?|tons?|किलोग्राम|किलो|ग्राम|किलோ|கிலோ|கிராம்|కిలో|గ్రాము)(?![\p{L}])/iu);return m?m[0].replace(/kilograms?|kilogrammes?|kilos?|किलोग्राम|किलो|கிலோ|కిలో/giu,"kg").replace(/milligrams?/giu,"mg").replace(/grams?|ग्राम|கிராம்|గ్రాము/giu,"g").replace(/litres?|liters?/giu,"l"):null;}
export function localExtract(transcript:string):VoiceFields {
 const value=digits(transcript);
 const result:VoiceFields={state:null,intent:"Unknown",organization:null,name:null,category:null,serial:null,manufacturer:null,model:null,capacity:null,division:null,address:null,district:null};
 if(/\b(?:renew(?:al)?|re-?verification)\b|नवीनीकरण|नवीकरण|दोबारा|पुनर्पडताळणी|புதுப்பி|மறுசரிபார்ப்பு|పునరుద్ధరణ/iu.test(value))result.intent="Re-verification";
 else if(/\b(?:register|initial verification|new application|verify)\b|पंजीकरण|नया आवेदन|नोंदणी|பதிவு|నమోదు/iu.test(value))result.intent="Initial verification";
 const markers=[...value.matchAll(marker)];
 for(let i=0;i<markers.length;i++){
  const m=markers[i];const key=Object.keys(labels).find(k=>new RegExp(`^(?:${labels[k]})$`,"iu").test(m[1])) as keyof VoiceFields;
  const content=clean(value.slice(m.index!+m[0].length,markers[i+1]?.index??value.length));
  if(content&&key)result[key]=content.slice(0,key==="address"?500:160) as never;
 }
 const stateText=result.state||value;
 const states=INDIA_REGIONS.filter(state=>new RegExp(`(?<![\\p{L}])${state}(?![\\p{L}])`,"iu").test(stateText));
 result.state=states.length===1?states[0]:null;
 result.category=categories.find(([pattern])=>pattern.test(value))?.[1]??null;
 const categoryMatch=categories.find(([pattern])=>pattern.test(value));
 if(!result.name&&categoryMatch)result.name=value.match(categoryMatch[0])?.[0]??null;
 const districtText=result.district||value;
 const exactDistrict=DISTRICTS.find(d=>d.toLowerCase()===districtText.toLowerCase());
 const foundDistricts=districts.filter(([,pattern])=>pattern.test(districtText));
 const namedDistricts=DISTRICTS.filter(d=>new RegExp(`(?<![\\p{L}])${d}(?![\\p{L}])`,"iu").test(districtText)).filter(d=>d!=="Mumbai"||!districtText.toLowerCase().includes("mumbai suburban"));
 result.district=exactDistrict||(namedDistricts.length===1?namedDistricts[0]:namedDistricts.length===0&&foundDistricts.length===1?foundDistricts[0][0]:null);
 result.capacity=measurement(result.capacity);
 result.division=measurement(result.division);
 for(const key of ["serial","model"] as const)if(result[key])result[key]=result[key]!.split(/[,;\n]|\s+(?:for|with|in)\s+/i)[0].trim();
 if(!result.manufacturer)result.manufacturer=value.match(/\b(?:Essae|Avery|Mettler Toledo|Aczet|Contech|Gilbarco)\b/i)?.[0]??null;
 if(!result.organization)result.organization=clean(value.match(/\bfor\s+([^,;\n]+?)(?=\s+in\s+|[,;\n]|$)/i)?.[1]||"")||null;
 return voiceSchema.parse(result);
}
