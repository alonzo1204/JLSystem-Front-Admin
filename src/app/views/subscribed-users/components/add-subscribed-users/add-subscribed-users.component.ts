import { Component, EventEmitter, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { NgIf, NgForOf } from '@angular/common';

import { SubscriptionService } from '@core/services/subscription.service';
import { ClientService } from '@core/services/client.service';
import { PlanService } from '@core/services/plan.service';
import { Client } from '@/app/models/client.model';

@Component({
  selector: 'app-add-subscribed-users',
  standalone: true,
  templateUrl: './add-subscribed-users.component.html',
  styleUrls: ['./add-subscribed-users.component.scss'],
  imports: [FormsModule, NgIf, NgForOf],
})
export class AddSubscribedUsersComponent {
  @Output() created = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  // --- UI state ---
  dniInput = '';
  clientData: Partial<Client> | null = null;
  plans: Array<{ id: number; name: string }> = [];
  errorMsg: string | null = null;
  isSaving = false;

  // --- form ---
  formData: { clientId: number | null; planId: number | null; startAt: string } = {
    clientId: null,
    planId: null,
    startAt: '', // yyyy-MM-dd
  };

  constructor(
    private subscriptionService: SubscriptionService,
    public activeModal: NgbActiveModal,
    private clientService: ClientService,
    private planService: PlanService,
  ) {}

  ngOnInit(): void {
    this.loadPlans();
  }

  /** True si la cuenta del cliente está verificada (soportando varios flags posibles) */
  get isClientVerified(): boolean {
    const c = this.clientData;
    if (!c) return false;
    return Boolean(
      (c as any).isVerified ||
      (c as any).verified ||
      (c as any).emailVerified ||
      (c as any).accountVerified ||
      (c as any).verifiedAt
    );
  }

  /** Buscar cliente por DNI y setear formData.clientId */
  lookupClient(): void {
    this.errorMsg = null;
    const dni = this.dniInput?.trim();
    if (!dni) return;

    this.clientService.getClientNameByDni(dni).subscribe({
      next: (client) => {
        this.clientData = client;
        this.formData.clientId = client.id as any;
      },
      error: (err) => {
        this.clientData = null;
        this.formData.clientId = null;
        this.errorMsg =
          err?.status === 404
            ? 'Cliente no encontrado con este DNI.'
            : 'Error al buscar el cliente.';
        console.error('lookupClient error:', err);
      },
    });
  }

  /** Cargar planes activos */
  loadPlans(): void {
    this.planService.getPlanList(true).subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : [];
        this.plans = list.map((p: any) => ({ id: p.id, name: p.name }));
      },
      error: (err) => {
        this.errorMsg = 'Error cargando planes.';
        console.error('loadPlans error:', err);
      },
    });
  }

  /** Guardar suscripción */
  save(): void {
    this.errorMsg = null;

    if (!this.clientData) {
      this.errorMsg = 'Primero busca y selecciona un cliente.';
      return;
    }
    if (!this.isClientVerified) {
      this.errorMsg = 'No es posible asignar una suscripción a un usuario no verificado.';
      return;
    }
    if (!this.formData.planId || !this.formData.startAt) {
      this.errorMsg = 'Completa el plan y la fecha de inicio.';
      return;
    }

    const payload = {
      clientId: this.formData.clientId!, // seguro a este punto
      planId: this.formData.planId!,
      startAt: this.formData.startAt,
    };

    this.isSaving = true;
    this.subscriptionService.create(payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.created.emit();
        this.activeModal.close(true);
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMsg =
          err?.error?.message ??
          (err.status === 403
            ? 'La cuenta del cliente no está verificada.'
            : 'Error al crear la suscripción');
        console.error('Error creating subscription', err);
      },
    });
  }

  /** Cerrar modal con evento para el padre */
  onCancel(): void {
    this.close.emit();
    this.activeModal.dismiss();
  }
}
