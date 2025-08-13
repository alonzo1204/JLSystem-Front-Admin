import { Plan } from './plan.model';
import { Client } from './client.model';

export interface Subscription {
  id: number;
  clientId: number;
  planId: number;
  status: 'active' | 'past_due' | 'canceled' | 'expired' | 'trial';
  startAt: string;
  endAt: string;
  autoRenew: boolean;
  canceledAt?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;

  // Relaciones opcionales
  Plan?: Plan;
  Client?: Client;
}

export interface SubscriptionListResponse {
  count: number;
  rows: Subscription[];
}
