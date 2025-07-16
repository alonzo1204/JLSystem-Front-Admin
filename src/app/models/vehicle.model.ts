// src/app/models/vehicle.model.ts
export interface Vehicle {
  id?: number;
  name: string;
  brand: string;
  model?: string;
  year?: number | null;
  technicalInspection?: boolean;
  description: string;
  soat?: boolean;
  mileage?: number | null;
  lastMaintenance?: string; // formato ISO YYYY-MM-DD
  price: number | null;
  status: boolean;
  type?: string; // moto, auto, SUV, etc.
  district?: string;
  ownerCount?: number | null;
  paymentMethod?: string; // cash, transfer, etc.
  imgUrls: string[];
}
