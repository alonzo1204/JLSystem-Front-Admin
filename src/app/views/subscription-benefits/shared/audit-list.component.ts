import { JsonPipe } from "@angular/common";
import { Component, Input } from "@angular/core";
import { BenefitAudit } from "@/app/models/subscription-benefit.model";
import { LimaDatePipe } from "@/app/shared/pipes/lima-date.pipe";
import { AUDIT_ACTION, textOf } from "./benefit-labels";

/** Historial de una tarea o revisión. */
@Component({
  selector: "app-audit-list",
  standalone: true,
  imports: [JsonPipe, LimaDatePipe],
  template: `
    <h6 class="mt-3">Historial administrativo</h6>
    @for (audit of audits; track audit.id) {
      <details class="border rounded p-2 mb-2">
        <summary>
          {{ audit.createdAt | limaDate }} · {{ label(audit) }} ·
          {{ audit.adminId ? "Administrador #" + audit.adminId : "Sistema" }}
        </summary>
        <p class="mb-1 mt-2 text-break">{{ audit.reason || "Sin motivo" }}</p>
        <pre class="small mb-0">{{ audit.details | json }}</pre>
      </details>
    } @empty {
      <p class="text-muted mb-0">Sin acciones registradas.</p>
    }
  `,
})
export class AuditListComponent {
  @Input({ required: true }) audits: BenefitAudit[] = [];

  label(audit: BenefitAudit): string {
    return textOf(AUDIT_ACTION, audit.action);
  }
}
