import {
  Component,
  Input,
  Output,
  EventEmitter,
  TemplateRef,
  ViewChild,
  OnInit,
} from "@angular/core";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { CommonModule, NgForOf, NgIf } from "@angular/common";
import { Vehicle } from "@/app/models/vehicle.model";
import { VehicleService } from "@core/services/vehicle.service";
declare var bootstrap: any;

@Component({
  selector: "app-list-vehicle",
  standalone: true,
  imports: [CommonModule, NgForOf, NgIf],
  templateUrl: "./list-vehicles.component.html",
})
export class ListVehiclesComponent implements OnInit {
  @Input() displayedVehicles: Vehicle[] = [];
  @Input() remove!: (id: number) => void;

  @Output() openPhoto = new EventEmitter<string[]>();
  @Output() edit = new EventEmitter<Vehicle>();
  @Output() toggleStatus = new EventEmitter<{ id: number; status: boolean }>();
  @Output() toggleSoat = new EventEmitter<{ id: number; soat: boolean }>();

  @ViewChild("deleteConfirmModal") deleteConfirmModal!: TemplateRef<any>;

  selectedDescription: string = "";
  vehicleToDelete: Vehicle | null = null;
  errorMessage = "";

  constructor(
    private vehicleService: VehicleService,
    private modalService: NgbModal
  ) {}

  ngOnInit(): void {
    this.loadVehicles();
  }

  loadVehicles(): void {
    this.vehicleService.getNewVehicleList().subscribe((data) => {
      this.displayedVehicles = data;
    });
  }

  onToggleStatus(vehicle: Vehicle): void {
    vehicle.status = !vehicle.status;
    this.toggleStatus.emit({ id: vehicle.id!, status: vehicle.status });
  }

  onToggleSoat(vehicle: Vehicle): void {
    vehicle.soat = !vehicle.soat;
    this.toggleSoat.emit({ id: vehicle.id!, soat: vehicle.soat });
  }

  showDescription(description: string): void {
    this.selectedDescription = description;
    const modal = new bootstrap.Modal(
      document.getElementById("descriptionModal")
    );
    modal.show();
  }

  confirmDelete(vehicle: Vehicle): void {
    this.vehicleToDelete = vehicle;
    this.modalService.open(this.deleteConfirmModal, { centered: true });
  }

  deleteVehicle(): void {
    if (!this.vehicleToDelete) return;

    this.vehicleService.deleteVehicle(this.vehicleToDelete.id!).subscribe({
      next: () => {
        this.vehicleToDelete = null;
        this.modalService.dismissAll();
        this.loadVehicles();
      },
      error: () => {
        this.errorMessage = "Error al eliminar el vehículo.";
        this.modalService.dismissAll();
      },
    });
  }
}
