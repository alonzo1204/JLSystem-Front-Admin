import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, DestroyRef, ElementRef, Input, OnInit, computed, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { finalize } from "rxjs";
import type { Client } from "@/app/models/client.model";
import type { SubmissionStatus, VehicleSubmission } from "@/app/models/vehicle-submission.model";
import { VehicleSubmissionService } from "@core/services/vehicle-submission.service";
import { VehicleFormComponent } from "./vehicle-form.component";

const MAX_PENDING = 3;

/**
 * Motos que el cliente puso en venta. El formulario se abre con ?nuevo=1 o
 * ?editar=ID: así se puede enlazar desde el home y el botón Atrás lo cierra.
 */
@Component({
  selector: "app-my-vehicles",
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, VehicleFormComponent],
  templateUrl: "./my-vehicles.component.html",
  styleUrl: "./my-vehicles.component.scss",
})
export class MyVehiclesComponent implements OnInit {
  @Input() client?: Client;

  private readonly service = inject(VehicleSubmissionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly items = this.service.mine;
  readonly loading = signal(true);
  readonly error = signal("");
  /** Respuestas nuevas: se muestran arriba en esta visita */
  readonly notices = signal<VehicleSubmission[]>([]);
  readonly sent = signal<VehicleSubmission | null>(null);

  private readonly params = signal<{ create: boolean; edit: number }>({ create: false, edit: 0 });
  readonly full = computed(
    () => this.items().filter((item) => item.status === "PENDING").length >= MAX_PENDING
  );
  readonly editing = computed(
    () =>
      this.items().find(
        (item) =>
          item.id === this.params().edit && ["PENDING", "REJECTED"].includes(item.status)
      ) ?? null
  );
  readonly formOpen = computed(
    () => !!this.editing() || (this.params().create && !this.full())
  );

  readonly toWithdraw = signal<VehicleSubmission | null>(null);
  readonly withdrawing = signal(false);
  readonly withdrawError = signal("");

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.params.set({ create: params.has("nuevo"), edit: Number(params.get("editar")) });
        if (params.has("nuevo") || params.has("editar")) this.sent.set(null);
      });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set("");
    this.service
      .loadMine()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => this.readNews(),
        error: (err) =>
          this.error.set(err?.error?.message || "No pudimos cargar tus motos. Revisa tu conexión e inténtalo de nuevo."),
      });
  }

  openForm(item?: VehicleSubmission): void {
    this.go(item ? { editar: item.id } : { nuevo: 1 });
  }

  closeForm(): void {
    this.go({});
  }

  onSent(item: VehicleSubmission): void {
    this.items.update((items) => [item, ...items.filter((other) => other.id !== item.id)]);
    this.notices.update((items) => items.filter((other) => other.id !== item.id));
    this.sent.set(item);
    this.go({}, true);
  }

  askWithdraw(item: VehicleSubmission): void {
    this.withdrawError.set("");
    this.toWithdraw.set(item);
    setTimeout(() =>
      this.host.nativeElement.querySelector<HTMLElement>("[role=dialog] button")?.focus()
    );
  }

  closeWithdraw(): void {
    if (!this.withdrawing()) this.toWithdraw.set(null);
  }

  withdraw(): void {
    const item = this.toWithdraw();
    if (!item || this.withdrawing()) return;
    this.withdrawing.set(true);
    this.service
      .withdraw(item.id)
      .pipe(finalize(() => this.withdrawing.set(false)))
      .subscribe({
        next: (updated) => {
          this.items.update((items) =>
            items.map((other) => (other.id === updated.id ? { ...updated, isPublished: false } : other))
          );
          this.notices.update((items) => items.filter((other) => other.id !== updated.id));
          this.toWithdraw.set(null);
        },
        error: (err) =>
          this.withdrawError.set(err?.error?.message || "No se pudo retirar el anuncio. Inténtalo de nuevo."),
      });
  }

  canEdit(status: SubmissionStatus): boolean {
    return status === "PENDING" || status === "REJECTED";
  }

  state(item: VehicleSubmission): { label: string; css: string; text: string } {
    switch (item.status) {
      case "PENDING":
        return { label: "En revisión", css: "is-warn", text: "La estamos revisando. Te avisaremos aquí y por correo." };
      case "REJECTED":
        return { label: "Necesita cambios", css: "is-bad", text: "" };
      case "WITHDRAWN":
        return { label: "Retirada", css: "", text: "Retiraste este anuncio." };
      default:
        return item.isPublished
          ? { label: "Publicada", css: "is-ok", text: "Ya se ve en motos seminuevas." }
          : { label: "No visible", css: "", text: "JL retiró este anuncio de la web." };
    }
  }

  private readNews(): void {
    const news = this.service.news();
    if (!news.length) return;
    this.notices.set(news);
    const seenAt = new Date().toISOString();
    this.service.markSeen().subscribe({
      next: () =>
        this.items.update((items) =>
          items.map((item) => (item.clientSeenAt ? item : { ...item, clientSeenAt: seenAt }))
        ),
      // Quedan como no leídas y se vuelven a avisar
      error: () => {},
    });
  }

  private go(params: Record<string, unknown>, replaceUrl = false): void {
    this.router
      .navigate([], { relativeTo: this.route, queryParams: { tab: "motos", ...params }, replaceUrl })
      .then(() => window.scrollTo({ top: 0 }));
  }
}
