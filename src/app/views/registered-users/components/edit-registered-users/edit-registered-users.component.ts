import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  ViewChild,
} from "@angular/core";
import { ClientService } from "@core/services/client.service";
import { NgbActiveModal, NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { FormsModule } from "@angular/forms";
import { NgIf } from "@angular/common";

@Component({
  selector: "app-edit-registered-users",
  templateUrl: "./edit-registered-users.component.html",
  imports: [FormsModule, NgIf],
  styleUrls: ["./edit-registered-users.component.scss"],
})
export class EditRegisteredUsersComponent implements OnInit {
  @Input() client!: any;
  @Output() updated = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();
  @ViewChild("updateSuccessModal") updateSuccessModal: any;

  editClient = {
<<<<<<< Updated upstream
    firstName: '',
    lastName: '',
    dni: '',
    email: '',
    phone: '',
=======
    firstName: "",
    lastName: "",
    dni: "",
    email: "",
    phone: "",
    notes: "",
    // no password here for edit (puedes agregar si quieres cambiar)
>>>>>>> Stashed changes
  };

  isLoading = false;
  showValidation = false;
  errorMessage: string | null = null;

  constructor(
    private clientService: ClientService,
    public activeModal: NgbActiveModal,
    private modalService: NgbModal
  ) {}

  ngOnInit() {
    if (this.client) {
      this.editClient = {
        firstName: this.client.firstName || "",
        lastName: this.client.lastName || "",
        dni: this.client.dni || "",
        email: this.client.email || "",
        phone: this.client.phone || "",
        notes: this.client.notes || "",
      };
    }
  }

  updateClient() {
    this.showValidation = true;
    this.errorMessage = null;

    if (
      !this.editClient.firstName ||
      !this.editClient.lastName ||
      !this.editClient.dni ||
      !this.editClient.notes ||
      !this.editClient.email
    ) {
      return;
    }

    this.isLoading = true;

    this.clientService
      .updateProfile(this.client.id, this.editClient)
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.updated.emit();
          this.activeModal.close();
          this.modalService.open(this.updateSuccessModal, { centered: true });
        },
        error: (err) => {
          this.isLoading = false;
          this.errorMessage =
            "Error al actualizar el usuario. Intente nuevamente.";
          console.error("Error updating client:", err);
        },
      });
  }

  cancel() {
    this.close.emit();
    this.activeModal.dismiss();
  }
}
