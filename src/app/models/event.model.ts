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
}
