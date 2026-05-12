"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, BrainCircuit, DatabaseZap, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { Badge, Card, PageHeader, PrimaryButton } from "@/components/ui";

export default function AdminPage() {
  const [injectResult, setInjectResult] = useState<string | null>(null);
  const [monitorResult, setMonitorResult] = useState<{ checked_deal_ids: number[]; frozen_deal_ids: number[]; results: Array<Record<string, unknown>> } | null>(null);
  const [loading, setLoading] = useState<"inject" | "monitor" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function inject() {
    setLoading("inject");
    setError(null);
    try {
      const result = await api.injectReport();
      setInjectResult(`${result.message} Report ID ${result.report_id}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to inject report.");
    } finally {
      setLoading(null);
    }
  }

  async function runMonitor() {
    setLoading("monitor");
    setError(null);
    try {
      setMonitorResult(await api.runMonitor());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to run monitor.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin Demo"
        title="Inject a report, then let AI Fraud Monitor freeze risky escrowed deals."
        description="This is the hackathon moment: a new report enters the database, risk is re-evaluated, and the deal status changes from escrowed to frozen."
      />

      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <Card>
          <div className="grid gap-4">
            <PrimaryButton onClick={inject} disabled={loading !== null}>
              {loading === "inject" ? <Loader2 className="animate-spin" size={18} /> : <DatabaseZap size={18} />}
              Inject New Fraud Report
            </PrimaryButton>
            <PrimaryButton onClick={runMonitor} disabled={loading !== null}>
              {loading === "monitor" ? <Loader2 className="animate-spin" size={18} /> : <BrainCircuit size={18} />}
              Run AI Fraud Monitor
            </PrimaryButton>
            {error ? <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p> : null}
          </div>
        </Card>

        <div className="grid gap-6">
          <Card>
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Demo Results</p>
            <div className="mt-4 grid gap-3">
              <ResultLine active={Boolean(injectResult)} label={injectResult ?? "New report waiting to be inserted"} />
              <ResultLine active={Boolean(monitorResult)} label={monitorResult ? `Risk re-evaluated for ${monitorResult.checked_deal_ids.length} escrowed deal(s).` : "Risk re-evaluation waiting"} />
              <ResultLine active={Boolean(monitorResult?.frozen_deal_ids.length)} label={monitorResult?.frozen_deal_ids.length ? `Deal frozen: ${monitorResult.frozen_deal_ids.join(", ")}` : "Deal freeze waiting"} />
              <ResultLine active={Boolean(monitorResult?.frozen_deal_ids.length)} label={monitorResult?.frozen_deal_ids.length ? "Audit log created by ai_fraud_monitor." : "Audit log waiting"} />
            </div>
          </Card>

          {monitorResult ? (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide text-mint">AI Fraud Monitor</p>
                  <h2 className="mt-2 text-2xl font-bold text-ink">Frozen deal IDs: {monitorResult.frozen_deal_ids.length ? monitorResult.frozen_deal_ids.join(", ") : "None"}</h2>
                </div>
                <Badge tone={monitorResult.frozen_deal_ids.length ? "red" : "green"}>
                  <AlertTriangle size={14} /> monitor complete
                </Badge>
              </div>
              <div className="mt-5 grid gap-3">
                {monitorResult.results.map((result) => (
                  <div key={`${result.deal_id}`} className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700">
                    Deal {String(result.deal_id)}: {String(result.status_before)} {">"} {String(result.status_after)}. AI summary: {String(result.ai_summary)}
                  </div>
                ))}
              </div>
              {monitorResult.frozen_deal_ids.length ? (
                <div className="mt-5 flex flex-wrap gap-3">
                  {monitorResult.frozen_deal_ids.map((id) => (
                    <Link key={id} href={`/buyer/deal/${id}`} className="focus-ring rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-white">
                      Open Buyer Deal {id}
                    </Link>
                  ))}
                </div>
              ) : null}
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ResultLine({ active, label }: { active: boolean; label: string }) {
  return (
    <div className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm font-semibold ${active ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-slate-50 text-slate-500"}`}>
      <span className={`h-2.5 w-2.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-300"}`} />
      {label}
    </div>
  );
}
