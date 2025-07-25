import { Route } from '@angular/router';
import { VehiclesComponent } from './new-vehicles.component';

export const NEW_VEHICLES_ROUTES: Route[] = [
  {
    path: '',
    component: VehiclesComponent,
    data: { title: 'new-vehicles' },
  }
];
