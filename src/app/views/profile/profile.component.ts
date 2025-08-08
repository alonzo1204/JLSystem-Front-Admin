import { Component, OnInit, ViewEncapsulation, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { ClientService } from '../../core/services/client.service';

type Gender = 'M' | 'F' | 'Otro';

interface ClientDto {
  id: number;
  firstName: string;
  lastName: string;
  dni: string;
  email: string;
  phone?: string;
  imageUrl?: string;
  isVerified: boolean;
  gender?: Gender;
  address?: string;
  birthday?: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

interface Participation {
  id: number;
  dni: string;
  amountPaid?: number | null;
  status?: string | null;
  createdAt?: string;
  // Sequelize include puede llegar como 'event' o 'Event'
  event?: { id: number; name: string; eventCode?: string; date?: string };
  Event?: { id: number; name: string; eventCode?: string; date?: string };
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,

})
export class ProfileComponent implements OnInit {
  // DI
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private clientService = inject(ClientService);

  // State
  loading  = signal<boolean>(true);
  saving   = signal<boolean>(false);
  changing = signal<boolean>(false);
  deleting = signal<boolean>(false);
  loadingParts = signal<boolean>(false);

  clientId!: number;
  profile!: ClientDto;

  form!: FormGroup;
  pwdForm!: FormGroup;

  parts: Participation[] = [];
  partsError: string | null = null;

  ngOnInit(): void {
    // Toma el id desde la ruta (/profile/:id) o del storage
    const idFromRoute = Number(this.route.snapshot.paramMap.get('id'));
    const idFromStorage = Number(localStorage.getItem('clientId') || NaN);
    this.clientId = Number.isFinite(idFromRoute) ? idFromRoute : idFromStorage;

    this.buildForms();
    this.loadProfile();
  }

  // ---------- Forms ----------
  private buildForms() {
    this.form = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName:  ['', [Validators.required]],
      phone:     [''],
      birthday:  [''],     // YYYY-MM-DD
      gender:    [null as Gender | null],
      address:   [''],
      imageUrl:  ['']
    });

    this.pwdForm = this.fb.group({
      currentPassword: ['', [Validators.required, Validators.minLength(6)]],
      newPassword:     ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  // ---------- Load data ----------
  private loadProfile() {
    if (!Number.isFinite(this.clientId)) {
      console.error('Falta clientId (ruta o storage)');
      return;
    }

    this.loading.set(true);
    this.clientService.getProfileById(this.clientId).subscribe({
      next: (res) => {
        // Puede venir como { client: {...} } o el objeto directo:
        this.profile = (res?.client ?? res) as ClientDto;

        this.form.patchValue({
          firstName: this.profile.firstName ?? '',
          lastName:  this.profile.lastName ?? '',
          phone:     this.profile.phone ?? '',
          birthday:  this.profile.birthday ?? '',
          gender:    this.profile.gender ?? null,
          address:   this.profile.address ?? '',
          imageUrl:  this.profile.imageUrl ?? ''
        });

        // Cargar participaciones por DNI
        if (this.profile?.dni) this.loadParticipations(this.profile.dni);
      },
      error: (e) => console.error('Error cargando perfil', e),
      complete: () => this.loading.set(false)
    });
  }

  private loadParticipations(dni: string) {
    this.loadingParts.set(true);
    this.partsError = null;

    this.clientService.getParticipationByDni(dni)
      .pipe(
        catchError(err => {
          console.error('Error participaciones', err);
          this.partsError = err?.error?.message || 'No se pudieron cargar las participaciones';
          return of([]);
        })
      )
      .subscribe((rows: any[]) => {
        this.parts = (rows || []).map(r => ({
          ...r,
          event: r.event ?? r.Event ?? null
        }));
        this.loadingParts.set(false);
      });
  }

  // ---------- Getters ----------
  get f() { return this.form.controls; }
  get p() { return this.pwdForm.controls; }

  // ---------- Actions ----------
  onSubmitProfile() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    // Solo enviamos lo que tu API acepta
    const payload = {
      firstName: this.f['firstName'].value,
      lastName:  this.f['lastName'].value,
      phone:     this.f['phone'].value || null,
      imageUrl:  this.f['imageUrl'].value || null,
      gender:    this.f['gender'].value || null,
      address:   this.f['address'].value || null,
      birthday:  this.f['birthday'].value || null
    };

    this.saving.set(true);
    this.clientService.updateProfile(this.clientId, payload).subscribe({
      next: () => this.loadProfile(),
      error: (e) => console.error('Error actualizando perfil', e),
      complete: () => this.saving.set(false)
    });
  }

  onChangePassword() {
    if (this.pwdForm.invalid) {
      this.pwdForm.markAllAsTouched();
      return;
    }
    if (this.p['newPassword'].value !== this.p['confirmPassword'].value) {
      this.p['confirmPassword'].setErrors({ mismatch: true });
      return;
    }

    const body = {
      currentPassword: this.p['currentPassword'].value,
      newPassword:     this.p['newPassword'].value
    };

    this.changing.set(true);
    this.clientService.changePassword(this.clientId, body).subscribe({
      next: () => this.pwdForm.reset(),
      error: (e) => console.error('Error cambiando contraseña', e),
      complete: () => this.changing.set(false)
    });
  }

  onDeleteAccount() {
    const ok = confirm('¿Seguro que deseas eliminar tu cuenta? Esta acción es permanente.');
    if (!ok) return;

    this.deleting.set(true);
    this.clientService.deleteClient(this.clientId).subscribe({
      next: () => {
        localStorage.clear();
        window.location.href = '/login';
      },
      error: (e) => console.error('Error eliminando cuenta', e),
      complete: () => this.deleting.set(false)
    });
  }
}
