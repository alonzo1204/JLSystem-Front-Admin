import { Route } from '@angular/router';
import { VehiclesComponent } from './vehicles.component';

export const USED_VEHICLES_ROUTES: Route[] = [
  {
    path: '',
    component: VehiclesComponent,
    data: { title: 'used-vehicles' },
  }
];
