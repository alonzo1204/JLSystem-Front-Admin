import type { Client } from "./client.model";

export type SubmissionStatus = "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN";

/** Datos de la moto que llena el cliente */
export interface SubmissionInput {
  name: string;
  phone: string;
  brand: string;
  model: string;
  year: number;
  mileage: number;
  price: number;
  ownerCount: number | null;
  district: string;
  paymentMethod: string | null;
  lastMaintenance: string | null;
  soat: boolean;
  technicalInspection: boolean;
  description: string | null;
  imgUrls: string[];
}

export interface VehicleSubmission extends Omit<SubmissionInput, "price"> {
  id: number;
  status: SubmissionStatus;
  /** Cambia con cada edición del vendedor */
  revision: number;
  /** La base lo entrega como texto: "28500.00" */
  price: string;
  rejectionReason: string | null;
  reviewedAt: string | null;
  clientSeenAt: string | null;
  vehicleId: number | null;
  createdAt: string;
  /** Solo en la vista del cliente */
  isPublished?: boolean;
  /** Solo en la vista del panel */
  client?: Pick<Client, "id" | "firstName" | "lastName" | "email" | "phone" | "dni"> | null;
  vehicle?: { id: number; status: boolean } | null;
  declaration?: { version: string; ip: string | null; createdAt: string } | null;
}

/** Compromiso que el vendedor acepta en cada envío */
export interface SellerDeclaration {
  version: string;
  points: string[];
  warning: string;
  accept: string;
}

export interface SubmissionCounts {
  pending: number;
  approved: number;
  rejected: number;
}
