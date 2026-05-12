import type { Metadata } from "next";
import Link from "next/link";
import { BrainCircuit, ShieldCheck } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Thiqa | AI Trust Engine",
  description: "AI trust layer for high-value peer-to-peer car transactions in Jordan.",
};

const nav = [
  { href: "/buyer-check", label: "Check Seller" },
  { href: "/graph", label: "Fraud Graph" },
  { href: "/trader", label: "Trader Dashboard" },
  { href: "/deals/create", label: "Protected Deal" },
  { href: "/admin", label: "Admin Demo" },
];

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:justify-between">
            <Link href="/" className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-ink text-white">
                <ShieldCheck size={22} />
              </span>
              <span>
                <span className="block text-lg font-bold text-ink">Thiqa</span>
                <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
                  <BrainCircuit size={13} /> AI trust layer
                </span>
              </span>
            </Link>
            <nav className="flex flex-wrap gap-2">
              {nav.map((item) => (
                <Link key={item.href} href={item.href} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-ink">
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto min-h-[calc(100vh-88px)] max-w-7xl px-4 py-8 md:py-12">{children}</main>
      </body>
    </html>
  );
}
