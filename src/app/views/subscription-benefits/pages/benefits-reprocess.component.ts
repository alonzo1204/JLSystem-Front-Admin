import { NgTemplateOutlet } from "@angular/common";
import { Component, DestroyRef, OnInit, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { Subscription as RxSubscription, switchMap, throwError } from "rxjs";
import { apiErrorCode, apiErrorMessage } from "@core/helper/api-error";
import { SubscriptionBenefitService } from "@core/services/subscription-benefit.service";
import {
  ReprocessItem,
  ReprocessPreview,
  ReprocessResult,
  ReprocessTarget,
  RetroactiveEventStatus,
} from "@/app/models/subscription-benefit.model";
import { OUTCOME, REASON, statusOf, textOf } from "../shared/benefit-labels";
import { confirmAction } from "../shared/confirm-action.component";

type TargetType = "purchaseId" | "dni" | "clientId";

// El evento con el que se simuló ya no sirve
const EVENT_CODES = new Set([
  "NO_EVENT_SELECTED", "EVENT_NOT_SELECTED", "EVENT_CLOSED", "EVENT_ENDED",
  "LEGACY_NUMBERS_ALREADY_GENERATED", "QR_ONLY_EVENT",
]);

class EventChangedError extends Error {}

@Component({
  selector: "app-benefits-reprocess",
  standalone: true,
  imports: [FormsModule, NgTemplateOutlet, RouterLink],
  templateUrl: "./benefits-reprocess.component.html",
})
export class BenefitsReprocessComponent implements OnInit {
  private readonly benefits = inject(SubscriptionBenefitService);
  private readonly modals = inject(NgbModal);
  private readonly destroyRef = inject(DestroyRef);
  private readonly query = inject(ActivatedRoute).snapshot.queryParamMap;

  readonly targetTypes: { value: TargetType; label: string }[] = [
    { value: "purchaseId", label: "Una compra (número)" },
    { value: "dni", label: "Un cliente (DNI)" },
    { value: "clientId", label: "Un cliente (número)" },
  ];
  targetType: TargetType = "purchaseId";
  targetValue = "";

  current: RetroactiveEventStatus | null = null;
  preview: ReprocessPreview | null = null;
  result: ReprocessResult | null = null;
  simulating = false;
  error: string | null = null;
  notice: string | null = null;

  /** Destino exacto de la simulación mostrada */
  private simulated: ReprocessTarget | null = null;
  private request?: RxSubscription;

  readonly outcome = (code: string) => statusOf(OUTCOME, code);
  readonly reason = (code: string | null) => textOf(REASON, code);

  /** El contexto de una plantilla no conserva el tipo */
  readonly asItems = (items: ReprocessItem[]) => items;

  ngOnInit(): void {
    for (const { value } of this.targetTypes) {
      const given = this.query.get(value);
      if (given) {
        this.targetType = value;
        this.targetValue = given;
        break;
      }
    }
    this.loadEvent();
  }

  get validTarget(): boolean {
    const value = this.targetValue.trim();
    return this.targetType === "dni"
      ? /^[A-Za-z0-9-]{4,20}$/.test(value)
      : /^[1-9]\d{0,9}$/.test(value);
  }

  get reviewReasons(): { label: string; count: number }[] {
    const reasons = (this.result ?? this.preview)?.summary.reviewReasons ?? {};
    return Object.entries(reasons).map(([code, count]) => ({
      label: textOf(REASON, code),
      count,
    }));
  }

  private loadEvent(): void {
    this.benefits
      .getCurrentEvent()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (current) => (this.current = current),
        error: (error: unknown) =>
          (this.error = apiErrorMessage(error, "No se pudo consultar el evento actual.")),
      });
  }

  /** Una simulación solo vale para el destino con el que se hizo. */
  invalidate(): void {
    this.request?.unsubscribe();
    this.simulating = false;
    this.preview = null;
    this.result = null;
    this.simulated = null;
    this.error = null;
    this.notice = null;
  }

  simulate(afterPurchaseId?: number): void {
    const event = this.current?.event;
    if (!event || !this.validTarget || this.simulating) return;

    const value = this.targetValue.trim();
    const target: ReprocessTarget = {
      [this.targetType]: this.targetType === "dni" ? value : Number(value),
      ...(afterPurchaseId && { afterPurchaseId }),
    };

    this.invalidate();
    this.simulating = true;
    this.request = this.benefits
      .previewReprocess(event.id, target)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (preview) => {
          this.simulating = false;
          this.preview = preview;
          this.simulated = target;
        },
        error: (error: unknown) => {
          this.simulating = false;
          if (!this.handleEventChange(error)) {
            this.error = apiErrorMessage(error, "No se pudo simular.");
          }
        },
      });
  }

  execute(): void {
    const { preview, simulated } = this;
    if (!preview || !simulated || !preview.summary.eligible) return;

    confirmAction(this.modals, {
      title: "Reprocesar beneficios",
      message: `Se evaluarán ${preview.summary.evaluated} compra(s) de «${preview.event.name}». Según la simulación, ${preview.summary.eligible} recibirían ${preview.summary.bonusTickets} tickets bonus.`,
      warning:
        "Todo se vuelve a evaluar al ejecutar: el resultado puede ser distinto. Los bonus concedidos no se pueden deshacer desde el panel.",
      confirmLabel: "Conceder bonus",
      reasonLabel: "Motivo",
      run: (reason) =>
        // Otro administrador pudo cambiar el evento después de simular
        this.benefits.getCurrentEvent().pipe(
          switchMap((current) => {
            this.current = current;
            return current.event?.id === preview.event.id
              ? this.benefits.reprocess(preview.event.id, simulated, reason)
              : throwError(() => new EventChangedError());
          })
        ),
      onError: (error) => this.handleEventChange(error),
    }).subscribe((result) => {
      this.result = result;
      // Ya ejecutada: para repetir hay que volver a simular
      this.preview = null;
      this.simulated = null;
    });
  }

  private handleEventChange(error: unknown): boolean {
    const code = apiErrorCode(error);
    if (!(error instanceof EventChangedError) && !(code && EVENT_CODES.has(code))) {
      return false;
    }
    this.invalidate();
    this.notice = code && code !== "EVENT_NOT_SELECTED"
      ? `${textOf(REASON, code)}. No se puede reprocesar.`
      : "El evento actual cambió. Vuelve a simular con el nuevo evento.";
    this.loadEvent();
    return true;
  }
}
