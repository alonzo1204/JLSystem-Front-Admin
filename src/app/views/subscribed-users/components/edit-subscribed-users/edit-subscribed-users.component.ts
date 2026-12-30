import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NgIf, formatDate } from "@angular/common";
import { NgbActiveModal } from "@ng-bootstrap/ng-bootstrap";

import {
  CompensationDecision,
  Subscription,
  SubscriptionStatus,
  SubscriptionUpdate,
} from "@/app/models/subscription.model";
import { LimaDatePipe } from "@/app/shared/pipes/lima-date.pipe";
import {
  apiErrorCode,
  apiErrorData,
  apiErrorMessage,
} from "@core/helper/api-error";
import { SubscriptionService } from "@core/services/subscription.service";

interface Overlap {
  id: number;
  startAt?: string;
  endAt?: string;
}

@Component({
  selector: "app-edit-subscribed-users",
  standalone: true,
  templateUrl: "./edit-subscribed-users.component.html",
  styleUrls: ["./edit-subscribed-users.component.scss"],
  imports: [FormsModule, NgIf, LimaDatePipe],
})
export class EditSubscribedUsersComponent implements OnInit {
  @Input() subscription!: Subscription;
  @Output() updated = new EventEmitter<void>();

  formData!: {
    planId: number;
    startAt: string; // yyyy-MM-dd en Lima, para el input date
    status: SubscriptionStatus;
    autoRenew: boolean;
  };

  loading = false;
  errorMsg: string | null = null;
  overlap: Overlap | null = null;

  /** El backend pidió decidir el límite total antes de cambiar el plan */
  decision: CompensationDecision | null = null;
  confirmedLimit: number | null = null;

  constructor(
    private subscriptionService: SubscriptionService,
    public activeModal: NgbActiveModal
  ) {}

  ngOnInit(): void {
    this.formData = {
      planId: this.subscription.planId,
      startAt: this.limaDay(this.subscription.startAt),
      status: this.subscription.status,
      autoRenew: this.subscription.autoRenew,
    };
  }

  private limaDay(value: string | Date | null | undefined): string {
    return value ? formatDate(value, "yyyy-MM-dd", "en-US", "-0500") : "";
  }

  /**
   * Solo lo que cambió: reenviar la fecha o el plan recalcula el periodo, y
   * con él los cruces con otras suscripciones.
   */
  private changes(): SubscriptionUpdate {
    const { planId, startAt, status, autoRenew } = this.formData;
    const saved = this.subscription;
    const body: SubscriptionUpdate = {};

    if (planId !== saved.planId) body.planId = planId;
    if (startAt && startAt !== this.limaDay(saved.startAt)) {
      body.startAt = `${startAt}T00:00:00-05:00`;
    }
    if (body.planId || body.startAt) body.recalcEnd = true;
    if (status !== saved.status) body.status = status;
    if (autoRenew !== saved.autoRenew) body.autoRenew = autoRenew;
    if (this.decision && body.planId && this.confirmedLimit !== null) {
      body.confirmedDuplicationLimit = this.confirmedLimit;
    }
    return body;
  }

  /** La decisión se calculó para otro plan */
  onPlanChange(): void {
    this.decision = null;
    this.confirmedLimit = null;
  }

  get validLimit(): boolean {
    const { decision, confirmedLimit } = this;
    return (
      !decision ||
      (Number.isInteger(confirmedLimit) &&
        confirmedLimit! >= decision.minLimit &&
        confirmedLimit! <= decision.maxLimit)
    );
  }

  save(): void {
    if (this.loading || !this.validLimit) return;

    const body = this.changes();
    if (!Object.keys(body).length) {
      this.activeModal.close();
      return;
    }

    this.loading = true;
    this.errorMsg = null;
    this.overlap = null;

    this.subscriptionService.update(this.subscription.id, body).subscribe({
      next: () => {
        this.loading = false;
        this.updated.emit();
        this.activeModal.close();
      },
      error: (error: unknown) => {
        this.loading = false;
        this.handleError(error);
      },
    });
  }

  private handleError(error: unknown): void {
    const data = apiErrorData(error);

    switch (apiErrorCode(error)) {
      case "DUPLICATION_COMPENSATION_DECISION_REQUIRED": {
        const decision = data as unknown as CompensationDecision;
        this.decision = decision;
        // Sugiere conservar la compensación, dentro de lo permitido
        this.confirmedLimit = Math.min(
          decision.maxLimit,
          Math.max(
            decision.minLimit,
            decision.newPlanLimit + decision.currentCompensation
          )
        );
        return;
      }
      case "DUPLICATION_USAGE_CHANGED":
        this.reload();
        return;
      case "SUBSCRIPTION_OVERLAP_DETECTED":
        this.overlap = data["overlappingSubscription"] as Overlap;
        break;
      case "SUBSCRIPTION_DATE_OVERLAP":
        this.overlap = { id: Number(data["overlappingSubscriptionId"]) };
        break;
    }
    this.errorMsg = apiErrorMessage(error, "Error al actualizar la suscripción");
  }

  /** Conserva lo escrito y lo compara con los datos nuevos. */
  private reload(): void {
    this.decision = null;
    this.confirmedLimit = null;
    this.loading = true;

    this.subscriptionService.listByClient(this.subscription.clientId).subscribe({
      next: (rows) => {
        this.loading = false;
        const fresh = rows.find((row) => row.id === this.subscription.id);
        if (!fresh) {
          this.errorMsg = "La suscripción ya no existe. Cierra y actualiza la lista.";
          return;
        }
        this.subscription = fresh;
        this.errorMsg = `La suscripción se usó mientras la editabas: ahora lleva ${fresh.duplicationUsed} de ${fresh.duplicationLimit} usos. Revisa los datos y guarda de nuevo.`;
      },
      error: (error: unknown) => {
        this.loading = false;
        this.errorMsg = apiErrorMessage(
          error,
          "La suscripción cambió y no se pudo recargar. Cierra y vuelve a abrirla."
        );
      },
    });
  }
}
