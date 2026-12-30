import { HttpClient, HttpHeaders, HttpParams } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { environment } from "@environment/environments";
import { SecurityAuthService } from "@core/services/auth.service";
import {
  BenefitAudit,
  BenefitDashboard,
  BenefitEvent,
  BenefitFilters,
  BenefitNotification,
  BenefitPage,
  BenefitPurchase,
  BenefitReview,
  BenefitReviewDetail,
  BenefitTask,
  BenefitTaskDetail,
  NotificationStatus,
  ReprocessPreview,
  ReprocessResult,
  ReprocessTarget,
  RetroactiveEventStatus,
  ReviewStatus,
  TaskRetryResponse,
} from "@/app/models/subscription-benefit.model";

@Injectable({ providedIn: "root" })
export class SubscriptionBenefitService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(SecurityAuthService);

  // apiUrl ya incluye /api
  private readonly api = `${environment.apiUrl}/subscriptions/benefits`;
  private readonly eventApi = `${environment.apiUrl}/subscriptions/retroactive-event`;

  // ---------- evento actual ----------

  getCurrentEvent(): Observable<RetroactiveEventStatus> {
    return this.http.get<RetroactiveEventStatus>(this.eventApi, this.options());
  }

  setCurrentEvent(eventId: number): Observable<RetroactiveEventStatus> {
    return this.http.put<RetroactiveEventStatus>(
      this.eventApi,
      { eventId },
      this.options()
    );
  }

  clearCurrentEvent(): Observable<RetroactiveEventStatus> {
    return this.http.delete<RetroactiveEventStatus>(
      this.eventApi,
      this.options()
    );
  }

  // ---------- consultas ----------

  getDashboard(): Observable<BenefitDashboard> {
    return this.http.get<BenefitDashboard>(
      `${this.api}/dashboard`,
      this.options()
    );
  }

  getPurchases(
    filters: BenefitFilters
  ): Observable<BenefitPage<BenefitPurchase> & { event: BenefitEvent }> {
    return this.http.get<
      BenefitPage<BenefitPurchase> & { event: BenefitEvent }
    >(`${this.api}/purchases`, this.options(filters));
  }

  getTasks(filters: BenefitFilters): Observable<BenefitPage<BenefitTask>> {
    return this.http.get<BenefitPage<BenefitTask>>(
      `${this.api}/tasks`,
      this.options(filters)
    );
  }

  getTask(id: number): Observable<BenefitTaskDetail> {
    return this.http.get<BenefitTaskDetail>(
      `${this.api}/tasks/${id}`,
      this.options()
    );
  }

  getReviews(filters: BenefitFilters): Observable<BenefitPage<BenefitReview>> {
    return this.http.get<BenefitPage<BenefitReview>>(
      `${this.api}/reviews`,
      this.options(filters)
    );
  }

  getReview(id: number): Observable<BenefitReviewDetail> {
    return this.http.get<BenefitReviewDetail>(
      `${this.api}/reviews/${id}`,
      this.options()
    );
  }

  getNotifications(
    filters: BenefitFilters
  ): Observable<BenefitPage<BenefitNotification>> {
    return this.http.get<BenefitPage<BenefitNotification>>(
      `${this.api}/notifications`,
      this.options(filters)
    );
  }

  getAudits(filters: BenefitFilters): Observable<BenefitPage<BenefitAudit>> {
    return this.http.get<BenefitPage<BenefitAudit>>(
      `${this.api}/audits`,
      this.options(filters)
    );
  }

  // ---------- acciones ----------

  /** No escribe nada ni reserva tickets. */
  previewReprocess(
    eventId: number,
    target: ReprocessTarget
  ): Observable<ReprocessPreview> {
    return this.http.post<ReprocessPreview>(
      `${this.api}/reprocess/preview`,
      { eventId, ...target },
      this.options()
    );
  }

  reprocess(
    eventId: number,
    target: ReprocessTarget,
    reason: string
  ): Observable<ReprocessResult> {
    return this.http.post<ReprocessResult>(
      `${this.api}/reprocess`,
      { eventId, ...target, reason },
      this.options()
    );
  }

  retryTask(
    id: number,
    eventId: number,
    reason: string
  ): Observable<TaskRetryResponse> {
    return this.http.post<TaskRetryResponse>(
      `${this.api}/tasks/${id}/retry`,
      { eventId, reason },
      this.options()
    );
  }

  closeReview(
    id: number,
    status: Exclude<ReviewStatus, "OPEN">,
    note: string
  ): Observable<BenefitReviewDetail> {
    return this.http.post<BenefitReviewDetail>(
      `${this.api}/reviews/${id}/close`,
      { status, note },
      this.options()
    );
  }

  reopenReview(id: number, note: string): Observable<BenefitReviewDetail> {
    return this.http.post<BenefitReviewDetail>(
      `${this.api}/reviews/${id}/reopen`,
      { note },
      this.options()
    );
  }

  retryNotification(
    id: number,
    reason: string
  ): Observable<{ id: number; status: NotificationStatus }> {
    return this.http.post<{ id: number; status: NotificationStatus }>(
      `${this.api}/notifications/${id}/retry`,
      { reason },
      this.options()
    );
  }

  // Cabecera explícita, como el resto de servicios: provideHttpClient no
  // registra los interceptores de clase de app.config
  private options(filters: BenefitFilters = {}): {
    headers: HttpHeaders;
    params: HttpParams;
  } {
    let params = new HttpParams();
    for (const [key, raw] of Object.entries(filters)) {
      const value = typeof raw === "string" ? raw.trim() : raw;
      if (value === "" || value === null || value === undefined) continue;
      params = params.set(key, value);
    }
    return {
      headers: new HttpHeaders({
        Authorization: `Bearer ${this.auth.getToken()}`,
      }),
      params,
    };
  }
}
