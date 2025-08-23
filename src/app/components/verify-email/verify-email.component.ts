import { Component, OnInit, ViewEncapsulation } from "@angular/core";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
import { ClientService } from "../../core/services/client.service";
import { CommonModule } from "@angular/common";

@Component({
  selector: "app-verify-email",
  standalone: true,
  templateUrl: "./verify-email.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  imports: [CommonModule, RouterModule],
  encapsulation: ViewEncapsulation.None,
})
export class VerifyEmailComponent implements OnInit {
  status: "pending" | "success" | "error" = "pending";
  message = "";

  constructor(
    private route: ActivatedRoute,
    private clientService: ClientService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get("token");

    if (token) {
      this.clientService.verifyEmail(token).subscribe({
        next: (res: any) => {
          this.status = "success";
          this.message = res.message;
          // Puedes mostrar un modal aquí o navegar después de unos segundos:
          setTimeout(
            () =>
              this.router.navigate(["/home"], {
                queryParams: { verified: true },
              }),
            5000
          );
        },
        error: (err) => {
          this.status = "error";
          this.message = err.error?.message || "Error al verificar el correo.";
        },
      });
    } else {
      this.status = "error";
      this.message = "Token inválido.";
    }
  }
}
