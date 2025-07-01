import { Route } from '@angular/router';
import {UsersComponent} from '@views/users/users.component';

export const USERS_ROUTES: Route[] = [
  {
    path: '',
    component: UsersComponent,
    data: { title: 'Users' },
  }
];
