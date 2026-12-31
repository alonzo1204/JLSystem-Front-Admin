import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Plan } from "@/app/models/plan.model";
import { CurrencyPipe, LowerCasePipe } from '@angular/common';
import { MasterDetailComponent } from "@/app/shared/master-detail/master-detail.component";

@Component({
  selector: 'app-list-plans',
  templateUrl: './list-plans.component.html',
  imports: [CurrencyPipe, LowerCasePipe, MasterDetailComponent],
  styleUrls: ['./list-plans.component.scss']
})
export class ListPlansComponent {
  @Input() plans: Plan[] = [];
  @Output() edit = new EventEmitter<Plan>();
  @Output() delete = new EventEmitter<Plan>();
  @Output() toggleActive = new EventEmitter<Plan>();

  intervalLabels: Record<string, string> = {
    week: 'Semanal',
    month: 'Mensual',
    quarter: 'Trimestral',
    semester: 'Semestral',
    year: 'Anual'
  };

  onToggleActive(plan: Plan) {
    this.toggleActive.emit(plan);
  }

}
