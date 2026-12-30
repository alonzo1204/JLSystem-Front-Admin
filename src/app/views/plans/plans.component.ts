import {Component, OnInit, TemplateRef, ViewChild} from '@angular/core';
import { Plan } from "@/app/models/plan.model";
import { apiErrorCode, apiErrorMessage } from "@core/helper/api-error";
import { PlanService } from "@core/services/plan.service";
import {ListPlansComponent} from '@views/plans/components/list-plans/list-plans.component';
import {AddPlansComponent} from '@views/plans/components/add-plans/add-plans.component';
import {NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';
import {EditPlansComponent} from '@views/plans/components/edit-plans/edit-plans.component';
import {NgIf} from '@angular/common';

@Component({
  selector: 'app-plans',
  templateUrl: './plans.component.html',
  imports: [
    ListPlansComponent,
    NgIf
  ],
  styleUrls: ['./plans.component.scss']
})
export class PlansComponent implements OnInit {
  plans: Plan[] = [];
  planToDelete: Plan | null = null;
  errorMessage: string | null = null;
  /** Tiene suscripciones: solo se puede desactivar */
  hasSubscriptions = false;
  @ViewChild('deleteConfirmModal') deleteConfirmModal!: TemplateRef<any>;
  private modalRef!: NgbModalRef;

  intervalLabels = {
    month: 'Mensual',
    quarter: 'Trimestral',
    semester: 'Semestral',
    year: 'Anual',
  };

  constructor(private planService: PlanService, private modalService: NgbModal,) {}

  ngOnInit(): void {
    this.getPlans();
  }

  getPlans() {
    this.planService.getPlanList(true).subscribe({
      next: (planes: Plan[]) => {
        this.plans = planes;
      },
      error: (err) => {
        console.error('Error al obtener planes', err);
      }
    });
  }

  onTogglePlan(plan: Plan) {
    this.planService.togglePlan(plan.id!).subscribe({
      next: () => {
        plan.isActive = !plan.isActive;
        console.log(`Plan ${plan.id} cambiado a: ${plan.isActive}`);
      },
      error: (err) => {
        console.error(`Error al cambiar estado del plan ${plan.id}`, err);
      }
    });
  }

  openAdd() {
    const modalRef = this.modalService.open(AddPlansComponent, { size: 'lg' });

    modalRef.componentInstance.created.subscribe(() => {
      this.getPlans();
    });

    modalRef.componentInstance.close.subscribe(() => {
      modalRef.close();
    });
  }

  openEdit(plan: Plan) {
    const modalRef = this.modalService.open(EditPlansComponent, { size: 'lg' });

    modalRef.componentInstance.plan = plan;

    modalRef.componentInstance.updated.subscribe(() => {
      this.getPlans();
    });
  }

  openDeleteConfirm(plan: Plan) {
    this.planToDelete = plan;
    this.errorMessage = null;
    this.hasSubscriptions = false;
    this.modalRef = this.modalService.open(this.deleteConfirmModal, { centered: true });
  }

  confirmDelete() {
    if (!this.planToDelete) return;

    this.planService.deletePlan(this.planToDelete.id!).subscribe({
      next: () => {
        this.modalRef.close();
        this.planToDelete = null;
        this.getPlans();
      },
      error: (err) => {
        this.hasSubscriptions = apiErrorCode(err) === 'PLAN_HAS_SUBSCRIPTIONS';
        this.errorMessage = apiErrorMessage(err, 'Error al eliminar el plan.');
      }
    });
  }

  deactivatePlan() {
    const plan = this.planToDelete;
    // El backend alterna el estado: solo se llama si está activo
    if (!plan?.isActive) return;

    this.planService.togglePlan(plan.id!).subscribe({
      next: () => {
        this.modalRef.close();
        this.planToDelete = null;
        this.getPlans();
      },
      error: (err) => {
        this.errorMessage = apiErrorMessage(err, 'No se pudo desactivar el plan.');
      }
    });
  }

}
