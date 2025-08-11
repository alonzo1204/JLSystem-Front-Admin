import { Client } from './client.model';
import { Plan } from './plan.model';

export interface Subscription {
  id?: number;
  status: 'active' | 'past_due' | 'canceled' | 'expired' | 'trial';
  startAt: string;
  endAt: string;
  autoRenew: boolean;
  canceledAt?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;

  // Relaciones
  client?: Client;
  plan?: Plan;
}
