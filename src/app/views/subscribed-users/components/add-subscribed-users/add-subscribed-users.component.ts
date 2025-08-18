import { Component, EventEmitter, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { SubscriptionService } from '@core/services/subscription.service';
import {Client} from '@/app/models/client.model';
import { ClientService } from '@core/services/client.service';
import {NgForOf, NgIf} from '@angular/common';
import {PlanService} from '@core/services/plan.service';

@Component({
  selector: 'app-add-subscribed-users',
  standalone: true,
  templateUrl: './add-subscribed-users.component.html',
  styleUrls: ['./add-subscribed-users.component.scss'],
  imports: [FormsModule, NgIf, NgForOf]
})
export class AddSubscribedUsersComponent {
  @Output() created = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  formData: { clientId: number | null; planId: number | null; startAt: string } = {
    clientId: null,
    planId: null,
    startAt: ''
  };

  dniInput: string = '';
  clientData: Client | null = null;
  plans: any[] = [];

  constructor(
    private subscriptionService: SubscriptionService,
    public activeModal: NgbActiveModal,
    private clientService: ClientService,
    private planService: PlanService,
  ) {}

  ngOnInit() {
    this.loadPlans();
  }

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

  lookupClient() {
    if (!this.dniInput) return;

    this.clientService.getClientNameByDni(this.dniInput).subscribe({
      next: (client) => {
        this.clientData = client;
        this.formData.clientId = client.id; // guardamos el ID real
      },
      error: (err) => {
        this.clientData = null;
        this.formData.clientId = null;
        if (err.status === 404) {
          console.warn('Cliente no encontrado');
          alert('Cliente no encontrado con este DNI');
        } else {
          console.error('Error buscando cliente', err);
          alert('Error al buscar el cliente');
        }
      },
    });
  }

  loadPlans() {
    this.planService.getPlanList(true).subscribe({
      next: (res) => {
        this.plans = Array.isArray(res) ? res : [];
      },
      error: (err) => {
        console.error('Error cargando planes', err);
      },
    });
  }
}
