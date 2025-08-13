import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from '@/app/models/subscription.model';
import { SubscriptionService } from '@core/services/subscription.service';

@Component({
  selector: 'app-edit-subscribed-users',
  standalone: true,
  templateUrl: './edit-subscribed-users.component.html',
  styleUrls: ['./edit-subscribed-users.component.scss'],
  imports: [FormsModule]
})
export class EditSubscribedUsersComponent {
  @Input() subscription!: Subscription;
  @Output() updated = new EventEmitter<void>();

  formData: any = {};

  constructor(
    private subscriptionService: SubscriptionService,
    public activeModal: NgbActiveModal
  ) {}

  ngOnInit() {
    this.formData = {
      planId: this.subscription.planId,
      startAt: this.subscription.startAt.split('T')[0],
      status: this.subscription.status,
      autoRenew: this.subscription.autoRenew
    };
  }

  save() {
    this.subscriptionService.update(this.subscription.id, this.formData).subscribe({
      next: () => {
        this.updated.emit();
        this.activeModal.close();
      },
      error: (err) => console.error('Error updating subscription', err)
    });
  }
}
