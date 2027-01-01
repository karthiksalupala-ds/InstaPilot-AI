import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { CookieBanner } from "@/components/CookieBanner";

export const metadata: Metadata = {
  title: "PilotGram — AI Agent & Reels Studio for Instagram",
  description:
    "Turn every Reel, comment, and DM into autopilot growth. Official Meta Graph API automation, AI DM replies, Reels Studio, and built-in CRM.",
  openGraph: {
    title: "PilotGram — AI Agent & Reels Studio for Instagram",
    description:
      "Turn every Reel, comment, and DM into autopilot growth with PilotGram.",
    images: ["/landing/hero-showcase.jpg"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PilotGram — AI Agent & Reels Studio for Instagram",
    description:
      "Turn every Reel, comment, and DM into autopilot growth with PilotGram.",
    images: ["/landing/hero-showcase.jpg"],
  },
  icons: {
    icon: "/logo.jpg",
    apple: "/logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f8f9fb] text-zinc-950 antialiased">
        <AppShell>{children}</AppShell>
        <CookieBanner />
      </body>
    </html>
  );
}
