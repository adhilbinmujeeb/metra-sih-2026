export async function headers(){return new Headers();}
export function redirect(path){throw new Error(`redirected to ${path}`);}
