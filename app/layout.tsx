import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IntentVault — Confidential Intent Guard",
  description: "Policy-first confidential cross-chain intent previews powered by NEAR Intents.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
