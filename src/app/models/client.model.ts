import { User } from './user.model';
import { Event } from './event.model';

export interface Client {
  id?: number;
  firstName: string;
  lastName: string;
  dni: string;
  email: string;
  phone?: string;
  password?: string; // opcional si no se devuelve al cliente
  imageUrl?: string;
  isVerified?: boolean;
  gender?: 'M' | 'F' | 'Otro';
  address?: string;
  birthday?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;

  // Relaciones
  users?: User[];
}

export interface ClientWithUsersAndEvents extends Client {
  users?: (User & { event?: Event })[];
}
