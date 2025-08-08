import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  TemplateRef,
  ViewChild,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Vehicle } from "@/app/models/vehicle.model";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { VehicleService } from "@core/services/vehicle.service";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";

@Component({
  selector: "app-edit-vehicle",
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "./edit-vehicles.component.html",
})
export class EditVehiclesComponent implements OnInit {
  @Input() selectedVehicle!: Vehicle;
  @Input() isLoadingImage: boolean = false;
  @Input() modalRef: any;
  @Output() close = new EventEmitter<void>();
  @Output() updated = new EventEmitter<void>();
  @ViewChild("updateSuccessModal") updateSuccessModal!: TemplateRef<any>;

  editableVehicle!: Vehicle;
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
  ];
  constructor(
    private modalService: NgbModal,
    private vehicleService: VehicleService,
    private firebaseService: FirebaseStorageService
  ) {}

  ngOnInit(): void {
    this.editableVehicle = { ...this.selectedVehicle };
    if (!this.editableVehicle.imgUrls) {
      this.editableVehicle.imgUrls = [];
    }
    this.editableVehicle.type = "new";
    this.editableVehicle.technicalInspection = false;
    this.editableVehicle.ownerCount = 0;
    this.editableVehicle.lastMaintenance = "2025-01-01";
  }

  async onFileSelected(event: any): Promise<void> {
    const files: FileList = event.target.files;
    if (!files || files.length === 0) return;

    if (this.editableVehicle.imgUrls.length + files.length > 4) {
      alert("Solo se permiten 4 imágenes por vehículo.");
      return;
    }

    this.uploading = true;
    try {
      for (const file of Array.from(files)) {
        const url = await this.firebaseService.uploadImage(
          file,
          "new-vehicles"
        );
        this.editableVehicle.imgUrls.push(url);
      }
    } catch (error) {
      console.error("Error al subir imágenes:", error);
    } finally {
      this.uploading = false;
    }
  }

  removeImage(index: number): void {
    if (this.editableVehicle.imgUrls && index >= 0) {
      this.editableVehicle.imgUrls.splice(index, 1);
    }
  }

  submit(): void {
    this.showValidation = true;
    if (!this.editableVehicle.name || this.editableVehicle.price === 0) return;

    this.vehicleService
      .updateVehicle(this.editableVehicle.id!, this.editableVehicle)
      .subscribe({
        next: () => {
          this.updated.emit();
          this.modalRef.close();
          this.openSuccessModal();
        },
        error: (err) => {
          console.error("Error al actualizar vehículo:", err);
        },
      });
  }

  openSuccessModal(): void {
    const ref = this.modalService.open(this.updateSuccessModal, {
      centered: true,
    });
    ref.result.finally(() => {
      this.close.emit();
    });
  }
}
