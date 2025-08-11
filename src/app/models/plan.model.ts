export interface Plan {
  id?: number;
  code: string;
  name: string;
  interval: 'week' | 'month' | 'quarter' | 'semester' | 'year';
  intervalCount: number;
  price: number;
  currency: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
