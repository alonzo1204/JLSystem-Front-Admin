// src/app/views/vehicles/components/add-vehicle/add-vehicle.component.ts
import {
  Component,
  EventEmitter,
  Input,
  Output,
  TemplateRef,
  ViewChild,
} from "@angular/core";
import { NgIf, NgForOf, NgClass } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { NgbActiveModal, NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { VehicleService } from "@core/services/vehicle.service";
import { Vehicle } from "@/app/models/vehicle.model";

@Component({
  selector: "app-add-vehicle",
  standalone: true,
  imports: [NgIf, NgForOf, NgClass, FormsModule],
  templateUrl: "./add-vehicles.component.html",
})
export class AddVehiclesComponent {
  @Input() modalRef!: any;
  @Output() created = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();
  @ViewChild("createSuccessModal") createSuccessModal!: TemplateRef<any>;

  newVehicle: Vehicle = this.getEmptyVehicle();
  uploadedImages: string[] = [];
  uploading = false;
  showValidation = false;
  limaDistricts: string[] = [
    "Ancón",
    "Ate",
    "Barranco",
    "Breña",
    "Carabayllo",
    "Chaclacayo",
    "Chorrillos",
    "Cieneguilla",
    "Comas",
    "El Agustino",
    "Independencia",
    "Jesús María",
    "La Molina",
    "La Victoria",
    "Lima",
    "Lince",
    "Los Olivos",
    "Lurigancho",
    "Lurín",
    "Magdalena del Mar",
    "Miraflores",
    "Pachacámac",
    "Pucusana",
    "Pueblo Libre",
    "Puente Piedra",
    "Punta Hermosa",
    "Punta Negra",
    "Rímac",
    "San Bartolo",
    "San Borja",
    "San Isidro",
    "San Juan de Lurigancho",
    "San Juan de Miraflores",
    "San Luis",
    "San Martín de Porres",
    "San Miguel",
    "Santa Anita",
    "Santa María del Mar",
    "Santa Rosa",
    "Santiago de Surco",
    "Surquillo",
    "Villa El Salvador",
    "Villa María del Triunfo",
  ];

  motorcycleBrandsInPeru: string[] = [
    "Bajaj",
    "Benelli",
    "B52",
    "CFMOTO",
    "Dayun",
    "Hero",
    "Haojue",
    "Honda",
    "Italika",
    "Jialing",
    "Kawasaki",
    "Keeway",
    "KTM",
    "Lifan",
    "Loncin",
    "Mavila",
    "Motokar",
    "Nexus",
    "Pulsar",
    "RTM",
    "Skygo",
    "Suzuki",
    "Torito",
    "Tornado",
    "TVS",
    "Wanxin",
    "Yamaha",
    "Zongshen",
    "Otros",
  ];

  constructor(
    private modalService: NgbModal,
    private vehicleService: VehicleService,
    private firebaseService: FirebaseStorageService
  ) {}

  /* ====== Mostrar modal de éxito y cerrar todo ====== */
  private openSuccessModal(): void {
    const ref = this.modalService.open(this.createSuccessModal, {
      centered: true,
    });
    ref.result.finally(() => {
      this.resetForm();
      this.modalRef.close();
      this.close.emit();
    });
  }

  /* ====== Reset del formulario ====== */
  private resetForm(): void {
    this.newVehicle = this.getEmptyVehicle();
    this.uploadedImages = [];
    this.uploading = false;
    this.showValidation = false;
  }
  private getEmptyVehicle(): Vehicle {
    return {
      name: "",
      brand: "",
      model: "",
      description: "",
      year: null,
      technicalInspection: true, //valors nuevo
      soat: false,
      mileage: 0,
      lastMaintenance: "2025-01-01", //
      price: null,
      status: true,
      type: "new",
      district: "",
      ownerCount: 0,
      paymentMethod: "",
      imgUrls: [],
    };
  }

  async onFileSelected(event: any): Promise<void> {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    this.uploading = true;
    try {
      for (const file of files) {
        const url = await this.firebaseService.uploadImage(
          file,
          "new-vehicles"
        );
        this.newVehicle.imgUrls.push(url);
      }
    } catch (error) {
      console.error("Error al subir imágenes:", error);
    } finally {
      this.uploading = false;
    }
  }

  removeImage(index: number): void {
    this.uploadedImages.splice(index, 1);
  }
  save(): void {
    this.vehicleService.createVehicle(this.newVehicle).subscribe({
      next: () => {
        this.created.emit();
        this.close.emit();
        this.openSuccessModal();
      },
      error: (err) => console.error("Error al guardar vehículo", err),
    });
  }
}
