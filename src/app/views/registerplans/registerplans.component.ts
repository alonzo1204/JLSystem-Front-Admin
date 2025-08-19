import {Component, OnInit, ViewEncapsulation} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {HeaderComponent} from '@/app/shared/header/header.component';
import {FooterComponent} from '@/app/shared/footer/footer.component';
import {PlanService} from '@core/services/plan.service';
import {Plan} from '@/app/models/plan.model';
import {SubscriptionService} from '@core/services/subscription.service';
import {NgIf} from '@angular/common';


@Component({
  selector: 'app-register-plans',
  templateUrl: './registerplans.component.html',
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    HeaderComponent,
    FooterComponent,
    NgIf
  ]
})
export class RegisterPlansComponent implements OnInit {
  planId: number | null = null;
  planInfo: Plan | null = null;
  loading: boolean = false;
  error: string | null = null;
  success: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private planService: PlanService,
    private subscriptionService: SubscriptionService
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.planId = params['planId'] ? +params['planId'] : null;
      if (this.planId) {
        this.loadPlanInfo(this.planId);
      }
    });
  }

  loadPlanInfo(planId: number) {
    this.loading = true;
    this.error = null;

    this.planService.getPlanById(planId).subscribe({
      next: (plan) => {
        this.planInfo = plan;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'No se pudo cargar el plan.';
        console.error(err);
        this.loading = false;
      }
    });
  }

  registerToPlan() {
    if (!this.planId) return;

    const clientData = localStorage.getItem('clientData');
    if (!clientData) {
      this.error = 'Debes iniciar sesión para registrarte.';
      return;
    }

    const client = JSON.parse(clientData);
    const clientId = client.id;

    this.loading = true;
    this.error = null;
    this.success = null;

    this.subscriptionService
      .create({
        clientId,
        planId: this.planId,
        startAt: new Date().toISOString(),
      })
      .subscribe({
        next: (res) => {
          this.success = res.message || '¡Te registraste exitosamente!';
          this.loading = false;
        },
        error: (err) => {
          this.error = err?.error?.message || 'No se pudo registrar al plan.';
          console.error(err);
          this.loading = false;
        },
      });
  }

}
