import Link from "next/link";
import { ArrowRight, BadgeCheck, BrainCircuit, CircleDollarSign, Network, ShieldCheck } from "lucide-react";
import { Card, ProductBadgeRow, SecondaryLink, StatCard } from "@/components/ui";

export default function HomePage() {
  return (
    <div className="grid gap-8">
      <section className="grid gap-8 rounded-lg border border-slate-200 bg-white p-6 shadow-fintech md:grid-cols-[1.2fr_0.8fr] md:p-8">
        <div>
          <ProductBadgeRow />
          <h1 className="mt-6 max-w-3xl text-4xl font-bold text-ink md:text-6xl">Thiqa</h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-600">
            Thiqa is an AI trust layer for high-value peer-to-peer car transactions in Jordan.
          </p>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-500">
            It is not a marketplace, not a bank, and not a financing app. Thiqa checks hidden risk signals, lets verified traders prove trust, and simulates protected funds with a demo ledger.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/buyer-check" className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-ink px-5 text-sm font-semibold text-white transition hover:bg-slate-800">
              Check Seller <ArrowRight size={18} />
            </Link>
            <SecondaryLink href="/deals/create">Create Protected Deal</SecondaryLink>
            <SecondaryLink href="/trader">Trader Dashboard</SecondaryLink>
            <SecondaryLink href="/admin">Demo Admin</SecondaryLink>
          </div>
        </div>
        <div className="grid content-start gap-4">
          <StatCard label="AI Risk Engine" value="90/100" detail="Detects reports, shared IBAN links, connected phones, and pricing anomalies." icon={<BrainCircuit size={24} />} />
          <StatCard label="Protected Funds" value="Demo ledger" detail="Reserved, frozen, released, or refunded states without real payment movement." icon={<CircleDollarSign size={24} />} />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <Network className="text-reef" size={26} />
          <h2 className="mt-4 text-xl font-bold text-ink">Graph AI</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Shows how one seller phone connects to an IBAN and reported phones through PostgreSQL entity links.</p>
        </Card>
        <Card>
          <BadgeCheck className="text-mint" size={26} />
          <h2 className="mt-4 text-xl font-bold text-ink">Trader Trust Badge</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Helps honest car traders show verified reputation without becoming a marketplace.</p>
        </Card>
        <Card>
          <ShieldCheck className="text-gold" size={26} />
          <h2 className="mt-4 text-xl font-bold text-ink">AI Fraud Monitor</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Rechecks escrowed deals after new reports and freezes risky deals in the database.</p>
        </Card>
      </section>
    </div>
  );
}
