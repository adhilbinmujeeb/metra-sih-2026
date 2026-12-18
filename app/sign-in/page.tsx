import AuthForm from "@/app/auth-form";
import {safeReturnTo} from "@/app/auth";
export const dynamic="force-dynamic";
export default async function SignIn({searchParams}:{searchParams:Promise<{return_to?:string}>}){const {return_to}=await searchParams;return <AuthForm mode="sign-in" returnTo={safeReturnTo(return_to)}/>;}
