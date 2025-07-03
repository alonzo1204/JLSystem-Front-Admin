import {
  Component,
  OnInit,
  TemplateRef,
  ViewChild,
  ViewEncapsulation,
} from "@angular/core";
import { User } from "@/app/models/user.model";
import { EventService } from "@core/services/event.service";
import { UserService } from "@core/services/user.service";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { CommonModule, NgIf } from "@angular/common";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { Router } from "@angular/router";

@Component({
  selector: "app-register",
  templateUrl: "./register.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  standalone: true,
  imports: [RouterLink, FormsModule, NgIf, CommonModule],
})
export class RegisterComponent implements OnInit {
  user: Partial<User> = {
    firstName: "",
    lastName: "",
    dni: "",
    phone: "",
    location: "",
    amountPaid: 1,
    status: false,
    paymentImage: "",
    eventId: 1,
  };
  provinciasPeru: string[] = [
    "Lima",
    "Callao",
    "Arequipa",
    "Cusco",
    "La Libertad",
    "Piura",
    "Junín",
    "Lambayeque",
    "Ancash",
    "Puno",
    "Cajamarca",
    "Ica",
    "Loreto",
    "Ucayali",
    "San Martín",
    "Tacna",
    "Tumbes",
    "Apurímac",
    "Ayacucho",
    "Huánuco",
    "Pasco",
    "Madre de Dios",
    "Moquegua",
    "Huancavelica",
  ].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));

  events: { id: number; name: string }[] = [];
  showValidation = false;

  @ViewChild("createSuccessModal") createSuccessModal!: TemplateRef<any>;

  constructor(
    private eventService: EventService,
    private userService: UserService,
    private modalService: NgbModal,
    private route: ActivatedRoute,
    private firebaseStorage: FirebaseStorageService,
    private router: Router
  ) {}

  isLoadingImage = false;
  uploadedFile: {
    name: string;
    size: number;
    type: string;
    url: string;
  } | null = null;

  ngOnInit(): void {
    this.eventService.getEventList().subscribe({
      next: (res) => {
        this.events = res;

        // Leer el eventId desde la URL
        this.route.queryParams.subscribe((params) => {
          const eventIdFromQuery = +params["eventId"];
          if (eventIdFromQuery) {
            this.user.eventId = eventIdFromQuery;
          } else {
            // fallback si no hay parámetro
            this.user.eventId = this.events[0]?.id || 1;
          }
        });
      },
      error: (err) => console.error("Error al cargar eventos", err),
    });
  }

  submit(): void {
    this.showValidation = true;

    const {
      firstName,
      lastName,
      dni,
      phone,
      location,
      amountPaid,
      eventId,
      paymentImage,
    } = this.user;

    if (
      !firstName?.trim() ||
      !lastName?.trim() ||
      !dni?.trim() ||
      !phone?.trim() ||
      !location?.trim() ||
      !paymentImage?.trim() ||
      !eventId ||
      amountPaid === null ||
      amountPaid === undefined ||
      amountPaid <= 0
    ) {
      return;
    }
    console.log("Usuario a registrar:", this.user);
    this.userService.createUser(this.user).subscribe({
      next: () => {
        this.resetForm();
        this.openSuccessModal();
        this.resetForm();
        this.router.navigate(["/allevents"]);
      },
      error: (err) => {
        console.error("Error al crear usuario:", err);
        alert("Hubo un error al registrar el usuario.");
      },
    });
  }

  resetForm(): void {
    this.user = {
      firstName: "",
      lastName: "",
      dni: "",
      phone: "",
      location: "",
      amountPaid: 0,
      status: false,
      paymentImage: "",
      eventId: this.events[0]?.id || 1,
    };
    this.showValidation = false;
    this.uploadedFile = null;
  }

  openSuccessModal(): void {
    this.modalService.open(this.createSuccessModal, { centered: true });
  }

  async onFileSelected(event: any): Promise<void> {
    const file: File = event.target.files[0];
    if (!file) return;
    this.isLoadingImage = true;
    try {
      const url = await this.firebaseStorage.uploadImage(file);
      this.uploadedFile = {
        name: file.name,
        size: file.size,
        type: file.type,
        url: url,
      };
      this.user.paymentImage = url; // ✅ Establecer en el modelo
    } catch (err: any) {
      console.error("Error al subir imagen:", err);
      alert(err.message || "Error al subir imagen");
    } finally {
      this.isLoadingImage = false;
    }
  }
}
