import { JsonPipe } from "@angular/common";
import { Component, OnInit, TemplateRef, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { SubscriptionBenefitService } from "@core/services/subscription-benefit.service";
import { BenefitAudit } from "@/app/models/subscription-benefit.model";
import { LimaDatePipe } from "@/app/shared/pipes/lima-date.pipe";
import { AUDIT_ACTION, AUDIT_STATE, AUDIT_TARGET, textOf } from "../shared/benefit-labels";
import { ListStateComponent } from "../shared/list-state.component";
import { PagedList } from "../shared/paged-list";
import { queryFilters } from "../shared/query-filters";

@Component({
  selector: "app-benefits-audits",
  standalone: true,
  imports: [FormsModule, JsonPipe, LimaDatePipe, ListStateComponent],
  templateUrl: "./benefits-audits.component.html",
})
export class BenefitsAuditsComponent implements OnInit {
  private readonly benefits = inject(SubscriptionBenefitService);
  private readonly modals = inject(NgbModal);

  readonly filters = queryFilters("action", "targetType", "targetId", "adminId", "eventId");
  readonly list = new PagedList<BenefitAudit>(
    (filters) => this.benefits.getAudits(filters),
    this.filters
  );
  readonly actions = Object.entries(AUDIT_ACTION);
  readonly targets = Object.entries(AUDIT_TARGET);
  readonly action = (code: string) => textOf(AUDIT_ACTION, code);
  readonly target = (code: string) => textOf(AUDIT_TARGET, code);

  selected: BenefitAudit | null = null;

  ngOnInit(): void {
    this.list.reload();
  }

  /** Solo un reproceso puede quedar a medias; el resto consta si se completó. */
  result(audit: BenefitAudit): string {
    const state = audit.details?.["state"];
    return typeof state === "string" ? textOf(AUDIT_STATE, state) : "Completado";
  }

  openDetail(audit: BenefitAudit, template: TemplateRef<unknown>): void {
    this.selected = audit;
    this.modals.open(template, { size: "lg", centered: true, scrollable: true });
  }
}
