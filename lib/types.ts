export type Role = "Administrator" | "Legal Metrology Officer" | "GATC" | "Business";
export type Status = "Pending" | "Scheduled" | "Under review" | "Verified" | "Rejected";
export type Member = {id:string;name:string;email:string;organization:string;role:Role;requested_role:string|null;account_type?:"Business"|"Employee";employee_id?:string|null;state?:string;district:string;sample:number;alert_read_at:string|null;created_at:string};
export type Instrument = {id:string;owner_id:string;name:string;category:string;serial:string;manufacturer:string;model:string;capacity:string;division:string;address:string;state?:string;district:string;sample:number;created_at:string};
export type Application = {id:string;owner_id:string;instrument_id:string;organization:string;kind:string;status:Status;assignee_id:string|null;scheduled_at:string|null;observations:string|null;readings:string|null;created_at:string;updated_at:string;sample:number;instrument_name?:string;category?:string;serial?:string;state?:string;district?:string;officer_name?:string;certificate_id?:string};
export type Certificate = {id:string;application_id:string;instrument_id:string;owner_id:string;number:string;token:string;issue_date:string;valid_until:string;officer_name:string;payload:string;hash:string;sample:number;created_at:string;instrument_name?:string;organization?:string;serial?:string;state?:string;district?:string};
export type Activity = {id:string;application_id:string|null;actor_id:string;actor_name:string;event:string;created_at:string};
export type Attachment = {id:string;application_id:string;owner_id:string;name:string;mime:string;size:number;storage_key:string;created_at:string};
export type PortalData = {me:Member;members:Member[];instruments:Instrument[];applications:Application[];certificates:Certificate[];activity:Activity[];attachments:Attachment[]};
// Maharashtra Planning Department: https://plan.maharashtra.gov.in/en/36-districts/
// Keep the existing Mumbai value for stored records; display it as Mumbai City.
export const DISTRICTS = [
 "Ahilyanagar", "Akola", "Amravati", "Beed", "Bhandara", "Buldhana",
 "Chandrapur", "Chhatrapati Sambhajinagar", "Dharashiv", "Dhule", "Gadchiroli",
 "Gondia", "Hingoli", "Jalgaon", "Jalna", "Kolhapur", "Latur", "Mumbai",
 "Mumbai Suburban", "Nagpur", "Nanded", "Nandurbar", "Nashik", "Palghar",
 "Parbhani", "Pune", "Raigad", "Ratnagiri", "Sangli", "Satara", "Sindhudurg",
 "Solapur", "Thane", "Wardha", "Washim", "Yavatmal",
];
export const CATEGORIES = ["Electronic weighing scale", "Platform scale", "Weighbridge", "Fuel dispenser", "Precision balance", "Capacity measure"];
export const STATUSES:Status[] = ["Pending", "Scheduled", "Under review", "Verified", "Rejected"];
export const ROLES:Role[] = ["Business", "Legal Metrology Officer", "GATC", "Administrator"];
export const today = () => new Date().toISOString().slice(0,10);
export function dateLabel(value:string|null|undefined, options?:Intl.DateTimeFormatOptions) { if(!value) return "Not scheduled"; return new Date(value).toLocaleDateString("en-IN", options || {day:"numeric",month:"short",year:"numeric"}); }
export function daysUntil(date:string) { return Math.ceil((new Date(date+"T23:59:59Z").getTime()-Date.now())/86400000); }

export const canSchedule = (me?: Pick<Member,"role">) => me?.role === "Administrator" || me?.role === "GATC";
