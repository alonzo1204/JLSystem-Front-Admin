import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from '@/app/models/subscription.model';
import { SubscriptionService } from '@core/services/subscription.service';
import { DatePipe } from '@angular/common';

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
    public activeModal: NgbActiveModal,
    private datePipe: DatePipe
  ) {}

  ngOnInit() {
    this.formData = {
      planId: this.subscription.planId,
      startAt: this.datePipe.transform(this.subscription.startAt, 'yyyy-MM-dd') || '',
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
