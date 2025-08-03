import { Component, OnInit, TemplateRef, ViewChild } from "@angular/core";
import { UserService } from "@core/services/user.service";
import { EventService } from "@core/services/event.service";
import { User } from "@/app/models/user.model";
import { Event } from "@/app/models/event.model";
import { FormsModule } from "@angular/forms";
import { NgForOf, NgIf } from "@angular/common";
import { ListUsersComponent } from "@views/users/components/list-users/list-users.component";
import { NgbModal, NgbPagination } from "@ng-bootstrap/ng-bootstrap";
import { EditUserComponent } from "@views/users/components/edit-users/edit-users.component";
import { AddUserComponent } from "@views/users/components/add-users/add-users.component";

@Component({
  selector: "app-users",
  templateUrl: "./users.component.html",
  imports: [FormsModule, NgForOf, ListUsersComponent, NgIf, NgbPagination],
  styleUrls: ["./users.component.scss"],
})
export class UsersComponent implements OnInit {
  users: User[] = [];
  modalData: any = {};
  events: Event[] = [];
  selectedEventCode: string = "";
  userIdToDelete: number | null = null;
  errorMessage: string = "";
  modalRef: any;
  filteredUsers: User[] = [];
  filter: string = "";

  currentPage: number = 1;
  itemsPerPage: number = 25;
  paginatedUsers: User[] = [];
  collectionSize: number = 0;

  @ViewChild("deleteModal") deleteModal!: TemplateRef<any>;
  @ViewChild("photoModal", { static: false }) photoModal!: TemplateRef<any>;

  constructor(
    private userService: UserService,
    private eventService: EventService,
    private modalService: NgbModal
  ) {}

  ngOnInit(): void {
    this.loadEvents();
  }

  loadEvents(): void {
    this.eventService.getEventList().subscribe({
      next: (data: Event[]) => {
        this.events = data;
        if (data.length > 0) {
          this.selectedEventCode = data[0].eventCode!;
          this.loadUsersByEventCode(this.selectedEventCode);
        }
      },
      error: (err) => console.error("Error al cargar eventos:", err),
    });
  }

  loadUsersByEventCode(code: string): void {
    this.userService.getUsersByEventCode(code).subscribe({
      next: (data: User[]) => {
        this.users = data;
        this.applyFilter();
      },
      error: (err) => console.error("Error al cargar usuarios:", err),
    });
  }

  onSearchChange(): void {
    this.applyFilter();
  }

  applyFilter(resetPage: boolean = true): void {
    const term = this.filter.toLowerCase().trim();

    if (!term) {
      this.filteredUsers = [...this.users];
    } else {
      this.filteredUsers = this.users.filter((user) => {
        const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
        return (
          user.code?.toLowerCase().includes(term) ||
          fullName.includes(term) ||
          user.dni?.toLowerCase().includes(term) ||
          user.phone?.toLowerCase().includes(term) ||
          user.location?.toLowerCase().includes(term)
        );
      });
    }

    this.collectionSize = this.filteredUsers.length;
    if (resetPage) {
      this.currentPage = 1;
    }
    this.updatePaginatedUsers();
  }

  updatePaginatedUsers(): void {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    this.paginatedUsers = this.filteredUsers.slice(start, end);
  }
  onPageChange(page: number): void {
    this.currentPage = page;
    this.updatePaginatedUsers();
  }

  onEventChange(code: string): void {
    this.selectedEventCode = code;
    this.loadUsersByEventCode(code);
  }

  openPhotoModal(imgUrl: string): void {
    this.modalData.paymentImage = imgUrl;
    this.modalService.open(this.photoModal, { centered: true });
  }

  onToggleUserStatus(user: User): void {
    this.userService.updateUser(user.id!, { status: user.status }).subscribe({
      next: () => {
        // 🔁 Actualiza el usuario directamente en la lista original
        const index = this.users.findIndex((u) => u.id === user.id);
        if (index !== -1) {
          this.users[index].status = user.status;
        }

        // ✅ Vuelve a aplicar el filtro SIN reiniciar de página
        this.applyFilter(false);
      },
      error: (err) => {
        alert("Error al actualizar el estado del usuario.");
        console.error(err);
      },
    });
  }

  openDeleteModal(userId: number): void {
    this.userIdToDelete = userId;
    this.errorMessage = "";
    this.modalService.open(this.deleteModal, { centered: true });
  }

  confirmDeleteUser(modalRef: any): void {
    if (!this.userIdToDelete) return;

    this.userService.deleteUser(this.userIdToDelete).subscribe({
      next: () => {
        modalRef.close();
        this.userIdToDelete = null;
        this.loadUsersByEventCode(this.selectedEventCode);
      },
      error: (err) => {
        console.error("Error al eliminar usuario:", err);
        this.errorMessage =
          "No se pudo eliminar el usuario. Intente nuevamente.";
      },
    });
  }

  openEditModal(user: User): void {
    const modalRef = this.modalService.open(EditUserComponent, {
      centered: true,
      size: "lg",
    });
    modalRef.componentInstance.user = { ...user }; // pasar copia del usuario
    modalRef.componentInstance.events = this.events;

    modalRef.componentInstance.updated.subscribe(() => {
      this.loadUsersByEventCode(this.selectedEventCode); // recargar lista después de editar
    });
  }

  openAddModal(): void {
    const selectedEvent = this.events.find(
      (e) => e.eventCode === this.selectedEventCode
    );
    const modalRef = this.modalService.open(AddUserComponent, {
      centered: true,
      size: "lg",
    });

    modalRef.componentInstance.events = this.events;
    modalRef.componentInstance.preselectedEventId = selectedEvent?.id ?? null;

    modalRef.componentInstance.userAdded.subscribe(() => {
      this.loadUsersByEventCode(this.selectedEventCode);
    });
  }
  downloadUserReport(): void {
    const selectedEvent = this.events.find(
      (e) => e.eventCode === this.selectedEventCode
    );
    if (!selectedEvent) return;

    this.eventService.downloadUserTicketSummaryExcel(selectedEvent.id!);
  }
}
