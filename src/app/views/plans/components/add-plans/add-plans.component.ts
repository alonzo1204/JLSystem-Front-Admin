import {Component, EventEmitter, Input, Output, TemplateRef, ViewChild} from '@angular/core';
import { PlanService } from '@core/services/plan.service';
import {NgbActiveModal, NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {FormsModule} from '@angular/forms';
import {NgClass} from '@angular/common';

@Component({
  selector: 'app-add-plans',
  templateUrl: './add-plans.component.html',
  imports: [
    FormsModule,
    NgClass
  ],
  styleUrls: ['./add-plans.component.scss']
})
export class AddPlansComponent {

  @Output() created = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();
  @ViewChild('createSuccessModal') createSuccessModal!: TemplateRef<any>;

  newPlan = {
    code: '',
    name: '',
    price: 0,
    interval: 'month',
    intervalCount: 1,
    isActive: true
  };

  showValidation = false;
  isLoading = false;

  constructor(private planService: PlanService, public activeModal: NgbActiveModal, private modalService: NgbModal) {}

  createPlan() {
    this.showValidation = true;

    if (!this.newPlan.name || !this.newPlan.code || !this.newPlan.interval || this.newPlan.price <= 0 || this.newPlan.intervalCount <= 0) {
      return;
    }

    this.isLoading = true;

    this.planService.createPlan(this.newPlan).subscribe({
      next: () => {
        this.isLoading = false;

        // Abre el modal de éxito
        this.modalService.open(this.createSuccessModal, { centered: true }).result.then(
          () => {
            this.created.emit();
            this.activeModal.close();
          },
          () => {

            this.created.emit();
            this.activeModal.close();
          }
        );
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Error al crear plan:', err);
      }
    });
  }

  onIntervalChange() {
    const mapping: Record<string, number> = {
      month: 1,
      quarter: 3,
      semester: 6,
      year: 12
    };
    this.newPlan.intervalCount = mapping[this.newPlan.interval] || 0;
  }

}
