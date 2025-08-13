import { Component, EventEmitter, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { SubscriptionService } from '@core/services/subscription.service';

@Component({
  selector: 'app-add-subscribed-users',
  standalone: true,
  templateUrl: './add-subscribed-users.component.html',
  styleUrls: ['./add-subscribed-users.component.scss'],
  imports: [FormsModule]
})
export class AddSubscribedUsersComponent {
  @Output() created = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  formData: { clientId: number | null; planId: number | null; startAt: string } = {
    clientId: null,
    planId: null,
    startAt: ''
  };

  constructor(
    private subscriptionService: SubscriptionService,
    public activeModal: NgbActiveModal
  ) {}

  save() {
    // Validación simple
    if (this.formData.clientId == null || this.formData.planId == null || !this.formData.startAt) {
      console.error('Formulario incompleto');
      return;
    }

    // Crear payload limpio sin nulls
    const payload = {
      clientId: this.formData.clientId,
      planId: this.formData.planId,
      startAt: this.formData.startAt
    };

    this.subscriptionService.create(payload).subscribe({
      next: () => {
        this.created.emit();
        this.activeModal.close();
      },
      error: (err) => console.error('Error creating subscription', err)
    });
  }
}
