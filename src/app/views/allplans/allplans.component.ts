import { Component, OnInit, ViewEncapsulation } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";

import { HeaderComponent } from "@/app/shared/header/header.component";
import { FooterComponent } from "@/app/shared/footer/footer.component";

import { PlanService } from "@core/services/plan.service";
import { SecurityAuthService } from "@core/services/auth.service";
import type { Plan as PlanBase } from "@/app/models/plan.model";

/** Payload del backend + campos opcionales que pintas en la card */
type PlanFromApi = PlanBase & {
  autoRenew?: boolean;
  allowOneTime?: boolean;
  isRecommended?: boolean;
  recommendedBy?: string;
  prizesPerMonth?: number; // si no viene, asumimos 32
  paymentNote?: string;
};

/** ViewModel para la UI (derivados incluidos) */
interface PlanUI extends PlanFromApi {
  months: number; // interval + intervalCount → meses (redondeado)
  periodLabel: string; // MENSUAL / TRIMESTRAL / …
  displayName: string; // alias de name
  priceAfterPromo: number; // mutable por cupones
  equivalentPerMonth: number; // priceAfterPromo / months
  estimatedPrizes: number; // (prizesPerMonth || 32) * months
  benefits: string[]; // por duración (tramos)
}

@Component({
  selector: "app-all-plans",
  standalone: true,
  templateUrl: "./allplans.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    HeaderComponent,
    FooterComponent,
  ],
  encapsulation: ViewEncapsulation.None,
})
export class AllPlansComponent implements OnInit {
  publicPlans: PlanUI[] = [];
  loadingPlans = false;

  // selección / T&C
  selectedPlanId: number | null = null;
  acceptTerms = false;

  // promo
  showPromo = false;
  promoCode = "";
  promoApplied = false;
  promoLabel = "";
  promoError = "";

  // login modal
  showLoginModal = false;

  constructor(
    private planService: PlanService,
    private authService: SecurityAuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadPlans();
  }

  /** Carga y adapta planes a UI */
  private loadPlans() {
    this.loadingPlans = true;
    this.planService.getActivePlans().subscribe({
      next: (plans: PlanFromApi[]) => {
        this.publicPlans = plans
          .map((p) => this.toUI(p))
          .sort(
            (a, b) =>
              a.months - b.months || a.priceAfterPromo - b.priceAfterPromo
          );

        this.debugDump("after-map+sort", this.publicPlans);
        this.loadingPlans = false;
      },
      error: (err) => {
        console.error("Error cargando planes públicos:", err);
        this.loadingPlans = false;
      },
    });
  }

  /** Map del backend → UI */
  private toUI(p: PlanFromApi): PlanUI {
    const months = this.toMonthsFromPlan(p);
    const periodLabel = this.labelFromPlan(p, months);

    const priceAfterPromo = p.price;
    const equivalentPerMonth =
      months > 1 ? +(priceAfterPromo / months).toFixed(2) : priceAfterPromo;

    const prizesPerMonth = p.prizesPerMonth ?? 2;
    const estimatedPrizes = Math.max(1, Math.round(prizesPerMonth * months));

    const benefits = this.buildBenefits(months);

    // Si no llega recomendado, marcamos anual por defecto
    const isRecommended = p.isRecommended ?? (months >= 12 && months < 24);
    const recommendedBy =
      p.recommendedBy ?? (isRecommended ? "JL" : undefined);

    const ui: PlanUI = {
      ...p,
      months,
      periodLabel,
      displayName: p.name,
      priceAfterPromo,
      equivalentPerMonth,
      estimatedPrizes,
      benefits,
      isRecommended,
      recommendedBy,
    };

    // Log unitario por plan
    console.debug("[Plans] toUI", {
      id: ui.id,
      name: ui.name,
      interval: ui.interval,
      intervalCount: ui.intervalCount,
      months: ui.months,
      label: ui.periodLabel,
      benefitsCount: ui.benefits.length,
      benefits: ui.benefits,
    });

    return ui;
  }

  /**
   * interval + intervalCount → meses equivalentes
   * Acepta fracciones (p.ej., 0.5 year → 6 meses). Redondea al entero más cercano.
   */
  /** interval + intervalCount → meses equivalentes (detecta backend que manda meses) */
  private toMonthsFromPlan(p: PlanFromApi): number {
    const cRaw = Number(p.intervalCount ?? 1);
    const c = isFinite(cRaw) ? cRaw : 1;

    // 1) Si NO es 'week' y el backend usa intervalCount como MESES (3,6,12),
    //    úsalo directo para quarter/semester/year.
    if (
      p.interval !== "week" &&
      (p.interval === "quarter" ||
        p.interval === "semester" ||
        p.interval === "year") &&
      [3, 6, 12].includes(Math.round(c))
    ) {
      console.info(
        "[Plans] intervalCount es meses (backend style). Usando directo.",
        {
          interval: p.interval,
          intervalCount: c,
        }
      );
      return Math.max(1, Math.round(c)); // 3, 6 o 12
    }

    // 2) Caso "normal": intervalCount es cantidad de unidades
    let monthsFloat = 1;
    switch (p.interval) {
      case "week":
        monthsFloat = c / 4.345;
        break; // ~4.345 semanas ≈ 1 mes
      case "month":
        monthsFloat = c;
        break;
      case "quarter":
        monthsFloat = c * 3;
        break;
      case "semester":
        monthsFloat = c * 6;
        break;
      case "year":
        monthsFloat = c * 12;
        break;
      default:
        console.warn("[Plans] interval desconocido; asumo 1 mes:", p.interval);
        monthsFloat = 1;
    }

    const months = Math.max(1, Math.round(monthsFloat));
    console.debug("[Plans] toMonthsFromPlan", {
      interval: p.interval,
      intervalCount: c,
      months,
    });
    return months;
  }

