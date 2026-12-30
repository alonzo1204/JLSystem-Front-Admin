import { Component, OnInit, TemplateRef, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { apiErrorCode, apiErrorMessage } from "@core/helper/api-error";
import { SubscriptionBenefitService } from "@core/services/subscription-benefit.service";
import {
  BenefitReview,
  BenefitReviewDetail,
  ReviewStatus,
} from "@/app/models/subscription-benefit.model";
import { LimaDatePipe } from "@/app/shared/pipes/lima-date.pipe";
import { AuditListComponent } from "../shared/audit-list.component";
import { REASON, REVIEW_STATUS, SOURCE, statusOf, textOf } from "../shared/benefit-labels";
import { ConfirmOptions, confirmAction } from "../shared/confirm-action.component";
import { ListStateComponent } from "../shared/list-state.component";
import { PagedList } from "../shared/paged-list";
import { queryFilters } from "../shared/query-filters";

export const UNVERIFIED_RECIPIENT = "NOTIFICATION_RECIPIENT_UNVERIFIED";

@Component({
  selector: "app-benefits-reviews",
  standalone: true,
  imports: [AuditListComponent, FormsModule, LimaDatePipe, ListStateComponent, RouterLink],
  templateUrl: "./benefits-reviews.component.html",
})
export class BenefitsReviewsComponent implements OnInit {
  private readonly benefits = inject(SubscriptionBenefitService);
  private readonly modals = inject(NgbModal);

  readonly unverified = UNVERIFIED_RECIPIENT;
  readonly filters = queryFilters(
    "status", "reason", "purchaseId", "dni", "eventId", "recurred"
  );
  readonly list = new PagedList<BenefitReview>(
    (filters) => this.benefits.getReviews(filters),
    this.filters
  );
  readonly statuses = Object.entries(REVIEW_STATUS);
  readonly reasons = Object.entries(REASON);
  readonly status = (code: string) => statusOf(REVIEW_STATUS, code);
  readonly reason = (code: string | null) => textOf(REASON, code);
  readonly source = (code: string | null) => textOf(SOURCE, code);

  detail: BenefitReviewDetail | null = null;
  error: string | null = null;
  notice: string | null = null;

  ngOnInit(): void {
    this.list.reload();
  }

  openDetail(review: BenefitReview, template: TemplateRef<unknown>): void {
    this.error = null;
    this.benefits.getReview(review.id).subscribe({
      next: (detail) => {
        this.detail = detail;
        this.modals.open(template, { size: "lg", centered: true, scrollable: true });
      },
      error: (error: unknown) =>
        (this.error = apiErrorMessage(error, "No se pudo cargar la revisión.")),
    });
  }

  close(review: BenefitReview, status: Exclude<ReviewStatus, "OPEN">): void {
    const resolving = status === "RESOLVED";
    this.change(review, {
      title: `${resolving ? "Resolver" : "Descartar"} revisión #${review.id}`,
      message: resolving
        ? "Indica que la causa ya se corrigió. Si el caso reaparece, la revisión se abre de nuevo."
        : "Indica que el caso no requiere acción. Si reaparece, seguirá cerrada, pero señalada.",
      warning:
        "Cerrar una revisión no genera tickets. Para conceder el bonus, después hay que simular y reprocesar.",
      confirmLabel: resolving ? "Resolver" : "Descartar",
      run: (note) => this.benefits.closeReview(review.id, status, note),
    });
  }

  reopen(review: BenefitReview): void {
    this.change(review, {
      title: `Reabrir revisión #${review.id}`,
      message: "El caso volverá a quedar pendiente.",
      confirmLabel: "Reabrir",
      run: (note) => this.benefits.reopenReview(review.id, note),
    });
  }

  private change(
    review: BenefitReview,
    options: ConfirmOptions<BenefitReviewDetail>
  ): void {
    this.error = null;
    this.notice = null;
    confirmAction(this.modals, {
      ...options,
      reasonLabel: "Nota",
      onError: (error) => {
        const code = apiErrorCode(error);
        if (code !== "REVIEW_ALREADY_CLOSED" && code !== "REVIEW_ALREADY_OPEN") {
          return false;
        }
        this.error = `Otro administrador ya cambió la revisión #${review.id}. La lista se actualizó.`;
        this.list.reload();
        return true;
      },
    }).subscribe((updated) => {
      this.notice = `La revisión #${updated.id} quedó ${this.status(updated.status).label.toLowerCase()}.`;
      this.list.reload();
    });
  }
}
