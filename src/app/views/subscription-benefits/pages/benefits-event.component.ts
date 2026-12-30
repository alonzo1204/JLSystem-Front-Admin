import { Component, DestroyRef, OnInit, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { formatDate } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { forkJoin } from "rxjs";
import { apiErrorCode, apiErrorMessage } from "@core/helper/api-error";
import { EventService } from "@core/services/event.service";
import { SubscriptionBenefitService } from "@core/services/subscription-benefit.service";
import { Event as EventModel } from "@/app/models/event.model";
import { RetroactiveEventStatus } from "@/app/models/subscription-benefit.model";
import { LimaDatePipe } from "@/app/shared/pipes/lima-date.pipe";
import { REASON, StatusLabel, systemState } from "../shared/benefit-labels";
import { confirmAction } from "../shared/confirm-action.component";

type EventOption = EventModel & { id: number; ticketsGenerated?: boolean };

const SCOPE_WARNING =
  "La retroactividad solo alcanza al evento seleccionado. Los bonus ya concedidos se conservan, y las tareas autorizadas para el evento anterior no se ejecutarán.";

@Component({
  selector: "app-benefits-event",
  standalone: true,
  imports: [FormsModule, LimaDatePipe],
  template: `
    @if (error) {
      <div class="alert alert-danger" role="alert">
        {{ error }}
        <button type="button" class="btn btn-sm btn-light ms-2" (click)="load()">Reintentar</button>
      </div>
    }
    @if (loading) {
      <div class="text-center text-muted py-4">
        <span class="spinner-border spinner-border-sm me-2"></span>Cargando…
      </div>
    }
    @if (current && state) {
      <div class="card">
        <div class="card-header"><h5 class="card-title mb-0">Evento actual</h5></div>
        <div class="card-body">
          <p>
            <span class="badge" [class]="state.badge">{{ state.label }}</span>
            <span class="ms-2">{{ state.help }}</span>
          </p>
          @if (current.event; as event) {
            <h5>{{ event.name }}</h5>
            <p class="text-muted">
              #{{ event.id }} · {{ event.eventCode }} · Elegido el {{ current.changedAt | limaDate }}
              @if (current.changedByAdminId) { por el administrador #{{ current.changedByAdminId }} }
            </p>
            <button type="button" class="btn btn-danger" (click)="clear(event.name)">
              Desactivar selección
            </button>
          } @else {
            <p class="mb-0">Ningún evento admite beneficios retroactivos en este momento.</p>
          }
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <h5 class="card-title mb-0">{{ current.event ? "Cambiar evento" : "Seleccionar evento" }}</h5>
        </div>
        <div class="card-body">
          @if (options.length) {
            <form class="row g-2 align-items-end" (ngSubmit)="select()">
              <div class="col-md-8 col-lg-6">
                <label class="form-label" for="event-select">Evento</label>
                <select id="event-select" name="event" class="form-select" [(ngModel)]="chosen">
                  <option [ngValue]="null">Elige un evento…</option>
                  @for (event of options; track event.id) {
                    <option [ngValue]="event">#{{ event.id }} · {{ event.name }} (termina {{ event.endDate }})</option>
                  }
                </select>
              </div>
              <div class="col-auto">
                <button type="submit" class="btn btn-primary" [disabled]="!chosen">Seleccionar</button>
              </div>
            </form>
            <p class="form-text mb-0">
              Se muestran los eventos publicados y sin terminar. Los de solo QR se rechazan al seleccionarlos.
            </p>
          } @else {
            <p class="text-muted mb-0">No hay otros eventos publicados y vigentes para elegir.</p>
          }
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <h6>Automatización: {{ current.automationEnabled ? "habilitada" : "deshabilitada" }}</h6>
          <p class="text-muted mb-0">
            Se controla con la variable <code>SUBSCRIPTION_RETROACTIVE_ENABLED</code> del servidor, en Railway.
            No se puede cambiar desde este panel.
          </p>
        </div>
      </div>
    }
  `,
})
export class BenefitsEventComponent implements OnInit {
  private readonly benefits = inject(SubscriptionBenefitService);
  private readonly events = inject(EventService);
  private readonly modals = inject(NgbModal);
  private readonly destroyRef = inject(DestroyRef);

  current: RetroactiveEventStatus | null = null;
  state: StatusLabel | null = null;
  options: EventOption[] = [];
  chosen: EventOption | null = null;
  loading = false;
  error: string | null = null;

  private all: EventOption[] = [];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = null;
    forkJoin({
      current: this.benefits.getCurrentEvent(),
      events: this.events.getEventList(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ current, events }) => {
          this.loading = false;
          this.all = events as EventOption[];
          this.show(current);
        },
        error: (error: unknown) => {
          this.loading = false;
          this.error = apiErrorMessage(error, "No se pudo consultar el evento actual.");
        },
      });
  }

  select(): void {
    const event = this.chosen;
    if (!event) return;
    this.error = null;
    confirmAction(this.modals, {
      title: this.current?.event ? "Cambiar evento actual" : "Seleccionar evento actual",
      message: `El evento actual será «${event.name}» (#${event.id}).`,
      warning: SCOPE_WARNING,
      confirmLabel: "Confirmar",
      run: () => this.benefits.setCurrentEvent(event.id),
      onError: (error) => {
        // El mensaje del backend no dice por qué; el código sí
        const cause = REASON[apiErrorCode(error) ?? ""];
        if (!cause) return false;
        this.error = `No se puede elegir «${event.name}». ${cause}.`;
        return true;
      },
    }).subscribe((current) => this.show(current));
  }

  clear(name: string): void {
    confirmAction(this.modals, {
      title: "Desactivar selección",
      message: `«${name}» dejará de ser el evento actual. No se concederán beneficios retroactivos ni se podrá reprocesar.`,
      warning: SCOPE_WARNING,
      confirmLabel: "Desactivar",
      danger: true,
      run: () => this.benefits.clearCurrentEvent(),
    }).subscribe((current) => this.show(current));
  }

  private show(current: RetroactiveEventStatus): void {
    this.current = current;
    this.state = systemState(current);
    this.chosen = null;

    // Orientativo: el backend decide si el evento es elegible
    const today = formatDate(Date.now(), "yyyy-MM-dd", "en-US", "-0500");
    this.options = this.all.filter(
      (event) =>
        event.id !== current.event?.id &&
        event.status &&
        !["FINALIZED", "DRAWN"].includes(event.raffleStatus ?? "") &&
        !(event.raffleMode === "LEGACY" && event.ticketsGenerated) &&
        String(event.endDate).slice(0, 10) >= today
    );
  }
}
