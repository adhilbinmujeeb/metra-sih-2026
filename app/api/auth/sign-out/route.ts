import { AuthError, checkAuthOrigin, signOut } from "@/app/auth";
export const dynamic="force-dynamic";
export async function POST(request:Request){try{checkAuthOrigin(request);return Response.json({ok:true},{headers:{"Set-Cookie":await signOut(request),"Cache-Control":"no-store"}});}catch(error){const status=error instanceof AuthError?error.status:503;return Response.json({error:"The account service is temporarily unavailable. Please try again."},{status});}}
