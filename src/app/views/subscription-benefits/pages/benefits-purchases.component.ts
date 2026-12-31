import { JsonPipe } from "@angular/common";
import { Component, OnInit, TemplateRef, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { SubscriptionBenefitService } from "@core/services/subscription-benefit.service";
import { BenefitPurchase } from "@/app/models/subscription-benefit.model";
import { LimaDatePipe } from "@/app/shared/pipes/lima-date.pipe";
import {
  DIAGNOSIS,
  PURCHASE_STATUS,
  REASON,
  SOURCE,
  USAGE,
  statusOf,
  textOf,
} from "../shared/benefit-labels";
import { ListStateComponent } from "../shared/list-state.component";
import { PagedList } from "../shared/paged-list";
import { queryFilters } from "../shared/query-filters";

@Component({
  selector: "app-benefits-purchases",
  standalone: true,
  imports: [FormsModule, JsonPipe, RouterLink, LimaDatePipe, ListStateComponent],
  templateUrl: "./benefits-purchases.component.html",
})
export class BenefitsPurchasesComponent implements OnInit {
  private readonly benefits = inject(SubscriptionBenefitService);
  private readonly modals = inject(NgbModal);

  readonly filters = queryFilters(
    "dni", "purchaseId", "subscriptionId", "benefitStatus", "validated",
    "reason", "diagnosis", "requiresReview", "from", "to"
  );
  readonly list = new PagedList<BenefitPurchase>(
    (filters) => this.benefits.getPurchases(filters),
    this.filters
  );

  readonly statuses = Object.entries(PURCHASE_STATUS);
  readonly reasons = Object.entries(REASON);
  readonly diagnoses = Object.entries(DIAGNOSIS);

  readonly status = (code: string) => statusOf(PURCHASE_STATUS, code);
  readonly reason = (code: string | null) => textOf(REASON, code);
  readonly diagnosis = (code: string | null) => textOf(DIAGNOSIS, code);
  readonly source = (code: string | null) => textOf(SOURCE, code);
  readonly usage = (code: string | null) => textOf(USAGE, code);

  selected: BenefitPurchase | null = null;

  ngOnInit(): void {
    this.list.reload();
  }

  /** Simular solo sirve si la compra ya se validó y aún no tiene bonus. */
  canReprocess(row: BenefitPurchase): boolean {
    return (
      row.validated && !["APPLIED", "NOT_ELIGIBLE"].includes(row.benefitStatus)
    );
  }

  openDetail(row: BenefitPurchase, template: TemplateRef<unknown>): void {
    this.selected = row;
    this.modals.open(template, { size: "lg", centered: true, scrollable: true });
  }
}
