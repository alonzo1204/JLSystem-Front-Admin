import {Component, EventEmitter, Input, Output, OnInit, ViewChild, TemplateRef} from '@angular/core';
import { apiErrorMessage } from '@core/helper/api-error';
import { PlanService } from '@core/services/plan.service';
import {NgbActiveModal, NgbModal} from '@ng-bootstrap/ng-bootstrap';
import { FormsModule } from '@angular/forms';
import { NgClass, NgIf } from '@angular/common';
import { Plan } from '@/app/models/plan.model';

@Component({
  selector: 'app-edit-plans',
  templateUrl: './edit-plans.component.html',
  imports: [FormsModule, NgClass, NgIf],
  styleUrls: ['./edit-plans.component.scss'],
})
export class EditPlansComponent implements OnInit {

  @Input() plan!: Plan;
  @Output() updated = new EventEmitter<void>();
  @ViewChild('updateSuccessModal') updateSuccessModal!: TemplateRef<any>;

  editPlan = {
    code: '',
    name: '',
    price: 0,
    interval: 'month',
    intervalCount: 1,
    isActive: true,
  };

  showValidation = false;
  isLoading = false;
  errorMessage: string | null = null;

  constructor(private planService: PlanService, public activeModal: NgbActiveModal, private modalService: NgbModal) {}

  ngOnInit() {
    if (this.plan) {
      this.editPlan = {
        code: this.plan.code,
        name: this.plan.name,
        price: this.plan.price,
        interval: this.plan.interval,
        intervalCount: this.plan.intervalCount,
        isActive: this.plan.isActive ?? true,
      };
    }
  }

  updatePlan() {
    this.showValidation = true;

    if (
      !this.editPlan.name ||
      !this.editPlan.code ||
      !this.editPlan.interval ||
      this.editPlan.price <= 0 ||
      this.editPlan.intervalCount <= 0
    ) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = null;

    this.planService.updatePlan(this.plan.id!, this.editPlan).subscribe({
      next: () => {
        this.isLoading = false;
        this.modalService.open(this.updateSuccessModal, { centered: true }).result.then(
          () => {
            this.updated.emit();
            this.activeModal.close();
          },
          () => {
            this.updated.emit();
            this.activeModal.close();
          }
        );
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = apiErrorMessage(err, 'Error al actualizar el plan.');
      },
    });
  }

  onIntervalChange() {
    const mapping: Record<string, number> = {
      month: 1,
      quarter: 3,
      semester: 6,
      year: 1,
    };
    this.editPlan.intervalCount = mapping[this.editPlan.interval] || 0;
  }
}
