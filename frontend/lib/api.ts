export type RiskSignal = {
  code: string;
  label: string;
  points: number;
  details: string;
};

export type AIExplanation = {
  summary: string;
  ai_evidence: string[];
  recommendation: string;
  confidence: number;
};

export type VerifyResponse = {
  seller_phone: string;
  seller_iban: string | null;
  car_title: string;
  price_jod: number;
  risk_score: number;
  risk_level: "green" | "yellow" | "red";
  signals: RiskSignal[];
  explanation: AIExplanation;
  graph_summary: {
    seller_phone: string;
    seller_iban: string | null;
    linked_phone_count: number;
    linked_phones: string[];
    connected_reported_phones: string[];
    reports: Array<Record<string, unknown>>;
    market_baseline_jod: number | null;
  };
};

export type Payment = {
  id: number;
  deal_id: number;
  amount_jod: number;
  status: string;
  provider: string;
  created_at: string;
};

export type AuditLog = {
  id: number;
  deal_id: number | null;
  actor: string;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
};

export type Deal = {
  id: number;
  buyer_name: string;
  buyer_phone: string;
  seller_phone: string;
  seller_iban: string | null;
  car_title: string;
  amount_jod: number;
  status: "escrowed" | "frozen" | "released" | "refunded" | "disputed";
  risk_score: number;
  risk_level: "green" | "yellow" | "red";
  buyer_confirmed: boolean;
  seller_confirmed: boolean;
  created_at: string;
  updated_at: string;
  payment: Payment | null;
  audit_logs: AuditLog[];
  buyer_link: string;
  seller_link: string;
};

export type TraderDashboard = {
  id: number;
  trader_name: string;
  phone: string;
  trust_score: number;
  completed_deals: number;
  disputes: number;
  average_confirmation_hours: number;
  verified: boolean;
  buyer_trust_rate: number;
  positioning: string;
};

export type FraudGraph = {
  seller_phone: string;
  nodes: Array<{ id: number; type: "phone" | "iban" | "trader" | "car"; value: string }>;
  links: Array<{ id: number; from_entity_id: number; to_entity_id: number; relation_type: string }>;
  reports: Array<{ id: number; reported_phone: string | null; reported_iban: string | null; report_text: string; source: string; confidence: number }>;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Request failed with status ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  verifySeller: (payload: { seller_phone: string; seller_iban?: string; car_title: string; price_jod: number }) =>
    request<VerifyResponse>("/verify-seller", { method: "POST", body: JSON.stringify(payload) }),
  createDeal: (payload: {
    buyer_name: string;
    buyer_phone: string;
    seller_phone: string;
    seller_iban?: string;
    car_title: string;
    amount_jod: number;
  }) => request<Deal>("/deals", { method: "POST", body: JSON.stringify(payload) }),
  getDeal: (id: string | number) => request<Deal>(`/deals/${id}`, { cache: "no-store" }),
  sellerConfirm: (id: string | number) => request<Deal>(`/deals/${id}/seller-confirm`, { method: "POST" }),
  buyerConfirm: (id: string | number) => request<Deal>(`/deals/${id}/buyer-confirm`, { method: "POST" }),
  injectReport: () => request<{ report_id: number; message: string; reported_phone: string; reported_iban: string }>("/demo/inject-report", { method: "POST" }),
  runMonitor: () =>
    request<{ checked_deal_ids: number[]; frozen_deal_ids: number[]; results: Array<Record<string, unknown>> }>("/demo/run-monitor", { method: "POST" }),
  traderDashboard: (id: number) => request<TraderDashboard>(`/trader/${id}/dashboard`, { cache: "no-store" }),
  graphForSeller: (phone: string) => request<FraudGraph>(`/graph/seller/${phone}`, { cache: "no-store" }),
};
