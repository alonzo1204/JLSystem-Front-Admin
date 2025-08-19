import { Component, EventEmitter, Input, Output } from "@angular/core";
import { NgFor, NgIf, DatePipe, NgClass } from "@angular/common"; // 👈 NgIf aquí
import type { Subscription as AppSubscription } from "@/app/models/subscription.model";

type Variant = "pending" | "active" | "canceled";

@Component({
  selector: "app-list-subscribed-users",
  standalone: true,
  templateUrl: "./list-subscribed-users.component.html",
  styleUrls: ["./list-subscribed-users.component.scss"],
  imports: [NgFor, NgIf, DatePipe, NgClass],
})
export class ListSubscribedUsersComponent {
  @Input() items: AppSubscription[] = [];
  @Input() variant: Variant = "pending";
  @Input() processingIds: Set<number> = new Set<number>();

  @Output() edit = new EventEmitter<AppSubscription>();
  @Output() delete = new EventEmitter<AppSubscription>();
  @Output() togglePayment = new EventEmitter<AppSubscription>();
  @Output() viewReceipt = new EventEmitter<AppSubscription>();
  trackById = (_: number, s: AppSubscription) => s.id;
  selectedReceiptUrl: string | null = null;

  badgeClass(s: AppSubscription["status"]) {
    return {
      "bg-secondary": s === "pending_validation",
      "bg-success": s === "active",
      "bg-warning": s === "past_due",
      "bg-info": s === "canceled_grace",
      "bg-danger": s === "canceled_expired",
    };
  }

  get showValidationCol() {
    return this.variant === "pending";
  }
  get showAutoRenewCol() {
    return this.variant !== "pending";
  }
  get showReceiptCol() {
    return this.variant === "pending" || this.variant === "active";
  }

  onEdit(sub: AppSubscription) {
    this.edit.emit(sub);
  }
  onDelete(sub: AppSubscription) {
    this.delete.emit(sub);
  }

  onTogglePayment(sub: AppSubscription, ev: Event) {
    if (this.variant !== "pending") return;
    const input = ev.target as HTMLInputElement;
    if (sub.status !== "pending_validation" || sub.paymentValidated) {
      input.checked = !!sub.paymentValidated;
      return;
    }
    this.togglePayment.emit(sub);
  }

  onViewReceipt(sub: AppSubscription) {
    if (sub.receiptImageUrl) this.viewReceipt.emit(sub);
  }
}
