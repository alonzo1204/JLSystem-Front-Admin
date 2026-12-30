import { Component } from "@angular/core";
import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";

@Component({
  selector: "app-subscription-benefits",
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <h4 class="mb-3">Beneficios de suscripciones</h4>
    <nav aria-label="Secciones de beneficios">
      <ul class="nav nav-tabs mb-3">
        @for (tab of tabs; track tab.path) {
          <li class="nav-item">
            <a class="nav-link" [routerLink]="tab.path" routerLinkActive="active"
              ariaCurrentWhenActive="page">{{ tab.label }}</a>
          </li>
        }
      </ul>
    </nav>
    <router-outlet />
  `,
})
export class SubscriptionBenefitsComponent {
  readonly tabs = [
    { path: "dashboard", label: "Resumen" },
    { path: "purchases", label: "Compras" },
    { path: "reprocess", label: "Reproceso" },
    { path: "tasks", label: "Tareas" },
    { path: "reviews", label: "Revisiones" },
    { path: "notifications", label: "Avisos" },
    { path: "audits", label: "Auditoría" },
    { path: "event", label: "Evento actual" },
  ];
}
