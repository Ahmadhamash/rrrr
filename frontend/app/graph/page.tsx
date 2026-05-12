"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, BrainCircuit, Loader2, Network } from "lucide-react";
import { api, FraudGraph } from "@/lib/api";
import { Badge, Card, PageHeader } from "@/components/ui";

export default function GraphPage() {
  const [graph, setGraph] = useState<FraudGraph | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .graphForSeller("0791234567")
      .then(setGraph)
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load graph."));
  }, []);

  const nodes = useMemo(() => {
    const seller = graph?.nodes.find((node) => node.type === "phone" && node.value === "0791234567");
    const iban = graph?.nodes.find((node) => node.type === "iban");
    const phones = graph?.nodes.filter((node) => node.type === "phone" && node.value !== "0791234567") ?? [];
    return { seller, iban, phones };
  }, [graph]);

  return (
    <div>
      <PageHeader
        eyebrow="AI Fraud Graph"
        title="Graph AI exposes hidden relationship patterns."
        description="The hackathon graph uses PostgreSQL entities and entity_links to reveal shared IBAN relationships between seller phones and reported phones."
      />

      {error ? <Card className="border-rose-200 bg-rose-50 text-rose-700">{error}</Card> : null}
      {!graph && !error ? (
        <Card className="flex min-h-80 items-center justify-center text-slate-600">
          <Loader2 className="mr-2 animate-spin" size={18} /> Loading graph
        </Card>
      ) : null}

      {graph ? (
        <div className="grid gap-6">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-mint">Graph Connections</p>
                <h2 className="mt-2 text-2xl font-bold text-ink">0791234567 {">"} IBAN {">"} reported phones</h2>
              </div>
              <Badge tone="blue">
                <BrainCircuit size={14} /> AI detected hidden relationships
              </Badge>
            </div>
            <div className="mt-8 grid items-center gap-4 lg:grid-cols-[1fr_auto_1.2fr_auto_1fr]">
              <GraphNode label="Seller phone" value={nodes.seller?.value ?? "0791234567"} tone="blue" />
              <Connector />
              <GraphNode label="Shared IBAN" value={nodes.iban?.value ?? "No IBAN"} tone="yellow" />
              <Connector />
              <div className="grid gap-3">
                {nodes.phones.map((phone) => (
                  <GraphNode key={phone.id} label="Connected phone" value={phone.value} tone={graph.reports.some((report) => report.reported_phone === phone.value) ? "red" : "slate"} />
                ))}
              </div>
            </div>
          </Card>

          <section className="grid gap-4 md:grid-cols-3">
            <Card>
              <Network className="text-reef" size={26} />
              <p className="mt-4 text-sm font-semibold text-slate-500">Entity links</p>
              <p className="mt-1 text-3xl font-bold text-ink">{graph.links.length}</p>
            </Card>
            <Card>
              <AlertTriangle className="text-rose" size={26} />
              <p className="mt-4 text-sm font-semibold text-slate-500">Reports in graph</p>
              <p className="mt-1 text-3xl font-bold text-ink">{graph.reports.length}</p>
            </Card>
            <Card>
              <BrainCircuit className="text-mint" size={26} />
              <p className="mt-4 text-sm font-semibold text-slate-500">AI interpretation</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">These are risk signals based on available data, not criminal proof.</p>
            </Card>
          </section>

          <Card>
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Report Evidence</p>
            <div className="mt-4 grid gap-3">
              {graph.reports.map((report) => (
                <div key={report.id} className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="red">{report.confidence}% confidence</Badge>
                    <span className="text-xs font-semibold uppercase text-slate-500">{report.source}</span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{report.report_text}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

function GraphNode({ label, value, tone }: { label: string; value: string; tone: "blue" | "yellow" | "red" | "slate" }) {
  const toneClass = {
    blue: "border-cyan-200 bg-cyan-50 text-cyan-800",
    yellow: "border-amber-200 bg-amber-50 text-amber-800",
    red: "border-rose-200 bg-rose-50 text-rose-800",
    slate: "border-slate-200 bg-slate-50 text-slate-800",
  }[tone];
  return (
    <div className={`rounded-lg border p-4 ${toneClass}`}>
      <p className="text-xs font-semibold uppercase">{label}</p>
      <p className="mt-2 break-words text-sm font-bold md:text-base">{value}</p>
    </div>
  );
}

function Connector() {
  return <div className="hidden h-0.5 w-12 bg-slate-300 lg:block" />;
}
