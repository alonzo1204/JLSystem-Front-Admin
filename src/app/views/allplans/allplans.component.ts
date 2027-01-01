import { Component, ViewEncapsulation, computed, inject, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";
import { PlanCockpitComponent } from "@/app/shared/plan-cockpit/plan-cockpit.component";
import { PlanView, soles } from "@/app/shared/plan-cockpit/plan-view";
import { SecurityAuthService } from "@core/services/auth.service";

/** Beneficios y desde cuántos meses de suscripción se incluyen */
const PERKS: { text: string; from: number }[] = [
  { text: "Acceso a todos los eventos y sorteos activos", from: 0 },
  { text: "Participaciones mensuales en premios", from: 0 },
  { text: "Descuentos en equipos tecnológicos", from: 0 },
  { text: "Descuentos en motos nuevas", from: 0 },
  { text: "Bonos en SOAT", from: 0 },
  { text: "Ubicación preferencial en eventos JL", from: 0 },
  { text: "Video promocional de tu moto si deseas venderla", from: 0 },
  { text: "Contenido y preventas exclusivas", from: 6 },
  { text: "Experiencia VIP en eventos y sorteos de alto valor", from: 12 },
  { text: "Atención prioritaria", from: 12 },
  { text: "1 ticket de regalo en el evento Chapa Tu Moto", from: 12 },
];

const MAX_TICKETS = 8;

@Component({
  selector: "app-all-plans",
  standalone: true,
  imports: [FooterComponent, HeaderComponent, PlanCockpitComponent, RouterLink],
  templateUrl: "./allplans.component.html",
  styleUrls: ["../../../styles-landing.scss", "./allplans.component.scss"],
  encapsulation: ViewEncapsulation.None,
})
export class AllPlansComponent {
  private readonly auth = inject(SecurityAuthService);
  private readonly router = inject(Router);

  /** Desde el home se llega con el plan elegido: /allplans?plan=4 */
  readonly startId = Number(inject(ActivatedRoute).snapshot.queryParamMap.get("plan"));

  readonly plans = signal<PlanView[]>([]);
  readonly plan = signal<PlanView | null>(null);
  /** Lo que solo traen los planes largos va primero: es lo que los diferencia */
  readonly perks = [...PERKS].sort((a, b) => b.from - a.from);
  readonly soles = soles;

  readonly max = MAX_TICKETS;
  readonly bought = signal(3);
  readonly tickets = computed(() => Array.from({ length: this.bought() }, (_, i) => i));

  change(step: number): void {
    this.bought.update((count) => Math.min(MAX_TICKETS, Math.max(1, count + step)));
  }

  toTop(): void {
    window.scrollTo({ top: 0 });
  }

  subscribeTo(plan: PlanView): void {
    const checkout = this.router.createUrlTree(["/registerPlans"], { queryParams: { planId: plan.id } });
    // Sin sesión, primero la inicia y vuelve directo al pago
    this.router.navigateByUrl(
      this.auth.getToken() ? checkout : this.auth.buildLoginUrlTree(this.router, checkout.toString())
    );
  }
}
