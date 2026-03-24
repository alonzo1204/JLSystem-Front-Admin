import { Route } from '@angular/router';
import {UsersComponent} from '../unvalidated-users/users.component';

export const UNVALIDATED_USERS_ROUTES: Route[] = [
  {
    path: '',
    component: UsersComponent,
    data: { title: 'Unvalidated-Users' },
  }
];
