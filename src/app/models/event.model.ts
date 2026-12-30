export interface Event {
  id?: number;
  eventCode?: string;

  name: string;
  startDate: string;
  endDate: string;

  price: number;
  ticketCount: number;
  description?: string;

  ticketsPerSlot: number;
  ticketsBought?: number;

  status: boolean;
  imageUrl?: string;

  qrEnabled: boolean;

  /** Solo entradas QR, sin sorteo ni bonus. No llega en el listado. */
  qrOnly?: boolean;

  // ============================
  // SISTEMA DE RIFA
  // ============================

  raffleMode?: "LEGACY" | "INCREMENTAL_POOL";

  raffleStatus?:
  | "NOT_STARTED"
  | "ACTIVE"
  | "FINALIZED"
  | "DRAWN";

  raffleBlockSize?: number;

  raffleCurrentCapacity?: number;

  /** Números ya generados con el sistema convencional */
  ticketsGenerated?: boolean;

  raffleMaxSuggested?: number;

  raffleManualExpansion?: boolean;

  autoTicketAssignment?: boolean;

  // ============================
  // ACCESO
  // ============================

  accessType?:
  | "public"
  | "subs_and_public"
  | "subs_only";

  autoEnrollAnchor?:
  | "event_start"
  | "now";
}