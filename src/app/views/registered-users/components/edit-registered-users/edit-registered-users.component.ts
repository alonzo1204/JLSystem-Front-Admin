import {
  Component, EventEmitter, Input, OnInit, Output, ViewChild, TemplateRef
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NgbActiveModal, NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { NgIf, NgClass } from "@angular/common";
import { apiErrorMessage } from "@core/helper/api-error";
import { ClientService } from "@core/services/client.service";

@Component({
  selector: "app-edit-registered-users",
  templateUrl: "./edit-registered-users.component.html",
  styleUrls: ["./edit-registered-users.component.scss"],
  standalone: true,
  imports: [FormsModule, NgIf, NgClass], // ⬅️ importante
})
export class EditRegisteredUsersComponent implements OnInit {
  @Input() client!: any;
  @Output() updated = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();
  @ViewChild("updateSuccessModal") updateSuccessModal!: TemplateRef<any>;

  editClient = { firstName: "", lastName: "", dni: "", email: "", phone: "", notes: "" };

  isLoading = false;
  showValidation = false;
  errorMessage: string | null = null;

  verifying = false;
  verifiedSwitch = false;

  constructor(
    private clientService: ClientService,
    public activeModal: NgbActiveModal,
    private modalService: NgbModal
  ) {}

  ngOnInit(): void {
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
    this.verifiedSwitch = this.isClientVerified;
  }

  get isClientVerified(): boolean {
    const c = this.client || {};
    return !!(c.isVerified || c.verified || c.emailVerified || c.accountVerified || c.verifiedAt);
  }

  onAdminToggleVerify(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const checked = input.checked;

    // Confirmación al desverificar
    if (!checked) {
      const ok = confirm("¿Desverificar la cuenta de este cliente?");
      if (!ok) {
        input.checked = true;
        return;
      }
    }

    this.errorMessage = null;
    this.verifying = true;

    const req$ = checked
      ? this.clientService.adminVerifyClient(this.client.id)
      : this.clientService.adminUnverifyClient(this.client.id);

    req$.subscribe({
      next: () => {
        this.verifying = false;
        this.verifiedSwitch = checked;
        this.client.isVerified = checked;
        if ('verifiedAt' in this.client) this.client.verifiedAt = checked ? new Date().toISOString() : null;
      },
      error: (err) => {
        this.verifying = false;
        // revertir UI
        input.checked = !checked;
        this.verifiedSwitch = !checked;
        this.errorMessage =
          err?.error?.message ||
          (checked ? "No fue posible verificar la cuenta." : "No fue posible desverificar la cuenta.");
        console.error("toggle verify error:", err);
      },
    });
  }

  updateClient(): void {
    this.showValidation = true;
    this.errorMessage = null;

    const { firstName, lastName, dni, email, notes } = this.editClient;
    if (!firstName || !lastName || !dni || !email || !notes) return;

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailOk) {
      this.errorMessage = "El correo electrónico no es válido.";
      return;
    }

    this.isLoading = true;
    this.clientService.updateProfile(this.client.id, this.editClient).subscribe({
      next: () => {
        this.isLoading = false;
        this.updated.emit();
        const ref = this.modalService.open(this.updateSuccessModal, { centered: true });
        ref.result.finally(() => this.activeModal.close(true));
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = apiErrorMessage(
          err,
          "Error al actualizar el usuario. Intente nuevamente."
        );
        console.error("Error updating client:", err);
      },
    });
  }

  cancel(): void {
    this.close.emit();
    this.activeModal.dismiss();
  }
}
