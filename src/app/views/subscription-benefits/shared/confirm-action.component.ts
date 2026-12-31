import { Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NgbActiveModal, NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { Observable } from "rxjs";
import { apiErrorMessage } from "@core/helper/api-error";

export interface ConfirmOptions<T> {
  title: string;
  message: string;
  warning?: string;
  confirmLabel: string;
  danger?: boolean;
  /** Sin etiqueta no se pide texto */
  reasonLabel?: string;
  /** Casilla que hay que marcar antes de confirmar */
  acknowledge?: string;
  run: (reason: string) => Observable<T>;
  /** true cierra el modal: quien lo abrió muestra el error */
  onError?: (error: unknown) => boolean;
}

/** Confirma, pide el motivo y ejecuta una sola vez. */
@Component({
  selector: "app-confirm-action",
  standalone: true,
  imports: [FormsModule],
  template: `
    <form (ngSubmit)="confirm()">
      <div class="modal-header">
        <h5 class="modal-title">{{ options.title }}</h5>
        <button type="button" class="btn-close" aria-label="Cerrar"
          [disabled]="busy" (click)="modal.dismiss()"></button>
      </div>
      <div class="modal-body">
        <p>{{ options.message }}</p>
        @if (options.warning) {
          <div class="alert alert-warning">{{ options.warning }}</div>
        }
        @if (options.reasonLabel) {
          <label class="form-label" for="action-reason">{{ options.reasonLabel }} *</label>
          <textarea id="action-reason" name="reason" class="form-control" rows="3"
            maxlength="500" [(ngModel)]="reason" [disabled]="busy"
            aria-describedby="action-reason-help"></textarea>
          <div id="action-reason-help" class="form-text">
            De 5 a 500 caracteres. Queda en la auditoría: no incluyas datos personales.
          </div>
        }
        @if (options.acknowledge) {
          <div class="form-check mt-3">
            <input id="action-ack" name="ack" type="checkbox" class="form-check-input"
              [(ngModel)]="acknowledged" [disabled]="busy" />
            <label class="form-check-label" for="action-ack">{{ options.acknowledge }}</label>
          </div>
        }
        @if (error) {
          <div class="alert alert-danger mt-3 mb-0" role="alert">{{ error }}</div>
        }
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-light" [disabled]="busy" (click)="modal.dismiss()">
          Cancelar
        </button>
        <button type="submit" class="btn" [class.btn-danger]="options.danger"
          [class.btn-primary]="!options.danger" [disabled]="!canConfirm">
          @if (busy) {
            <span class="spinner-border spinner-border-sm me-1"></span>
          }
          {{ options.confirmLabel }}
        </button>
      </div>
    </form>
  `,
})
export class ConfirmActionComponent {
  readonly modal = inject(NgbActiveModal);

  options!: ConfirmOptions<unknown>;
  reason = "";
  acknowledged = false;
  busy = false;
  error: string | null = null;

  get canConfirm(): boolean {
    return (
      !this.busy &&
      (!this.options.reasonLabel || this.reason.trim().length >= 5) &&
      (!this.options.acknowledge || this.acknowledged)
    );
  }

  confirm(): void {
    if (!this.canConfirm) return;
    this.busy = true;
    this.error = null;

    this.options.run(this.reason.trim()).subscribe({
      next: (result) => {
        this.busy = false;
        this.modal.close(result);
      },
      error: (error: unknown) => {
        this.busy = false;
        if (this.options.onError?.(error)) {
          this.modal.dismiss();
          return;
        }
        this.error = apiErrorMessage(error, "No se pudo completar la operación.");
      },
    });
  }
}

/** Emite el resultado si la acción se ejecutó; si se cancela, no emite. */
export function confirmAction<T>(
  modals: NgbModal,
  options: ConfirmOptions<T>
): Observable<T> {
  const ref = modals.open(ConfirmActionComponent, {
    centered: true,
    backdrop: "static",
    // Cerrar durante el envío ocultaría el resultado
    beforeDismiss: () => !(ref.componentInstance as ConfirmActionComponent).busy,
  });
  (ref.componentInstance as ConfirmActionComponent).options =
    options as ConfirmOptions<unknown>;
  return ref.closed as Observable<T>;
}
