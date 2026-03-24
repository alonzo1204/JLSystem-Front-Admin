export interface User {
  documentType: 'DNI',
  id?: number;
  firstName: string;
  lastName: string;
  dni: string;
  phone: string;
  location?: string;
  amountPaid?: number;
  partialAmountPaid?: number;
  paymentImage?: string;
  status?: boolean;
  code?: string;
  eventId: number;
  ticketsBought: number;
  imgQr: string,
  statusQr: boolean,
  event?: {
    id: number;
    name: string;
    startDate: string;
    endDate: string;

  };
}
