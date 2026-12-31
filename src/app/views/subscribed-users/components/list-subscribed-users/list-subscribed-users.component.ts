import { Component, EventEmitter, Input, Output } from "@angular/core";
import { DatePipe, NgIf } from "@angular/common";
import type {
  Subscription as AppSubscription,

} from "@/app/models/subscription.model";
import { MasterDetailComponent } from "@/app/shared/master-detail/master-detail.component";

export type SubscriptionVariant = "pending" | "active" | "canceled";

@Component({
  selector: "app-list-subscribed-users",
  standalone: true,
  templateUrl: "./list-subscribed-users.component.html",
  imports: [NgIf, DatePipe, MasterDetailComponent],
})
export class ListSubscribedUsersComponent {
  @Input() items: AppSubscription[] = [];
  @Input() variant: SubscriptionVariant = "pending";
  @Input() empty = "No hay suscripciones para mostrar.";
  @Input() processingIds: Set<number> = new Set<number>();

  @Output() edit = new EventEmitter<AppSubscription>();
  @Output() delete = new EventEmitter<AppSubscription>();
  @Output() togglePayment = new EventEmitter<AppSubscription>();
  @Output() viewReceipt = new EventEmitter<AppSubscription>();

  readonly statusLabels: Record<string, string> = {
    pending_validation: "Por validar",
    active: "Activa",
    past_due: "Pago vencido",
    canceled_grace: "Cancelada, aún vigente",
    canceled_expired: "Cancelada",
  };

  get showReceipt(): boolean {
    return this.variant !== "canceled";
  }

  canValidate(sub: AppSubscription): boolean {
    return (
      this.variant === "pending" &&
      sub.status === "pending_validation" &&
      !sub.paymentValidated
    );
  }
}
