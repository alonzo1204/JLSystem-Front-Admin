export interface Event {
  id?: number;
  eventCode?: string;
  name: string;
  startDate: string;
  endDate: string;
  price: number;
  ticketCount: number;
  description?: string;
  prize: number;
  status: boolean;
  imageUrl?: string;
}

