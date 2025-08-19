// src/app/models/subscription.model.ts
import { Plan } from "./plan.model";
import { Client } from "./client.model";

export type SubscriptionStatus =
  | "pending_validation"
  | "active"
  | "past_due"
  | "canceled_grace"
  | "canceled_expired";

export interface Subscription {
  id: number;
  clientId: number;
  planId: number;

  status: SubscriptionStatus;
  paymentValidated: boolean;

  startAt: string | Date;
  endAt: string | Date;
  autoRenew: boolean;
  receiptImageUrl?: string;
  canceledAt?: string | Date;
  notes?: string;

  createdAt?: string | Date;
  updatedAt?: string | Date;

  // Relaciones opcionales
  Plan?: Plan;
  Client?: Client;
}

export interface SubscriptionListResponse {
  count: number;
  rows: Subscription[];
}
