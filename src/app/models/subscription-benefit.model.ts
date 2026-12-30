// Contrato: JLSystem-Back/docs/subscriptions/ADMIN_BENEFITS_API.md

export type PurchaseBenefitStatus =
  | "APPLIED"
  | "POTENTIALLY_ELIGIBLE"
  | "PENDING_VALIDATION"
  | "BLOCKED"
  | "NOT_ELIGIBLE"
  | "REVIEW";
export type BenefitDiagnosis =
  | "NO_TASK"
  | "AUTOMATION_DISABLED"
  | "TASK_PENDING"
  | "TASK_FAILED"
  | "EVENT_SELECTED_LATE"
  | "VALIDATED_WITHOUT_BENEFIT";
export type TaskStatus =
  | "PENDING"
  | "RUNNING"
  | "DONE"
  | "REVIEW"
  | "SKIPPED"
  | "FAILED";
export type ReviewStatus = "OPEN" | "RESOLVED" | "DISMISSED";
export type NotificationStatus =
  | "PENDING"
  | "SENDING"
  | "SENT"
  | "FAILED"
  | "UNCERTAIN"
  | "SKIPPED";
export type ReprocessOutcome =
  | "ELIGIBLE"
  | "APPLIED"
  | "ALREADY_DUPLICATED"
  | "PENDING_VALIDATION"
  | "BLOCKED"
  | "REVIEW"
  | "NOT_ELIGIBLE"
  | "ERROR";
export type AuditTarget =
  | "EVENT"
  | "PURCHASE"
  | "CLIENT"
  | "TASK"
  | "REVIEW"
  | "SUBSCRIPTION"
  | "NOTIFICATION";

export interface BenefitEvent {
  id: number;
  name: string;
  eventCode: string | null;
}

export interface BenefitClient {
  /** null si el DNI no tiene cuenta */
  id: number | null;
  firstName: string;
  lastName: string;
  dni: string;
}

export interface BenefitAutomation {
  automationEnabled: boolean;
  schemaReady: boolean;
  operational: boolean;
  blockReason: string | null;
  changedByAdminId: number | null;
  changedAt: string | null;
  /** Solo lo informa el dashboard */
  adminSchemaReady?: boolean;
}

export interface RetroactiveEventStatus extends BenefitAutomation {
  event: BenefitEvent | null;
}

export interface BenefitDashboard {
  event: BenefitEvent | null;
  automation: BenefitAutomation;
  purchases: {
    total: number;
    eligible: number;
    withBonus: number;
    potentiallyEligibleWithoutBonus: number;
    byStatus: Record<PurchaseBenefitStatus, number>;
    withoutBonusByDiagnosis: Record<BenefitDiagnosis, number>;
  } | null;
  tickets: {
    original: number;
    originalValidated: number;
    bonus: number;
  } | null;
  subscriptions: { consumedBenefit: number } | null;
  tasks: Record<TaskStatus, number> | null;
  reviews: Record<ReviewStatus, number> | null;
  notifications: Record<NotificationStatus, number> | null;
  blockReasons: {
    status: PurchaseBenefitStatus;
    reason: string;
    count: number;
  }[];
}

/** Valor de un filtro; vacío o null no se envía */
export type FilterValue = string | number | boolean | null | undefined;
export type BenefitFilters = Record<string, FilterValue>;

export interface BenefitPage<T> {
  count: number;
  limit: number;
  offset: number;
  rows: T[];
}

export interface BenefitPurchase {
  purchaseId: number;
  client: BenefitClient;
  purchasedAt: string;
  validated: boolean;
  validationStatus: string | null;
  originalTickets: number;
  bonusTickets: number;
  bonusUserId: number | null;
  originalSubscriptionId: number | null;
  grantingSubscriptionId: number | null;
  benefitStatus: PurchaseBenefitStatus;
  blockReason: string | null;
  diagnosis: BenefitDiagnosis | null;
  taskId: number | null;
  requiresReview: boolean;
  openReviews: number;
  appliedAt: string | null;
  source: string | null;
  eligibility: string | null;
  usage: string | null;
}

/** Exactamente uno: purchaseId, clientId o dni */
export interface ReprocessTarget {
  purchaseId?: number;
  clientId?: number;
  dni?: string;
  afterPurchaseId?: number;
}

export interface ReprocessItem {
  purchaseId: number;
  outcome: ReprocessOutcome;
  reason: string | null;
  requiresReview: boolean;
  reviewReason: string | null;
  subscriptionId: number | null;
  eligibility: string | null;
  bonusUserId: number | null;
  bonusTickets: number;
  consumesNewUsage: boolean;
}

export interface ReprocessSummary {
  evaluated: number;
  alreadyDuplicated: number;
  pendingValidation: number;
  blocked: number;
  review: number;
  notEligible: number;
  failed: number;
  bonusTickets: number;
  newUsages: number;
  reviewReasons: Record<string, number>;
}

interface ReprocessResponse {
  scope: "PURCHASE" | "CLIENT";
  event: BenefitEvent;
  purchases: ReprocessItem[];
  nextAfterPurchaseId: number | null;
}

export interface ReprocessPreview extends ReprocessResponse {
  simulation: true;
  summary: ReprocessSummary & { eligible: number };
  subscriptions: {
    subscriptionId: number;
    duplicationLimit: number;
    currentUsed: number;
    projectedUsed: number;
  }[];
}

export interface ReprocessResult extends ReprocessResponse {
  simulation: false;
  auditId: number;
  stoppedBy: string | null;
  summary: ReprocessSummary & { applied: number };
}

export interface BenefitAudit {
  id: number;
  action: string;
  /** null: lo registró el sistema */
  adminId: number | null;
  eventId: number | null;
  targetType: AuditTarget;
  targetId: number | null;
  reason: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export interface BenefitTask {
  id: number;
  subscriptionId: number;
  source: string;
  status: TaskStatus;
  outcome: string | null;
  eventId: number | null;
  attempts: number;
  runAt: string;
  effectiveAt: string;
  leaseUntil: string | null;
  lastError: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** null: todavía no se procesó */
  evaluated: number | null;
  applied: number | null;
  failed: number | null;
  authorizedByAdminId: number | null;
  authorizedAt: string | null;
  authorizedEventId: number | null;
  client: BenefitClient | null;
  retryable: boolean;
}

export interface BenefitTaskDetail extends BenefitTask {
  results: Record<string, unknown>[];
  audits: BenefitAudit[];
}

export interface TaskRetryResponse {
  task: BenefitTaskDetail;
  automationEnabled: boolean;
}

export interface BenefitReview {
  id: number;
  purchaseId: number;
  reason: string;
  source: string;
  subscriptionId: number | null;
  eventId: number | null;
  status: ReviewStatus;
  occurrences: number;
  recurredAfterClosure: boolean;
  createdAt: string;
  updatedAt: string;
  /** null si la compra ya no existe */
  purchase: { ticketsBought: number; validated: boolean } | null;
  client: BenefitClient | null;
  lastClosure: {
    status: ReviewStatus;
    adminId: number | null;
    resolvedAt: string;
    note: string;
  } | null;
}

export interface BenefitReviewDetail extends BenefitReview {
  audits: BenefitAudit[];
}

export interface BenefitNotification {
  id: number;
  bonusUserId: number;
  purchaseId: number;
  eventId: number;
  clientId: number;
  status: NotificationStatus;
  attempts: number;
  runAt: string;
  lastError: string | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}
