"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { BadgeCheck, Loader2, LockKeyhole, Truck } from "lucide-react";
import { api, Deal } from "@/lib/api";
import { Badge, Card, PageHeader, PrimaryButton, StatCard } from "@/components/ui";

export default function SellerDealPage() {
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

  async function confirmDelivery() {
    setConfirming(true);
    setError(null);
    try {
      setDeal(await api.sellerConfirm(params.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to confirm delivery.");
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Seller Deal"
        title="Proof of protected funds before delivery."
        description="The seller sees that funds are reserved in the demo ledger before handing over the car."
      />

      {loading ? <Card className="flex min-h-80 items-center justify-center text-slate-600"><Loader2 className="mr-2 animate-spin" size={18} /> Loading deal</Card> : null}
      {error ? <Card className="border-rose-200 bg-rose-50 text-rose-700">{error}</Card> : null}

      {deal ? (
        <div className="grid gap-6">
          <Card className="border-emerald-200 bg-emerald-50">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <Badge tone={deal.status === "frozen" ? "red" : "green"}>
                  <LockKeyhole size={14} /> {deal.status === "frozen" ? "Funds frozen" : "Funds Protected"}
                </Badge>
                <h2 className="mt-4 text-4xl font-bold text-emerald-950">{deal.amount_jod.toLocaleString()} JOD reserved</h2>
                <p className="mt-3 text-sm leading-6 text-emerald-800">Proof-of-funds certificate for {deal.car_title}. Provider: {deal.payment?.provider}.</p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white p-5">
                <p className="text-sm font-semibold text-slate-500">Buyer</p>
                <p className="mt-1 text-2xl font-bold text-ink">{deal.buyer_name}</p>
                <p className="mt-2 text-sm text-slate-500">{deal.buyer_phone}</p>
              </div>
            </div>
          </Card>

          <section className="grid gap-4 md:grid-cols-3">
            <StatCard label="Car title" value={deal.car_title} detail="Deal asset under Thiqa protection." icon={<Truck size={24} />} />
            <StatCard label="Payment status" value={deal.payment?.status ?? "N/A"} detail="Simulated money movement only." icon={<LockKeyhole size={24} />} />
            <StatCard label="Seller confirmed" value={deal.seller_confirmed ? "Yes" : "No"} detail="Delivery confirmation state." icon={<BadgeCheck size={24} />} />
          </section>

          <Card>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Delivery Confirmation</p>
                <h2 className="mt-2 text-2xl font-bold text-ink">Confirm car delivery after handover.</h2>
              </div>
              <PrimaryButton onClick={confirmDelivery} disabled={confirming || deal.seller_confirmed || deal.status === "frozen"}>
                {confirming ? <Loader2 className="animate-spin" size={18} /> : <Truck size={18} />}
                {deal.seller_confirmed ? "Delivery Confirmed" : "Confirm Car Delivery"}
              </PrimaryButton>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
