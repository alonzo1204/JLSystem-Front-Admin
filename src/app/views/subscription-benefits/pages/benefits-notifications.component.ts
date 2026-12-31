import { Component, OnInit, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { apiErrorCode } from "@core/helper/api-error";
import { SubscriptionBenefitService } from "@core/services/subscription-benefit.service";
import { BenefitNotification } from "@/app/models/subscription-benefit.model";
import { LimaDatePipe } from "@/app/shared/pipes/lima-date.pipe";
import { NOTIFICATION_STATUS, REASON, statusOf } from "../shared/benefit-labels";
import { confirmAction } from "../shared/confirm-action.component";
import { ListStateComponent } from "../shared/list-state.component";
import { PagedList } from "../shared/paged-list";
import { queryFilters } from "../shared/query-filters";

@Component({
  selector: "app-benefits-notifications",
  standalone: true,
  imports: [FormsModule, LimaDatePipe, ListStateComponent, RouterLink],
  templateUrl: "./benefits-notifications.component.html",
})
export class BenefitsNotificationsComponent implements OnInit {
  private readonly benefits = inject(SubscriptionBenefitService);
  private readonly modals = inject(NgbModal);

  readonly filters = queryFilters("status", "purchaseId", "clientId", "eventId");
  readonly list = new PagedList<BenefitNotification>(
    (filters) => this.benefits.getNotifications(filters),
    this.filters
  );
  readonly statuses = Object.entries(NOTIFICATION_STATUS);
  readonly status = (code: string) => statusOf(NOTIFICATION_STATUS, code);

  error: string | null = null;
  notice: string | null = null;

  ngOnInit(): void {
    this.list.reload();
  }

  /** lastError es un código conocido o el texto del proveedor de correo. */
  lastError(row: BenefitNotification): string {
    return row.lastError ? REASON[row.lastError] ?? row.lastError : "—";
  }

  canRetry(row: BenefitNotification): boolean {
    return row.status === "FAILED" || row.status === "UNCERTAIN";
  }

  retry(row: BenefitNotification): void {
    if (!this.canRetry(row)) return;
    const uncertain = row.status === "UNCERTAIN";
    this.error = null;
    this.notice = null;

    confirmAction(this.modals, {
      title: `Reenviar aviso #${row.id}`,
      message: `Se volverá a enviar el correo de la compra #${row.purchaseId}. No genera tickets nuevos.`,
      warning: uncertain
        ? "El correo pudo haber salido antes: el cliente podría recibirlo dos veces."
        : undefined,
      acknowledge: uncertain
        ? "Entiendo que el cliente podría recibir el correo repetido"
        : undefined,
      confirmLabel: "Reenviar",
      reasonLabel: "Motivo",
      run: (reason) => this.benefits.retryNotification(row.id, reason),
      onError: (error) => {
        if (apiErrorCode(error) !== "NOTIFICATION_NOT_RETRYABLE") return false;
        this.error = `El aviso #${row.id} cambió de estado. La lista se actualizó.`;
        this.list.reload();
        return true;
      },
    }).subscribe(() => {
      this.notice = `El aviso #${row.id} volvió a la cola de envío.`;
      this.list.reload();
    });
  }
}
