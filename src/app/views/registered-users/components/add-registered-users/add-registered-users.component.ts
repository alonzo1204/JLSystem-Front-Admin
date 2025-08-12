import {Component, EventEmitter, Output, ViewChild} from '@angular/core';
import { ClientService } from '@core/services/client.service';
import {NgbActiveModal, NgbModal} from '@ng-bootstrap/ng-bootstrap';
import { FormsModule } from '@angular/forms';
import { NgIf } from '@angular/common';

@Component({
  selector: 'app-add-registered-users',
  templateUrl: './add-registered-users.component.html',
  styleUrls: ['./add-registered-users.component.scss'],
  standalone: true,
  imports: [
    FormsModule,
    NgIf
  ]
})
export class AddRegisteredUsersComponent {
  @Output() created = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();
  @ViewChild('createSuccessModal') createSuccessModal: any;

  newClient: any = {
    firstName: '',
    lastName: '',
    dni: '',
    email: '',
    password: '',
  };

  isLoading = false;
  showValidation = false;
  errorMessage: string | null = null;

  constructor(
    private clientService: ClientService,
    public activeModal: NgbActiveModal,
    private modalService: NgbModal
  ) {}

  createClient() {
    this.showValidation = true;
    this.errorMessage = null;

    // Validación mínima de campos obligatorios
    if (!this.newClient.firstName || !this.newClient.lastName || !this.newClient.dni || !this.newClient.email || !this.newClient.password) {
      return;
    }

    const payload = {
      ...this.newClient
    };

    this.isLoading = true;

    this.clientService.register(payload).subscribe({
      next: () => {
        this.isLoading = false;
        this.created.emit();
        this.modalService.open(this.createSuccessModal, { centered: true });
        this.activeModal.close();
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err?.error?.message || 'Error al crear el usuario. Intente nuevamente.';
        console.error('Error creating client:', err);
      }
    });
  }

  cancel() {
    this.close.emit();
    this.activeModal.dismiss();
  }
}
