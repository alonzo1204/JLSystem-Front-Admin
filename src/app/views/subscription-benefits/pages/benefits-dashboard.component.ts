import { Component, OnInit, DestroyRef, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import {
  EMPTY,
  Subject,
  catchError,
  exhaustMap,
  filter,
  finalize,
  merge,
  timer,
} from "rxjs";
import { apiErrorMessage } from "@core/helper/api-error";
import { SubscriptionBenefitService } from "@core/services/subscription-benefit.service";
import { BenefitDashboard } from "@/app/models/subscription-benefit.model";
import { LimaDatePipe } from "@/app/shared/pipes/lima-date.pipe";
import {
  DIAGNOSIS,
  PURCHASE_STATUS,
  REASON,
  StatusLabel,
  statusOf,
  systemState,
  textOf,
} from "../shared/benefit-labels";

export const DASHBOARD_POLL_MS = 30_000;

interface Metric {
  label: string;
  value: number;
  link?: string;
  query?: Record<string, string>;
  /** Resalta solo si hay algo que atender */
  attention?: boolean;
}

@Component({
  selector: "app-benefits-dashboard",
  standalone: true,
  imports: [RouterLink, LimaDatePipe],
  templateUrl: "./benefits-dashboard.component.html",
})
export class BenefitsDashboardComponent implements OnInit {
  private readonly benefits = inject(SubscriptionBenefitService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly manual = new Subject<void>();

  data: BenefitDashboard | null = null;
  state: StatusLabel | null = null;
  groups: { title: string; metrics: Metric[] }[] = [];
  diagnoses: { label: string; count: number }[] = [];
  updatedAt: string | null = null;
  loading = false;
  error: string | null = null;

  readonly reason = (code: string) => textOf(REASON, code);
  readonly purchaseStatus = (code: string) => statusOf(PURCHASE_STATUS, code);

  ngOnInit(): void {
    merge(
      // En segundo plano no se consulta
      timer(0, DASHBOARD_POLL_MS).pipe(filter(() => !document.hidden)),
      this.manual
    )
      .pipe(
        // Si hay una consulta en curso, no se lanza otra
        exhaustMap(() => {
          this.loading = true;
          return this.benefits.getDashboard().pipe(
            catchError((error: unknown) => {
              // Se conservan los últimos datos, con su hora
              this.error = apiErrorMessage(error, "No se pudo cargar el resumen.");
              return EMPTY;
            }),
            finalize(() => (this.loading = false))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((data) => this.show(data));
  }

  refresh(): void {
    this.manual.next();
  }

  private show(data: BenefitDashboard): void {
    this.data = data;
    this.state = systemState(data.automation);
    this.updatedAt = new Date().toISOString();
    this.error = null;
    this.groups = this.buildGroups(data);
    this.diagnoses = Object.entries(
      data.purchases?.withoutBonusByDiagnosis ?? {}
    )
      .filter(([, count]) => count > 0)
      .map(([code, count]) => ({ label: textOf(DIAGNOSIS, code), count }));
  }

  private buildGroups({
    purchases, tickets, subscriptions, tasks, reviews, notifications,
  }: BenefitDashboard): { title: string; metrics: Metric[] }[] {
    if (!purchases || !tickets || !subscriptions || !tasks || !reviews || !notifications) {
      return [];
    }
    return [
      {
        title: "Compras y tickets",
        metrics: [
          { label: "Compras originales", value: purchases.total, link: "../purchases" },
          {
            label: "Compras con bonus", value: purchases.withBonus,
            link: "../purchases", query: { benefitStatus: "APPLIED" },
          },
          {
            label: "Podrían recibir bonus", value: purchases.potentiallyEligibleWithoutBonus,
            link: "../purchases", query: { benefitStatus: "POTENTIALLY_ELIGIBLE" },
            attention: true,
          },
          { label: "Tickets originales", value: tickets.original },
          { label: "Tickets bonus", value: tickets.bonus },
          { label: "Suscripciones que usaron el beneficio", value: subscriptions.consumedBenefit },
        ],
      },
      {
        title: "Operación",
        metrics: [
          {
            label: "Tareas pendientes", value: tasks.PENDING + tasks.RUNNING, link: "../tasks",
            query: { status: "PENDING" },
          },
          {
            label: "Tareas fallidas", value: tasks.FAILED, link: "../tasks",
            query: { status: "FAILED" }, attention: true,
          },
          {
            label: "Revisiones abiertas", value: reviews.OPEN, link: "../reviews",
            query: { status: "OPEN" }, attention: true,
          },
          {
            label: "Avisos pendientes", value: notifications.PENDING + notifications.SENDING,
            link: "../notifications", query: { status: "PENDING" },
          },
          {
            label: "Avisos fallidos", value: notifications.FAILED, link: "../notifications",
            query: { status: "FAILED" }, attention: true,
          },
          {
            label: "Avisos sin confirmar", value: notifications.UNCERTAIN, link: "../notifications",
            query: { status: "UNCERTAIN" }, attention: true,
          },
        ],
      },
    ];
  }
}
