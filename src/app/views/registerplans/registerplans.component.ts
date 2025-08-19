import {Component, OnInit, ViewEncapsulation} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {HeaderComponent} from '@/app/shared/header/header.component';
import {FooterComponent} from '@/app/shared/footer/footer.component';
import {PlanService} from '@core/services/plan.service';
import {Plan} from '@/app/models/plan.model';
import {SubscriptionService} from '@core/services/subscription.service';
import {NgIf} from '@angular/common';
import {FirebaseStorageService} from '@core/services/firebase-storage.service';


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
  clientData: any = null;
  isLoadingImage = false;
  uploadedFileUrl: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private planService: PlanService,
    private subscriptionService: SubscriptionService,
    private firebaseStorage: FirebaseStorageService
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.planId = params['planId'] ? +params['planId'] : null;
      if (this.planId) {
        this.loadPlanInfo(this.planId);
      }
    });

    const client = localStorage.getItem('clientData');
    if (client) {
      this.clientData = JSON.parse(client);
    }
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

    this.loading = true;
    this.error = null;
    this.success = null;

    this.subscriptionService
      .create({
        clientId,
        planId: this.planId,
        startAt: new Date().toISOString(),
        paymentImage: this.uploadedFileUrl, // ✅ enviar url al backend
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
      // Opcional: puedes guardar también en algún campo para enviar al backend
    } catch (err: any) {
      console.error("Error al subir imagen:", err);
      alert(err.message || "Error al subir imagen");
    } finally {
      this.isLoadingImage = false;
    }
  }

}
