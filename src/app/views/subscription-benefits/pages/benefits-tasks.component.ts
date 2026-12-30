import { JsonPipe } from "@angular/common";
import { Component, OnInit, TemplateRef, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { apiErrorCode, apiErrorMessage } from "@core/helper/api-error";
import { SubscriptionBenefitService } from "@core/services/subscription-benefit.service";
import {
  BenefitTask,
  BenefitTaskDetail,
  RetroactiveEventStatus,
} from "@/app/models/subscription-benefit.model";
import { LimaDatePipe } from "@/app/shared/pipes/lima-date.pipe";
import { AuditListComponent } from "../shared/audit-list.component";
import { REASON, SOURCE, TASK_STATUS, statusOf, textOf } from "../shared/benefit-labels";
import { confirmAction } from "../shared/confirm-action.component";
import { ListStateComponent } from "../shared/list-state.component";
import { PagedList } from "../shared/paged-list";
import { queryFilters } from "../shared/query-filters";

@Component({
  selector: "app-benefits-tasks",
  standalone: true,
  imports: [AuditListComponent, FormsModule, JsonPipe, LimaDatePipe, ListStateComponent, RouterLink],
  templateUrl: "./benefits-tasks.component.html",
})
export class BenefitsTasksComponent implements OnInit {
  private readonly benefits = inject(SubscriptionBenefitService);
  private readonly modals = inject(NgbModal);

  readonly filters = queryFilters("status", "dni", "subscriptionId", "eventId");
  readonly list = new PagedList<BenefitTask>(
    (filters) => this.benefits.getTasks(filters),
    this.filters
  );
  readonly statuses = Object.entries(TASK_STATUS);
  readonly status = (code: string) => statusOf(TASK_STATUS, code);
  readonly reason = (code: string | null) => textOf(REASON, code);
  readonly source = (code: string | null) => textOf(SOURCE, code);

  current: RetroactiveEventStatus | null = null;
  detail: BenefitTaskDetail | null = null;
  error: string | null = null;
  notice: string | null = null;
  /** Tarea que no se reintentó por tener revisiones abiertas */
  blockedByReviews: BenefitTask | null = null;

  ngOnInit(): void {
    this.list.reload();
    this.loadEvent();
  }

  private loadEvent(): void {
    this.benefits.getCurrentEvent().subscribe({
      next: (current) => (this.current = current),
      error: (error: unknown) =>
        (this.error = apiErrorMessage(error, "No se pudo consultar el evento actual.")),
    });
  }

  canRetry(task: BenefitTask): boolean {
    return task.retryable && task.status !== "RUNNING" && !!this.current?.event;
  }

  openDetail(task: BenefitTask, template: TemplateRef<unknown>): void {
    this.detail = null;
    this.error = null;
    this.benefits.getTask(task.id).subscribe({
      next: (detail) => {
        this.detail = detail;
        this.modals.open(template, { size: "lg", centered: true, scrollable: true });
      },
      error: (error: unknown) =>
        (this.error = apiErrorMessage(error, "No se pudo cargar la tarea.")),
    });
  }

  retry(task: BenefitTask): void {
    const current = this.current;
    const event = current?.event;
    if (!event || !this.canRetry(task)) return;
    this.notice = null;
    this.error = null;
    this.blockedByReviews = null;

    confirmAction(this.modals, {
      title: `Reintentar tarea #${task.id}`,
      message: `La tarea se autoriza para «${event.name}» (#${event.id}). Si después se elige otro evento, se omitirá.`,
      warning: current.automationEnabled
        ? undefined
        : "La automatización está deshabilitada: la tarea quedará en espera. Para conceder el bonus ahora, usa el reproceso por cliente.",
      confirmLabel: "Reintentar",
      reasonLabel: "Motivo",
      run: (reason) => this.benefits.retryTask(task.id, event.id, reason),
      onError: (error) => {
        const code = apiErrorCode(error);
        if (code === "TASK_HAS_OPEN_REVIEWS") {
          this.blockedByReviews = task;
          return true;
        }
        if (code === "EVENT_NOT_SELECTED" || code === "NO_EVENT_SELECTED") {
          this.error = "El evento actual cambió. Revisa la tarea y vuelve a intentarlo.";
          this.loadEvent();
          return true;
        }
        return false;
      },
    }).subscribe(({ automationEnabled }) => {
      this.notice = automationEnabled
        ? `La tarea #${task.id} volvió a la cola.`
        : `La tarea #${task.id} quedó en espera: la automatización está deshabilitada.`;
      this.list.reload();
    });
  }
}
