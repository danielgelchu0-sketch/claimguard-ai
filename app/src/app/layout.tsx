import type { Metadata } from "next";
import "./globals.css";
import { WalletProviderWrapper } from "@/components/WalletProviderWrapper";

export const metadata: Metadata = {
  title: "ClaimGuard AI — Verifiable Web-to-Onchain Bounty Escrow",
  description:
    "Trustless Solana Devnet bounty escrow verified live by Firecrawl SHA-256 snapshots, ElevenLabs voice briefings, and Supabase Realtime.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#07090f] text-slate-100 antialiased">
        <WalletProviderWrapper>{children}</WalletProviderWrapper>
      </body>
    </html>
  );
}
