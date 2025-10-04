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

  // 👇 nuevos (coinciden con tu modelo Sequelize)
  accessType?: "public" | "subs_and_public" | "subs_only";
  autoEnrollAnchor?: "event_start" | "now";
}
