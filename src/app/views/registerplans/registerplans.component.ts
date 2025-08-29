import {Component, OnInit, ViewEncapsulation} from '@angular/core';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {HeaderComponent} from '@/app/shared/header/header.component';
import {FooterComponent} from '@/app/shared/footer/footer.component';
import {PlanService} from '@core/services/plan.service';
import {Plan} from '@/app/models/plan.model';
import {SubscriptionService} from '@core/services/subscription.service';
import {NgIf} from '@angular/common';
import {FirebaseStorageService} from '@core/services/firebase-storage.service';
import { Subscription } from "@/app/models/subscription.model";

@Component({
  selector: 'app-register-plans',
  templateUrl: './registerplans.component.html',
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    HeaderComponent,
    FooterComponent,
    NgIf,
    RouterLink
  ]
})
export class RegisterPlansComponent implements OnInit {
  planId: number | null = null;
  planInfo: Plan | null = null;
  loading: boolean = false;
  error: string | null = null;
  success: string | null = null;
  clientData: any = null;
  isLoadingImage = false;
  uploadedFileUrl: string | null = null;
  showSuccessModal = false;
  activeSubscription: Subscription | null = null;
  hasActiveInSamePlan: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private planService: PlanService,
    private subscriptionService: SubscriptionService,
    private firebaseStorage: FirebaseStorageService
  ) {}

  ngOnInit(): void {
    const client = localStorage.getItem('clientData');
    if (client) {
      this.clientData = JSON.parse(client);
    }

    this.route.queryParams.subscribe(params => {
      this.planId = params['planId'] ? +params['planId'] : null;
      if (this.planId) {
        this.loadPlanInfo(this.planId);
        this.checkActiveSubscription();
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

    if (!this.uploadedFileUrl) {
      this.error = "Debes subir el comprobante de pago antes de registrarte.";
      return;
    }

    const client = this.clientData;
    if (!client) {
      this.error = "Debes iniciar sesión para registrarte.";
      return;
    }

    const clientId = client.id;

    const payload = {
      clientId,
      planId: this.planId,
      startAt: new Date().toISOString(),
      receiptImageUrl: this.uploadedFileUrl,
    };

    this.loading = true;
    this.error = null;
    this.success = null;

    this.subscriptionService.create(payload).subscribe({
      next: (res) => {
        this.success = res.message || '¡Te registraste exitosamente!';
        this.loading = false;
        this.openModal();
      },
      error: (err) => {
        this.error = err?.error?.message || 'No se pudo registrar al plan.';
        this.loading = false;
      },
    });
  }

  async onFileSelected(event: any): Promise<void> {
    const file: File = event.target.files[0];
    if (!file) return;

    if (!this.clientData?.dni) {
      alert("No se pudo subir la imagen: DNI no disponible.");
      return;
    }

    this.isLoadingImage = true;
    try {
      const folderPath = `users/${this.clientData.dni}`;
      const url = await this.firebaseStorage.uploadImage(file, folderPath);
      this.uploadedFileUrl = url;

    } catch (err: any) {
      alert(err.message || "Error al subir imagen");
    } finally {
      this.isLoadingImage = false;
    }
  }

  checkActiveSubscription(): void {
    if (!this.clientData?.id) {
      this.hasActiveInSamePlan = false;
      return;
    }

    this.subscriptionService.getActiveByClient(this.clientData.id).subscribe({
      next: (sub: Subscription) => {

        this.activeSubscription = sub;

        this.hasActiveInSamePlan =
          !!sub &&
          sub.planId === this.planId &&
          sub.status === "active";

      },
      error: (err) => {

        console.warn("⚠ No hay suscripción activa:", err);
        this.hasActiveInSamePlan = false;
        this.activeSubscription = null;
      },
    });
  }

  openModal() {
    this.showSuccessModal = true;
    document.body.style.overflow = "hidden";
  }

  closeModal() {
    this.showSuccessModal = false;
    document.body.style.overflow = "";
  }
}
