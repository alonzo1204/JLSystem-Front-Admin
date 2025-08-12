// src/app/models/client.model.ts
import { User } from './user.model';
import { Event } from './event.model';

export type Gender = 'M' | 'F' | 'Otro';
export type ISODateString = string;
export type Nullable<T> = T | null;

export interface Client {
  id: number;

  firstName: string;
  lastName: string;
  dni: string;
  email: string;
  phone?: Nullable<string>;
  imageUrl?: Nullable<string>;
  /** Hash que viene del backend; NO es la contraseña en texto plano */
  passwordHash?: string;
  isVerified: boolean;
  gender?: Nullable<Gender>;
  address?: Nullable<string>;
  /** YYYY-MM-DD o ISO (dependiendo del backend) */
  birthday?: Nullable<string>;
  notes?: Nullable<string>;
  /** Campos nuevos para desactivación / reactivación */
  isActive: boolean;
  deactivatedAt?: Nullable<ISODateString>;
  deactivationReason?: Nullable<string>;
  createdAt: ISODateString;
  updatedAt: ISODateString;

  // Relaciones (si las utilizas)
  users?: User[];
}

/** Ejemplo si necesitas la relación con eventos embebida */
export interface ClientWithUsersAndEvents extends Client {
  users?: Array<User | (User & { event?: Event | null })>;
}
