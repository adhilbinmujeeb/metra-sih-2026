import type { Plugin } from "vite";

/**
 * The downloaded project retains this Vite hook for compatibility with its
 * hosting configuration. Authentication now lives in the application, so no
 * platform identity headers or local mock account are injected here.
 */
export function sites(_options:{mockAuth:boolean}):Plugin{return {name:"metra-custom-auth"};}
