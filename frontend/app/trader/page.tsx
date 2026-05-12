"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Clock3, Loader2, ShieldCheck, Star, UsersRound } from "lucide-react";
import { api, TraderDashboard } from "@/lib/api";
import { Badge, Card, PageHeader, StatCard } from "@/components/ui";

export default function TraderPage() {
  const [trader, setTrader] = useState<TraderDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .traderDashboard(1)
      .then(setTrader)
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load trader dashboard."));
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Trader Dashboard"
        title="Verified traders can prove credibility before the buyer pays."
        description="Thiqa gives honest car traders a portable trust badge and protected deal history without turning into a marketplace."
      />

      {error ? <Card className="border-rose-200 bg-rose-50 text-rose-700">{error}</Card> : null}
      {!trader && !error ? (
        <Card className="flex min-h-80 items-center justify-center text-slate-600">
          <Loader2 className="mr-2 animate-spin" size={18} /> Loading trader trust profile
        </Card>
      ) : null}
      {trader ? (
        <div className="grid gap-6">
          <Card>
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-3xl font-bold text-ink">{trader.trader_name}</h2>
                  {trader.verified ? (
                    <Badge tone="green">
                      <BadgeCheck size={14} /> Verified Trader
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{trader.positioning}</p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-center">
                <p className="text-sm font-semibold uppercase text-emerald-700">Trust Score</p>
                <p className="mt-1 text-5xl font-bold text-emerald-800">{trader.trust_score}/100</p>
              </div>
            </div>
          </Card>

          <section className="grid gap-4 md:grid-cols-4">
            <StatCard label="Protected deals" value={`${trader.completed_deals}`} detail="Completed through Thiqa protection." icon={<ShieldCheck size={24} />} />
            <StatCard label="Disputes" value={`${trader.disputes}`} detail="Low dispute history." icon={<UsersRound size={24} />} />
            <StatCard label="Buyer trust rate" value={`${trader.buyer_trust_rate}%`} detail="Based on protected deal outcomes." icon={<Star size={24} />} />
            <StatCard label="Avg confirmation" value={`${trader.average_confirmation_hours}h`} detail="Fast delivery confirmation." icon={<Clock3 size={24} />} />
          </section>

          <Card>
            <p className="text-sm font-semibold uppercase tracking-wide text-mint">Trader Trust Badge</p>
            <h2 className="mt-2 text-2xl font-bold text-ink">Al-Amana Cars can show trust without asking buyers to rely on screenshots or reputation claims.</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Buyers see verified deal history, dispute rate, and confirmation speed. Traders keep selling wherever they already sell; Thiqa adds a trust and protected-funds layer around the transaction.
            </p>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
