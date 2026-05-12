"use client";

import Link from "next/link";
import { useState } from "react";
import { Copy, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { api, Deal } from "@/lib/api";
import { Badge, Card, PageHeader, PrimaryButton, RiskScoreCard, TextInput } from "@/components/ui";

export default function CreateDealPage() {
  const [form, setForm] = useState({
    buyer_name: "Demo Buyer",
    buyer_phone: "0790000000",
    seller_phone: "0791234567",
    seller_iban: "JO94CBJO0010000000000131000302",
    car_title: "Toyota Corolla 2019",
    amount_jod: 8000,
  });
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      setDeal(await api.createDeal(form));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create deal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Create Protected Deal"
        title="Reserve protected funds in the demo ledger."
        description="This creates a real deal row, simulated payment row, and audit log. No real payment integration is used."
      />

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <form onSubmit={submit} className="grid gap-4">
            <label className="grid gap-2 text-sm font-semibold text-slate-700">
              Buyer name
              <TextInput value={form.buyer_name} onChange={(e) => setForm({ ...form, buyer_name: e.target.value })} />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-slate-700">
              Buyer phone
              <TextInput value={form.buyer_phone} onChange={(e) => setForm({ ...form, buyer_phone: e.target.value })} />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-slate-700">
              Seller phone
              <TextInput value={form.seller_phone} onChange={(e) => setForm({ ...form, seller_phone: e.target.value })} />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-slate-700">
              Seller IBAN
              <TextInput value={form.seller_iban} onChange={(e) => setForm({ ...form, seller_iban: e.target.value })} />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-slate-700">
              Car title
              <TextInput value={form.car_title} onChange={(e) => setForm({ ...form, car_title: e.target.value })} />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-slate-700">
              Amount JOD
              <TextInput type="number" value={form.amount_jod} onChange={(e) => setForm({ ...form, amount_jod: Number(e.target.value) })} />
            </label>
            <PrimaryButton disabled={loading}>
              {loading ? <Loader2 className="animate-spin" size={18} /> : <LockKeyhole size={18} />}
              Reserve Protected Funds
            </PrimaryButton>
            {error ? <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p> : null}
          </form>
        </Card>

        {deal ? (
          <div className="grid gap-6">
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide text-mint">Protected Funds</p>
                  <h2 className="mt-2 text-3xl font-bold text-ink">{deal.amount_jod.toLocaleString()} JOD reserved</h2>
                  <p className="mt-3 text-sm leading-6 text-slate-600">Payment status: {deal.payment?.status} via {deal.payment?.provider}</p>
                </div>
                <Badge tone="green">
                  <ShieldCheck size={14} /> {deal.status}
                </Badge>
              </div>
            </Card>
            <RiskScoreCard score={deal.risk_score} level={deal.risk_level} />
            <Card>
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Deal Links</p>
              <div className="mt-4 grid gap-3">
                <DealLink label="Buyer link" href={`/buyer/deal/${deal.id}`} />
                <DealLink label="Seller link" href={`/seller/deal/${deal.id}`} />
              </div>
            </Card>
          </div>
        ) : (
          <Card className="flex min-h-96 items-center justify-center">
            <div className="max-w-md text-center">
              <LockKeyhole className="mx-auto text-mint" size={42} />
              <h2 className="mt-4 text-2xl font-bold text-ink">A protected deal will appear here.</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">The demo ledger starts as simulated_escrowed and can later be frozen by the AI Fraud Monitor.</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

function DealLink({ label, href }: { label: string; href: string }) {
  return (
    <Link href={href} className="focus-ring flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-ink transition hover:bg-white">
      <span>{label}</span>
      <span className="flex items-center gap-2 text-mint">
        Open <Copy size={16} />
      </span>
    </Link>
  );
}
