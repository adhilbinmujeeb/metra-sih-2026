import Portal from "../portal";
import {requireUser} from "../auth";
import {member,seedDemo,portalData} from "@/lib/server";
import type {PortalData} from "@/lib/types";
export const dynamic="force-dynamic";
export default async function PortalPage(){await requireUser("/portal");try{const me=await member();await seedDemo(me);const data=await portalData(me);return <Portal initialData={data as unknown as PortalData}/>;}catch(error){console.error("Initial portal data unavailable",error);return <Portal/>;}}
