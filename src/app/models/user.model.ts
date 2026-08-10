export interface User {
  documentType: "DNI";

  id?: number;

  firstName: string;
  lastName: string;

  email?: string | null;

  dni: string;
  phone: string;

  location?: string | null;

  amountPaid?: number;
  partialAmountPaid?: number;

  paymentImage?: string | null;

  hasPaid?: boolean;

  status?: boolean;

  code?: string;

  eventId: number;

  ticketsBought: number;

  imgQr?: string | null;

  statusQr?: boolean;


  // =====================================================
  // AUTO ENROLL / SUSCRIPCIÓN ANTERIOR
  // =====================================================

  isFromSubscription?: boolean;

  subIdSnapshot?: number | null;

  autoNote?: string | null;


  // =====================================================
  // SUSCRIPCIÓN AL MOMENTO DE LA COMPRA
  // =====================================================

  hadActiveSubscriptionAtPurchase?: boolean;

  subscriptionIdAtPurchase?: number | null;

  subscriptionCheckedAt?: string | null;

  subscriptionSnapshot?: {
    id?: number;

    clientId?: number;

    planId?: number;

    status?: string;

    startAt?: string;

    endAt?: string;

    autoRenew?: boolean;

    paymentValidated?: boolean;
  } | null;


  // =====================================================
  // BONUS / DUPLICACIÓN POR SUSCRIPCIÓN
  // =====================================================

  isSubscriptionBonus?: boolean;

  subscriptionBonusOfUserId?: number | null;


  // =====================================================
  // OCR / VALIDACIÓN DE PAGO
  // =====================================================

  ocrStatus?: string;

  validationStatus?: string;

  paymentNotificationId?: number | null;

  ocrTransaction?: Record<string, any> | null;

  ocrError?: string | null;

  ocrAttempts?: number;

  matchScore?: number | null;

  ocrStartedAt?: string | null;

  ocrFinishedAt?: string | null;

  matchedAt?: string | null;


  // =====================================================
  // EVENTO
  // =====================================================

  event?: {
    id: number;

    name: string;

    startDate: string;

    endDate: string;

    eventCode?: string;
  };
}