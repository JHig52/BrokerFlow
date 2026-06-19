export interface Contact {
  id: string;
  user_id: string;
  full_name: string;
  phone?: string;
  alt_phone?: string;
  email?: string;
  occupation?: string;
  address?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export type InteractionType = "call" | "message" | "site_visit" | "email" | "meeting" | "note";

export interface Interaction {
  id: string;
  deal_id: string;
  user_id: string;
  type: InteractionType;
  summary?: string;
  next_action?: string;
  next_action_date?: string; // ISO date YYYY-MM-DD
  created_at: string;
}

export type DocStatus = "not_requested" | "requested" | "received" | "rejected" | "expired";

export interface DealDocument {
  id: string;
  deal_id: string;
  doc_key: string;
  label: string;
  status: DocStatus;
  requested_at?: string;
  received_at?: string;
  expires_at?: string; // ISO date
  notes?: string;
  updated_at: string;
}