  /** Etiqueta amigable en español */
  private labelFromPlan(p: PlanFromApi, months: number): string {
    const c = p.intervalCount ?? 1;

    if (p.interval === "month" && c === 1) return "MENSUAL";
    if (p.interval === "quarter" && c === 1) return "TRIMESTRAL";
    if (p.interval === "semester" && c === 1) return "SEMESTRAL";
    if (p.interval === "year" && c === 1) return "ANUAL";

    // Genéricos cuando no es 1 (preferimos "meses" para evitar "12 años" confuso)
    return `${months} mes${months > 1 ? "es" : ""}`;
  }

  /** Beneficios por TRAMOS (exclusivos) + logging */
  private buildBenefits(months: number): string[] {
    const base = [
      "Acceso a todos los eventos y sorteos activos",
      "Participaciones mensuales en premios",
      "Contenido y preventas exclusivas",
    ];

    let result: string[];

    if (months < 3) {
      result = [...base];
    } else if (months < 6) {
      result = [
        ...base,
        "Descuentos en equipos tecnológicos",
        "Bonos en SOAT y seguros vehiculares",
      ];
    } else if (months < 12) {
      result = [
        ...base,
        "Descuentos en equipos tecnológicos",
        "Bonos en SOAT y seguros vehiculares",
        "Prioridad en lanzamientos y motos nuevas",
        "Premios especiales semestrales",
      ];
    } else {
      result = [
        ...base,
        "Descuentos en equipos tecnológicos",
        "Bonos en SOAT y seguros vehiculares",
        "Prioridad en lanzamientos y motos nuevas",
        "Premios especiales semestrales",
        "Experiencia VIP: eventos y sorteos de alto valor",
        "Atención prioritaria y beneficios exclusivos anuales",
      ];
    }

    console.debug(
      `[Plans] buildBenefits -> months=${months}, items=${result.length}`,
      result
    );
    return result;
  }

  // ====== UI actions ======
  trackById = (_: number, p: PlanUI) => p.id ?? p.code;

  selectPlan(plan: PlanUI) {
    if (plan.id == null) {
      console.warn("[Plans] Plan sin id:", plan);
      return;
    }
    const next = plan.id === this.selectedPlanId ? null : plan.id;
    console.debug("[Plans] selectPlan", {
      prev: this.selectedPlanId,
      next,
      planId: plan.id,
    });
    this.selectedPlanId = next;
  }

  togglePromo() {
    this.showPromo = !this.showPromo;
    console.debug("[Plans] togglePromo", this.showPromo);
  }

  applyPromo(ev: Event) {
    ev.preventDefault();
    this.promoError = "";
    this.promoLabel = "";
    this.promoApplied = false;

    if (!this.selectedPlanId) {
      this.promoError = "Primero selecciona un plan.";
      return;
    }
    const selected = this.publicPlans.find(
      (p) => p.id === this.selectedPlanId
    )!;

    // MOCK local: reemplaza por tu endpoint cuando esté listo
    const up = this.promoCode.trim().toUpperCase();
    const discount = up === "JL10" ? 0.1 : up === "BIENVENIDA5" ? 0.05 : 0;
    if (!discount) {
      this.promoError = "Código inválido o vencido.";
      console.debug("[Plans] coupon invalid", up);
      return;
    }

    const oldPrice = selected.priceAfterPromo;
    selected.priceAfterPromo = +(oldPrice * (1 - discount)).toFixed(2);
    selected.equivalentPerMonth =
      selected.months > 1
        ? +(selected.priceAfterPromo / selected.months).toFixed(2)
        : selected.priceAfterPromo;

    this.promoLabel = `Código aplicado: -${Math.round(discount * 100)}%`;
    this.promoApplied = true;

    console.debug("[Plans] coupon applied", {
      code: up,
      discount,
      oldPrice,
      newPrice: selected.priceAfterPromo,
      perMonth: selected.equivalentPerMonth,
    });
  }

  get dynamicNotes(): string[] {
    const notes: string[] = [];
    for (const p of this.publicPlans) {
      const priceTxt = `S/${p.priceAfterPromo}`;
      if (p.autoRenew)
        notes.push(
          `La suscripción ${p.displayName} ${priceTxt} se renovará automáticamente en tu tarjeta.`
        );
      if (p.allowOneTime)
        notes.push(
          `Con la suscripción ${p.displayName} ${priceTxt}, puedes optar por pago único o suscripción recurrente.`
        );
      if (p.paymentNote) notes.push(p.paymentNote);
    }
    return notes;
  }

  continue() {
    if (!this.selectedPlanId || !this.acceptTerms) return;

    const token = this.authService.getToken();
    if (!token) {
      this.showLoginModal = true;
      document.body.style.overflow = 'hidden';
      return;
    }

    const params: any = { planId: this.selectedPlanId };
    if (this.promoApplied && this.promoCode)
      params.coupon = this.promoCode.trim();
    console.debug("[Plans] continue", params);
    this.router.navigate(["/registerPlans"], { queryParams: params });
  }

  closeModal() {
    this.showLoginModal = false;
    document.body.style.overflow = '';
  }

  /** Debug helper: volcado tabular */
  private debugDump(label: string, plans: PlanUI[]) {
    console.groupCollapsed(`[Plans Debug] ${label}`);
    console.table(
      plans.map((p) => ({
        id: p.id,
        name: p.name,
        interval: p.interval,
        intervalCount: p.intervalCount,
        months: p.months,
        periodLabel: p.periodLabel,
        price: p.priceAfterPromo,
        benefitsCount: p.benefits.length,
      }))
    );
    plans.forEach((p) => console.debug(`benefits[${p.id}]`, p.benefits));
    console.groupEnd();
  }
}
