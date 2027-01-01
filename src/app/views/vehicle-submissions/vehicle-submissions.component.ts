import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, TemplateRef, computed, inject, signal, viewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NgbModal, NgbModalRef } from "@ng-bootstrap/ng-bootstrap";
import { finalize } from "rxjs";
import type {
  SubmissionCounts,
  SubmissionStatus,
  VehicleSubmission,
} from "@/app/models/vehicle-submission.model";
import { MasterDetailComponent } from "@/app/shared/master-detail/master-detail.component";
import { VehicleSubmissionService } from "@core/services/vehicle-submission.service";

/** El administrador aprueba o rechaza las motos que envían los clientes */
@Component({
  selector: "app-vehicle-submissions",
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, MasterDetailComponent],
  templateUrl: "./vehicle-submissions.component.html",
})
export class VehicleSubmissionsComponent implements OnInit {
  private readonly service = inject(VehicleSubmissionService);
  private readonly modal = inject(NgbModal);

  private readonly rejectModal = viewChild.required<TemplateRef<unknown>>("rejectModal");
  private readonly photosModal = viewChild.required<TemplateRef<unknown>>("photosModal");

  readonly tabs: { status: SubmissionStatus; label: string; total: keyof SubmissionCounts; empty: string }[] = [
    { status: "PENDING", label: "Por aprobar", total: "pending", empty: "No hay motos por aprobar." },
    { status: "APPROVED", label: "Aprobadas", total: "approved", empty: "Aún no aprobaste ninguna moto." },
    { status: "REJECTED", label: "Rechazadas", total: "rejected", empty: "No hay motos rechazadas." },
  ];
  readonly reasons = [
    "Las fotos no se ven bien. Sube fotos claras y de la moto completa.",
    "Faltan datos de la moto. Completa la descripción con su estado real.",
    "El precio no parece correcto. Revísalo, por favor.",
    "Las fotos no corresponden a la moto del anuncio.",
  ];

  readonly counts = this.service.counts;
  readonly tab = signal(this.tabs[0]);
  readonly items = signal<VehicleSubmission[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal("");
  readonly done = signal("");
  readonly filter = signal("");

  readonly visible = computed(() => {
    const term = this.filter().toLowerCase().trim();
    return term
      ? this.items().filter((item) =>
          [item.brand, item.model, item.name, item.phone, item.client?.dni]
            .join(" ")
            .toLowerCase()
            .includes(term)
        )
      : this.items();
  });

  /** Moto abierta en la ventana de rechazo o de fotos */
  current: VehicleSubmission | null = null;
  reason = "";
  /** Con la ventana de rechazo abierta, el error se muestra dentro */
  readonly asking = signal(false);
  private dialog?: NgbModalRef;

  ngOnInit(): void {
    this.load();
  }

  open(tab: (typeof this.tabs)[number]): void {
    this.tab.set(tab);
    this.items.set([]);
    this.done.set("");
    this.error.set("");
    this.load();
  }

  load(): void {
    const { status } = this.tab();
    this.loading.set(true);
    this.service.loadCounts();
    this.service.list(status).subscribe({
      next: (items) => {
        // La respuesta de otra pestaña llegó tarde
        if (status !== this.tab().status) return;
        this.items.set(items);
        this.loading.set(false);
      },
      error: (err) => {
        if (status !== this.tab().status) return;
        this.error.set(err?.error?.message || "No se pudieron cargar las motos. Recarga la página.");
        this.loading.set(false);
      },
    });
  }

  approve(item: VehicleSubmission): void {
    this.resolve(this.service.approve(item), `${item.brand} ${item.model} ya está publicada. Avisamos a ${item.name}.`);
  }

  askReason(item: VehicleSubmission): void {
    this.current = item;
    this.reason = "";
    this.error.set("");
    this.dialog = this.modal.open(this.rejectModal(), { centered: true });
    this.asking.set(true);
    this.dialog.hidden.subscribe(() => this.asking.set(false));
  }

  reject(): void {
    const reason = this.reason.trim();
    if (!this.current || reason.length < 5) return;
    const item = this.current;
    this.resolve(this.service.reject(item, reason), `Rechazaste ${item.brand} ${item.model}. Avisamos a ${item.name}.`);
  }

  showPhotos(item: VehicleSubmission): void {
    this.current = item;
    this.modal.open(this.photosModal(), { centered: true, size: "xl", scrollable: true });
  }

  /** wa.me con el código de Perú */
  whatsapp(item: VehicleSubmission): string {
    const text = `Hola ${item.name}, te escribimos de JL por tu anuncio de la ${item.brand} ${item.model}.`;
    return `https://wa.me/51${item.phone}?text=${encodeURIComponent(text)}`;
  }

  private resolve(request: ReturnType<VehicleSubmissionService["approve"]>, message: string): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set("");
    this.done.set("");
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.dialog?.close();
        this.done.set(message);
        this.load();
      },
      error: (err) => {
        this.error.set(err?.error?.message || "No se pudo guardar la decisión. Inténtalo de nuevo.");
        // Otro administrador la resolvió o el vendedor la cambió: trae lo último
        if (err?.status === 409) {
          this.dialog?.close();
          this.load();
        }
      },
    });
  }
}
