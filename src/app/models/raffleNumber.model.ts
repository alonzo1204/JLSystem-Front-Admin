export interface RaffleNumber {
  number: string;
  code: string;
  dni: string;
  name: string;
  emails: string[];
  userId?: number;
  eventId?: number;
  ticketIndex?: number;
}

export interface GenerateRaffleNumbersRequest {
  eventId: number;
  numbersPerTicket: number;
}

export interface GenerateRaffleNumbersResponse {
  message: string;
  perTicket: number;
  totalUsers: number;
  totalNumbers: number;
  suffixLimit: number;
  preview: RaffleNumber[];
}

export interface RaffleNumbersResponse {
  count: number;
  numbers: RaffleNumber[];
}

export interface RaffleNumbersByDniResponse {
  total: number;
  dni: string;
  eventId: number | null;
  tickets: string[];
  message?: string; // ✅ <-- Agregado
}

export interface GroupedTickets {
  dni: string;
  name: string;
  emails: string[];
  code: string;
  numbers: string[];
}
