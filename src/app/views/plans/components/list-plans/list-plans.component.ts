import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Plan } from "@/app/models/plan.model";
import {CurrencyPipe, NgForOf, NgIf} from '@angular/common';

@Component({
  selector: 'app-list-plans',
  templateUrl: './list-plans.component.html',
  imports: [
    NgIf,
    NgForOf,
    CurrencyPipe
  ],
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
