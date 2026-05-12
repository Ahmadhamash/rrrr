"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, CircleDollarSign, Loader2, ShieldCheck } from "lucide-react";
import { api, Deal } from "@/lib/api";
import { Badge, Card, DealTimeline, PageHeader, PrimaryButton, RiskScoreCard, StatCard } from "@/components/ui";

export default function BuyerDealPage() {
  const params = useParams<{ id: string }>();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      setDeal(await api.getDeal(params.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load deal.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [params.id]);

  async function confirmReceipt() {
    setConfirming(true);
    setError(null);
    try {
      setDeal(await api.buyerConfirm(params.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to confirm receipt.");
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Buyer Deal"
        title="Track protected funds, risk, and delivery status."
        description="The buyer page reflects real deal status changes from the database, including AI Fraud Monitor freezes."
      />

      {loading ? <Card className="flex min-h-80 items-center justify-center text-slate-600"><Loader2 className="mr-2 animate-spin" size={18} /> Loading deal</Card> : null}
      {error ? <Card className="border-rose-200 bg-rose-50 text-rose-700">{error}</Card> : null}

      {deal ? (
        <div className="grid gap-6">
          {deal.status === "frozen" ? (
            <Card className="border-rose-200 bg-rose-50">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <Badge tone="red">
                    <AlertTriangle size={14} /> AI Fraud Monitor Alert
                  </Badge>
                  <h2 className="mt-3 text-3xl font-bold text-rose-950">Deal frozen. Refund available.</h2>
                  <p className="mt-3 text-sm leading-6 text-rose-800">Thiqa re-ran risk analysis after a new report and froze the demo ledger payment before release.</p>
                </div>
                <div className="rounded-lg border border-rose-200 bg-white p-5 text-center">
                  <p className="text-sm font-semibold uppercase text-rose-700">Refund Available</p>
                  <p className="mt-1 text-4xl font-bold text-rose-950">{deal.amount_jod.toLocaleString()} JOD</p>
                </div>
              </div>
            </Card>
          ) : null}

          <section className="grid gap-4 md:grid-cols-4">
            <StatCard label="Deal status" value={deal.status} detail="Stored in the deals table." icon={<ShieldCheck size={24} />} />
            <StatCard label="Payment status" value={deal.payment?.status ?? "N/A"} detail="Demo ledger state." icon={<CircleDollarSign size={24} />} />
            <StatCard label="Seller confirmed" value={deal.seller_confirmed ? "Yes" : "No"} detail="Delivery confirmation." icon={<ShieldCheck size={24} />} />
            <StatCard label="Buyer confirmed" value={deal.buyer_confirmed ? "Yes" : "No"} detail="Receipt confirmation." icon={<ShieldCheck size={24} />} />
          </section>

          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <RiskScoreCard score={deal.risk_score} level={deal.risk_level} />
            <Card>
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Deal Status Timeline</p>
              <div className="mt-4">
                <DealTimeline deal={deal} />
              </div>
            </Card>
          </div>

          <Card>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Buyer Confirmation</p>
                <h2 className="mt-2 text-2xl font-bold text-ink">Release only after safe delivery.</h2>
              </div>
              <PrimaryButton onClick={confirmReceipt} disabled={confirming || deal.buyer_confirmed || deal.status === "frozen"}>
                {confirming ? <Loader2 className="animate-spin" size={18} /> : <ShieldCheck size={18} />}
                {deal.status === "frozen" ? "Refund Available" : deal.buyer_confirmed ? "Receipt Confirmed" : "Confirm Receipt"}
              </PrimaryButton>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
