import type { Metadata } from "next";
import "./globals.css";
import "./portal-overrides.css";
export const metadata: Metadata = {
  title: "Metra — Legal Metrology Portal",
  description: "Manage instrument verification, field inspections, and digital certificates in one place.",
  icons: {icon:"/favicon.svg",shortcut:"/favicon.svg"}
};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>) {
  return <html lang="en"><body className="antialiased">{children}</body></html>;
}
