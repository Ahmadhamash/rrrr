import Link from "next/link";
import { AlertTriangle, BadgeCheck, BrainCircuit, CheckCircle2, CircleDollarSign, LockKeyhole, ShieldCheck } from "lucide-react";
import type { Deal } from "@/lib/api";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={cn("rounded-lg border border-slate-200 bg-white p-5 shadow-fintech", className)}>{children}</section>;
}

export function Badge({ children, tone = "slate" }: { children: React.ReactNode; tone?: "green" | "yellow" | "red" | "blue" | "slate" }) {
  const tones = {
    green: "border-emerald-200 bg-emerald-50 text-emerald-700",
    yellow: "border-amber-200 bg-amber-50 text-amber-700",
    red: "border-rose-200 bg-rose-50 text-rose-700",
    blue: "border-cyan-200 bg-cyan-50 text-cyan-700",
    slate: "border-slate-200 bg-slate-50 text-slate-700",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function RiskScoreCard({ score, level }: { score: number; level: "green" | "yellow" | "red" }) {
  const tone = level === "red" ? "red" : level === "yellow" ? "yellow" : "green";
  const bar = level === "red" ? "bg-rose" : level === "yellow" ? "bg-gold" : "bg-mint";
  return (
    <Card className="min-h-52">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">AI Risk Engine</p>
          <h2 className="mt-3 text-4xl font-bold text-ink">{score}/100</h2>
        </div>
        <Badge tone={tone}>{level.toUpperCase()} risk</Badge>
      </div>
      <div className="mt-8 h-3 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={cn("h-full rounded-full", bar)} style={{ width: `${score}%` }} />
      </div>
      <p className="mt-5 text-sm leading-6 text-slate-600">Score computed by backend rules, then explained by Thiqa AI using only detected signals.</p>
    </Card>
  );
}

export function StatCard({ label, value, detail, icon }: { label: string; value: string; detail?: string; icon?: React.ReactNode }) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold text-ink">{value}</p>
          {detail ? <p className="mt-3 text-sm leading-6 text-slate-600">{detail}</p> : null}
        </div>
        {icon ? <div className="rounded-lg bg-slate-50 p-3 text-mint">{icon}</div> : null}
      </div>
    </Card>
  );
}

export function PrimaryButton({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { children: React.ReactNode }) {
  return (
    <button
      className={cn(
        "focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-ink px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function SecondaryLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-ink transition hover:bg-slate-50" href={href}>
      {children}
    </Link>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "focus-ring h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-ink placeholder:text-slate-400",
        props.className,
      )}
    />
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-7">
      <p className="text-sm font-semibold uppercase tracking-wide text-mint">{eyebrow}</p>
      <h1 className="mt-2 max-w-4xl text-3xl font-bold text-ink md:text-5xl">{title}</h1>
      <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">{description}</p>
    </div>
  );
}

export function DealTimeline({ deal }: { deal: Deal }) {
  const items = [
    { label: "Protected funds reserved", active: true, icon: <LockKeyhole size={18} /> },
    { label: "Seller delivery confirmation", active: deal.seller_confirmed, icon: <CheckCircle2 size={18} /> },
    { label: deal.status === "frozen" ? "AI Fraud Monitor freeze" : "Buyer receipt confirmation", active: deal.status === "frozen" || deal.buyer_confirmed, icon: deal.status === "frozen" ? <AlertTriangle size={18} /> : <ShieldCheck size={18} /> },
    { label: deal.status === "released" ? "Demo ledger released" : deal.status === "frozen" ? "Refund available" : "Awaiting final state", active: deal.status === "released" || deal.status === "frozen", icon: <CircleDollarSign size={18} /> },
  ];
  return (
    <ol className="grid gap-3">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-full", item.active ? "bg-mint text-white" : "bg-slate-100 text-slate-400")}>{item.icon}</span>
          <span className={cn("text-sm font-semibold", item.active ? "text-ink" : "text-slate-500")}>{item.label}</span>
        </li>
      ))}
    </ol>
  );
}

export function ProductBadgeRow() {
  return (
    <div className="flex flex-wrap gap-2">
      <Badge tone="blue">
        <BrainCircuit size={14} /> AI Risk Engine
      </Badge>
      <Badge tone="green">
        <ShieldCheck size={14} /> Protected deal layer
      </Badge>
      <Badge tone="slate">
        <BadgeCheck size={14} /> Demo ledger only
      </Badge>
    </div>
  );
}
