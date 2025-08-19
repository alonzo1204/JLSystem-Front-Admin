import {Component, OnInit, TemplateRef, ViewChild, ViewEncapsulation} from '@angular/core';
import { PlanService } from '@core/services/plan.service';
import {FooterComponent} from '@/app/shared/footer/footer.component';
import {HeaderComponent} from '@/app/shared/header/header.component';
import {Router, RouterLink} from '@angular/router';
import {NgForOf, NgIf} from '@angular/common';
import {SecurityAuthService} from '@core/services/auth.service';
;

@Component({
  selector: 'app-all-plans',
  templateUrl: './allplans.component.html',
  imports: [
    FooterComponent,
    NgIf,
    HeaderComponent,
    NgForOf,
    NgIf,
    NgForOf,
    RouterLink
  ],
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
})
export class AllPlansComponent implements OnInit {
  publicPlans: any[] = [];
  loadingPlans: boolean = false;
  showLoginModal: boolean = false;

  constructor(private planService: PlanService,private authService: SecurityAuthService,
              private router: Router) {}

  ngOnInit(): void {
    this.loadingPlans = true;
    this.planService.getActivePlans().subscribe({
      next: (plans) => {
        this.publicPlans = plans.sort(
          (a: { id: number }, b: { id: number }) => a.id - b.id
        );
        this.loadingPlans = false;
      },
      error: (err) => {
        console.error("Error cargando planes públicos:", err);
        this.loadingPlans = false;
      },
    });
  }

  goToRegisterPlan(planId: number) {
    const token = this.authService.getToken();

    if (!token) {
      this.showLoginModal = true; // <-- abre el modal en vez de alert
      return;
    }

    this.router.navigate(['/registerPlans'], {
      queryParams: { planId },
    });
  }

  closeModal() {
    this.showLoginModal = false;
  }
}
