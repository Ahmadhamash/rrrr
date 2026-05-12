"use client";

import { useState } from "react";
import { BrainCircuit, Loader2, Network, Sparkles } from "lucide-react";
import { api, VerifyResponse } from "@/lib/api";
import { Badge, Card, PageHeader, PrimaryButton, RiskScoreCard, SecondaryLink, TextInput } from "@/components/ui";

export default function BuyerCheckPage() {
  const [form, setForm] = useState({
    seller_phone: "0791234567",
    seller_iban: "JO94CBJO0010000000000131000302",
    car_title: "Toyota Corolla 2019",
    price_jod: 8000,
  });
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      setResult(await api.verifySeller(form));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to analyze seller.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Buyer AI Check"
        title="Analyze seller trust before sending money."
        description="Enter a seller phone, optional IBAN, car title, and price. Thiqa computes risk in the backend and asks AI to explain only the detected evidence."
      />

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <form onSubmit={submit} className="grid gap-4">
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
              Price JOD
              <TextInput type="number" value={form.price_jod} onChange={(e) => setForm({ ...form, price_jod: Number(e.target.value) })} />
            </label>
            <PrimaryButton disabled={loading}>
              {loading ? <Loader2 className="animate-spin" size={18} /> : <BrainCircuit size={18} />}
              Analyze Risk
            </PrimaryButton>
            {error ? <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p> : null}
          </form>
        </Card>

        {result ? (
          <div className="grid gap-6">
            <RiskScoreCard score={result.risk_score} level={result.risk_level} />
            <Card>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide text-mint">AI Evidence</p>
                  <h2 className="mt-2 text-2xl font-bold text-ink">{result.explanation.summary}</h2>
                </div>
                <Badge tone="blue">
                  <Sparkles size={14} /> {result.explanation.confidence}% confidence
                </Badge>
              </div>
              <ul className="mt-5 grid gap-3">
                {result.explanation.ai_evidence.map((item) => (
                  <li key={item} className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700">
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-5 rounded-lg border border-cyan-200 bg-cyan-50 p-4 text-sm font-semibold leading-6 text-cyan-800">AI Recommendation: {result.explanation.recommendation}</p>
            </Card>
            <Card>
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Graph Connections</p>
              <h2 className="mt-2 text-2xl font-bold text-ink">AI detected hidden relationship signals.</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">Linked phones</p>
                  <p className="mt-2 text-2xl font-bold text-ink">{result.graph_summary.linked_phone_count}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">Reported links</p>
                  <p className="mt-2 text-2xl font-bold text-ink">{result.graph_summary.connected_reported_phones.length}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">Baseline</p>
                  <p className="mt-2 text-2xl font-bold text-ink">{result.graph_summary.market_baseline_jod ?? "N/A"}</p>
                </div>
              </div>
              <div className="mt-5">
                <SecondaryLink href="/graph">
                  <Network size={18} /> Open AI Fraud Graph
                </SecondaryLink>
              </div>
            </Card>
          </div>
        ) : (
          <Card className="flex min-h-96 items-center justify-center">
            <div className="max-w-md text-center">
              <BrainCircuit className="mx-auto text-mint" size={42} />
              <h2 className="mt-4 text-2xl font-bold text-ink">AI Risk Score will appear here.</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">The backend checks reports, entity links, connected phones, and price baseline before AI writes the explanation.</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
