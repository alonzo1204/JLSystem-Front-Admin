import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import {NgbModal, NgbModalRef, NgbPagination} from '@ng-bootstrap/ng-bootstrap';

import { ClientService } from '@core/services/client.service';
import { ClientWithUsersAndEvents } from '@/app/models/client.model';

import { ListRegisteredUsersComponent } from './components/list-registered-users/list-registered-users.component';
import { AddRegisteredUsersComponent } from './components/add-registered-users/add-registered-users.component';
import { EditRegisteredUsersComponent } from './components/edit-registered-users/edit-registered-users.component';
import {FormsModule} from '@angular/forms';

@Component({
  selector: 'app-registered-users',
  standalone: true,
  templateUrl: './registered-users.component.html',
  styleUrls: ['./registered-users.component.scss'],
  imports: [
    NgIf,
    ListRegisteredUsersComponent,
    FormsModule,
    NgbPagination,
  ],
})
export class RegisteredUsersComponent implements OnInit {
  clients: ClientWithUsersAndEvents[] = [];
  clientsFiltered: ClientWithUsersAndEvents[] = [];
  clientsPaginated: ClientWithUsersAndEvents[] = [];
  clientToDelete: ClientWithUsersAndEvents | null = null;
  errorMessage: string | null = null;

  searchTerm: string = '';

  // 🔢 Paginación
  itemsPerPage = 15;
  currentPage = 1;

  @ViewChild('deleteConfirmModal') deleteConfirmModal!: TemplateRef<any>;
  private modalRef!: NgbModalRef;

  constructor(
    private clientService: ClientService,
    private modalService: NgbModal
  ) {}

  ngOnInit() {
    this.loadClients();
  }

  loadClients() {
    this.clientService.getAllClients().subscribe({
      next: (data) => {
        this.clients = data;
        this.applyFilter();
      },
      error: (err) => console.error('Error loading clients:', err),
    });
  }

  openAdd() {
    const modalRef = this.modalService.open(AddRegisteredUsersComponent, { size: 'lg' });

    modalRef.componentInstance.created.subscribe(() => this.loadClients());
    modalRef.componentInstance.close.subscribe(() => modalRef.close());
  }

  openEdit(client: ClientWithUsersAndEvents) {
    const modalRef = this.modalService.open(EditRegisteredUsersComponent, { size: 'lg' });
    modalRef.componentInstance.client = client;
    modalRef.componentInstance.updated.subscribe(() => this.loadClients());
  }

  openDelete(client: ClientWithUsersAndEvents) {
    this.clientToDelete = client;
    this.errorMessage = null;
    this.modalRef = this.modalService.open(this.deleteConfirmModal, { centered: true });
  }

  confirmDelete() {
    if (!this.clientToDelete) return;

    this.clientService.deleteClient(this.clientToDelete.id!).subscribe({
      next: () => {
        this.modalRef.close();
        this.loadClients();
      },
      error: (err) => {
        this.errorMessage = 'Error al eliminar el usuario.';
        console.error('Delete error:', err);
      },
    });
  }

  cancelDelete() {
    this.clientToDelete = null;
    this.errorMessage = null;
    this.modalRef.close();
  }

  // 🔍 Filtrar lista
  applyFilter() {
    const term = this.searchTerm.toLowerCase();
    this.clientsFiltered = this.clients.filter(
      (c) =>
        c.firstName.toLowerCase().includes(term) ||
        c.lastName.toLowerCase().includes(term) ||
        c.email?.toLowerCase().includes(term) ||
        c.dni?.toString().includes(term)
    );

    this.currentPage = 1; // reset
    this.updatePaginated();
  }

  // 📄 Actualizar paginación
  updatePaginated() {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    this.clientsPaginated = this.clientsFiltered.slice(start, start + this.itemsPerPage);
  }

  onPageChange(page: number) {
    this.currentPage = page;
    this.updatePaginated();
  }



}
