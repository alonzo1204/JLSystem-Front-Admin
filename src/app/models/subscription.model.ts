// src/app/models/subscription.model.ts

import { Plan } from "./plan.model";
import { Client } from "./client.model";

export type SubscriptionStatus =
  | "pending_validation"
  | "active"
  | "past_due"
  | "canceled_grace"
  | "canceled_expired";

export interface DuplicationLogItem {
  usageNumber: number;

  eventId: number;
  eventName?: string | null;
  eventCode?: string | null;

  originalUserId: number;
  bonusUserId: number;

  ticketsDuplicated: number;

  assignedTicketNumbers?: string[];
  assignmentId?: string | null;

  status: "APPLIED" | "REVERTED";

  appliedAt: string | Date;
  revertedAt?: string | Date | null;
  revertedReason?: string | null;
}

export interface Subscription {
  id: number;

  clientId: number;
  planId: number;

  status: SubscriptionStatus;
  paymentValidated: boolean;

  startAt: string | Date;
  endAt: string | Date;

  autoRenew: boolean;

  receiptImageUrl?: string | null;
  canceledAt?: string | Date | null;
  notes?: string | null;

  // ==========================================
  // DUPLICIDAD POR SUSCRIPCIÓN
  // ==========================================

  duplicationLimit: number;
  duplicationUsed: number;
  duplicationLog: DuplicationLogItem[];
  lastDuplicationAt?: string | Date | null;

  createdAt?: string | Date;
  updatedAt?: string | Date;

  // ==========================================
  // RELACIONES DEVUELTAS POR EL BACKEND
  // ==========================================

  plan?: Plan;
  client?: Client;
}

/** Cambios que admite PUT /subscriptions/:id */
export interface SubscriptionUpdate {
  planId?: number;
  startAt?: string;
  recalcEnd?: boolean;
  status?: SubscriptionStatus;
  autoRenew?: boolean;
  /** Límite total; solo si el backend pidió decidirlo */
  confirmedDuplicationLimit?: number;
}

/** Datos del 409 DUPLICATION_COMPENSATION_DECISION_REQUIRED */
export interface CompensationDecision {
  currentLimit: number;
  previousPlanLimit: number;
  newPlanLimit: number;
  currentCompensation: number;
  duplicationUsed: number;
  minLimit: number;
  maxLimit: number;
}

export interface SubscriptionListResponse {
  count: number;
  rows: Subscription[];
}