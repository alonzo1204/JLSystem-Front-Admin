import { Component, OnInit ,ViewEncapsulation} from "@angular/core";
import { CommonModule } from "@angular/common";
import { EventService } from "@core/services/event.service";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { catchError, throwError } from "rxjs";
import { UserService } from "@core/services/user.service";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";

@Component({
  selector: "app-codebydni",
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, ReactiveFormsModule, FooterComponent, HeaderComponent],
  templateUrl: "./codebydni.component.html",
  styleUrls: ["../../../styles-landing.scss"],
})
export class CodeByDniComponent implements OnInit {
  publicEvents: any[] = [];

  public dniForm: FormGroup;
  resultMessage: string = "";
  codeFound: string | null = null;
  loading = false;

  constructor(
    private eventService: EventService,
    public fb: FormBuilder,
    private userService: UserService
  ) {
    this.dniForm = this.fb.group({
      dni: ["", [Validators.required, Validators.pattern(/^\d{8}$/)]],
    });
  }

  ngOnInit(): void {
    this.eventService.getPublicEventList().subscribe({
      next: (events) => {
        this.publicEvents = events;
      },
      error: (err) => {
        console.error("Error cargando eventos públicos:", err);
      },
    });
  }

  onSubmit(): void {
    if (this.dniForm.invalid) return;

    this.resultMessage = "";
    this.codeFound = null;
    this.loading = true;

    const dni = this.dniForm.value.dni;

    this.userService
      .getCodeByDni(dni)
      .pipe(
        catchError((err) => {
          this.loading = false;
          if (err.status === 404) {
            this.resultMessage = "Usuario no encontrado.";
          } else if (err.status === 403) {
            this.resultMessage = "Tu registro aún no ha sido validado.";
          } else {
            this.resultMessage = "Ocurrió un error al consultar el código.";
          }
          return throwError(() => err);
        })
      )
      .subscribe((res) => {
        this.loading = false;
        this.codeFound = res.code;
        this.resultMessage = `Tu código es: ${res.code}`;
      });
  }
}
