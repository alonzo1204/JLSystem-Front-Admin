import { Component, EventEmitter, Input, Output, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NgIf, DatePipe } from "@angular/common";
import { NgbActiveModal } from "@ng-bootstrap/ng-bootstrap";

import { Subscription } from "@/app/models/subscription.model";
import { SubscriptionService } from "@core/services/subscription.service";

type Status =
  | "pending_validation"
  | "active"
  | "past_due"
  | "canceled_grace"
  | "canceled_expired";

@Component({
  selector: "app-edit-subscribed-users",
  standalone: true,
  templateUrl: "./edit-subscribed-users.component.html",
  styleUrls: ["./edit-subscribed-users.component.scss"],
  imports: [FormsModule, NgIf, DatePipe],
  providers: [DatePipe],
})
export class EditSubscribedUsersComponent {
  @Input() subscription!: Subscription;
  @Output() updated = new EventEmitter<void>();

  formData!: {
    planId: number;
    startAt: string;             // yyyy-MM-dd para el input date
    status: Status;
    autoRenew: boolean;
    receiptImageUrl?: string | null;
  };

  loading = false;
  errorMsg: string | null = null;

  private date = inject(DatePipe);

  constructor(
    private subscriptionService: SubscriptionService,
    public activeModal: NgbActiveModal
  ) {}

  ngOnInit() {
    this.formData = {
      planId: this.subscription.planId,
      startAt: this.formatYmd(this.subscription.startAt),
      status: this.subscription.status as Status,
      autoRenew: this.subscription.autoRenew,
      receiptImageUrl: this.subscription.receiptImageUrl ?? ""
    };
  }

  private formatYmd(v: string | Date | undefined | null): string {
    if (!v) return "";
    // yyyy-MM-dd respetando zona
    const d = new Date(v);
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
    // O bien: return this.date.transform(v, "yyyy-MM-dd") ?? "";
  }

  async save() {
    this.loading = true;
    this.errorMsg = null;

    // payload al back
    const payload = {
      planId: this.formData.planId,
      startAt: this.formData.startAt,           // el back hace new Date(...)
      status: this.formData.status,             // acepta todos los estados
      autoRenew: this.formData.autoRenew,
      receiptImageUrl: this.formData.receiptImageUrl || null,
      recalcEnd: true                           // fuerza recalcular endAt
    };

    this.subscriptionService.update(this.subscription.id, payload).subscribe({
      next: () => {
        this.loading = false;
        this.updated.emit();
        this.activeModal.close();
      },
      error: (err) => {
        this.loading = false;
        console.error("Error updating subscription", err);
        this.errorMsg =
          err?.error?.message ||
          err?.message ||
          "Error al actualizar la suscripción";
      },
    });
  }
}
