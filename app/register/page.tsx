import AuthForm from "@/app/auth-form";
import {safeReturnTo} from "@/app/auth";
export const dynamic="force-dynamic";
export default async function Register({searchParams}:{searchParams:Promise<{return_to?:string}>}){const {return_to}=await searchParams;return <AuthForm mode="register" returnTo={safeReturnTo(return_to)}/>;}
