import { Component, OnInit, ViewEncapsulation, HostListener } from "@angular/core";
import { CommonModule } from "@angular/common";
import { EventService } from "@core/services/event.service";
import { RouterLink } from "@angular/router";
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
  selector: "app-allevents",
  standalone: true,
  templateUrl: "./allevents.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, FooterComponent, HeaderComponent],
})
export class AllEventsComponent implements OnInit {
  images = [
    "assets/img/ganador1.jpeg",
    "assets/img/ganador2.jpeg",
    "assets/img/ganador3.jpeg",
    "assets/img/ganador4.jpeg",
    "assets/img/ganador5.jpeg",
    "assets/img/ganador6.jpeg",
    "assets/img/ganador7.jpeg",
    "assets/img/ganador8.jpeg",
    "assets/img/ganador9.jpeg",
    "assets/img/ganador10.jpeg",
    "assets/img/ganador11.jpeg",
    "assets/img/ganador12.jpeg",
  ];
  publicEvents: any[] = [];

  public dniForm: FormGroup;
  resultMessage: string = "";
  codeFound: string | null = null;
  loading = false;
  isScrolled = false;
  isCollapsed = true;
  selectedImage: string | null = null;

  constructor(
    private eventService: EventService,
    public fb: FormBuilder,
    private userService: UserService
  ) {
    this.dniForm = this.fb.group({
      dni: ["", [Validators.required, Validators.pattern(/^\d{8}$/)]],
    });
  }
  @HostListener("window:scroll", [])
  onWindowScroll() {
    const nav = document.getElementById("navbar-top");
    const offset = window.pageYOffset || document.documentElement.scrollTop;

    if (offset > 50) {
      nav?.classList.add("scrolled");
      nav?.classList.remove("navbar-transparent");
    } else {
      nav?.classList.remove("scrolled");
      nav?.classList.add("navbar-transparent");
    }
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

  openModal(img: string) {
    this.selectedImage = img;
  }

  closeModal() {
    this.selectedImage = null;
  }

}
