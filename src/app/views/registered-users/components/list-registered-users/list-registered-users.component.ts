import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MasterDetailComponent } from "@/app/shared/master-detail/master-detail.component";
import { ClientWithUsersAndEvents } from '@/app/models/client.model';
import { ClientService } from '@core/services/client.service';
import { finalize } from 'rxjs';
import { DatePipe } from '@angular/common';
@Component({
  selector: 'app-list-registered-users',
  standalone: true,
  templateUrl: './list-registered-users.component.html',
  styleUrls: ['./list-registered-users.component.scss'],
  imports: [DatePipe, MasterDetailComponent],
})
export class ListRegisteredUsersComponent {
  @Input() clients: ClientWithUsersAndEvents[] = [];

  @Output() edit = new EventEmitter<ClientWithUsersAndEvents>();
  @Output() delete = new EventEmitter<ClientWithUsersAndEvents>();

  /** ids que están en proceso de toggle para deshabilitar el switch */
  private togglingIds = new Set<number>();

  constructor(private clientService: ClientService) { }

  isToggling(id?: number): boolean {
    return !!id && this.togglingIds.has(id);
  }

  /** Handler del switch de estado (solo admin). */
  onToggle(client: ClientWithUsersAndEvents, next: boolean) {
    if (!client?.id) return;

    // marcar como "procesando"
    this.togglingIds.add(client.id);

    // Construimos la request: si next=true → reactivar; si false → desactivar
    const req$ = next
      ? this.clientService.reactivateAccount(client.id)                   // sin body
      : this.clientService.deactivateAccount(client.id, { reason: 'Admin' }); // sin contraseña

    req$.pipe(finalize(() => this.togglingIds.delete(client.id))).subscribe({
      next: () => {
        // reflejar en UI tras éxito
        client.isActive = next;
      },
      error: (err) => {
        console.error('Error cambiando estado', err);
        // revertir visualmente si falló
        client.isActive = !next;
        alert('No se pudo cambiar el estado del usuario.');
      },
    });
  }
}
