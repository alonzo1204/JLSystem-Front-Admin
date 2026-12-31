import {
  Component,
  Input,
  Output,
  EventEmitter,
  TemplateRef,
  ViewChild,
} from "@angular/core";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { NgIf } from "@angular/common";
import { Vehicle } from "@/app/models/vehicle.model";
import { VehicleService } from "@core/services/vehicle.service";
import { MasterDetailComponent } from "@/app/shared/master-detail/master-detail.component";

@Component({
  selector: "app-list-vehicle",
  standalone: true,
  imports: [NgIf, MasterDetailComponent],
  templateUrl: "./list-vehicles.component.html",
})
export class ListVehiclesComponent {
  @Input() displayedVehicles: Vehicle[] = [];

  @Output() openPhoto = new EventEmitter<string[]>();
  /** Se eliminó un registro */
  @Output() changed = new EventEmitter<void>();
  @Output() edit = new EventEmitter<Vehicle>();
  @Output() toggleStatus = new EventEmitter<{ id: number; status: boolean }>();
  @Output() toggleSoat = new EventEmitter<{ id: number; soat: boolean }>();

  @ViewChild("deleteConfirmModal") deleteConfirmModal!: TemplateRef<any>;

  vehicleToDelete: Vehicle | null = null;
  errorMessage = "";

  constructor(
    private vehicleService: VehicleService,
    private modalService: NgbModal
  ) {}



  onToggleStatus(vehicle: Vehicle): void {
    vehicle.status = !vehicle.status;
    this.toggleStatus.emit({ id: vehicle.id!, status: vehicle.status });
  }

  onToggleSoat(vehicle: Vehicle): void {
    vehicle.soat = !vehicle.soat;
    this.toggleSoat.emit({ id: vehicle.id!, soat: vehicle.soat });
  }


  confirmDelete(vehicle: Vehicle): void {
    this.vehicleToDelete = vehicle;
    this.errorMessage = "";
    this.modalService.open(this.deleteConfirmModal, { centered: true });
  }

  deleteVehicle(): void {
    if (!this.vehicleToDelete) return;

    this.vehicleService.deleteVehicle(this.vehicleToDelete.id!).subscribe({
      next: () => {
        this.vehicleToDelete = null;
        this.modalService.dismissAll();
        this.changed.emit();
      },
      error: () => {
        this.errorMessage = "Error al eliminar el vehículo.";
      },
    });
  }
}
